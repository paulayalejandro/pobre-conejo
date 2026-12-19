const PCTree=(()=>{
  let total=0;
  const online=!!document.currentScript?.src&&/^https?:$/.test(location.protocol);
  const goals=[[10000,'Brote'],[50000,'Flores luminosas'],[100000,'Decoración del menú'],[250000,'Minijuego · Cosecha de estrellas'],[500000,'Mundo · Copa del árbol']];
  async function api(path,data){
    if(!online)throw Error('Abre el juego online para usar la comunidad.');
    const res=await fetch('/api/ranks/'+path,{cache:'no-store',signal:AbortSignal.timeout(9000),
      ...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
    const result=await res.json();
    if(!res.ok)throw Object.assign(Error(result.error),{status:res.status});
    if(Number.isSafeInteger(result.total))total=Math.max(total,result.total);
    return result;
  }
  async function give(slot,name,amount){
    const req=await PCArcade.update(ps=>{
      const p=ps[slot],e=p.extras??=PCShop.empty();
      if(e.pending)return e.pending;
      if(!name||!online||![250,500,1000].includes(amount)||p.balance<amount)return;
      const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
      p.balance-=amount;
      return e.pending={id,amount,name,slot};
    });
    if(!req)throw Error('Revisa tu cuenta y saldo.');
    if(req.name!==name)throw Error('Entra con la cuenta de la aportación pendiente.');
    let error;
    try{await api('tree',req)}catch(e){
      if(![400,409].includes(e.status))throw Error('Pendiente de confirmación. Reintenta con la misma cuenta sin volver a pagar.');
      error=e;
    }
    await PCArcade.update(ps=>{
      const p=ps[slot];
      if(p.extras?.pending?.id!==req.id)return;
      if(error)p.balance+=req.amount;
      delete p.extras.pending;
    });
    if(error)throw error;
  }
  function draw(g,t){
    const {rect,star}=PCShop;
    rect(g,0,0,192,80,'#142444');
    for(let i=0;i<50;i++)star(g,i*73%192,i*i%61,'#ffe5ae',i%9?0:1);
    for(let x=0;x<192;x+=4)rect(g,x,61+Math.sin(x*.13)*5,4,30,'#1b4e56');
    rect(g,0,71,192,9,'#34724d');rect(g,0,71,192,2,'#90d04d');
    const stage=goals.filter(([n])=>n<=total).length;
    const h=12+stage*5;
    for(let i=0;i<h;i++){
      const w=2+stage+Math.floor((i/h)**4*6);
      rect(g,96-w,72-i,w*2,1,'#793e34');rect(g,94,72-i,2,1,'#df8750');
    }
    for(let j=0;j<7+stage*4;j++){
      const a=j*2.4,r=Math.sqrt(j)*(1.7+stage*1.25);
      const x=96+Math.cos(a)*r,y=69-h+Math.sin(a)*r*.48;
      const s=stage+4;
      rect(g,x-s,y-s,2*s,2*s,'#1e7548');rect(g,x-s+2,y-s-2,2*s-4,s,'#75c83e');
      if(stage>=2)star(g,x,y+Math.sin(t*3+j),j%2?'#ff8baf':'#fff17a',2);
    }
  }
  function panel(p,name){
    const req=p.extras?.pending;
    return '<strong id="tree-count"></strong><progress id="tree-bar" max="500000"></progress>'+
      goals.map(([n,s])=>'<div data-goal="'+n+'">'+n.toLocaleString('es-ES')+' · '+s+'</div>').join('')+
      '<div class="tree-btns">'+(online&&name?(req?'<button data-give="0">Confirmar aportación pendiente</button>':[250,500,1000].map(n=>'<button data-give="'+n+'" '+(n>p.balance||total>=500000?'disabled':'')+'>Donar '+n+'</button>').join('')):'Inicia sesión en el juego online para donar.')+'</div>'+
      '<small>Aportaciones voluntarias · hasta 5.000 al día por cuenta.</small>';
  }
  function refresh(){
    const el=document.querySelector('#tree-count');
    if(el){
      document.querySelectorAll('[data-give]').forEach(b=>{if(total>=500000&&b.dataset.give!=='0')b.disabled=true});
      el.textContent=total.toLocaleString('es-ES')+' / 500.000 zanahorias';
      document.querySelector('#tree-bar').value=total;
      for(const row of document.querySelectorAll('[data-goal]'))row.classList.toggle('grown',total>=Number(row.dataset.goal));
    }
  }
  async function sync(){if(online){await api('tree');refresh()}}
  return PCShop.add('tree','Gran árbol',{},{draw,panel,give,api,sync,refresh,online,get total(){return total},tip:'Juntos desbloqueamos contenido para todos. Accede a los juegos desde Arcade.'});
})();
