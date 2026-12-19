/* Community rewards use fixed world indices even on clients still waiting for the tree. */
const PCGrove=(()=>{
  const base=PCWorlds.list[0],cache=new Map();
  const floor=base.pl[0];
  const worlds=[
    {...base,id:'estelar',harvest:true,goal:250000,group:4,name:'Cosecha de estrellas',tag:'30 segundos',
      desc:'Atrapa las estrellas antes de que caigan. Cada estrella vale una zanahoria.',pl:[floor,{x:63,y:117,w:59},{x:190,y:117,w:59}]},
    {...base,id:'copa',goal:500000,name:'Copa del árbol',tag:'Viento de altura',
      desc:'El viento cambia de dirección. Esquiva meteoritos y mazas entre las ramas.',
      phys:{...base.phys,g:920},faller:9,fallRate:.83,sched:[[4,3],[9,4],[17,2],[28,3]],
      pl:[floor,{x:39,y:114,w:70},{x:211,y:114,w:70},{x:120,y:81,w:80},{x:69,y:45,w:46},{x:205,y:45,w:46}]}
  ];
  function scene(w){
    if(cache.has(w))return cache.get(w);
    const {rect,star}=PCShop;
    const sc={bk:document.createElement('canvas'),fg:document.createElement('canvas')};
    for(const c of Object.values(sc)){c.width=320;c.height=180}
    const g=sc.bk.getContext('2d'),f=sc.fg.getContext('2d');
    for(let i=0;i<18;i++)rect(g,0,i*10,320,10,'hsl('+(w.harvest?252:197)+' 50% '+(16+i*1.6)+'%)');
    for(let i=0;i<130;i++)star(g,i*73%320,i*i%146,'#ffe398',i%9?0:1);
    for(const x of [0,267]){
      rect(g,x,0,53,180,'#331f3a');
      for(let j=0;j<5;j++)rect(g,x+j*9,0,5,170,'#4e2e46');
    }
    for(let i=0;i<32;i++)rect(g,i*10-5,0,17,14+Math.sin(i)*6,w.harvest?'#762b60':'#186457');
    for(const p of w.pl){
      rect(f,p.x,p.y,p.w,p.g?28:8,'#412643');rect(f,p.x,p.y,p.w,4,'#38a266');rect(f,p.x,p.y,p.w,2,'#aff272');
      for(let i=4;i<p.w;i+=11)rect(f,p.x+i,p.y+4,3,5+i%6,'#267256');
    }
    cache.set(w,sc);return sc;
  }
  const wind=t=>Math.sin(t*1.4)*52;
  function paint(g,w,t){
    if(w.harvest){
      g.fillStyle='#ffeca1';g.font='bold 10px monospace';g.fillText(Math.ceil(Math.max(0,30-t))+' s',149,27);
    }else for(let i=0;i<19;i++)
      PCShop.rect(g,(i*151+42-37*Math.cos(t*1.4))%320,24+i*71%118,4,1,'#beffc5');
  }
  return {worlds,scene,wind,paint};
})();
