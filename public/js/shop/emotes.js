const PCEmotes=(()=>{
  const goods={
    laugh:['Risa',150],cry:['Llanto',150],dance:['Baile',500],love:['Corazón',250],bow:['Reverencia',350],
    flag:['Bandera blanca',200],nap:['Siesta',400],bigcar:['Zanahoria gigante',800],statue:['Estatua de oro',1000]
  };
  const keys=Object.keys(goods);
  function paint(g,id,t){
    const {rect,star,pixels}=PCShop;
    const wave=Math.sin(t*8);
    g.save();g.translate(0,Math.round(-31+wave));
    rect(g,-9,-7,18,14,'#291d37');rect(g,-8,-8,16,16,'#291d37');
    rect(g,-8,-6,16,12,'#fff6d8');rect(g,-7,-7,14,14,'#fff6d8');
    rect(g,-1,7,3,2,'#291d37');
    const ink='#342244';
    if(id==='love')pixels(g,-5,-4,['.rrr...rrr.','rrrrr.rrrrr','rwrrrrrrrrr','rrrrrrrrrrr','.rrrrrrrrr.','..rrrrrrr..','...rrrrr...','....rrr....','.....r.....'],{r:'#fa4763',w:'#fff'});
    else if(id==='bigcar')pixels(g,-5,-6,['......g.g.g','......gggg.','....ooooog.','...oyoooo.g','..oyooooo..','..oooooo...','.oooooo....','.ooooo.....','oooo.......','oo.........'],{g:'#219944',o:'#ed7311',y:'#ffca54'});
    else if(id==='flag'){rect(g,-4,-5,1,11,ink);rect(g,-3,-5,8,7,'#9594a4');rect(g,-3,-4,7,5,'white')}
    else if(id==='statue')pixels(g,-4,-6,['..g..g..','..g..g..','..g..g..','.gggggg.','.ggggkg.','gggggggg','ggggggg.','gggggg..','.g..g...','kkkkkkkk'],{g:'#e6a10a',k:ink});
    else{
      const text={laugh:'XD',cry:';(',dance:'♫',bow:'⌣',nap:'zz'}[id];
      g.textAlign='center';g.fillStyle=ink;g.font='bold 10px sans-serif';g.fillText(text,0,3);
      if(id==='cry')rect(g,-4,1+wave*2,2,4,'#47b9ff');
    }
    star(g,7,5,'#ffb826');g.restore();
  }
  function transform(g,id,t){
    if(id==='dance')g.rotate(Math.sin(12*t)*.35);
    if(id==='bow')g.rotate(.65*Math.sin(t*2));
    if(id==='nap')g.scale(1,.65);
    if(id==='laugh')g.translate(0,-Math.abs(Math.sin(t*13))*3);
  }
  return PCShop.add('emotes','Emotes',goods,{keys,paint,transform,tip:'Pulsa una tecla del 1 al 9 o abre la carita en Arcade. Tus compañeros verán el gesto.'});
})();
