/* Shared navigation and transaction controls. Departments supply the art,
   prices, progression rules and the behaviour of their items. */
function PCMarket({ov,ranks,refresh,slot,hero,toast,esc,still,sound}){
  let page='skins',focus='',trying=false,busy=false,room=0,last=-1,stage=null,visit=null;
  const labels=[['skins','Skins'],...[...PCShop.sections.values()].map(s=>[s.id,s.title])];
  const icons=['🐰','✨','🐣','🏡','🎖️','🌟','💬','👑','🌀','💎','🌳'];
  const fmt=n=>n.toLocaleString('es-ES');
  function tabs(){
    return '<nav class="pc-tabs" aria-label="Secciones de tienda">'+labels.map(([id,label],i)=>
      '<button data-section="'+id+'" aria-pressed="'+(page===id)+'"><span aria-hidden="true">'+icons[i]+'</span> '+label+'</button>').join('')+'</nav>';
  }
  function goods(item,e,balance){
    const {id,name,note,cost,group}=item,n=e.owned[id]||0,on=e.on[group]===id;
    const repeat=page==='mods',pet=page==='pets';
    const buy=(op,price,label)=>'<button data-op="'+op+'" data-item="'+id+'" '+(balance<price?'disabled':'')+'>'+label+' · '+fmt(price)+' 🥕</button>';
    const action=!n||repeat&&n<99?buy('buy',cost,'Comprar'):page==='emotes'||repeat?'En colección':
      '<button data-op="use" data-item="'+id+'" aria-pressed="'+on+'">'+(on?'En uso · Quitar':'Equipar')+'</button>';
    return '<article><button class="pc-pick" data-preview="'+id+'" aria-pressed="'+(focus===id)+'">'+name+
      '<small>'+(repeat?'Usos · '+n:pet&&n?'Etapa '+n+' / 4':page==='emotes'?'Tecla '+(PCEmotes.keys.indexOf(id)+1):note||'Vista previa')+'</small></button>'+
      action+(pet&&n&&n<4?buy('grow',PCPets.price(n),'Evolucionar'):'')+'</article>';
  }
  function levels(p,e){
    if(!p.owned.length)return '<p>Desbloquea primero una skin en la sección Skins.</p>';
    const id=Number(focus),n=e.levels[id]||1,cost=PCLevelsShop.costs[n];
    return '<label>Skin <select id="pc-level">'+p.owned.map(k=>'<option value="'+k+'" '+(id===k?'selected':'')+'>'+PCArcade.skin(k).name+'</option>').join('')+
      '</select></label><p>Nivel '+n+' / 5 · '+PCLevelsShop.names[n]+'</p>'+
      (cost?'<button data-op="level" data-item="'+id+'" '+(cost>p.balance?'disabled':'')+'>Mejorar a '+PCLevelsShop.names[n+1]+' · '+fmt(cost)+' 🥕</button>':'¡Transformación legendaria completa!');
  }
  function panel(p,i){
    if(page==='skins')return '';
    if(i===1&&page==='mods')return '<section class="pc-market"><p>Las salas online usan el perfil Jugador 1. Selecciónalo para comprar modificadores.</p></section>';
    const section=PCShop.sections.get(page),e=p.extras||PCShop.empty(),name=ranks.names[i];
    if(page==='levels'&&!p.owned.includes(Number(focus)))focus=String(p.equipped||p.owned[0]||0);
    if(!focus)focus=section.list.find(i=>e.on[i.group]===i.id)?.id||section.list[0]?.id||'';
    const item=PCShop.items.get(focus),look=PCShop.unpack(PCShop.pack(p,true));
    if(item&&page!=='mods'&&(page!=='home'||trying))look[item.group]=item.id;
    if(page==='pets')look.stage=e.owned[focus]||1;
    if(page==='levels'&&p.owned.length)look.level=Math.min(5,(e.levels[focus]||1)+1);
    stage={look,img:hero(page==='levels'?Number(focus):p.equipped)};
    const example=PCProfile.name(esc(name||'Jugador '+(i+1)),look,true);
    const home=page==='home';
    const caption=home?(trying?'Prueba · '+item.name:'Tu madriguera'):page==='mods'?item.name:(e.on[item?.group]===focus?'En uso · ':'Prueba · ')+(item?.name||'');
    const canvas='<canvas id="pc-stage" width="192" height="80" aria-label="Vista previa"></canvas>';
    const info=page==='tree'?PCTree.panel(p,name):page==='levels'?levels(p,e):
      '<strong>'+caption+'</strong><div>'+example+'</div>'+
      (home?(look.room?'<button data-room>Otra habitación</button>':'')+(trying?'<button data-room-reset>Ver mi casa</button>':name?'<button data-publish>Publicar tarjeta y casa</button><button data-publish="hide">Retirar publicación</button>':'Entra en tu cuenta para publicar.'):'');
    return '<section class="pc-market"><div class="pc-display">'+canvas+'<div>'+info+'</div></div>'+
      '<p class="small">'+section.tip+'</p><div class="pc-goods">'+section.list.map(item=>goods(item,e,p.balance)).join('')+'</div></section>';
  }
  function paint(time,force=false){
    if(!force&&(still()||time-last<.05))return;
    last=time;
    const t=still()?0:time;
    if(visit&&!visit.el.open)visit=null;
    if(visit?.el.open)PCHome.draw(visit.el.querySelector('canvas').getContext('2d'),visit.look,t,visit.img,visit.room);
    if(!stage||page==='skins'||ov.hidden)return;
    const canvas=ov.querySelector('#pc-stage');
    if(!canvas)return;
    const g=canvas.getContext('2d'),{look:l,img}=stage;
    g.imageSmoothingEnabled=false;
    if(page==='home')return PCHome.draw(g,l,t,img,room&&l.room);
    if(page==='tree')return PCTree.draw(g,t);
    PCShop.rect(g,0,0,192,80,'#142241');
    for(let i=0;i<42;i++)PCShop.star(g,13*i%192,i*i%62,'#799bba',i%11?0:1);
    PCShop.rect(g,0,64,192,16,'#184649');PCShop.rect(g,0,64,192,3,'#6ccc84');
    const mod=page==='mods'?PCMods.active(focus,t*4):'';
    const scale=PCMods.size(mod)*1.5;
    g.save();
    if(mod==='flip'){g.translate(0,80);g.scale(1,-1)}
    if(mod==='rain')for(let j=0;j<5;j++)PCShop.star(g,20+35*j,(t*35+j*33)%80,'#ff7c42',4);
    g.translate(96+(mod==='speed'?45*Math.sin(t*7):0),64-(mod==='float'?35*Math.abs(Math.sin(t)):0));g.scale(scale,scale);
    PCRelics.paint(g,l,t,0);PCEffects.paint(g,l,t,{st:focus==='jump'?2:1,f:1,mode:focus==='bubble'?2:0});
    PCPets.draw(g,l,t,-23,-9);
    if(page==='emotes'){PCEmotes.paint(g,focus,t);if(!still())PCEmotes.transform(g,focus,t%1.6)}
    if(focus==='death'||focus==='victory')for(let j=0;j<14;j++)PCShop.star(g,Math.sin(j*3)*20,-(t*22+j*11)%34,focus==='death'?'#ca86ff':'#ffe987');
    if(focus==='diamond')PCShop.star(g,23,-12,'#66ffff',4);
    if(focus==='throne'){
      PCShop.rect(g,-11,-24,22,25,'#ffc450');
      PCShop.rect(g,-9,-22,18,20,'#a93468');
    }
    g.drawImage(l.pure||focus==='statue'?PCRelics.gild(img):img,-img.width/2,-img.height);
    PCLevelsShop.draw(g,l.level,t);g.restore();
  }
  function redraw(){
    const y=ov.scrollTop;
    refresh();ov.scrollTop=y;
  }
  async function openHome(name){
    try{
      const data=await PCTree.api('home?name='+encodeURIComponent(name));
      const el=document.createElement('dialog'),look=PCShop.unpack(data.look);
      el.className='pc-visit';
      el.innerHTML=PCProfile.name(esc(data.name),look,true)+'<canvas width="192" height="80"></canvas>'+
        (look.room?'<button>Otra habitación</button>':'')+'<form method="dialog"><button>Cerrar</button></form>';
      document.body.append(el);
      visit={el,look,img:hero(data.skin),room:0};
      if(look.room)el.querySelector('button').onclick=()=>{visit.room^=1;paint(0,true)};
      el.onclose=()=>{el.remove();visit=null};el.showModal();paint(0,true);
    }catch(error){toast(error.message)}
  }
  ov.addEventListener('change',e=>{
    if(e.target.id==='pc-level'){focus=e.target.value;redraw()}
  });
  ov.addEventListener('click',async e=>{
    const button=e.target.closest('button');
    if(!button||busy)return;
    const d=button.dataset,i=slot(),name=ranks.names[i];
    if(d.visit)return openHome(d.visit);
    if(d.section){
      page=d.section;trying=false;focus='';room=0;redraw();ov.scrollTop=0;
      if(matchMedia('(max-width:580px), (max-height:490px)').matches){
        const nav=ov.querySelector('.pc-tabs');
        ov.scrollTop=Math.max(0,nav.getBoundingClientRect().top-ov.getBoundingClientRect().top-6);
      }
      if(page==='tree')PCTree.sync().catch(()=>toast('Árbol sin conexión.'));
      return;
    }
    if(d.preview){
      trying=true;focus=d.preview;
      if(focus==='chime')sound();
      redraw();ov.querySelector('#pc-stage')?.scrollIntoView({block:'nearest'});return;
    }
    if(d.roomReset!==undefined){trying=false;redraw();return}
    if(d.room!==undefined){room^=1;paint(0,true);return}
    if(!d.op&&d.give===undefined&&d.publish===undefined)return;
    if(d.give&&Number(d.give)&&!confirm('¿Donar '+d.give+' zanahorias al Gran árbol?'))return;
    busy=true;button.disabled=true;
    try{
      if(d.publish!==undefined){
        const p=PCArcade.read()[i];
        const hide=d.publish==='hide';
        await PCTree.api('home',{name,slot:i,hide,skin:p.equipped,look:PCShop.pack(p,true)});
        toast(hide?'Publicación retirada.':'¡Tarjeta y madriguera publicadas!');
      }else if(d.give!==undefined){
        await PCTree.give(i,name,Number(d.give));toast('¡Gracias por hacer crecer el árbol!');
      }else{
        const ok=await PCShop.transact(i,d.op,d.item);
        if(!ok)toast('Revisa el saldo y la colección.');
        else if(i===slot())focus=d.item;
      }
    }catch(err){toast(err.message)}
    finally{trying=false;busy=false;if(ov.querySelector('.pc-tabs'))redraw()}
  });
  setInterval(()=>{
    if(!document.hidden&&ov.querySelector('#tree-bar'))PCTree.sync().catch(()=>{});
  },12000);
  return {tabs,panel,paint,get busy(){return busy},get skins(){return page==='skins'},
    clearPreview(){focus='';trying=false;room=0},
    reset(){page='skins';stage=null;focus='';room=0}};
}
