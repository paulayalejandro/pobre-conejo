/* Pobre Conejo · música chiptune generada en vivo con WebAudio (sin archivos de audio).
   window.PCMusic, lo usa game.js:
     update(ctx, on, {scene:'menu'|'play'|'over', n, danger, seed})  cada fotograma
     setOn(ctx, on)        botón Música / tecla M (fundido)
     end(ctx, on, record)  remate al acabar (fanfarria si hay récord nuevo)
     cont(ctx, on)         remate al pagar para seguir
   Pistas: menú «Madriguera» y cuatro actos que cambian con las zanahorias
   (0 «Pradera nerviosa» o «Brincos», alternas por partida · 20 «Tormenta» ·
   50 «Frenesí» · 90 «Última zanahoria», que sube de tono en cada vuelta).
   Dentro de cada acto las capas entran por intensidad (bajo y batería → arpegio
   y caja → melodía → colchón, contramelodía y platillos). Los cambios de acto
   esperan al final de una frase de 4 compases y llevan redoble. Con un conejo
   caído la música se apaga tras un filtro y aparece un latido.
   Melodías: un compás por '|', 8 corcheas por compás: nota (a4, c#5, bb4),
   '.' silencio, '-' alarga la nota anterior, 'e5_g5' dos semicorcheas. */
