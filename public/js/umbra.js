/* Umbra · Corazón del Vacío. The sprite is anchored at the feet.
   Its accretion disc sits in place of the tail, below the line of sight. */
const PCUmbra=(()=>{
  const {sin,cos,round,PI}=Math,turn=2*PI;
  const pal={
    k:'#09061c',n:'#14102e',b:'#251953',p:'#432386',v:'#8240ed',l:'#bf8bff',
    m:'#ff67da',i:'#817bce',s:'#c4d2ff',w:'#f7ffff',c:'#6dffff',t:'#29bfea'
  };
  function dot(g,x,y,color,w=1,h=1){
    g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
  }
  function star(g,x,y,c,r=1){
    dot(g,x-r,y,c,r*2+1);dot(g,x,y-r,c,1,r*2+1);dot(g,x,y,pal.w);
  }
  function layer(width,height,paint){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;paint(c.getContext('2d'));return c;
  }
  function sprite(frame){
    const rows=[
      '........ll...........cc',
      '.......lvvl.........ctt',
      '.......vkppl.......ctpk',
      '......lkbmvk......skkvk',
      '......vknlmpk....lknvvk',
      '......ikbpvvk....ikvmvk',
      '......kknbvvk....kpllvk',
      '.......knbpmvk..lkmlppk',
      '.......ksibplk..kivppkk',
      '.......kkssttk..kccsikk',
      '........kppvvllllvvpbkk',
      '.......kpvlppbbbbppppvkk',
      '......kvvpbbnnncnnnnbpvlk',
      '.....kppbbnnnncwcinnnnbpkk',
      '....lkbbnnnnnnntnnnnnnnbbkk',
      '....vkbnnnnnnnnnnnnkkkkkkbkk',
      '....ikbnnnnnnbnnnkkbttbkkknk',
      '....kkbnnbpbnknnkkttcwckkknkk',
      '....kknnbvlbnkknkkcwwwckkkkkc',
      '....kvpnbpbnkkknkktccctkkkktk',
      '...klvvvppbnnnnnnkkttbkkkknk',
      '..kmlllvvvvppbbbnnnnnnnnbpk',
      '..kvvvppplllllvvvpppppvvvk',
      '...kkppbpppvvvlllssllllkk',
      '....kpnbpplkbnkklctkkbnk',
      '...kpkbppvknnbnkwccwkibk',
      '..kvkppvvkknnnnklctkbskk',
      '.klppvllkppibbnnklksibnk',
      'klvllkkknnpssissssibnnkk',
      ...[
        ['.kkk..kbnnbbkkkkkkbnnnk','......kpnnnnk....kpnnnnk','.....kbbnnnnk...kbbnnnnk','.....kivvvvkk...kicccctk','......kkkkk......kkkkkk'],
        ['.....kbnnbkk.....kkbnnnk','....kpnnbk.........kbnnnk','...knnnkk...........kbnnik','...klvvk.............kcttk','....kkk...............kkk'],
        ['....kbnnnkk.....kkbnnnnk','..kbnnnbk........kicccck','.kivvvkk..........kkkkk','..kkkk','']
      ][frame]
    ];
    return layer(32,34,g=>rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(pal[ch])dot(g,x,y,pal[ch]);
    })));
  }
  function vortex(){
    return layer(13,11,g=>{
      const glow=g.createRadialGradient(6,5,2,6,5,5);
      glow.addColorStop(0,'#7c31ffd0');glow.addColorStop(1,'#6225f500');
      dot(g,0,0,glow,13,11);
      for(let y=-5;y<=5;y++)for(let x=-6;x<=6;x++){
        const d=Math.hypot(x,y),ring=Math.hypot(x,(y+x*.34)*3.6);
        if(d<=3.6)dot(g,6+x,5+y,d<2.4?'#040312':d<3?pal.w:x<0?pal.m:pal.v);
        if(ring<6.6&&ring>3.5&&(d>3||y+x*.34>=0))
          dot(g,6+x,5+y,ring<4.8?pal.w:x>0?pal.c:pal.m);
      }
    });
  }
  let frames,hole,sky;
  function draw(g,b,seconds,still){
    frames??=[0,1,2].map(sprite);hole??=vortex();
    const phase=still?0:seconds*turn/4,air=b.st===2;
    const frame=b.mode?0:air?2:b.st===1?Math.floor(b.an*12)%2:0;
    g.save();g.imageSmoothingEnabled=false;
    // Match the classic 16 × 17 sprite, including the tail and its orbit.
    g.translate(round(b.x*2)/2,round(b.y*2)/2+(b.mode===2?0:1));
    g.scale(b.f<0?-.5:.5,b.mode===1?-.5:.5);
    g.drawImage(frames[frame],-13,-34);
    if(!b.mode){
      const x=-10,y=round(-10+sin(phase*3)-(air?3:0));
      for(let i=0;i<9;i++){
        const progress=(i/9+phase/turn*3)%1;
        const a=i*2.4+progress*5,r=8-5*progress;
        const dx=x+cos(a)*r,dy=y+sin(a)*r;
        if(dx>=-15&&dx<-5&&dy<=-2)star(g,dx,dy,i%2?pal.l:pal.c,i%3===0?1:0);
      }
      g.drawImage(hole,x-6,y-5);
      const a=phase*4;
      star(g,x+cos(a)*5,y+sin(a)*1.5-cos(a)*2,pal.l);
      if(sin(phase*2)>.72)star(g,8,-16,pal.c,2);
      if(air)star(g,4,-9,pal.c,2);
    }
    g.restore();
  }
  function backdrop(){
    return layer(208,128,g=>{
      const light=g.createRadialGradient(105,65,10,105,66,103);
      light.addColorStop(0,'#7041ac');light.addColorStop(.52,'#271859');light.addColorStop(1,'#090822');
      dot(g,0,0,light,208,128);
      for(let i=0;i<112;i++)star(g,(i*79+14)%208,(i*i*11+7)%96,i%2?pal.l:pal.c,i%10?0:1);
      for(const d of [-1,1]){
        for(let j=0;j<3;j++){
          const x=104+d*(66+14*j),y=[67,43,56][j];
          for(let k=0;k<12;k++){
            const start=y+Math.abs(k-6)*3;
            dot(g,x+k-6,start,'#100d32',1,110-start);
            dot(g,x+k-6,start,k<6?pal.v:pal.l,1,2);
          }
        }
      }
      for(let x=0;x<208;x+=2)dot(g,x,85+8*sin(x*.13)+3*cos(x*.3),'#151135',2,46);
      dot(g,0,104,'#0b0925',208,24);
      for(let j=0;j<3;j++)for(let i=0;i<240;i++){
        const a=turn*i/240;
        dot(g,104+(49-j*8)*cos(a),107+(10-j*2)*sin(a),j===1?'#493097':pal.v);
      }
      for(const x of [51,104,157])star(g,x,x===104?117:107,pal.c,3);
    });
  }
  function preview(canvas,time,still){
    const g=canvas.getContext('2d');
    g.drawImage(sky??=backdrop(),0,0);
    g.save();g.scale(5,5);
    draw(g,{x:21,y:20,f:1,st:0},time,still);g.restore();
  }
  return {draw,preview};
})();
