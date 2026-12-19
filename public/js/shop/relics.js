const PCRelics=(()=>{
  function paint(g,l,t,age){
    const {star,rect}=PCShop;
    if(l.portal&&age<1.6)for(let i=0;i<36;i++){
      const a=i*.1745+t*4;
      star(g,13*Math.cos(a),-9+13*Math.sin(a),i%2?'#8754ef':'#55f9ff',i%3);
    }
    if(l.wings==='seraph')for(const d of [-1,1])for(let n=0;n<3;n++)for(let j=0;j<7;j++){
      const x=d*(6+j*2),y=-8-j*(1.9-n)+Math.sin(t*5)*2;
      rect(g,x-1,y,3,4,'#f1ae4a');rect(g,x-1,y,3,2,n===1?'#fff':'#ffed96');
    }
    if(l.universe)for(let i=0;i<30;i++){
      const a=i*.32+t*2,r=2+i*.23;
      star(g,-15+Math.cos(a)*r,-17+Math.sin(a)*r*.58,i%3?'#9885ff':'#ffb6fa',i%7===0?1:0);
    }
  }
  const gold=new WeakMap();
  function gild(img){
    if(!gold.has(img)){
      const c=document.createElement('canvas');
      c.width=img.width;c.height=img.height;
      const g=c.getContext('2d');g.drawImage(img,0,0);
      const data=g.getImageData(0,0,c.width,c.height),p=data.data;
      for(let i=0;i<p.length;i+=4){
        if(p[i]+p[i+1]+p[i+2]<160)continue;
        const bright=p[i]>239&&p[i+1]>220;
        p[i]=bright?255:213;p[i+1]=bright?206:122;p[i+2]=bright?47:15;
        if(bright&&((i/4)%c.width+Math.floor(i/4/c.width))%9<2){p[i+1]=249;p[i+2]=182}
      }
      g.putImageData(data,0,0);gold.set(img,c);
    }
    return gold.get(img);
  }
  return PCShop.add('relics','Reliquias',{
    diamond:['Zanahoria de diamante',10000,undefined,'Cristales en los mundos de Arcade'],portal:['Portal dimensional',15000,undefined,'Al aparecer en partida'],
    seraph:['Alas de serafín',20000,'wings','Seis alas de luz'],throne:['Trono celestial',30000,undefined,'En la sala y en casa'],
    universe:['Universo de bolsillo',50000],pure:['Conejo de oro puro',100000,undefined,'Reflejos y estatua en tu madriguera']
  },{paint,gild,tip:'Reliquias cosméticas. Aureón conserva su aspecto exclusivo.'});
})();
