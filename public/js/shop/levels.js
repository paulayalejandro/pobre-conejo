const PCLevelsShop=(()=>{
  const costs=[0,300,700,1500,3000];
  const names=['','Original','Bordado de oro','Polvo de estrellas','Halo solar','Soberano astral'];
  function upgrade(p,id){
    if(!p.owned.includes(id))return false;
    const levels=p.extras.levels,n=levels[id]||1;
    if(!costs[n]||p.balance<costs[n])return false;
    p.balance-=costs[n];levels[id]=n+1;return true;
  }
  function draw(g,n,t){
    if(n<2)return;
    const {star,pixels,rect}=PCShop;
    for(let i=-4;i<=2;i++)rect(g,i,-4+Math.floor(i/3),1,1,i%2?'#ffb939':'#fff6b8');
    if(n>=3)for(let i=0;i<7;i++)star(g,Math.sin(i*9+t)*9,-(i*5+t*9)%20,'#ffc844',i%2);
    if(n>=4)for(let i=0;i<20;i++)rect(g,10*Math.cos(i*.314+t),-11+10*Math.sin(i*.314+t),1,1,'#ffec82');
    if(n>=5){
      pixels(g,-5,-22,['g....h....g','hg..ghg..gh','ghgghchgghg','ggghhhhhggg'],{g:'#ec932e',h:'#fff4a8',c:'#79fffe'});
      for(let d of [-1,1])for(let j=0;j<4;j++)rect(g,d*(8+2*j),-9-j*2+Math.cos(t*6)*2,2,7-j,j%2?'#f39f32':'#fff1a1');
    }
  }
  return PCShop.add('levels','Evoluciones',{},{costs,names,draw,upgrade,tip:'Cada skin conserva su propio nivel. Los adornos se suman al equiparla.'});
})();
