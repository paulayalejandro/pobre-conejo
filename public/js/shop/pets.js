const PCPets=(()=>{
  const patterns={
    chick:['...gg....','..gyyyg..','.gywwwyg.','.gywkkyg.','.gywyyoog','gyyyyyyg.','.gggggg..','..o..o...'],
    ghost:['..gggg...','.gwwwwg..','gwwwwwwg.','gwwkwkwg.','gwmwwwmg.','gwwwwwwg.','gyyyyyyg.','g.g..g.g.'],
    fox:['g.....g..','gyg..gyg.','gyyggyyg.','.gyyyyg..','gywkykwg.','gwwwwwwg.','.gwwkwg..','..gggg...'],
    fire:['.g...g...','gyg.gyg..','gyyyyygg.','.goyyyygg','gyywkkyyg','gyyyyygg.','.gwwwyg..','..g..g...'],
    jelly:['...ggg...','..gywyg..','.gywwyyg.','gyyyyyyyg','gyykykyyg','.ggggggg.','..y.g.y..','.g..g..g.'],
    bird:['....g....','g..gyg..g','yg.gwkg.y','gygywoyyg','.gyywygg.','..gyyyg..','...gyg...','..y..y...'],
    cosmos:['.g..g...g','gyggyg.gy','gyyyyggyg','.gywwyyg.','gyykkkyyg','gyoyyyoyg','.gwwwwgg.','..gggg...']
  };
  const colors=['#ffdb55','#c0abff','#b3e8ff','#ff6343','#49ecde','#ff9827','#ac82ff'];
  function draw(g,l,t,x=0,y=0){
    if(!l.pet)return;
    const c=colors[Object.keys(patterns).indexOf(l.pet)];
    g.save();g.translate(Math.round(x),Math.round(y+Math.sin(4*t)*1.8));
    if(l.stage>=2||['fire','cosmos','bird'].includes(l.pet)){
      for(const d of [-1,1]){
        for(let i=0;i<3;i++)PCShop.rect(g,d*(5+i)-1,Math.sin(t*7)*2-i,3,4-i,i===1?'#fff':c);
      }
    }
    PCShop.pixels(g,-4,-4,patterns[l.pet],{g:'#241939',k:'#122335',y:c,w:'#fff9e3',o:'#ff812e',m:'#ff8cad'});
    if(l.stage>=2&&['fire','cosmos','bird'].includes(l.pet))for(const d of [-1,1])PCShop.star(g,7*d,Math.sin(t*7)*2-2,'#ffec92');
    if(l.stage>=3)PCShop.pixels(g,-2,-7,['h.h.h','hhhhh','ggggg'],{h:'#fff8b6',g:'#ffc12a'});
    if(l.stage>=4)for(let i=0;i<4;i++)PCShop.star(g,10*Math.cos(t*2+i*1.57),8*Math.sin(t*2+i*1.57),c);
    g.restore();
  }
  return PCShop.add('pets','Mascotas',{
    chick:['Pollito',500,'pet'],ghost:['Fantasmita',800,'pet'],fox:['Zorro de nieve',1200,'pet'],
    fire:['Dragón de fuego',2000,'pet'],jelly:['Medusa del Abismo',2500,'pet'],
    bird:['Fénix celestial',5000,'pet'],cosmos:['Dragón cósmico',10000,'pet']
  },{draw,price:n=>[0,500,1200,2500][n],tip:'Te sigue por Arcade. Mejora tres veces para darle alas, corona y estrellas.'});
})();
