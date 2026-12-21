/* Translate equipped items to bounded presence and draw only active layers. */
const PCOutfit=(()=>{
  const menu=document.createElement('details');
  menu.className='pc-emotes';menu.hidden=true;
  document.querySelector('.scr').append(menu);
  let current;
  function gesture(id){
    if(menu.hidden||!current?.gestures.includes(id))return;
    current.emote=id;current.at=current.clock;
    menu.open=false;
  }
  menu.addEventListener('click',e=>gesture(e.target.dataset.gesture));
  addEventListener('keydown',e=>{
    if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)gesture(PCEmotes.keys[Number(e.key)-1]);
  });
  function select(b){
    current=b;
    menu.open=false;
    menu.innerHTML='<summary aria-label="Emotes">☺</summary>'+b.gestures.map(id=>
      '<button data-gesture="'+id+'">'+(PCEmotes.keys.indexOf(id)+1)+' · '+PCShop.items.get(id).name+'</button>').join('');
  }
  function visible(play,time){
    if(current)current.clock=time;
    const hidden=!play||!current?.gestures.length;
    if(menu.hidden!==hidden)menu.hidden=hidden;
  }
  function load(b,p,first){
    b.outfit=PCShop.pack(p);
    b.look=b.outfit?PCShop.unpack(b.outfit):null;
    b.gestures=PCEmotes.keys.filter(k=>p.extras?.owned[k]);
    if(first)select(b);
  }
  function pack(b,t){
    return b.emote&&b.at<=t&&t-b.at<1.6?[b.outfit,b.emote,b.at]:[b.outfit];
  }
  function read(b,data,t){
    const wire=typeof data?.[0]==='string'&&data[0].length<=400?data[0]:'';
    if(b.outfit!==wire){b.outfit=wire;b.look=wire?PCShop.unpack(wire):null}
    if(PCEmotes.keys.includes(data?.[1])&&Number.isFinite(data[2])&&Math.abs(t-data[2])<2){
      b.emote=data[1];b.at=data[2];
    }else b.emote=null;
  }
  function draw(g,b,age,still,divine,size,base,x=b.x,y=b.y){
    const l=b.look,t=still?0:age,dt=age-b.at;
    const emote=dt>=0&&dt<1.6?b.emote:null;
    g.save();
    g.translate(x,y);g.scale(size,size);
    if(l&&!b.mode){
      if(!divine){
        PCRelics.paint(g,l,t,age);
        PCEffects.paint(g,l,t,b);
      }
      PCPets.draw(g,l,t,-b.f*(divine==='eclipse'?32:divine==='umbra'?24:17),-7);
    }
    g.save();
    if(emote&&!still)PCEmotes.transform(g,emote,dt);
    g.translate(-x,-y);base();g.restore();
    if(l&&!divine){
      if(!b.mode)PCLevelsShop.draw(g,l.level,t);
      if(b.mode===2)PCEffects.paint(g,{bubble:l.bubble},t,b);
      if(l.pure&&!b.mode)PCShop.star(g,Math.sin(t*4)*6,-8,'#ffffc8',2);
    }
    if(emote){
      g.translate(13,Math.max(divine==='eclipse'?-6:0,40-b.y));
      PCEmotes.paint(g,emote,still?0:dt);
    }
    g.restore();
  }
  function throne(b,img){
    if(!b.look?.throne)return '';
    const c=document.createElement('canvas');c.width=32;c.height=32;
    const g=c.getContext('2d'),r=PCShop.rect;
    r(g,5,2,22,28,'#ffb73e');r(g,7,5,18,21,'#ab2959');
    for(let i=0;i<3;i++)PCShop.star(g,6+i*10,3,'#fff78d',2);
    g.drawImage(img,8,8,16,17);r(g,2,24,28,4,'#ffde65');
    return '<img width="44" height="44" alt="Trono" src="'+c.toDataURL()+'">';
  }
  return {load,visible,read,pack,draw,throne};
})();
