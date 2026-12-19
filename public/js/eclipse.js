/* Aureón. Half-pixel artwork, painted once into small, reusable layers.
   There is deliberately no catalogue ID for this account entitlement. */
const PCEclipse = (() => {
  const {sin,cos,round,PI} = Math, tau=2*PI;
  const ink='#170f3e', gold='#ffbc42', light='#fff6be', ice='#7efaff';
  const colors={
    k:ink,w:'#fffefa',i:'#d4f4ff',b:'#90c3fc',v:'#8369d4',p:'#4d319e',d:'#271950',
    m:'#ff8aac',g:gold,h:light,a:'#d06a24',c:ice,t:'#1d9fea',s:'#3b4ade'
  };
  function layer(width,height,paint){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    const g=c.getContext('2d');
    g.translate(width/2,height/2);
    paint(g);
    return c;
  }
  function put(g,c,x=0,y=0){g.drawImage(c,round(x)-c.width/2,round(y)-c.height/2)}
  function pixel(g,x,y,color,w=1,h=1){g.fillStyle=color;g.fillRect(round(x),round(y),w,h)}
  function art(g,x,y,rows){
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(colors[ch])pixel(g,x+i,y+j,colors[ch]);
    }));
  }
  function star(g,x,y,r,color=light){
    pixel(g,x,y-r,color,1,2*r+1);pixel(g,x-r,y,color,2*r+1);
    if(r>2)pixel(g,x-1,y-1,color,3,3);
    pixel(g,x,y,'white');
  }
  function body(frame){
    return layer(40,76,g=>{
      art(g,-16,-34,[
        '..........kkkk.......kkkk',
        '.........khwwik.....khwwik',
        '........khgccwk....khgccwk',
        '........kwtcctik...kwtcctik',
        '........kwstctik...kwstctik',
        '........kiwtctik...kiwtctik',
        '.........kggghgk....kggghgk',
        '.........kiwctik....kiwctik',
        '.........kiwttik....kiwttik',
        '.........kiwttik....kiwttik',
        '.........kiwtwik....kiwtwik',
        '........kbiwwwiikkkkbiwwwik',
        '.......kiwwwwwwwwwwwwwwwwwkk',
        '......kiwwwgwwwwwwwwwwwwwwwwk',
        '.....kiwwwhhgwwwwwwwwwwwwwwwk',
        '.....kwiiigtgwwwwwwwwwwwkkkwwk',
        '....kiiiiwwgwwwwwwwwwwwkwwkkwk',
        '....kiiiiiwwwwwwwwwwwwwkkkkkwk',
        '....kbhggiiwwwwwwwwwwwwkktckwkk',
        '...kkghhgaiiwwwwwwwwwwwkccckwmmk',
        '...kpdgghhgiiwwwwwwwwmmwwwwwwmk',
        '..kgspddaghhggbiiiwwwwwwwwwwiik',
        '.kgtcspdddaaghhgggbbiiiiiiibbk',
        '.kgscvvppdddddgaahggggbbbgggk',
        'kghgpvvvppddggghgaktckggggakk',
        'khgdpvvwvpggahhgggkcwckddkgk',
        'kggpppppggapddagghktckgagkhk',
        '.kggggggadpvppddgagkgagkkggk',
        '..kaakkdppvvpvppddgagdkbiik',
        '.....kkgggggggggggggggkkkk'
      ]);
      art(g,-14,-5,[
        ['...kbbbiikkdvvvvvdkbbbiik','...kbiwwwikkgggggakbiwwwik','..kbiwwwwwk.kkkkkkbiwwwwwk','..kgggghggk......kgggghggk','...kkkkkkk........kkkkkkk'],
        ['...kiiiik..kdppppdkiiiik','..kiwwwk..kggggggakbiwwik','kiwwwwk....kkkkkk..kiwwwik','kghggk..............kghgggk','.kkkk................kkkkk'],
        ['..kiwwik..kdppppddkbiwwwik','kiwwwik..kgggggggakgggghgk','kggggk....kkkkkkkk.kkkkkk','kggkk','.kk']
      ][frame]);
    });
  }
  // Individually stepped vanes, with a bright leading edge and a split tip.
  function wing(lower){
    return layer(52,56,g=>{
      const fan=lower?[[28,3],[35,-4],[38,-12]]:[[36,-7],[40,-15],[41,-24],[40,-33],[38,-43]];
      const shades=lower?[ink,'#6740bf','#b787ff','#ffdbfa',light]:
        [ink,'#4457d7','#3faeff',ice,'#f1ffff'];
      for(const [dx,dy] of fan){
        for(let x=0;x<=dx;x++){
          const u=x/dx, y=round((dy+13)*u*u-13*u);
          const h=round((lower?4:5)*sin(PI*u)**.65);
          for(let v=-h-1;v<=h+1;v++){
            const color=Math.abs(v)>h?0:v===-h?4:v<-h*.3?3:v<=h*.6?2:1;
            pixel(g,x-24,20+y+v,shades[color]);
          }
        }
      }
      for(let x=0;x<23;x++){
        const y=20-round(.034*x*x);
        pixel(g,x-24,y-1,ink,1,5);
        pixel(g,x-24,y,gold,1,3);pixel(g,x-24,y,light);
      }
      star(g,-3,6,3);
    });
  }
  function create(){
    const crown=layer(28,16,g=>art(g,-13,-7,[
      '............kkk','...........kghgk','..kk.......khwhk.......kk',
      '.khgk...kk.kghgk.kk...kghk','.kghgk.khgkkghgkkghk.kghgk',
      '..kgggkghghghchghghgkgggk','..kaghghggghtcthggghghgak',
      '...kgagggaghctchgagggagk','...khhhhhhhghghghhhhhhhk',
      '...kagagagagagagagagagak','....kkkkkkkkkkkkkkkkkkk'
    ]));
    const halo=layer(116,116,g=>{
      const glow=g.createRadialGradient(0,0,14,0,0,57);
      for(const [k,c] of [[0,'#ffb068'],[.18,'#ffac3399'],[.34,'#ee6dff70'],[.73,'#6948fc30'],[1,'#513efa00']])glow.addColorStop(k,c);
      g.fillStyle=glow;g.fillRect(-58,-58,116,116);
      for(let x=-32;x<=32;x++)for(let y=-32;y<=32;y++){
        const r=Math.hypot(x,y);
        const c=r<16?ink:r<17?'#ff7b32':r<19?light:r<20?gold:
          Math.abs(r-23)<.55?'#ffe6a9':Math.abs(r-30)<.5?'#ffdc9766':null;
        if(c)pixel(g,x,y,c);
      }
      for(let i=0;i<60;i++){
        const a=tau*i/60;
        for(let r=25;r<(i%5?27:33);r++)pixel(g,cos(a)*r,sin(a)*r,i%5?gold:light);
      }
    });
    const saturn=layer(24,18,g=>{
      for(let x=-11;x<=11;x++)for(let y=-7;y<=7;y++){
        const d=Math.hypot(x,y), ring=Math.hypot(x,(y+x*.34)*3.2);
        if(d<=6)pixel(g,x,y,d>5?ink:y<-2?light:y<1?gold:y<3?'#fb8944':'#c74c75');
        if(ring>9&&ring<12&&(d>6||y+x*.34>0))pixel(g,x,y,ring<10?ice:'#fffce5');
      }
    });
    return {body:[0,1,2].map(body),upper:wing(false),lower:wing(true),halo,crown,saturn};
  }
  let sprites;
  function draw(g,b,seconds,still,players=[]){
    const s=sprites??=create(),t=still?0:seconds;
    const jump=b.st===2,frame=jump?2:b.st===1?Math.floor(b.an*12)%2:0;
    g.save();
    g.imageSmoothingEnabled=false;
    g.translate(round(b.x*2)/2,round(b.y*2)/2);
    g.scale(.5,.5);
    if(b.mode){
      if(b.mode===1)g.scale(1,-1);
      put(g,s.body[0]);g.restore();return;
    }
    // Fade the aura, but keep the rabbit readable when teammates cross paths.
    const opacity=g.globalAlpha;
    let distance=41;
    for(const other of players){
      if(other.i!==b.i && other.act && !other.gone && other.mode!==1)
        distance=Math.min(distance,Math.hypot(b.x-other.x,b.y-other.y));
    }
    const aura=opacity*(.33+.67*Math.max(0,distance-18)/23);
    g.globalAlpha=aura;
    // In four seconds the planet makes one turn and the halo advances two stars.
    const orbit=t*tau/4,lift=2*sin(orbit*2),phase=orbit+.32;
    put(g,s.halo,0,-28+lift);
    for(let i=0;i<8;i++){
      const a=i*PI/4+orbit/4;
      star(g,30*cos(a),-28+lift+30*sin(a),i%2?1:3,i%2?ice:gold);
    }
    // A tilted orbit; the moon goes behind the wings on the far side.
    const x=48*cos(phase),y=-23+17*sin(phase)-x*.25;
    if(sin(phase)<0)put(g,s.saturn,x,y);
    for(const dir of [-1,1]){
      g.save();g.translate(dir*7,-12);g.scale(dir,1);
      g.rotate((jump?-.16:.18)+.11*sin(orbit*(jump?5:3)));
      put(g,s.upper,24,-20);
      g.rotate(.02+.1*cos(orbit*3));
      put(g,s.lower,24,-20);
      g.restore();
    }
    for(let i=0;i<14;i++){
      const f=(i*.618+t*.5)%1,dir=i%2?1:-1;
      const xx=dir*(14+33*f+4*sin(i)),yy=-3-(23+17*cos(i))*f;
      if(f>.18&&f<.88)star(g,xx,yy,i%3?1:2,i%3?ice:light);
    }
    if(!still&&b.st===1)for(let i=0;i<9;i++){
      const f=(i/9+t*2)%1;
      star(g,-b.f*(11+37*f),-7-8*f+3*sin(i*4),f<.5?2:1,i%2?ice:gold);
    }
    g.globalAlpha=opacity;
    put(g,s.crown,0,-41+lift);
    star(g,0,-52+lift,4,gold);
    g.save();g.scale(b.f<0?-1:1,1);
    put(g,s.body[frame]);g.restore();
    g.globalAlpha=aura;
    if(sin(phase)>=0)put(g,s.saturn,x,y);
    g.restore();
  }
  // A tiny private observatory in the shop, sharing the exact in-game drawing.
  let sky;
  function backdrop(){
    return layer(208,128,g=>{
      g.translate(-104,-64);
      const gradient=g.createRadialGradient(104,76,15,104,72,109);
      gradient.addColorStop(0,'#8044ce');gradient.addColorStop(.58,'#292063');gradient.addColorStop(1,'#090d2b');
      g.fillStyle=gradient;g.fillRect(0,0,208,128);
      for(let i=0;i<106;i++)star(g,(71*i)%207,(i*i*13+3*i)%107,i%11?0:2,ice);
      for(let i=0;i<2;i++)for(let x=0;x<208;x+=2){
        const y=round(84+i*14+Math.min(x,208-x)*.24+sin(x*.13+i)*7+sin(x*.29)*3);
        pixel(g,x,y,i?ink:'#493a94',2,128-y);
      }
      for(let i=0;i<4;i++){
        const w=30+i*9;
        pixel(g,104-w,104+6*i,ink,2*w,7);
        pixel(g,104-w,104+6*i,i?'#9874d3':light,2*w);
        pixel(g,104-w,105+6*i,i?'#553998':gold,2*w);
      }
      star(g,104,114,4,gold);
    });
  }
  function preview(canvas,time,still){
    const g=canvas.getContext('2d');
    g.drawImage(sky??=backdrop(),0,0);
    g.save();g.scale(3,3);
    draw(g,{x:34.5,y:34.5,f:1,st:0},time,still);g.restore();
  }
  return {draw,preview};
})();