(() => {
'use strict';
const VOL = .34;
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function midi(t) {
  const m = /^([a-g])(#|b)?(\d)$/.exec(t);
  if (!m) throw new Error('Nota no válida: ' + t);
  return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function mel(str) {
  const bars = str.trim().split('|').map(b => b.trim().split(/\s+/));
  const out = bars.map(() => Array(16).fill(null));
  let last = null;
  bars.forEach((b, bi) => {
    if (b.length !== 8) throw new Error('Compás con ' + b.length + ' corcheas: ' + b.join(' '));
    b.forEach((t, k) => {
      if (t === '-') { if (last) last.len += 2; return; }
      if (t === '.') { last = null; return; }
      const two = t.split('_');
      if (two.length === 2) {
        out[bi][k * 2] = { m: midi(two[0]), len: 1 };
        out[bi][k * 2 + 1] = last = { m: midi(two[1]), len: 1 };
      } else out[bi][k * 2] = last = { m: midi(t), len: 2 };
    });
  });
  return out;
}
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], sus4: [0, 5, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
function chords(str) {
  return str.trim().split(/\s+/).map(c => {
    const m = /^([A-G])(#|b)?(m7|maj7|m|dim|sus4|7)?$/.exec(c);
    if (!m) throw new Error('Acorde no válido: ' + c);
    const pc = (PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
    const v0 = 55 + (pc - 7 + 12) % 12; // fundamental entre G3 y F#4
    return { b: 40 + (pc - 4 + 12) % 12, v: QUAL[m[3] || ''].map(x => v0 + x) };
  });
}
const part = (ch, m) => {
  const p = { ch: chords(ch), mel: mel(m) };
  if (p.ch.length !== p.mel.length) throw new Error('Acordes y melodía de distinta longitud');
  return p;
};

/* ---------- canciones ---------- */
const BASS = {
  walk: i => i % 4 ? null : [0, 7, 12, 7][i >> 2],
  bounce: i => i % 2 ? null : [0, 0, 12, 0, 0, 12, 7, 12][i >> 1],
  drive: i => i % 2 ? null : [0, 0, 0, 12, 0, 0, 7, 12][i >> 1],
  gallop: i => [0, null, 12, 7][i % 4],
  epic: i => i % 2 ? null : [0, 12, 0, 12, 0, 12, 7, 10][i >> 1],
};
const ARP = { up: [0, 1, 2, 1], climb: [0, 1, 2, 3, 4, 3, 2, 1], wide: [0, 2, 4, 2, 1, 3, 5, 3] };
const SONGS = {
  menu: {
    bpm: 108, up: 0, tr: 0, bass: 'walk', arp: 'up', ar: 2, lead: .25, cnt: false,
    k: 'x.......x.......', k2: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', sv: .12,
    form: 'A', parts: {
      A: part('C Am F G C Em F G', `
        e5 . g5 e5 c6 - b5 a5 | g5 - e5 - c5 - - . | f5 . a5 f5 c6 - a5 g5 | g5 - - - d5 e5 f5 d5 |
        e5 . g5 e5 c6 - d6 e6 | b5 - g5 - e5 - g5 . | a5 g5 f5 a5 g5 f5 e5 d5 | d5 - b4 - g4 . . .`),
    },
  },
  a1: { // «Pradera nerviosa», La menor
    bpm: 142, up: 10, tr: 0, bass: 'bounce', arp: 'up', ar: 1, lead: .25, cnt: true,
    k: 'x.......x.......', k2: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Am F C G Am F G E', `
        a4 . c5 . e5 - d5 c5 | c5 . a4 . f4 - a4 . | g4 . c5 . e5 - g5 e5 | d5 - b4 - g4 - - . |
        a4 . c5 . e5 - a5 g5 | f5 - e5 - c5 - a4 . | b4 . d5 . g5 - f5 d5 | e5 - g#4 - b4 - e5 .`),
      B: part('F G Am Am F G E E', `
        c5 - a4 - c5 - f5 - | d5 - b4 - d5 - g5 - | e5 - - - a5 - g5 e5 | c5 - d5 - e5 - - . |
        f5 - e5 - c5 - a4 - | b4 - c5 - d5 - g5 - | g#5 - - - e5 - - - | b4 - d5 - g#4 - e4 .`),
    },
  },
  a1b: { // «Brincos», Mi menor
    bpm: 138, up: 12, tr: 0, bass: 'bounce', arp: 'climb', ar: 1, lead: .5, cnt: true,
    k: 'x.....x...x.....', k2: 'x.....x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Em C G D Em C D B', `
        b4 . e5 . g5 - f#5 e5 | g5 - e5 - c5 - . . | d5 . g5 . b5 - a5 g5 | f#5 - - - a5 - f#5 d5 |
        e5 . g5 . b5 - e6 d6 | c6 - b5 - g5 - e5 - | f#5 . a5 . d6 - c6 a5 | b5 - - - d#5 - f#5 .`),
      B: part('Am Em C D Am Em B B', `
        c5 - e5 - a5 - g5 - | g5 - - - e5 - b4 - | c5 - e5 - g5 - c6 - | a5 - - - f#5 - d5 - |
        e5 - a5 - c6 - b5 - | b5 - g5 - e5 - g5 - | f#5 - a5 - b5 - d#6 - | - - - - b5 - . .`),
    },
  },
  a2: { // «Tormenta», Re menor
    bpm: 156, up: 10, tr: 0, bass: 'drive', arp: 'climb', ar: 1, lead: .25, cnt: true,
    k: 'x...x...x...x...', k2: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AB', parts: {
      A: part('Dm Bb C Am Dm Bb Gm A', `
        d5 - f5 - a5 - - g5 | f5 - d5 - bb4 - - . | c5 - e5 - g5 - a5 g5 | e5 - - - c5 - a4 . |
        d5 - f5 - a5 - d6 - | c6 - bb5 - a5 - f5 - | g5 - bb5 - d6 - c6 bb5 | a5 - - - c#5 - e5 .`),
      B: part('Gm A Dm Dm Bb C A A', `
        bb4 - d5 - g5 - - . | a4 - c#5 - e5 - - . | f5 - e5 - d5 - a5 - | - - - - f5 e5 d5 . |
        d5 - f5 - bb5 - a5 - | g5 - e5 - c5 - e5 - | c#5 - e5 - a5 - - - | g5 - f5 - e5 - c#5 .`),
    },
  },
  a3: { // «Frenesí», escrita en Mi menor y tocada en Fa menor
    bpm: 168, up: 12, tr: 1, bass: 'gallop', arp: 'wide', ar: 1, lead: .125, cnt: true,
    k: 'x..x..x...x..x..', k2: 'x..x..x.x.x..x.x', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx',
    form: 'AB', parts: {
      A: part('Em C D B Em Am B B', `
        e5 - - - g5 - b5 - | c6 - b5 - g5 - e5 - | f#5 - a5 - d6 - c6 - | b5 - - - d#5 - f#5 - |
        g5 - - - e5 - b4 - | c5 - e5 - a5 - c6 - | b5 - a5 - g5 - f#5 - | d#5 - - - b4 - . .`),
      B: part('C D Bm Em C D B B', `
        e5_g5 c6 - - b5 - . . | a5 - f#5 - d5 - - . | d5_f#5 b5 - - a5 - . . | g5 - e5 - b4 - - . |
        c5_e5 g5 - c6 - b5 - . | d6 - - - a5 - f#5 - | d#6 - - - b5 - f#5 - | a5 - g5 - f#5 - d#5 .`),
    },
  },
  a4: { // «Última zanahoria», La menor y sube de tono en cada vuelta
    bpm: 180, up: 10, tr: 0, mod: [0, 2, 4], bass: 'epic', arp: 'wide', ar: 1, lead: .25, cnt: true,
    k: 'x...x...x...x.x.', k2: 'x.x.x...x.x.x.x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx',
    form: 'A', parts: {
      A: part('Am F C G Dm F E E', `
        a5 - - - e5 - a5 - | c6 - - - a5 - f5 - | g5 - - - e5 - c6 - | b5 - - - d6 - b5 - |
        a5 - - - f5 - d6 - | c6 - a5 - f5 - c6 - | b5 - - - g#5 - e5 - | g#5 - b5 - e6 - d6 .`),
    },
  },
};
const ACTS = [[90, 'a4'], [50, 'a3'], [20, 'a2']];
const actOf = (n, seed) => { for (const [f, s] of ACTS) if (n >= f) return s; return seed % 2 ? 'a1b' : 'a1'; };
const actFrom = s => ({ a4: 90, a3: 50, a2: 20 })[s] || 0;
function levelOf(song, n) {
  if (song === 'menu') return 3;
  if (song === 'a1' || song === 'a1b') return n < 2 ? 0 : n < 6 ? 1 : n < 12 ? 2 : 3;
  const d = n - actFrom(song);
  return d < 4 ? 1 : d < 10 ? 2 : 3;
}

/* ---------- sonido ---------- */
const M = { ac: null, in: null, on: true, run: false, scene: '', cur: '', want: '', bar: 0, step: 0, pi: 0, loop: 0, next: 0, sp: .1, lvl: 0, dg: false, big: false, pw: {} };
function bus(ac) {
  if (M.ac === ac && M.in) return true;
  try {
    M.ac = ac; M.pw = {};
    M.in = ac.createGain(); M.in.gain.value = M.on ? VOL : 0;
    M.lp = ac.createBiquadFilter(); M.lp.type = 'lowpass'; M.lp.frequency.value = 20000; M.lp.Q.value = 1;
    M.comp = ac.createDynamicsCompressor(); M.comp.threshold.value = -16; M.comp.ratio.value = 3; M.comp.attack.value = .004; M.comp.release.value = .2;
    M.in.connect(M.lp); M.lp.connect(M.comp); M.comp.connect(ac.destination);
    // eco (corchea con puntillo) para la melodía
    M.dsend = ac.createGain(); M.dl = ac.createDelay(1); M.dl.delayTime.value = .3;
    M.dlf = ac.createBiquadFilter(); M.dlf.type = 'lowpass'; M.dlf.frequency.value = 2400;
    M.fb = ac.createGain(); M.fb.gain.value = .33; M.wet = ac.createGain(); M.wet.gain.value = .22;
    M.dsend.connect(M.dl); M.dl.connect(M.dlf); M.dlf.connect(M.fb); M.fb.connect(M.dl); M.dlf.connect(M.wet); M.wet.connect(M.in);
    // colchón: sierras desafinadas tras un filtro suave
    M.padf = ac.createBiquadFilter(); M.padf.type = 'lowpass'; M.padf.frequency.value = 1300; M.padf.connect(M.in);
    const n = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.2), ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    M.noise = n;
    return true;
  } catch { M.in = null; return false; }
}
function pulse(d) {
  if (M.pw[d]) return M.pw[d];
  const N = 40, re = new Float32Array(N), im = new Float32Array(N);
  for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * d);
  return (M.pw[d] = M.ac.createPeriodicWave(re, im));
}
// o: w (onda o ancho de pulso), v volumen, a ataque, r caída, sus nivel sostenido, vib vibrato, send eco, det desafinado, dst destino
function voice(t, m, dur, o) {
  const ac = M.ac, os = ac.createOscillator(), g = ac.createGain(), f = mf(m);
  if (typeof o.w === 'number') os.setPeriodicWave(pulse(o.w)); else os.type = o.w;
  os.frequency.setValueAtTime(f, t);
  if (o.det) os.detune.setValueAtTime(o.det, t);
  const a = o.a || .005, r = o.r || .06, v = o.v, sus = o.sus == null ? .6 : o.sus, end = t + dur + r;
  if (o.vib && dur > .2) {
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .12); lg.gain.linearRampToValueAtTime(f * .013, t + Math.min(dur, .45));
    l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(end + .02);
  }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(.0006, v * sus), t + Math.max(a + .01, dur * .7));
  g.gain.exponentialRampToValueAtTime(.0004, end);
  os.connect(g); g.connect(o.dst || M.in);
  if (o.send) { const s = ac.createGain(); s.gain.value = o.send; g.connect(s); s.connect(M.dsend); }
  os.start(t); os.stop(end + .02);
}
function drop(t, f0, f1, dur, v, type = 'sine') {
  const ac = M.ac, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(M.in); o.start(t); o.stop(t + dur + .02);
}
function noise(t, dur, v, type, freq, q = .7) {
  const ac = M.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = M.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(M.in); s.start(t, Math.random() * .1); s.stop(t + dur + .02);
}
const kick = (t, v = .6) => drop(t, 155, 42, .16, v);
const snare = (t, v = .3) => { noise(t, .15, v, 'bandpass', 1900, .9); drop(t, 200, 120, .08, v * .6, 'triangle'); };
const hat = (t, v = .06, open) => noise(t, open ? .18 : .035, v, 'highpass', 7500);
const crash = (t, v = .15) => noise(t, 1.2, v, 'highpass', 4200);
const tom = (t, f, v = .35) => drop(t, f, f * .55, .16, v);

