const PCEffects=(()=>{
  function paint(g,l,t,b){
    const {rect,star}=PCShop;
    if(l.trail&&b.st===1)for(let i=1;i<=8;i++){
      g.globalAlpha=1-i/10;
      star(g,-b.f*(5+3*i),-5+Math.sin(i+t*12)*2,i%2?'#ff8bdf':'#8defff');
    }
    g.globalAlpha=1;
    if(l.jump&&b.st===2)for(let i=-2;i<=2;i++)star(g,i*3,(t*18+i*i)%8,'#fff5b0');
    if(l.aura)for(let i=0;i<12;i++){
      const a=i*Math.PI/6+t*2;
      star(g,Math.cos(a)*11,-8+Math.sin(a)*11,i%2?'#70fff5':'#e69bff',i%3?0:1);
    }
    if(l.wings==='wings')for(const d of [-1,1])for(let i=0;i<5;i++){
      const x=d*(7+i*2),y=-10-i*(b.st===2?2:1)-Math.sin(t*5)*i*.5;
      rect(g,x-1,y,3,9-i,'#5954ad');rect(g,x-1,y,3,7-i,'#98eaff');rect(g,x-1,y,3,2,'#fff');
    }
    if(l.bubble&&b.mode===2)for(let i=0;i<9;i++)star(g,13*Math.cos(t+i*.698),-6+13*Math.sin(t+i*.698),'#fb86bd');
  }
  function chime(tone){[523,784,1047].forEach((f,i)=>tone('sine',f,f,.13,.06,i*.055))}
  return PCShop.add('fx','Efectos',{
    trail:['Estela de cometa',300,undefined,'Deja estrellas al correr'],jump:['Salto de chispa',200],
    death:['Estallido de amatista',400,undefined,'Destellos al caer'],aura:['Aura boreal',800],
    wings:['Alas de cristal',1500],tint:['Nombre de coral',500,'color'],mint:['Nombre de menta',500,'color'],
    victory:['Victoria de confeti',600],bubble:['Burbuja de perlas',350],chime:['Campanas al saltar',250]
  },{paint,chime,tip:'Combina efectos con tu skin. Los sonidos respetan el botón Efectos.'});
})();
