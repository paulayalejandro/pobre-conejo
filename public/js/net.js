/* Pobre Conejo — network transports.
 *
 * The game only needs a tiny "room" API (the same shape as the Claude artifact `room`
 * capability, so the game runs unchanged inside or outside Claude):
 *
 *   const room  = await PCNet.getRoom();        // null when online play is unavailable
 *   const named = await room.join('pobre-abcd'); // rejects with {code, message}
 *   named.presence(obj)   -> Promise   merge obj into MY presence and share it (latest wins)
 *   named.peers()         -> frozen array of {peer, sameTab, isMe, kind:'viewer', guest:false, by:null, presence}
 *                            (includes me with sameTab:true; a peer's presence object is replaced,
 *                             never mutated, so the game can detect changes with ===)
 *   named.connected()     -> boolean
 *   named.leave()         -> Promise
 *
 * Transports, chosen automatically (override with ?net=claude|ws|local):
 *   claude — the Claude artifact room capability (window.claude.use('room')).
 *   ws     — this project's WebSocket relay (server/server.js), at /ws on the same origin
 *            or at ?server=wss://host[:port][/ws] (also window.PC_SERVER).
 *   local  — BroadcastChannel between tabs of ONE browser; for development only.
 */
(function () {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const debug = qs.has('debug');
  const forced = qs.get('net');
  const serverParam = qs.get('server') || window.PC_SERVER || '';
  const NAME_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
  const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  const err = (code, message) => Object.assign(new Error(message), { code });
  let chosen = 'none';

  /* Shared bookkeeping for the ws and local transports. */
  function makeNamed(name, sendPresence, doLeave, isConnected) {
    const me = rid();
    let mine = Object.freeze({});
    const others = new Map(); // peer -> frozen Peer
    let snap = null;
    const history = new WeakMap();
    const rebuild = () => {
      snap = Object.freeze([
        Object.freeze({ peer: me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine, updatedAt: Date.now() }),
        ...others.values(),
      ]);
    };
    return {
      me,
      api: {
        name,
        presence(patch) {
          if (!patch || typeof patch !== 'object') return Promise.reject(err('invalid_argument', 'presence needs an object'));
          const next = { ...mine };
          for (const k of Object.keys(patch)) { if (patch[k] === null) delete next[k]; else next[k] = patch[k]; }
          mine = Object.freeze(next);
          snap = null;
          sendPresence(mine);
          return Promise.resolve();
        },
        peers() {
          if (!snap) rebuild();
          return snap;
        },
        takeMotion(p) {
          const samples = history.get(p);
          history.delete(p);
          return samples;
        },
        connected: () => isConnected(),
        leave() { doLeave(); others.clear(); snap = null; return Promise.resolve(); },
      },
      setOther(peer, presence) {
        if (peer === me) return;
        const p = presence || {}, prev = others.get(peer)?.presence;
        if (Array.isArray(p.b) && Number.isFinite(p.b[9]) && p.b[9] > 0) {
          // Keep the last few unread positions when several packets arrive
          // between paints. Only the newest packet may update game state.
          const samples = prev && history.get(prev);
          if (samples && p.r === prev.r && p.tk === prev.tk && p.b[4] === prev.b[4]
            && (p.w || p).q === (prev.w || prev).q && (p.w || p).cn === (prev.w || prev).cn) {
            samples.push(prev.b);
            if (samples.length > 4) samples.shift();
            history.set(p, samples);
          } else history.set(p, []);
        }
        others.set(peer, Object.freeze({ peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(p), updatedAt: Date.now() }));
        snap = null;
      },
      motion(peer, b, gt) {
        const prev = others.get(peer)?.presence;
        if (!prev || !Array.isArray(b)) return;
        if (prev.r === 'h' && prev.w && Number.isFinite(gt)) {
          this.setOther(peer, { ...prev, b, w: { ...prev.w, gt } });
        } else if (prev.r === 'g') this.setOther(peer, { ...prev, b });
      },
      removeOther(peer) { if (others.delete(peer)) snap = null; },
      clearOthers() { if (others.size) { others.clear(); snap = null; } },
      mine: () => mine,
    };
  }

  /* ---------- ws: this project's relay server ---------- */
  function wsUrl() {
    if (serverParam) {
      let u = serverParam.trim();
      if (/^https?:/i.test(u)) u = u.replace(/^http/i, 'ws');
      if (!/\/ws\/?$/.test(u)) u = u.replace(/\/?$/, '/ws');
      return u;
    }
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  }
  function wsTransport() {
    return {
      join(name,alias) {
        if (!NAME_RE.test(name)) return Promise.reject(err('invalid_argument', 'bad room name'));
        return new Promise((resolve, reject) => {
          let ws = null, left = false, ready = false, retries = 0;
          let pending = null;
          function publish() {
            if (left || !ws || ws.readyState !== 1 || pending !== null) return;
            if (ws.bufferedAmount > 8192) {
              pending = setTimeout(() => { pending = null; publish(); }, 16);
              return;
            }
            ws.send(JSON.stringify({ t: 'presence', p: named.mine() }));
          }
          const named = makeNamed(name, publish,
            () => { left = true; clearTimeout(pending); try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ t: 'leave' })); ws && ws.close(1000); } catch {} },
            () => !!ws && ws.readyState === 1);
          const timer = setTimeout(() => { if (!ready) { left = true; try { ws && ws.close(); } catch {} reject(err('upstream_error', 'no answer from ' + wsUrl())); } }, 6000);
          const open = () => {
            try { ws = new WebSocket(wsUrl()); } catch (e) { clearTimeout(timer); reject(err('upstream_error', String(e && e.message || e))); return; }
            ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: name, alias, motion: 1 }));
            ws.onmessage = ev => {
              let m; try { m = JSON.parse(ev.data); } catch { return; }
              if (m.t === 'welcome') {
                retries = 0; named.clearOthers();
                // Custom relays cannot certify accounts for the official game.
                named.api.official = !serverParam;
                named.api.certified = named.api.official && !!m.identity;
                if(named.api.certified)named.api.identity=m.identity;
                for (const o of Array.isArray(m.peers) ? m.peers : []) named.setOther(String(o.peer), o.p);
                if (Object.keys(named.mine()).length) ws.send(JSON.stringify({ t: 'presence', p: named.mine() }));
                if (!ready) { ready = true; clearTimeout(timer); resolve(named.api); }
              } else if (m.t === 'rank-ready') {
                named.api.rankReady = m.ready===true;
                named.api.onRankReady?.();
              } else if (m.t === 'rank' && Number.isSafeInteger(m.q)
                && (typeof m.error==='string' || (Number.isSafeInteger(m.rank) && Number.isFinite(m.ms)
                && ['duo','duo-vs','squad','squad-vs'].includes(m.mode)))) {
                named.api.ranking = m;
                named.api.onRank?.(m);
              } else if (m.t === 'presence') named.setOther(String(m.peer), m.p);
              else if (m.t === 'motion') named.motion(String(m.peer), m.b, m.gt);
              else if (m.t === 'left') named.removeOther(String(m.peer));
              else if (m.t === 'error' && !ready) { clearTimeout(timer); left = true; ws.close(); reject(err(m.code || 'upstream_error', m.message || 'server error')); }
            };
            ws.onclose = () => {
              clearTimeout(pending); pending = null;
              named.clearOthers();
              if (left || !ready) return;
              if (retries++ < 20) setTimeout(open, Math.min(4000, 500 * retries)); // reconnect and re-join
            };
            ws.onerror = () => {};
          };
          open();
        });
      },
    };
  }

  /* ---------- local: BroadcastChannel between tabs of one browser (dev only) ---------- */
  function localTransport() {
    if (typeof BroadcastChannel === 'undefined') return null;
    return {
      join(name) {
        if (!NAME_RE.test(name)) return Promise.reject(err('invalid_argument', 'bad room name'));
        const ch = new BroadcastChannel('pobre-conejo/' + name);
        const seen = new Map();
        const named = makeNamed(name,
          p => ch.postMessage({ t: 'p', peer: named.me, p }),
          () => { ch.postMessage({ t: 'leave', peer: named.me }); ch.close(); clearInterval(hb); },
          () => true);
        ch.onmessage = e => {
          const d = e.data || {};
          if (d.peer === named.me) return;
          if (d.t === 'p') { seen.set(d.peer, Date.now()); named.setOther(d.peer, d.p); }
          else if (d.t === 'hello') ch.postMessage({ t: 'p', peer: named.me, p: named.mine() });
          else if (d.t === 'leave') { seen.delete(d.peer); named.removeOther(d.peer); }
        };
        const hb = setInterval(() => {
          ch.postMessage({ t: 'p', peer: named.me, p: named.mine() });
          const now = Date.now();
          for (const [peer, t] of seen) if (now - t > 5000) { seen.delete(peer); named.removeOther(peer); }
        }, 1000);
        ch.postMessage({ t: 'hello', peer: named.me });
        return Promise.resolve(named.api);
      },
    };
  }

  /* ---------- claude: artifact room capability ---------- */
  async function claudeTransport(waitMs) {
    for (let t = 0; t < waitMs && !(window.claude && window.claude.use); t += 250) await new Promise(r => setTimeout(r, 250));
    if (!(window.claude && window.claude.use)) return null;
    try { return await window.claude.use('room'); } catch { return null; }
  }

  let roomP = null;
  function getRoom() {
    if (roomP) return roomP;
    roomP = (async () => {
      let mode = forced;
      if (!mode) {
        if (window.claude && window.claude.use) mode = 'claude';
        else if (window.top !== window.self) {
          // Inside an iframe (e.g. a Claude artifact): its runtime injects window.claude shortly after load.
          const r = await claudeTransport(3000);
          if (r) { chosen = 'claude'; return r; }
        }
        if (!mode) mode = /^https?:$/.test(location.protocol) || serverParam ? 'ws' : 'local';
      }
      chosen = mode;
      if (mode === 'claude') return claudeTransport(10000);
      if (mode === 'local') return localTransport();
      return wsTransport();
    })();
    return roomP;
  }

  window.PCNet = {
    getRoom,
    debug,
    kind: () => chosen,
    serverUrl: wsUrl,
    unavailableMessage() {
      if (chosen === 'claude') return 'El modo online no está disponible en esta vista. Abre el artefacto desde su enlace de claude.ai con tu cuenta iniciada.';
      return 'El modo online no está disponible aquí. Arranca el servidor del proyecto (npm start) y abre la página que indica, o añade ?server=wss://tu-servidor a la dirección.';
    },
    retryHint() {
      return chosen === 'ws' ? 'Comprueba que el servidor está en marcha (' + wsUrl() + ') y vuelve a intentarlo.' : 'Prueba otra vez en unos segundos.';
    },
  };
})();