/* ---------- secuenciador ---------- */
function stepAt(t) {
  const S = SONGS[M.cur], P = S.parts[S.form[M.pi]], bar = M.bar, i = M.step, ch = P.ch[bar], lv = M.lvl, sp = M.sp;
  const tr = S.tr + (S.mod ? S.mod[M.loop % S.mod.length] : 0);
  const fill = bar % 4 === 3 && i >= 12 && M.want !== M.cur && M.scene === 'play';
  if (i === 0 && M.big) { crash(t, .17); kick(t, .7); M.big = false; }
  else if (i === 0 && bar === 0 && lv >= 3 && M.cur !== 'menu') crash(t, .11);
  // batería
  if (fill) { snare(t, .16 + .05 * (i - 12)); tom(t, [220, 180, 150, 120][i - 12]); }
  else {
    if (S.k[i] === 'x' || (lv >= 3 && S.k2[i] === 'x')) kick(t, M.cur === 'menu' ? .4 : .6);
    if (lv >= 1 && S.s[i] === 'x') snare(t, S.sv || .3);
    if (S.h[i] === 'x' || (lv >= 3 && M.cur !== 'menu') || M.dg) hat(t, i % 4 === 0 ? .075 : .045, i === 14 && lv >= 2);
  }
  // latido y sirena cuando hay un conejo caído
  if (M.dg) { if (i === 3 || i === 11) kick(t, .38); if (i % 4 === 2) voice(t, ch.v[0] + tr + 24, sp * 1.2, { w: .125, v: .025, sus: .3 }); }
  // bajo
  const bo = BASS[S.bass](i);
  if (bo != null) voice(t, ch.b + tr + bo, sp * (S.bass === 'walk' ? 3.4 : 1.7), { w: 'triangle', v: .3, sus: .85, r: .03 });
  // arpegio
  if (lv >= 1 && i % S.ar === 0) {
    const k = ARP[S.arp][(i / S.ar) % ARP[S.arp].length], L = ch.v.length;
    voice(t, ch.v[k % L] + 12 * Math.floor(k / L) + tr + 12, sp * S.ar * .8, { w: .125, v: .03, sus: .35 });
  }
  // melodía (con eco y vibrato) y contramelodía una octava abajo
  const nt = P.mel[bar][i];
  if (lv >= 2 && nt) {
    voice(t, nt.m + tr, sp * nt.len * .95, { w: S.lead, v: .065, vib: true, send: .45, sus: .7 });
    if (lv >= 3 && S.cnt) voice(t, nt.m + tr - 12, sp * nt.len * .9, { w: .5, v: .028, sus: .6 });
  }
  // colchón de acordes
  if (lv >= 3 && i === 0) for (const m of ch.v.slice(0, 3)) for (const det of [-9, 9])
    voice(t, m + tr, sp * 15.5, { w: 'sawtooth', v: .013, a: .25, sus: .8, r: .2, det, dst: M.padf });
}
function advance() {
  const S = SONGS[M.cur];
  if (++M.step < 16) return;
  M.step = 0;
  if (++M.bar >= 8) { M.bar = 0; if (++M.pi >= S.form.length) { M.pi = 0; M.loop++; } }
  if (M.bar % 4 === 0 && M.want !== M.cur) { M.cur = M.want; M.bar = 0; M.pi = 0; M.loop = 0; M.big = true; }
}
function setDanger(dg) {
  if (dg === M.dg || !M.lp) return;
  M.dg = dg; M.lp.frequency.setTargetAtTime(dg ? 900 : 20000, M.ac.currentTime, dg ? .08 : .3);
}
function update(ac, on, st) {
  M.on = on;
  if (!ac || ac.state !== 'running' || !on || st.scene === 'over') { M.run = false; return; }
  if (!bus(ac)) return;
  const play = st.scene === 'play';
  M.want = play ? actOf(st.n | 0, st.seed | 0) : 'menu';
  setDanger(play && !!st.danger);
  const now = ac.currentTime;
  if (!M.run || M.scene !== st.scene || M.next < now - .25) {
    M.run = true; M.scene = st.scene; M.cur = M.want; M.bar = M.step = M.pi = M.loop = 0; M.next = now + .08; M.big = play;
  }
  const S = SONGS[M.cur];
  M.lvl = levelOf(M.cur, st.n | 0);
  const sp = 60 / (S.bpm + Math.min(S.up, Math.max(0, (st.n | 0) - actFrom(M.cur)) * .5)) / 4;
  if (Math.abs(sp - M.sp) > .0005) { M.sp = sp; M.dl.delayTime.setTargetAtTime(sp * 3, now, .1); }
  while (M.next < now + .15) { stepAt(M.next); M.next += M.sp; advance(); }
}
function setOn(ac, on) {
  M.on = on;
  if (M.in && M.ac === ac) M.in.gain.setTargetAtTime(on ? VOL : 0, ac.currentTime, .05);
}
function ready(ac, on) {
  M.run = false;
  if (!on || !ac || !bus(ac)) return false;
  setDanger(false); M.lp.frequency.cancelScheduledValues(ac.currentTime); M.lp.frequency.setValueAtTime(20000, ac.currentTime);
  return true;
}
function end(ac, on, record) {
  if (!ready(ac, on)) return;
  const t = ac.currentTime + .05, L = { w: .25, vib: true, send: .4, sus: .75 };
  if (record) { // fanfarria en Do mayor
    [[72, 0, .1], [76, .1, .1], [79, .2, .1], [84, .3, .5], [79, .85, .12], [84, 1, .9]].forEach(([m, d, l]) => voice(t + d, m, l, { ...L, v: .07 }));
    [[48, 0, .8], [43, .85, .12], [48, 1, 1]].forEach(([m, d, l]) => voice(t + d, m, l, { w: 'triangle', v: .3, sus: .8 }));
    for (const m of [60, 64, 67]) voice(t + 1, m, 1, { w: 'sawtooth', v: .015, a: .05, sus: .8, r: .3, dst: M.padf });
    kick(t + 1, .7); crash(t + 1, .16);
  } else { // caída triste en La menor, cada vez más lenta
    [[76, 0, .14], [72, .15, .14], [69, .32, .16], [64, .52, .2], [57, .8, .9]].forEach(([m, d, l]) => voice(t + d, m, l, { ...L, v: .06 }));
    voice(t + .8, 45, .9, { w: 'triangle', v: .3, sus: .7 });
    for (const m of [57, 60, 64]) voice(t + .8, m, .9, { w: 'sawtooth', v: .012, a: .1, sus: .7, r: .4, dst: M.padf });
    tom(t + .8, 110, .3);
  }
}
function cont(ac, on) {
  if (!ready(ac, on)) return;
  const t = ac.currentTime + .03;
  [69, 72, 76, 81, 84].forEach((m, k) => voice(t + k * .06, m, k === 4 ? .3 : .06, { w: .25, v: .06, send: .4, vib: k === 4 }));
  crash(t + .24, .12);
}
window.PCMusic = { update, setOn, end, cont };
})();
