const PCHome=(()=>{
  function draw(g,l,t,hero,room=0){
    const {rect,star,pixels}=PCShop;
    const block=(x,y,w,h,c)=>rect(g,x,y,w,h,c);
    const ink='#241932',wood='#754037';
    const palette=l.view==='snow'?['#5984ae','#b8ecfc']:l.view==='forest'?['#2c7266','#8ac278']:['#442c71','#ca7bb1'];
    block(0,0,192,80,ink);
    for(let i=0;i<9;i++)block(2,2+8*i,188,7,room?'#673959':'#553341');
    block(7,4,178,55,wood);block(9,5,174,52,room?'#432953':'#38243d');
    for(let x=14;x<185;x+=15)block(x,6,2,50,'#ffffff0d');
    for(let i=0;i<5;i++)block(0,58+i*5,192,4,i%2?'#955743':'#b06746');
    block(59,64,76,11,'#561c54');block(62,65,70,8,room?'#158999':'#b44258');
    block(66,66,62,1,'#ffcb7a');block(66,71,62,1,'#ffcb7a');
    block(67,7,58,35,wood);block(69,9,54,30,palette[0]);
    for(let j=0;j<17;j++)star(g,71+j*23%50,11+j*j%24,'#ffeaba',j%6?0:1);
    if(l.view==='space'){block(100,16,10,10,'#ffc252');block(96,21,18,2,'#fff8c4')}
    else for(let j=0;j<52;j+=2){
      const h=7+Math.sin(j*.24)*4;
      block(70+j,39-h,2,h,palette[1]);
    }
    block(95,8,2,31,wood);block(68,23,56,2,wood);
    if(room){
      block(10,11,45,38,'#1d334a');
      for(let j=0;j<3;j++){
        block(12,21+j*12,41,2,wood);
        for(let i=0;i<8;i++)block(13+i*5,13+j*12,4,8,['#fc9486','#87c9b0','#896fab','#ebb958'][(i+j)%4]);
      }
      block(134,49,45,14,'#713c52');block(135,45,43,13,'#5062b3');
      block(161,42,15,7,'#fff6b8');block(133,50,45,3,'#ecb3da');
    }
    if(l.lamp)for(const x of [51,140]){block(x,4,1,14,'#b97848');block(x-3,17,7,9,'#fead53');block(x-2,18,5,6,'#ffe8ad')}
    if(l.tank&&!room){
      block(10,30,35,29,wood);block(12,31,31,22,'#1579a7');block(12,32,31,1,'#5ee7df');
      for(let i=0;i<3;i++){const x=24+9*Math.sin(t*1.6+i*3);block(x,36+i*5,6,3,i===1?'#ff84ae':'#ffa544');block(x-2,35+i*5,2,4,'#fff1c8')}
    }
    if(l.fireplace&&!room){
      block(149,26,32,34,'#bd8065');block(146,25,38,4,'#e1ac80');block(154,35,22,23,ink);
      for(let i=0;i<7;i++){const h=10+6*Math.sin(t*5+i);block(155+i*3,57-h,3,h,'#fa6631');block(155+i*3,57-h/2,3,h/2,'#ffe052')}
    }
    if(l.trophy)for(let i=0;i<3;i++)pixels(g,147+i*11,12,['hhhhh','.gsg.','.ggg.','..g..','.ggg.'],{g:'#fb3',h:'#ff9',s:'#fff'});
    if(l.sofa&&!room){block(45,48,30,13,'#c34b72');block(44,55,32,5,'#fa947a');block(50,49,9,6,'#ffe9a1')}
    if(l.garden||room)for(let i=0;i<7;i++)pixels(g,144+i*6,63,['g.g','.g.','ooo','.o.'],{g:'#9bea55',o:'#ff8d38'});
    if(l.throne){block(85,39,22,26,'#ffb532');block(87,41,18,22,'#b33353');block(83,57,26,6,'#ffce67')}
    if(l.pure&&!room)g.drawImage(PCRelics.gild(hero),19,11,14,16);
    if(hero){const w=Math.round(hero.width*19/24),h=Math.round(hero.height*20/24);g.drawImage(hero,97-Math.ceil(w/2),66-h,w,h)}
    PCPets.draw(g,l,t,112+Math.cos(t)*16,66);
  }
  return PCShop.add('home','Madriguera',{
    sofa:['Sofá de frambuesa',450],lamp:['Faroles de miel',300],tank:['Acuario vivo',1600],fireplace:['Chimenea',1200],
    garden:['Huerto',850],trophy:['Vitrina de trofeos',2300],forest:['Vista del Bosque',500,'view'],
    snow:['Vista de Nieve',650,'view'],space:['Ventana al espacio',1900,'view'],room:['Alcoba del huerto',3500]
  },{draw,tip:'Equipa los muebles y publica una instantánea para que te visiten desde la clasificación. Tu mascota también vive aquí.'});
})();
