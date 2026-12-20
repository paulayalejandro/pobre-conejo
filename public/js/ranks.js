/* Competitivo. Standalone HTML builds have no account server. */
function readCreatorSkin(data){
  return data.umbra===true?'umbra':data.eclipse===true?'eclipse':'';
}
const PCRanks = (() => {
  const served = !!document.currentScript?.src && /^https?:$/.test(location.protocol);
  const api = async (path, data) => {
    if (!served) throw Error('Abre el juego online para acceder a las clasificaciones.');
    const response = await fetch('/api/ranks/'+path, {
      ...(data ? {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {}),
      credentials:'same-origin', cache:'no-store', signal:AbortSignal.timeout(12000)
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error||'No se pudo completar la solicitud.');
    return result;
  };
  const errorText = e => e.name==='Error'?e.message:'No se pudo conectar. Inténtalo de nuevo.';
  const modes = {solo:'Individual',duo:'Dúos',squad:'Escuadrones'};
  const modeName = id => modes[id.split('-')[0]]+(id.endsWith('-vs')?' · Versus':'');
  const clock = ms => Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0');
  const cup = `<svg class="rank-cup" aria-hidden="true" viewBox="0 0 20 18" shape-rendering="crispEdges">
    <path fill="#f59024" d="M1 3h18v5h-2v2H3V8H1z"/><path fill="#19382b" d="M3 5h14v2H3z"/>
    <path fill="#ffd34e" d="M5 2h10v7h-2v2h-2v3h3v2H6v-2h3v-3H7V9H5z"/>
    <path fill="#fff3ac" d="M4 1h12v2H4zM6 4h2v4H6z"/><path fill="#e78320" d="M13 3h2v6h-2zM8 10h4v1H8z"/>
    <path fill="#b46b42" d="M5 16h10v2H5z"/></svg>`;
  return function({worlds,esc,ov,show,carrot}) {
    let names=[null,null],creator=-1,creatorSkin='',temporary=false,connected=false;
    const badge='<span class="creator-badge" title="Creador de Pobre Conejo" role="img" aria-label="Creador de Pobre Conejo"><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#199fea" stroke="#a8efff" d="M7 1h6v2h4v4h2v6h-2v4h-4v2H7v-2H3v-4H1V7h2V3h4z"/><path d="m5 10 3.5 3.5L15 7" fill="none" stroke="white" stroke-width="2.6"/></svg></span>';
    const labelName=(name,verified)=>esc(name)+(verified===true?badge:'');
    const accountLabel=i=>labelName(names[i]||'Mi cuenta',creator===i);
    const menuLabel=()=>names[0]?'Competitivo · '+accountLabel(0):'Competitivo';
    let world='bosque',mode='solo',page='board',slot=0,fromRound=false,join=true;
    let state=null,revision=0;
    const find = id => worlds.find(w=>w.id===id);
    const warning = () => temporary?'<p class="rank-warning">Servidor temporal. Al reiniciarse podría perder cuentas y marcas.</p>':'';
    const setAccount = data => {
      names=data.names;
      creator=data.creator;
      creatorSkin=readCreatorSkin(data);
      temporary=data.temporary;
      connected=true;
      const label=ov.querySelector('[data-rank-name]');
      if(label)label.innerHTML=menuLabel();
    };
    const load = () => api('me').then(setAccount).catch(()=>{connected=false;});
    const ready = served?load():Promise.resolve();
    // If the creator signs out or changes skins in another tab, recheck the
    // session here too. The notification itself never grants an entitlement.
    const changes=served && typeof BroadcastChannel!=='undefined' ? new BroadcastChannel('pc-account') : null;
    if(changes)changes.onmessage=async()=>{
      if(creator<0)return;
      creatorSkin='';
      await load();
      if(ov.querySelector('.eclipse-card'))show('shop');
    };
    async function updateAccount(action,data){
      setAccount(await api(action,data));
      changes?.postMessage('changed');
    }
    function open(id,round=false) {
      fromRound=round;
      world=find(id)?.id||worlds[0].id;
      mode=round&&state?state.mode:'solo';
      page='board';
      show('ranks');
    }
    function render() {
      const current=mode.split('-')[0];
      const nav = (id,title) => `<button data-rank="${id}" aria-pressed="${page===id}">${title}</button>`;
      return `<div class="ranks">
        <div class="rank-head"><h2>${cup} Competitivo</h2><button data-rank="back">${fromRound?'Resultados':'Volver a Arcade'}</button></div>
        ${!served?'<p>La clasificación mundial y las cuentas necesitan el servidor del juego.</p><a class="rank-link" href="https://pobre-conejo.onrender.com/" target="_blank" rel="noopener">Abrir Pobre Conejo online ↗</a>':`
        <nav class="rank-nav" aria-label="Competitivo">${nav('board','Clasificación')}${nav('history','Mis partidas')}${fromRound?'':nav('account',accountLabel(0))}</nav>
        ${warning()}
        ${page==='board'?`
          <div class="rank-filters">
          <div class="rank-modes">${Object.entries(modes).map(([id,title])=>`<button data-rank="mode-${id}" aria-pressed="${current===id}">${title}</button>`).join('')}</div>
          <select id="rank-world" aria-label="Mundo">${worlds.map(w=>`<option value="${w.id}" ${w.id===world?'selected':''}>${esc(w.name)}</option>`).join('')}</select>
          ${current==='solo'?'':`<select id="rank-kind" aria-label="Tipo de partida"><option value="">Cooperativo</option><option value="-vs" ${mode.endsWith('-vs')?'selected':''}>Versus</option></select>`}
          </div>`:''}
        <section id="rank-body" aria-live="polite">${page==='account'?accounts():'Consultando marcas…'}</section>
        ${page==='board'?`<p class="rank-rules">Mejor partida por ${current==='solo'?'jugador':'equipo'} · ${current==='squad'?'3 o 4 jugadores · ':''}Más zanahorias${current==='solo'?'':' en total'}. Si hay empate, gana quien sobreviva más. Cuenta la partida hasta el primer fin de juego, sin continuaciones.</p>
        ${!fromRound?`<div class="rank-actions"><button data-rank="account">${names[0]?'Gestionar cuentas':'Crear cuenta o entrar'}</button><button class="hot" data-rank="play">Elegir ${esc(find(world).name)} →</button></div>`:''}`:''}`}
        </div>`;
    }
    function accounts() {
      const row = i => `<div class="rank-user"><span>Jugador ${i+1}${i?' · Dúo local':''}</span>
        ${names[i]?`<strong>${accountLabel(i)}</strong><button data-rank="logout-${i}">Cerrar sesión</button>`:
        `<button data-rank="slot-${i}">Añadir cuenta</button>`}</div>`;
      return `<div class="rank-accounts">${names[0]?row(0)+row(1):''}
        ${creator>=0?`<p>✦ ${creatorSkin==='umbra'?'Umbra equipada':creatorSkin==='eclipse'?'Aureón equipada':'Aureón y Umbra disponibles'} en Tienda de Arcade → Skins → Jugador ${creator+1}</p>`:''}
        ${!names[slot]?`<form id="rank-form">
          <h3>${join?'Crear cuenta':'Iniciar sesión'} · Jugador ${slot+1}</h3>
          <label>Alias público<input name="name" autocomplete="username" minlength="3" maxlength="12" required ${join?'data-letters placeholder="3 a 12 letras"':'placeholder="Tu alias"'}></label>
          <label>Contraseña<input type="password" name="password" autocomplete="${join?'new-password':'current-password'}" minlength="8" maxlength="128" required placeholder="8 caracteres o más"></label>
          <p>Usa un apodo, sin datos personales. Guarda tu contraseña. Las marcas de los mundos se publican automáticamente con los alias del equipo.</p>
          <div class="rank-actions"><button type="button" data-rank="switch">${join?'Ya tengo cuenta':'Crear una cuenta'}</button>
          <button type="submit" class="hot">${join?'Crear cuenta':'Entrar'}</button></div>
        </form>`:''}
        <div role="status" id="rank-error"></div>
        ${names[0]?'<p>Para competir online, cada persona debe iniciar sesión en su dispositivo antes de entrar en la sala. En el mismo ordenador, añade al jugador 2. Las skins y carteras se quedan en el dispositivo.</p>':''}</div>`;
    }
    function table(rows,history=false,offset=0) {
      return `<table class="rank-table"><thead><tr><th>${history?'Mundo':'Puesto'}</th><th>Jugadores</th><th>${carrot}<span class="arcade-sr">Zanahorias</span></th><th>Tiempo</th></tr></thead>
        <tbody>${rows.map((r,i)=>{
          const place=offset+i+1;
          const mine=r.names.includes(names[0]);
          return `<tr class="${mine?'rank-mine':''}"><td>${history?`${esc(find(r.world)?.name||'')}<small>${esc(modeName(r.mode))}</small>`:`<strong class="place place-${place}">${place}</strong>`}</td>
            <td>${r.names.map((n,j)=>`<button class="pc-link" data-visit="${esc(n)}">${PCProfile.name(labelName(n,r.creator===j),PCShop.unpack(r.looks?.[j]),true)}</button>`).join(' + ')}<small>${new Date(r.at).toLocaleDateString('es-ES')}</small></td>
            <td>${esc(r.score)}</td><td>${clock(r.ms)}</td></tr>`;
        }).join('')}</tbody></table>`;
    }
    async function refresh() {
      const body=ov.querySelector('#rank-body');
      const rev=++revision;
      if(!body) return;
      await ready;
      if(!connected) await load();
      if(rev!==revision||!body.isConnected) return;
      const accountTab=ov.querySelector('.rank-nav [data-rank="account"]');
      if(accountTab&&!fromRound)accountTab.innerHTML=accountLabel(0);
      if(temporary&&!ov.querySelector('.rank-warning'))body.insertAdjacentHTML('beforebegin',warning());
      if(page==='account'){body.innerHTML=accounts();return;}
      if(page==='history'&&!names[0]){
        body.innerHTML='<p>Inicia sesión antes de jugar para guardar tus partidas.</p>'+(fromRound?'':'<button data-rank="account">Mi cuenta</button>');
        return;
      }
      try {
        const data=await api(page==='history'?'history':'board?world='+world+'&mode='+mode);
        if(rev!==revision||!body.isConnected) return;
        if(page==='history'){
          body.innerHTML='<h3>Últimas 20 partidas</h3>'+(data.rows.length?table(data.rows,true):'<p>Aún no has terminado ninguna partida competitiva.</p>');
          return;
        }
        body.innerHTML=`<div class="rank-summary"><strong>${esc(find(world).name)} · ${data.total>50?'Top 50':modeName(mode)}</strong>
          <span>${data.rank?'Tu mejor puesto · #'+data.rank+' de '+data.total:''}</span></div>
          ${data.rows.length?table(data.rows):'<div class="rank-empty">'+cup+'<strong>El primer puesto está libre</strong><span>Termina una partida con tu cuenta para estrenarlo.</span></div>'}
          ${data.rank>50?table([data.mine],false,data.rank-1):''}`;
      } catch(e) { if(rev===revision) body.textContent=errorText(e); }
    }
    let busy=false;
    async function auth(action,data) {
      if(busy)return;
      busy=true;
      const error=ov.querySelector('#rank-error');
      error.textContent='Conectando…';
      try {
        await updateAccount(action,data);
        slot=0;join=true;
        if(error.isConnected) show('ranks');
      } catch(e){ error.textContent=errorText(e); }
      finally { busy=false; }
    }
    function filterAlias(e) {
      const field=e.target;
      if(e.isComposing||!field.matches('input[data-letters]')||field.readOnly)return;
      const clean=PCAliases.letters(field.value);
      if(field.value!==clean){
        const position=PCAliases.letters(field.value.slice(0,field.selectionStart)).length;
        field.value=clean;
        field.setSelectionRange(position,position);
      }
    }
    ov.addEventListener('input',filterAlias);
    ov.addEventListener('compositionend',filterAlias);
    ov.addEventListener('submit',e=>{
      if(e.target.id!=='rank-form')return;
      e.preventDefault();
      void auth(join?'register':'login',{slot,...Object.fromEntries(new FormData(e.target))});
    });
    ov.addEventListener('change',e=>{
      if(e.target.id==='rank-world') world=e.target.value;
      else if(e.target.id==='rank-kind') mode=mode.split('-')[0]+e.target.value;
      else return;
      show('ranks');
    });
    ov.addEventListener('click',e=>{
      const a=e.target.closest('[data-rank]')?.dataset.rank;
      if(!a||busy)return;
      if(a==='back'){show(fromRound?'over':'arcade');return;}
      if(a==='play'){ov.dispatchEvent(new CustomEvent('rank-select',{detail:world}));return;}
      if(a.startsWith('logout-')){void auth('logout',{slot:Number(a.at(-1))});return;}
      if(a.startsWith('mode-')) mode=a.slice(5);
      else if(a.startsWith('slot-')){slot=Number(a.at(-1));join=false;}
      else if(a==='switch')join=!join;
      else {page=a;slot=0;join=true;}
      show('ranks');
    });

    function begin(w,kind) {
      state=null;
      if(!served||w.mini)return;
      const localMode=kind==='solo'?'solo':kind==='coop'?'duo':'duo-vs';
      const run=state={mode:localMode};
      run.started=ready.then(async()=>{
        if(!connected) await load();
        if(!names[0]||kind!=='solo'&&!names[1])return null;
        return api('start',{world:w.id,mode:localMode});
      }).catch(e=>({error:errorText(e)}));
    }
    function update(run,result) {
      if(state!==run)return;
      run.result=result;
      const label=ov.querySelector('#rank-status');
      if(label){
        label.textContent=status();
        if(result.rank===1&&result.improved&&PCArcade.read()[0].extras?.on.record){
          label.classList.add('pc-fireworks');label.textContent='🎆 '+label.textContent+' 🎆';
        }
      }
      if(fromRound&&page!=='account'&&ov.querySelector('#rank-body'))void refresh();
    }
    function status() {
      const r=state?.result;
      if(r?.error)return r.error;
      if(!r)return 'Guardando marca…';
      const note=r.improved?(r.rank===1?'¡Récord mundial!':'¡Nueva mejor marca!'):'Marca guardada';
      return note+' · '+modeName(r.mode)+' · '+(r.improved?'Puesto':'Mejor puesto')+' #'+r.rank+' · '+clock(r.ms)+(r.temporary?' · Temporal':'');
    }
    function finish(w,kind,players,number,score,seconds,room) {
      if(w.mini||!served)return;
      if(room){
        const mode=(players.length===2?'duo':'squad')+(kind==='vs'?'-vs':'');
        const run=state={mode};
        const receive=m=>{if(m?.q===number)update(run,m);};
        if(!names[0]||players.some(b=>b.gone)||!room.rankReady) {
          update(run,{error:'Para competir, todos debéis iniciar sesión y acabar juntos.'});
          return;
        }
        room.onRank=receive;
        receive(room.ranking);
        setTimeout(()=>{if(!run.result)update(run,{error:'Sin marca. Todo el equipo necesita cuentas distintas y conexión hasta el final.'});},6500);
        return;
      }
      const run=state;
      if(!run?.started)return;
      run.started.then(start=>{
        if(!start) return {error:kind==='solo'?'Inicia sesión antes de jugar para guardar tu marca.':'Añade dos cuentas antes de jugar un dúo local.'};
        if(start.error)return start;
        return api('finish',{ticket:start.ticket,score,ms:Math.round(Math.max(0,seconds-1.3)*1000)});
      }).then(result=>update(run,result)).catch(e=>update(run,{error:errorText(e)}));
    }
    return {
      ready,wearing:i=>creator===i?creatorSkin:'',
      setExclusive:(slot,skin,enabled)=>updateAccount(skin,{slot,enabled}),
      get names(){return names;},isCreator:i=>creator===i,labelName,open,render,refresh,begin,finish,
      button:()=>`<button class="rank-entry" data-a="ranks">${cup}<span data-rank-name>${menuLabel()}</span></button>`,
      result:continued=>served?`<div class="rank-result"><span id="${continued?'rank-continued':'rank-status'}" role="status">${continued?'Las continuaciones no cambian la clasificación.':esc(status())}</span><button data-a="rank-result">Ver tabla</button></div>`:'',
    };
  };
})();
