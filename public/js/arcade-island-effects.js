/* Efectos de las skins de arcade-island-skins.js: cada una tiene sus objetos en órbita, sus partículas, un momento especial y su estela.
   Todo depende del reloj y se repite cada 4 s. Las órbitas pasan por detrás y por delante del conejo.
   El origen es el centro del cuerpo, 9 píxeles por encima de los pies; nada llega a más de unos 21 píxeles. */
(()=>{
const N=PCIslandSkins,{INK,WHITE,PHASES}=N,TAU=Math.PI*2,PHI=.381966;
const frac=v=>v-Math.floor(v),H=i=>frac(Math.sin(i*127.1+3.3)*43758.5),wave=(v)=>.5-.5*Math.cos(TAU*v);
const FIX={R:'#ff4054',O:'#ff8a2b',Y:'#ffe35a',G:'#58d66b',C:'#6ff0ff',B:'#3f8cff',P:'#ff86c8',V:'#a874ff',N:'#5b3b86',H:'#b7c0dc',M:'#9a5c34'};
const RAIN=['#ff5f6d','#ffa23f','#ffe45a','#5fdc85','#4fbaff','#a77bff'];

/* ---------- objetos pequeños. Mismas letras que la ropa y mayúsculas de color fijo ---------- */
const ICON={
 bell:['..t/.awa/.aaa/aaaaa/..R'],key:['aa/a.aaa/aa.a.a'],gear:['.H.H/HHaHH/.a.a/HHaHH/.H.H','..H/.HHH/HHaHH/.HHH/..H'],
 axe:['HHw/..MH/.M/M'],lift:['ttttt/tYwYt/tYYYt/ttttt'],
 rock:['.OY/ONRO/NRNN/.NN'],shard:['.w/wt/ct/ca/.d'],ember:['..Y/.YO/YwO/.O'],feather:['...Y/.YOR/YwOR/OOR/R'],
 jelly:['.aaa/awaaa/aaaaa/t.t.t','.aaa/awaaa/aaaaa/.t.t/.t.t'],fish:['t.tt/ttwtk/t.tt','.ttt/ttwtk/.ttt'],clown:['O.OwO/OOwOk/O.OwO','..OwO/OOwOk/..OwO'],
 star5:['..O/.OOO/OOYOO/.OOO/.O.O'],pearl:['.w/wwP/.P'],coin:['.Y/YwO/YOO/.O','Y/w/O/O'],
 ghost:['.ww/wwww/wkwk/wwww/w.w','.ww/wwww/wkwk/wwww/.w.w'],candle:['.Y/YOY/.w/.w/HHH','.Y/.O/.w/.w/HHH'],
 bat:['N...N/NN.NN/.NRN','.NNN/NNRNN/N...N'],sword:['.w/.w/.C/.C/YYY/.M'],rose:['.RR/RPRR/RRdR/.dR'],
 bloom:['.P.P/PPYPP/.YYY/PPYPP/.P.P'],scarab:['Y...Y/YYCYY/.YBY/..Y','..Y/.YCY/.YBY/..Y'],amber:['.wY/wYOO/YOOO/.OR'],drop:['.C/.wC/CCB/.B'],
 shroom:['.PP/PwPP/PPPP/.ww'],shroomB:['.BB/BCBB/BBBB/.ww'],fly:['VV.VV/VwkwV/.VkV/.C.C','.V.V/.wkw/.VkV'],fairy:['C.C/CwC/.w','.C.C/CwC/.w'],
 vinyl:['.kkk/kwkkk/kkPkk/kkkwk/.kkk','.kkk/kkkwk/kkPkk/kwkkk/.kkk'],tri:['..a/.a.a/aaaaa'],hexa:['.tt/t..t/t..t/.tt'],wheel:['.CC/CwwC/CwwC/.CC'],
 alien:['a...a/.aaa/akaka/aaaaa/a.a.a','.a.a/.aaa/akaka/aaaaa/.a.a'],
 candy:['P.RR.P/PRwRRP/P.RR.P'],candyB:['Y.CC.Y/YCwCCY/Y.CC.Y'],puff:['.PP/PwPC/.CC'],starY:['..Y/YYwYY/.YYY/.Y.Y'],cherry:['..GG/.G/RwR/RRR'],
 bearG:['G.G/GwG/GGGG/G.G'],bearY:['Y.Y/YwY/YYYY/Y.Y'],bearB:['B.B/BCB/BBBB/B.B'],cone1:['.PP/PwPP/PPPP/.MM/.M'],cone2:['.YY/YwYY/YYYY/.MM/.M'],cone3:['.NN/NPNN/NNNN/.MM/.M'],
 bird:['..w/..CC.CC/B.CCCCkY/.BCwwC/..BB','.....CC/B.CCCCkY/.BCwwC/..CC/..w'],glass:['MMMMM/.wYw/..Y/.YYY/MMMMM'],
 moon:['.ww/wwt/wtt/.wt'],eye:['.www/wwaww/wakaw/.www','./wwwww/VVVVV'],cloud:['..ww/wwwwww/tttttt'],storm:['..HH/HNNHHH/NNNNNN'],bolt:['..Y/.YY/YYYY/.YY/.Y'],
 crane:['w...w/ww.wwR/.wwww/..w','..w/w.wwR/.wwww/ww'],ball:['.cc/cwct/ccct/.ct/.M'],ballR:['.RR/RwRO/RRRO/.RO/.M'],ballY:['.YY/YwYO/YYYO/.YO/.M'],plane:['....w/..www/wwwwH/..wH']
};
const icons=new Map();
function image(d,name,f){
 const set=ICON[name],n=f%set.length,key=d.id+name+n;
 if(icons.has(key))return icons.get(key);
 const pal={c:d.cloth,d:d.fold,a:d.accent,t:d.trim,w:WHITE,k:INK,...FIX},rows=set[n].split('/'),w=Math.max(...rows.map(r=>r.length)),c=document.createElement('canvas');
 c.width=w+2;c.height=rows.length+2;const g=c.getContext('2d');
 for(const pass of [0,1])rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(!pal[ch]||!pass&&['alien','tri','hexa','fairy'].includes(name))return;g.fillStyle=pass?pal[ch]:name==='vinyl'?FIX.C:INK;if(pass)g.fillRect(x+1,y+1,1,1);else{g.fillRect(x,y+1,3,1);g.fillRect(x+1,y,1,3)}}));
 icons.set(key,c);return c;
}
const halos=new Map();
function glow(g,x,y,r,color,a){
 if(!halos.has(color)){const c=document.createElement('canvas');c.width=c.height=32;const q=c.getContext('2d'),l=q.createRadialGradient(16,16,0,16,16,16);l.addColorStop(0,color);l.addColorStop(.5,color+'99');l.addColorStop(1,color+'00');q.fillStyle=l;q.fillRect(0,0,32,32);halos.set(color,c)}
 const old=g.globalAlpha;g.globalAlpha=Math.max(0,Math.min(1,old*a));g.drawImage(halos.get(color),Math.round(x)-r,Math.round(y)-r,2*r,2*r);g.globalAlpha=old;
}
/* s: 1 si mira a la derecha y -1 a la izquierda, para lo que sale de un punto del gorro. */
function tools(g,d,T,front,s=1){
 const k={g,d,T,front,s,f:Math.floor(T*32)};
 k.dot=(c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 k.star=(c,x,y,n=1)=>{k.dot(c,x-n,y,2*n+1);k.dot(c,x,y-n,1,2*n+1);k.dot(WHITE,x,y)};
 k.a=v=>g.globalAlpha=Math.max(0,Math.min(1,v));
 k.glow=(x,y,r,c,a)=>glow(g,x,y,r,c,a);
 k.icon=(name,x,y,f=0,flip=false,rot=0)=>{const m=image(d,name,f);g.save();g.translate(Math.round(x),Math.round(y));if(rot)g.rotate(rot);if(flip)g.scale(-1,1);g.drawImage(m,-Math.floor(m.width/2),-Math.floor(m.height/2));g.restore()};
 /* n objetos en una elipse inclinada, con halo y, si se pide, un rastro detrás de cada uno. */
 k.orbit=({n=2,rx=16,ry=6,turns=1,tilt=.22,y=-1,at=0,wake=0,wc,light},draw)=>{
  for(let i=0;i<n;i++){const A=TAU*(T*turns+i/n+at),s=Math.sign(turns);
   for(let j=wake;j>0;j--){const b=A-s*j*.17;if((Math.sin(b)>0)!==front)continue;k.a(.85*(1-j/(wake+1)));const X=rx*Math.cos(b);k.dot(typeof wc==='function'?wc(j,i):wc||(j%2?d.accent:d.trim),X,y+ry*Math.sin(b)+X*tilt,j<wake/2?2:1,j<wake/2?2:1)}
   if((Math.sin(A)>0)!==front)continue;const X=rx*Math.cos(A),Y=y+ry*Math.sin(A)+X*tilt;k.a(1);if(light)k.glow(X,Y,6,light===true?d.accent:light,.8);draw(i,X,Y,-s*Math.sin(A)<0)}
 };
 k.flow=(n,speed,fn)=>{for(let i=0;i<n;i++){if((i%2===1)!==front)continue;const u=frac(T*speed+i*PHI);k.a(Math.sin(u*Math.PI)*1.6);fn(i,u,i%4<2?-1:1)}};
 /* Partículas en espiral: hacia el conejo (dentro) o desde él. */
 k.swirl=(n,speed,inward,colors,r=19,spin=1)=>k.flow(n,speed,(i,u)=>{const v=inward?1-u:u,R=6+v*(r-6),b=i*2.4+v*3*spin+TAU*T;k.dot(colors[i%colors.length],R*Math.cos(b),-2+R*.8*Math.sin(b),v>.5?1:2,v>.5?1:2)});
 k.ring=(rx,ry,y,c,a=1,dash=1,turn=0)=>{const m=Math.round(rx*5);k.a(a);for(let i=0;i<m;i++){const b=TAU*(i/m);if((Math.sin(b)>0)!==front)continue;if(dash>1&&Math.floor(i/3+turn*m/3+dash*99)%dash===0)continue;k.dot(typeof c==='function'?c(i/m):c,rx*Math.cos(b),y+ry*Math.sin(b))}};
 k.pulse=(times,c,r=19,y=-2,flat=.8)=>{const u=frac(T*times);if(u<.5){const v=u*2;k.ring(5+(r-5)*v,(5+(r-5)*v)*flat,y,c,1-v)}};
 k.when=(from,to,fn)=>{if(T>=from&&T<to)fn((T-from)/(to-from))};
 k.zig=(c,x0,y0,x1,y1,seed)=>{let px=x0,py=y0;for(let i=1;i<=5;i++){const v=i/5,x=x0+(x1-x0)*v+(i<5?(H(seed+i)-.5)*7:0),y=y0+(y1-y0)*v+(i<5?(H(seed+i+9)-.5)*4:0),m=Math.ceil(Math.max(Math.abs(x-px),Math.abs(y-py)));for(let j=0;j<=m;j++)k.dot(j%3?c:WHITE,px+(x-px)*j/m,py+(y-py)*j/m);px=x;py=y}};
 return k;
}
/* El tiempo de la Torre: avanza, se para, rebobina y corre. */
const rewind=T=>T<.42?T*1.18:T<.5?.4956:T<.7?.4956-(T-.5)*1.75:.1456+(T-.7)*2.848;

/* ---------- el espectáculo de cada skin ---------- */
const SHOW={
 // El Ascensor
 'Botones del Gran Hotel':k=>{k.orbit({rx:16,turns:1,wake:5,light:'#ffd23f'},(i,x,y)=>i?k.icon('key',x,y):k.icon('bell',x+Math.round(Math.sin(TAU*k.T*8)),y));k.flow(7,2,(i,u,s)=>k.star(i%2?'#ffe88a':k.d.accent,s*(8+H(i)*11),9-26*u,i%3?0:1));k.pulse(2,'#ffe88a',18)},
 'Barón Topito':k=>{k.orbit({rx:16,turns:1,light:'#ffd35a'},(i,x,y)=>k.icon('gear',x,y,k.f+i));if(k.front)for(let i=0;i<9;i++){const u=frac(k.T*8+i/9),a=-Math.PI/2+(H(i)-.5)*3.4;k.a(1.3-u*1.3);k.dot(u<.4?WHITE:i%2?'#ffe35a':'#ff8a2b',1+15*u*Math.cos(a),-12+11*u*Math.sin(a)+18*u*u,2,1)}k.flow(6,2,(i,u,s)=>k.dot(i%2?'#9a5c34':'#6b3d2a',s*(9+9*u),8-9*Math.sin(u*Math.PI),2,2))},
 'Escaladora de plantas':k=>{k.ring(16,6,1,u=>Math.floor((u+k.T)*40)%4<2?'#ffd9a0':'#ff8a3a',.95);k.orbit({n:2,rx:16,ry:6,tilt:0,y:1,turns:1},(i,x,y,l)=>k.icon('axe',x,y,0,l));if(!k.front){k.a(.35+.2*wave(k.T*2));for(let i=0;i<12;i++)k.dot('#fff7a8',k.s*(8+i),-5-i*.45,1,3+i*.9)}k.flow(8,4,(i,u)=>k.dot(i%2?WHITE:'#bff4ff',k.s*(16-32*u),-15+i*3,3))},
 'Planta 10':k=>{const u=wave(k.T);for(const s of [-1,1]){const X=s*17,Y=-15+22*(s>0?u:1-u);if((s>0)!==k.front)continue;k.a(.9);for(let y=-19;y<9;y+=2)k.dot('#9fb0cc',X,y);k.glow(X,Y,8,'#ff7a3a',.9);k.icon('lift',X,Y)}k.flow(9,3,(i,u,s)=>{const X=s*(7+H(i)*7),Y=9-28*u,c=i%2?'#ffb04a':k.d.accent;k.dot(c,X,Y);k.dot(c,X-1,Y+1,3);k.dot(c,X,Y+2,1,2)});k.pulse(1,k.d.accent,17)},
 // El Volcán
 'Corazón de magma':k=>{k.orbit({n:3,rx:16,ry:7,turns:1,wake:7,wc:j=>j<3?'#ffe35a':j<5?'#ff8a2b':'#d8343a',light:'#ff7a1e'},(i,x,y)=>k.icon('rock',x,y));if(!k.front)k.glow(0,1,10+3*wave(k.T*4),'#ff5a1e',.8*wave(k.T*4));k.flow(12,3,(i,u)=>{const a=i*2.4,R=7+13*u;k.dot(u<.35?'#fff2a0':u<.65?'#ffb02e':'#ff4a2a',R*Math.cos(a),1+R*.6*Math.sin(a)-7*u,u<.4?2:1,u<.4?2:1)})},
 'Volcancito':k=>{if(!k.front)k.flow(8,2,(i,u)=>{k.a(.6*(1-u));k.dot(i%2?'#8b6a78':'#5d4453',(H(i)-.5)*6+5*Math.sin(u*4+i),-13-9*u,3,2)});const burst=k.T<.5?1:.55;if(k.front)for(let i=0;i<18;i++){const u=frac(k.T*4+i/18),v=(H(i)-.5)*2.1;k.a(1.5-u*1.5);k.dot(u<.25?WHITE:u<.5?'#ffe35a':u<.75?'#ff8a2b':'#e8372f',v*18*u*burst,-12-24*burst*u+44*u*u,u<.55?2:1,u<.55?2:1)}k.orbit({n:2,rx:16,ry:6,y:3,wake:5,wc:'#ff6a2a',light:'#ff7a1e'},(i,x,y)=>k.icon('rock',x,y));k.pulse(2,'#ff7a1e',18,6,.3)},
 'Salamandra de ascuas':k=>{for(const s of [1,-1])k.orbit({n:1,rx:17,ry:7,tilt:.35*s,turns:s*2,wake:13,wc:j=>j<4?'#fff2a0':j<8?'#ffb02e':'#ff4a2a',light:'#ffb02e'},(i,x,y)=>k.icon('ember',x,y));k.flow(10,3,(i,u,s)=>k.dot(i%3?'#ffd45a':'#ff6a2a',s*(6+H(i)*10)+2*Math.sin(u*9),9-27*u,1,2))},
 'Vidrio de obsidiana':k=>{k.orbit({n:4,rx:17,ry:7,turns:1,light:'#a874ff'},(i,x,y)=>{k.icon('shard',x,y+Math.sin(TAU*(k.T*2+i/4))*2,0,i%2);if(frac(k.T*2+i/4)<.16)k.star(WHITE,x,y-3,2)});k.swirl(10,2,true,['#ff6a4a','#c9a8ff',WHITE]);k.when(.86,1,u=>k.ring(5+15*u,4+12*u,-2,'#c9a8ff',1-u))},
 'Fénix del cráter':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,wake:5,wc:j=>j<3?'#ffe35a':'#ff6a2a',light:'#ff9a2e'},(i,x,y,l)=>k.icon('feather',x,y,0,l));if(!k.front)for(const s of [-1,1])for(let i=0;i<7;i++){const f=.5+.5*Math.sin(TAU*(k.T*4+i*.13));k.a(.85);k.dot(i<3?'#fff2a0':i<5?'#ffb02e':'#ff5a2a',s*(9+i*1.6),-2-i*2.1-f*3,2,3+f*3)}k.flow(10,3,(i,u)=>{const a=i*2+u*6;k.dot(i%2?'#ffe35a':'#ff6a2a',(15-8*u)*Math.cos(a),10-30*u,u<.5?2:1,u<.5?2:1)});k.pulse(1,'#ffe35a',20)},
 // El Abismo
 'Medusa de luna':k=>{k.orbit({n:3,rx:16,ry:7,turns:1,light:'#8ffcff'},(i,x,y)=>k.icon('jelly',x,y+Math.sin(TAU*(k.T*3+i/3)),Math.floor(k.T*8)+i));k.flow(12,1,(i,u)=>{const a=i*2.4+u*2;k.a(wave(u*2));k.star(i%2?'#8ffcff':'#ffb3f0',(9+H(i)*10)*Math.cos(a),-3+(7+H(i+5)*8)*Math.sin(a),i%4?0:1)});k.pulse(2,'#8ffcff',19)},
 'Farolillo abisal':k=>{k.orbit({n:4,rx:16,ry:6,turns:1,wake:2,wc:'#8ff0e0'},(i,x,y,l)=>k.icon('fish',x,y+Math.sin(TAU*(k.T*2+i/4)),Math.floor(k.T*16)+i,l));k.glow(k.s*7,-10,9,'#fff28a',.65+.35*Math.sin(TAU*k.T*3));k.flow(9,2,(i,u)=>{const a=i*2.4,R=17*(1-u);k.dot(i%2?'#fff28a':'#4fd0c8',k.s*7+R*Math.cos(a),-10+R*.8*Math.sin(a))});k.flow(4,2,(i,u,s)=>bubble(k,s*(11+i),9-26*u,1+i%2))},
 'Coral de medianoche':k=>{k.orbit({n:4,rx:16,ry:6,turns:1,light:'#ff86c8'},(i,x,y,l)=>i%2?k.icon('star5',x,y,0,false):k.icon('clown',x,y+Math.sin(TAU*k.T*3),Math.floor(k.T*16),l));k.flow(9,2,(i,u,s)=>i%3?bubble(k,s*(8+H(i)*10)+2*Math.sin(u*8),9-27*u,i%2,'#ffb8dc'):k.star('#ffd9a0',s*(7+H(i)*11),8-24*u,1))},
 'Nautilo de nácar':k=>{for(let i=0;i<26;i++){const u=i/26,a=TAU*(u*2+k.T*1),R=5+15*u;if((Math.sin(a)>0)!==k.front)continue;k.a(.35+.65*wave(u*2-k.T*4));k.dot(['#ff9fb0','#fff3d8','#ffc48a','#a8f0ff'][i%4],R*Math.cos(a),-2+R*.75*Math.sin(a),u>.5?2:1,u>.5?2:1)}k.orbit({n:3,rx:17,ry:7,turns:-1,light:'#fff3d8'},(i,x,y)=>k.icon('pearl',x,y));k.flow(5,2,(i,u,s)=>bubble(k,s*(9+i*2),9-26*u,i%2))},
 'Escafandra de latón':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,wake:3,wc:'#ffe35a',light:'#ffd77a'},(i,x,y)=>k.icon('coin',x,y,Math.floor(k.T*12)+i));k.flow(9,3,(i,u)=>bubble(k,k.s*(-9+H(i)*5)+3*Math.sin(u*7+i),-3-18*u,i%3));k.pulse(2,'#7fe6f2',20);if(k.front){const x=17-34*frac(k.T);k.a(Math.sin(k.T*Math.PI)*2);k.icon('fish',x,8,Math.floor(k.T*16),true)}},
 // Mansión Encantada
 'Fantasma de salón':k=>{k.orbit({n:3,rx:16,ry:7,turns:1,wake:5,wc:'#c9b8ff',light:'#b59aff'},(i,x,y)=>{k.a(.72+.28*wave(k.T*2+i/3));k.icon('ghost',x,y+Math.sin(TAU*(k.T*2+i/3))*2,Math.floor(k.T*8)+i)});k.swirl(10,2,true,['#b59aff',WHITE,'#ff8fc0'])},
 'Candelabro encantado':k=>{k.orbit({n:4,rx:16,ry:7,turns:1,light:'#ffb84a'},(i,x,y)=>k.icon('candle',x,y+Math.sin(TAU*(k.T*2+i/4))*1.5,Math.floor(k.T*16)+i));if(!k.front)k.glow(1,-10,11,'#ffd46a',.6+.3*Math.sin(TAU*k.T*7));k.flow(9,2,(i,u,s)=>{const X=s*(6+H(i)*12);k.dot(u<.4?WHITE:u<.7?'#ffe35a':'#c98aff',X+2*Math.sin(u*7+i),6-24*u,1,2)})},
 'Vampirín':k=>{if(!k.front){k.a(.9);for(let y=-9;y<10;y++)for(let x=-9;x<10;x++)if(Math.hypot(x,y)<9.3)k.dot(Math.hypot(x+3,y+3)<4?'#ff7a88':H(x*7+y*13+400)>.88?'#b81f45':'#e8405e',-6+x,-9+y)}k.orbit({n:4,rx:17,ry:7,turns:1,light:'#e02f55'},(i,x,y)=>k.icon('bat',x,y+Math.sin(TAU*(k.T*3+i/4))*2,Math.floor(k.T*20)+i));k.swirl(9,2,true,['#ff4054','#ff8a9a','#b81f45'])},
 'Armadura hueca':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,wake:5,wc:'#8fe8ff',light:'#6ff0ff'},(i,x,y)=>k.icon('sword',x,y));k.flow(9,2,(i,u,s)=>{const X=s*(7+H(i)*11)+2*Math.sin(u*6+i),Y=8-25*u;k.dot('#6ff0ff',X-1,Y,3,2);k.dot('#6ff0ff',X,Y-2,1,2);k.dot(WHITE,X,Y)});if(k.front)k.when(.7,.8,u=>{k.a(1-u);k.star('#ffe35a',10,-6,1+Math.round(3*u));k.star(WHITE,10,-6,1)})},
 'Dama de las telarañas':k=>{if(!k.front){k.a(.75);for(let i=0;i<8;i++){const a=TAU*i/8+.2;for(let r=6;r<19;r++)k.dot('#cdbce8',r*Math.cos(a),-3+r*.9*Math.sin(a))}for(const r of [9,13,17])for(let i=0;i<8;i++)for(let j=0;j<=6;j++){const a=TAU*(i+j/6)/8+.2,R=r-1.6*Math.sin(j/6*Math.PI);k.dot('#a993d6',R*Math.cos(a),-3+R*.9*Math.sin(a))}const p=Math.floor(k.T*24);for(let i=0;i<4;i++){const a=TAU*((p*3+i*5)%8)/8+.2;k.a(1);k.star('#ff86c8',(7+i*3+p%2)*Math.cos(a),-3+(7+i*3)*.9*Math.sin(a),0)}}else{const Y=-14+12*wave(k.T);k.a(1);k.dot('#e8dcff',15,-20,1,Y+20);k.dot(INK,13,Y,5,3);k.dot(INK,14,Y-1,3,5);k.dot('#ff4054',14,Y+1,3,2);k.dot(WHITE,14,Y+1);const l=Math.floor(k.T*24)%2;k.dot(INK,12,Y+l,1,3);k.dot(INK,18,Y+1-l,1,3)}k.orbit({n:3,rx:16,ry:6,y:2,turns:1,light:'#ff5f8f'},(i,x,y)=>k.icon('rose',x,y))},
 // El Desierto
 'Cactus en flor':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,light:'#ff86c8'},(i,x,y)=>k.icon('bloom',x,y+Math.sin(TAU*(k.T*2+i/3))*2));const u=frac(k.T*2);if(u<.45)for(let i=0;i<10;i++){const a=TAU*i/10,R=8+13*u/.45;if((Math.sin(a)>0)!==k.front)continue;k.a(1.4-u*3);k.dot('#fff8b0',R*Math.cos(a),-2+R*.8*Math.sin(a),Math.abs(Math.cos(a))>.5?3:1,Math.abs(Math.cos(a))>.5?1:3)}k.flow(9,2,(i,u,s)=>{const X=s*(6+H(i)*12)+3*Math.sin(u*7+i);k.dot(i%2?'#ff86c8':'#ffd0e8',X,-15+25*u,2);k.dot('#ff5f9e',X+1,-14+25*u)})},
 'Faraón de las dunas':k=>{if(!k.front){k.a(1);for(let i=0;i<12;i++){const a=TAU*(i/12+k.T/3*1),L=i%2?16:14;for(let r=11;r<L;r++)k.dot(i%2?'#ffe35a':'#ffb02e',r*Math.cos(a),-6+r*Math.sin(a),2,2)}k.ring(10,10,-6,'#fff2a0',1);for(let i=0;i<60;i++){const a=TAU*i/60;k.a(1);k.dot('#ffd04a',10*Math.cos(a),-6+10*Math.sin(a),2,2)}}k.orbit({n:2,rx:17,ry:6,y:3,turns:1,wake:6,wc:j=>j%2?'#ffe35a':'#5fe0d0',light:'#ffd04a'},(i,x,y)=>k.icon('scarab',x,y,Math.floor(k.T*20)+i));k.flow(9,3,(i,u)=>k.dot(i%3?'#ffe08a':'#5fe0d0',18-36*u,8-6*Math.sin(u*5+i),i%2?2:1))},
 'Nómada de la tormenta':k=>{for(let j=0;j<5;j++)for(let i=0;i<9;i++){const a=TAU*(k.T*(3)+i/22+j*.27),R=9+j*2.2,Y=9-j*6;if((Math.sin(a)>0)!==k.front)continue;k.a(.35+.6*i/9);k.dot(['#fff1d0','#ffd873','#ff9a5a'][(i+j)%3],R*Math.cos(a),Y+2.6*Math.sin(a),i>5?3:2,i>6?2:1)}k.flow(8,4,(i,u)=>{const a=TAU*(u+i*.2);k.dot(i%2?'#ffe9b0':'#e8694a',(18-6*u)*Math.cos(a),10-28*u,2)})},
 'Escorpión de ámbar':k=>{k.orbit({n:4,rx:16,ry:7,turns:1,wake:3,wc:'#ffe26a',light:'#ffa23a'},(i,x,y)=>{k.icon('amber',x,y);if(frac(k.T*3+i/4)<.12)k.star(WHITE,x-1,y-2,2)});if(k.front){k.glow(-5*k.s,-9,6,'#a8ff5a',.5+.5*wave(k.T*3));for(let i=0;i<3;i++){const u=frac(k.T*3+i/3);k.a(1.4-u*1.4);k.dot('#c8ff6a',k.s*(i-5),-8+16*u*u,2,2)}}k.swirl(8,2,false,['#ffe26a','#ff8a3a',WHITE])},
 'Fénec del oasis':k=>{k.orbit({n:4,rx:16,ry:6,turns:1,wake:4,wc:'#a8f6ff',light:'#6ff0ff'},(i,x,y)=>k.icon('drop',x,y+Math.sin(TAU*(k.T*2+i/4))*2));k.ring(14+2*wave(k.T*2),4,8,'#6ff0ff',.8);k.ring(9+5*frac(k.T*2),2+2*frac(k.T*2),8,WHITE,1-frac(k.T*2));k.flow(9,2,(i,u,s)=>i%3?k.dot(i%2?'#a8f6ff':WHITE,s*(5+12*u),8-14*Math.sin(u*Math.PI),1,2):k.star('#ffe35a',s*(8+H(i)*10),4-20*u,1))},
 // Bosque de Setas
 'Seta trampolín':k=>{k.orbit({n:3,rx:16,ry:4,y:4,tilt:0,turns:1},(i,x,y)=>k.icon('shroom',x,y-9*Math.abs(Math.sin(TAU*(k.T*2+i/6)))));const u=frac(k.T*4);k.ring(8+9*u,2+2*u,9,'#ff9fd0',1-u);k.ring(5+7*frac(u+.5),1+2*frac(u+.5),9,WHITE,1-frac(u+.5));k.swirl(12,2,false,['#ff5f9e','#fff0b0','#ffb8dc'],19)},
 'Micelio azul':k=>{const p=[...Array(7)].map((_,i)=>{const a=TAU*i/7+Math.sin(TAU*k.T+i)*.25,R=14+4*H(i);return[R*Math.cos(a),-3+R*.8*Math.sin(a)]});if(!k.front){for(let i=0;i<7;i++){const [x,y]=p[i],[X,Y]=p[(i+1)%7];for(let j=0;j<12;j++){k.a(Math.abs(frac(k.T*2-i/7)*12-j)<2.5?1:.38);k.dot('#7dfcff',x+(X-x)*j/12,y+(Y-y)*j/12)}}}else p.forEach(([x,y],i)=>{k.a(1);k.glow(x,y,5,'#7dfcff',.5+.5*wave(k.T*2-i/7));k.star('#7dfcff',x,y,wave(k.T*2-i/7)>.6?2:1)});k.orbit({n:2,rx:15,ry:6,y:3,turns:1,light:'#7dfcff'},(i,x,y)=>k.icon('shroomB',x,y));k.flow(7,2,(i,u,s)=>k.dot(i%2?'#7dfcff':WHITE,s*(5+H(i)*12),9-24*u))},
 'Oruga de rocío':k=>{k.orbit({n:3,rx:16,ry:8,turns:1,wake:4,wc:j=>j%2?'#e0c8ff':'#8ffcff',light:'#a874ff'},(i,x,y)=>k.icon('fly',x,y+Math.sin(TAU*(k.T*4+i/3))*2,Math.floor(k.T*24)+i));k.flow(9,2,(i,u,s)=>{const X=s*(7+H(i)*11)+3*Math.sin(u*7+i),Y=-15+25*u;if(i%3===0)return k.icon('drop',X,Y);k.dot(i%2?'#a8f06a':'#58d66b',X,Y,3);k.dot('#ffe25a',X+1,Y+1,2)})},
 'Duende de las esporas':k=>{k.orbit({n:3,rx:17,ry:8,turns:1,tilt:-.25,wake:9,wc:(j,i)=>[['#ff86c8','#ffe35a'],['#6ff0ff',WHITE],['#a8f06a','#ffe35a']][i][j%2],light:'#fff2a0'},(i,x,y,l)=>k.icon('fairy',x,y+Math.sin(TAU*(k.T*3+i/3)),Math.floor(k.T*24)+i,l));k.flow(10,2,(i,u,s)=>k.star(['#ff86c8','#6ff0ff','#a8f06a','#ffe35a'][i%4],s*(5+H(i)*13),9-25*u,i%3?0:1))},
 // Ciudad Neón
 'Disyóquey Pulso':k=>{const b=frac(k.T*8);k.orbit({n:2,rx:17,ry:6,turns:1,light:'#ff4fd0'},(i,x,y)=>k.icon('vinyl',x,y,Math.floor(k.T*16)+i));for(let i=0;i<18;i++){const a=TAU*i/18;if((Math.sin(a)>0)!==k.front)continue;const h=1+Math.round((1-b)*(2+6*H(i+Math.floor(k.T*8)*7)));k.a(.95);k.dot(i%2?'#ff4fd0':'#2ff6ff',15*Math.cos(a),8+3*Math.sin(a)-h,1,h)}k.ring(6+14*b,5+10*b,-3,Math.floor(k.T*8)%2?'#ff4fd0':'#2ff6ff',.9*(1-b));k.flow(4,2,(i,u,s)=>{const X=s*(8+H(i)*9),Y=-2-17*u,c=i%2?'#ffe35a':'#2ff6ff';k.dot(c,X,Y,1,4);k.dot(c,X-1,Y+3,2,2);k.dot(c,X+1,Y,2)})},
 'Zorro holográfico':k=>{k.orbit({n:3,rx:17,ry:7,turns:1,wake:5,light:'#ff4fd8'},(i,x,y)=>k.icon(i%2?'hexa':'tri',x,y+Math.sin(TAU*(k.T*2+i/3))));k.ring(16,5,7,u=>Math.floor((u+k.T)*24)%3?'#ff4fd8':'#3ff8ff',.95);if(k.front){const Y=-20+30*frac(k.T*2);k.a(.7);k.dot('#3ff8ff',-13,Y,26);k.a(.3);k.dot('#3ff8ff',-13,Y-2,26,2)}k.flow(9,3,(i,u,s)=>k.dot(i%2?'#ff4fd8':'#3ff8ff',s*(8+H(i)*10),9-26*u,1,3))},
 'Motorista nocturno':k=>{k.orbit({n:2,rx:17,ry:7,turns:2,tilt:.3,wake:16,wc:(j,i)=>i?j<5?WHITE:'#ff4f8a':j<5?WHITE:'#2ff6ff',light:'#2ff6ff'},(i,x,y)=>k.icon('wheel',x,y));k.flow(8,6,(i,u)=>k.dot(i%2?'#ffd23f':'#2ff6ff',k.s*(-10-11*u)-2,-9+i*2.3,4));k.flow(6,8,(i,u)=>k.dot(u<.4?WHITE:'#ff8a2b',k.s*(-10-8*u),6+H(i)*3,2,1))},
 'Invasor de ocho bits':k=>{const m=Math.floor(k.T*8);k.orbit({n:3,rx:16,ry:6,y:-4,turns:1,light:'#7dff6a'},(i,x,y)=>{k.icon('alien',x,y,m+i);const u=frac(k.T*4+i/3);if(u<.6){k.a(1);k.dot(i%2?'#ff5fc0':'#7dff6a',x,y+4+14*u,1,3)}});k.flow(14,2,(i,u)=>{const a=i*2.4,R=6+14*(1-u);k.dot(['#7dff6a','#ff5fc0','#6ff0ff','#ffe35a'][i%4],Math.round(R*Math.cos(a)/2)*2,-2+Math.round(R*.8*Math.sin(a)/2)*2,2,2)});k.pulse(1,'#7dff6a',19)},
 // Reino de Azúcar
 'Piruleta de feria':k=>{k.orbit({n:4,rx:16,ry:6,turns:1,light:'#ffb8dc'},(i,x,y)=>k.icon(i%2?'candyB':'candy',x,y+Math.sin(TAU*(k.T*2+i/4))*2));k.ring(15,4,8,u=>Math.floor((u*20-k.T*20))%2?'#ff7fae':WHITE,1);sprinkle(k,12)},
 'Nube de algodón':k=>{for(let i=0;i<14;i++){const a=TAU*(k.T+i/14),R=15+2*Math.sin(i*2);if((Math.sin(a)>0)!==k.front)continue;k.a(.8);const X=R*Math.cos(a),Y=1+6*Math.sin(a)+X*.25*Math.sin(TAU*i/14);k.dot(i%2?'#ffb8dc':'#a8e8ff',X,Y,4,3);k.dot(WHITE,X+1,Y,2)}k.orbit({n:3,rx:17,ry:7,turns:-1,tilt:-.2,light:'#fff2a8'},(i,x,y)=>k.icon('starY',x,y));sprinkle(k,8)},
 'Magdalena real':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,light:'#ff8aa8'},(i,x,y)=>k.icon('cherry',x,y+Math.sin(TAU*(k.T*2+i/3))));for(let i=0;i<20;i++){const u=i/20,a=TAU*(u*2+k.T*2);if((Math.sin(a)>0)!==k.front)continue;k.a(.95);k.dot(['#ffe06a','#7fe8d0','#ff7fae',WHITE][i%4],(16-7*u)*Math.cos(a),9-27*u+2*Math.sin(a),2)}if(k.front)for(let i=0;i<7;i++){const u=frac(k.T*8+i/7),a=TAU*i/7;k.a(1.2-u);k.dot(i%2?'#ffe35a':WHITE,1+8*u*Math.cos(a),-12+7*u*Math.sin(a))}},
 'Osito de gominola':k=>{k.orbit({n:3,rx:16,ry:4,y:3,tilt:0,turns:1},(i,x,y)=>k.icon(['bearG','bearY','bearB'][i],x,y-8*Math.abs(Math.sin(TAU*(k.T*2+i/6)))));for(let j=0;j<2;j++){const u=frac(k.T*3+j/2);k.ring(7+12*u,6+8*u,0,j?'#ffd0c8':'#ff8a96',1-u)}k.flow(10,2,(i,u,s)=>{const X=s*(6+H(i)*12);k.dot(RAIN[i%6],X,9-25*u,2,2);k.dot(WHITE,X,9-25*u)})},
 'Cucurucho derretido':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,wake:3,wc:'#fff0d8',light:'#ffb8dc'},(i,x,y)=>k.icon('cone'+(i+1),x,y+Math.sin(TAU*(k.T*2+i/3))*1.5));k.flow(8,2,(i,u,s)=>{k.dot(i%2?'#8fe6cf':'#ff9fc4',s*(6+i),-9+18*u*u,2,3);k.dot(WHITE,s*(6+i),-9+18*u*u)});k.ring(12,3,9,'#8fe6cf',.9);sprinkle(k,6)},
 // Torre del Tiempo
 'Cuco de medianoche':k=>{const n=Math.floor(k.T*20);k.orbit({n:3,rx:17,ry:7,turns:1,wake:3,wc:'#ffe9a8',light:'#ffb04a'},(i,x,y,l)=>k.icon('bird',x,y+Math.sin(TAU*(k.T*3+i/3))*2,n+i,l));for(let i=0;i<12;i++){const a=TAU*i/12-Math.PI/2;if((Math.sin(a)>0)!==k.front)continue;const on=Math.floor(k.T*24)%12===i;k.a(on?1:.6);on?k.star('#ffe35a',18*Math.cos(a),-3+15*Math.sin(a),2):k.dot('#ffd95e',18*Math.cos(a),-3+15*Math.sin(a),i%3?1:2,i%3?1:2)}k.when(0,.2,u=>k.ring(4+16*u,4+12*u,-7,'#ffe35a',1-u))},
 'Guardián de la arena':k=>{const v=rewind(k.T);for(let i=0;i<30;i++){const u=frac(v*2+i/30),a=TAU*(u*2+i*.05),R=18-8*Math.sin(u*Math.PI);if((Math.sin(a)>0)!==k.front)continue;k.a(Math.sin(u*Math.PI)*1.8);k.dot(['#ffd35a','#fff2b0','#ff9f3a'][i%3],R*Math.cos(a),-19+28*u+2*Math.sin(a),i%4?1:2,i%4?1:2)}orbitAt(k,v,{n:3,rx:17,ry:6},(i,x,y)=>{k.glow(x,y,7,'#ffd35a',.7);k.icon('glass',x,y,0,false,Math.round(v*4+i)*Math.PI)})},
 'Cronomante':k=>{const v=rewind(k.T);orbitAt(k,v,{n:3,rx:17,ry:7},(i,x,y)=>{k.glow(x,y,7,'#ffe07a',.8);clock(k,x,y,v*(i+2)*2,v+i/3)});for(let i=0;i<24;i++){const a=TAU*(i/24-v);if((Math.sin(a)>0)!==k.front)continue;k.a(.9);k.dot(i%6?i%2?'#8fa8ff':'#ffe07a':WHITE,19*Math.cos(a),7+4*Math.sin(a),i%6?1:2,i%6?1:2)}k.swirl(8,2,k.T>.5&&k.T<.7,['#ffe07a','#8fa8ff',WHITE]);k.when(.5,.7,u=>k.ring(20-14*u,16-11*u,-2,'#8fa8ff',u))},
 'Conde Péndulo':k=>{const v=rewind(k.T);orbitAt(k,v,{n:3,rx:16,ry:6},(i,x,y)=>{k.glow(x,y,6,'#ffcf52',.6);i===1?clock(k,x,y,v*4,v):k.icon('gear',x,y,Math.floor(v*32)+i)});if(!k.front){const a=Math.sin(TAU*k.T*2)*1.05;for(let i=0;i<9;i++){k.a(.12*i);const b=Math.sin(TAU*(k.T*2-(9-i)*.012))*1.05;k.dot('#ffe9a8',19*Math.sin(b),-14+19*Math.cos(b),2,2)}k.a(1);for(let r=0;r<18;r++)k.dot('#e0a43a',r*Math.sin(a),-14+r*Math.cos(a));const X=19*Math.sin(a),Y=-14+19*Math.cos(a);k.glow(X,Y,7,'#ffcf52',.8);k.dot(INK,X-3,Y-1,7,3);k.dot(INK,X-1,Y-3,3,7);k.dot(INK,X-2,Y-2,5,5);k.dot('#ffcf52',X-2,Y-1,5,3);k.dot('#ffcf52',X-1,Y-2,3,5);k.dot(WHITE,X-1,Y-1,2)}k.flow(7,3,(i,u,s)=>k.star(i%2?'#ffe9a8':'#ffcf52',s*(8+H(i)*10),9-24*u,i%3?0:1))},
 // El Vacío
 'Antimateria':k=>{k.orbit({n:2,rx:17,ry:7,turns:2,wake:13,wc:(j,i)=>i?j<7?INK:'#6a4fb0':j<7?WHITE:'#c9b4ff',light:'#b48cff'},(i,x,y)=>{const o=i?'#b48cff':INK,f=i?INK:WHITE;k.dot(o,x-3,y-1,7,3);k.dot(o,x-1,y-3,3,7);k.dot(o,x-2,y-2,5,5);k.dot(f,x-2,y-1,5,3);k.dot(f,x-1,y-2,3,5);k.dot(i?WHITE:INK,x-1,y-1,2,2)});k.swirl(9,2,true,[WHITE,'#d9ccff']);k.swirl(8,2,false,['#b48cff',INK],20,-1);k.when(.9,1,u=>{k.glow(0,-2,20,WHITE,(1-u)*.7);k.ring(6+15*u,5+11*u,-2,WHITE,1-u)})},
 'Grieta violeta':k=>{for(let i=0;i<4;i++){const u=frac(k.T*2+i/4),s=i%2?1:-1,x=s*(13+3*H(i)),y=[-12,-3,3,-10][i],h=Math.round(6*Math.sin(u*Math.PI));if((i>1)!==k.front)continue;k.a(1);if(h<1)continue;for(const pass of [0,1,2])for(let j=-h;j<=h;j++){const w=Math.max(0,Math.round((1-Math.abs(j)/h)*2)),X=x+[0,1,1,0,-1,-1][(j+60)%6];if(pass===0)k.dot('#e58cff',X-w-1,y+j-1,2*w+3,3);else if(pass===1)k.dot('#1a0a33',X-w,y+j,2*w+1);else if(w>1&&(j+Math.floor(k.T*32))%4===0)k.dot(WHITE,X,y+j)}}k.swirl(12,2,true,['#e58cff','#a86bff',WHITE],20,-1);if(k.front&&frac(k.T*4)<.3){k.a(1);k.zig('#f0b8ff',-13,-12,13,4,Math.floor(k.T*4)*5)}},
 'Astronauta a la deriva':k=>{k.orbit({n:1,rx:18,ry:8,turns:1,wake:4,wc:'#9a6bff',light:'#ffb08a'},(i,x,y)=>{planet(k,x,y,3,'#ff9a6a','#c44f7a',true)});k.orbit({n:1,rx:15,ry:6,turns:2,tilt:-.3,at:.4,light:'#8ff0ff'},(i,x,y)=>planet(k,x,y,2,'#6fd8ff','#3a6ad8'));k.orbit({n:1,rx:16,ry:9,turns:-1,tilt:.1,at:.7,light:WHITE},(i,x,y)=>k.icon('moon',x,y));k.flow(12,1,(i,u)=>{k.a(wave(u*3));k.star(i%3?WHITE:'#c9b4ff',(H(i)-.5)*40,-20+H(i+30)*29,i%4?0:1)});if(k.front)k.when(.3,.5,u=>{for(let j=0;j<7;j++){k.a((1-j/7)*(1-u*.4));k.dot(j?'#c9b4ff':WHITE,19-38*u+j*2,-20+14*u-j*.7,2)}})},
 'Ojo del Vacío':k=>{k.orbit({n:4,rx:17,ry:7,turns:1,light:'#ff9ff0'},(i,x,y)=>k.icon('eye',x,y,frac(k.T*2+i*.27)<.12?1:0));for(let i=0;i<5;i++){if((i%2===1)!==k.front)continue;const a0=TAU*i/5+.4;for(let j=0;j<12;j++){const a=a0+j*.13+Math.sin(TAU*(k.T*2)-j*.4+i)*.25,R=7+j;k.a(.9-j*.055);k.dot(j%3?'#6a3fae':'#b79aff',R*Math.cos(a),2+R*.62*Math.sin(a),j<6?2:1,j<6?2:1)}}k.swirl(10,2,true,['#ff9ff0','#b79aff',WHITE])},
 // El Cielo
 'Nubecilla con sol':k=>{k.orbit({n:1,rx:16,ry:7,turns:1,light:'#ffe35a'},(i,x,y)=>{k.glow(x,y,10,'#ffd84a',.7);for(let j=0;j<8;j++){const a=TAU*(j/8+k.T*2);k.dot('#ffd84a',x+5*Math.cos(a),y+5*Math.sin(a),j%2?1:2,j%2?1:2)}x=Math.round(x);y=Math.round(y);k.dot('#d98a1f',x-3,y-1,7,3);k.dot('#d98a1f',x-1,y-3,3,7);k.dot('#d98a1f',x-2,y-2,5,5);k.dot('#ffd84a',x-2,y-1,5,3);k.dot('#ffd84a',x-1,y-2,3,5);k.dot(WHITE,x-1,y-1,2,2)});k.orbit({n:2,rx:16,ry:6,turns:1,at:.32,tilt:.22},(i,x,y)=>k.icon('cloud',x,y));if(!k.front)for(let i=0;i<8;i++){const a=TAU*(i/8+k.T/4*1);k.a(.25+.25*wave(k.T*2+i/2));for(let r=10;r<18;r++)k.dot('#fff2a0',r*Math.cos(a),-3+r*Math.sin(a),2)}k.flow(8,2,(i,u,s)=>k.star(i%2?WHITE:'#ffe35a',s*(7+H(i)*12),8-22*u,i%3?0:1))},
 'Jinete del trueno':k=>{k.orbit({n:3,rx:16,ry:6,y:-7,turns:1,light:'#7fb0ff'},(i,x,y)=>{k.icon('storm',x,y);for(let j=0;j<3;j++){const u=frac(k.T*5+j/3+i*.2);k.a(1-u);k.dot('#8fdcff',x-2+j*2,y+3+11*u,1,2)}});for(let i=0;i<3;i++){const u=frac(k.T*2+i/3);if(u<.16&&(i%2===0)===k.front){k.a(1);k.glow(0,0,18,'#fff05a',.5);const s=i%2?-1:1;k.zig('#fff05a',s*15,-13,s*(9+H(i)*7),9,i*11);k.star(WHITE,s*(9+H(i)*7),9,2)}}k.flow(8,4,(i,u)=>{const a=i*2.4+TAU*k.T*2;k.dot(i%2?'#fff05a':WHITE,14*Math.cos(a),11*Math.sin(a),i%3?1:2);k.dot('#fff05a',14*Math.cos(a)+1,11*Math.sin(a)+1)})},
 'Tras la lluvia':k=>{k.orbit({n:12,rx:17,ry:6,y:2,turns:1},(i,x,y)=>{k.dot(INK,x-1,y,4,2);k.dot(INK,x,y-1,2,4);k.dot(RAIN[i%6],x,y,2,2);k.dot(WHITE,x,y)});k.flow(9,3,(i,u,s)=>{const X=s*(5+H(i)*13);k.dot('#8fdcff',X,-18+27*u,1,3);if(u>.8){k.dot(WHITE,X-2,8);k.dot(WHITE,X+2,8)}});if(k.front)for(let i=0;i<4;i++){const v=wave(k.T*2+i/4);k.a(v);k.star(RAIN[(i*2+1)%6],[-13,14,-8,9][i],[-13,-8,-19,-18][i],v>.7?2:1)}},
 'Grulla del alba':k=>{k.orbit({n:3,rx:17,ry:7,turns:1,wake:5,wc:j=>j%2?'#ffb0b8':WHITE,light:'#ff8a8a'},(i,x,y,l)=>k.icon('crane',x,y+Math.sin(TAU*(k.T*3+i/3))*2,Math.floor(k.T*16)+i,l));if(!k.front){k.a(.55);for(let y=-10;y<11;y++)for(let x=-10;x<11;x++)if(Math.hypot(x,y)<10.4&&(y<2||y%3))k.dot(y<-3?'#ff6a5a':'#ff9a6a',5+x,-8+y)}k.flow(8,1,(i,u,s)=>{const X=s*(6+H(i)*12)+4*Math.sin(u*10+i),Y=-17+27*u;k.dot(WHITE,X,Y,3);k.dot('#cdd6e8',X+1,Y+1,2)})},
 'Aeronauta de verano':k=>{k.orbit({n:3,rx:16,ry:6,turns:1,light:'#ffd0a8'},(i,x,y)=>k.icon(['ball','ballR','ballY'][i],x,y+Math.sin(TAU*(k.T*2+i/3))*2));k.orbit({n:1,rx:19,ry:10,tilt:-.3,turns:-1,wake:9,wc:j=>j%2?WHITE:'transparent'},(i,x,y,l)=>k.icon('plane',x,y,0,l));k.flow(11,2,(i,u,s)=>k.dot(RAIN[i%6],s*(5+H(i)*13)+2*Math.sin(u*9+i),-18+27*u,i%2?2:1,i%2?1:2))}
};
function bubble(k,x,y,s=1,c='#a8f6ff'){if(!s){k.dot(WHITE,x,y,2,2);return}k.dot(c,x,y-s,s+1);k.dot(c,x-1,y-s+1,1,s+1);k.dot(c,x+s+1,y-s+1,1,s+1);k.dot(c,x,y+2,s+1);k.dot(WHITE,x,y-s+1)}
function sprinkle(k,n){k.flow(n,2,(i,u,s)=>k.dot(['#ff7fae','#ffe06a','#7fe8d0','#8fd0ff',WHITE][i%5],s*(5+H(i)*13)+2*Math.sin(u*6+i),-17+26*u,i%2?3:1,i%2?1:3))}
function orbitAt(k,v,{n,rx,ry,tilt=.22,y=-2},draw){for(let i=0;i<n;i++){const A=TAU*(v+i/n);if((Math.sin(A)>0)!==k.front)continue;k.a(1);const X=rx*Math.cos(A);draw(i,X,y+ry*Math.sin(A)+X*tilt)}}
function clock(k,x,y,m,h){x=Math.round(x);y=Math.round(y);k.dot(INK,x-4,y-2,9,5);k.dot(INK,x-2,y-4,5,9);k.dot(INK,x-3,y-3,7,7);k.dot('#f5c04a',x-3,y-1,7,3);k.dot('#f5c04a',x-1,y-3,3,7);k.dot('#f5c04a',x-2,y-2,5,5);k.dot(WHITE,x-2,y-1,5,3);k.dot(WHITE,x-1,y-2,3,5);for(const [v,l] of [[m,2],[h,1]]){const a=TAU*v-Math.PI/2;for(let i=1;i<=l;i++)k.dot(l===2?'#2f3a86':'#e0405a',x+Math.round(i*Math.cos(a)),y+Math.round(i*Math.sin(a)))}k.dot(INK,x,y)}
function planet(k,x,y,r,c,s,ring){x=Math.round(x);y=Math.round(y);const disc=(c,R,ox=0,oy=0)=>{for(let j=-R;j<=R;j++){const w=Math.round(Math.sqrt(R*R+R*.6-j*j));k.dot(c,x-w+ox,y+j+oy,2*w+1)}};disc(INK,r+1);disc(s,r);disc(c,r-1,-1,-1);k.dot(WHITE,x-1,y-r+1);if(ring)for(let i=-r-3;i<=r+3;i++){k.dot(i%3?'#ffe9a8':WHITE,x+i,y+1-Math.round(i*.35))}}

/* ---------- estelas al correr. u: 0 recién puesta, 1 a punto de borrarse. (x,y) es el centro del cuerpo ---------- */
const TAIL={
 'Botones del Gran Hotel':(k,x,y,u)=>{k.dot('#d8303f',x-2,y+7,4,2);k.dot('#ffe08a',x-2,y+9,4)},
 'Barón Topito':(k,x,y,u,i)=>{k.dot(i%2?'#9a5c34':'#6b3d2a',x,y+7-9*Math.sin(u*Math.PI)*H(i),3,2);k.dot('#ffd35a',x+1,y+2-6*u)},
 'Escaladora de plantas':(k,x,y,u,i)=>{k.dot(i%2?'#ffd9a0':'#ff8a3a',x-2,y+3+3*Math.sin(i*.9),4,2);if(i%5===0)k.star('#fff27a',x,y-4,1)},
 'Planta 10':(k,x,y,u,i)=>{k.dot(INK,x-2,y+3-4*(i%2),4,4);k.dot(i%2?'#ff7a3a':'#ffd35a',x-1,y+4-4*(i%2),2,2)},
 'Corazón de magma':(k,x,y,u)=>{k.dot(u<.3?'#fff2a0':u<.6?'#ff8a2b':'#a8323a',x-2,y+7,4,2);k.dot('#ffb02e',x,y+5-9*u,1,2)},
 'Volcancito':(k,x,y,u,i)=>{k.dot(u<.4?'#ffe35a':'#ff5a2a',x,y+4-6*u,3,3);k.a(.5*(1-u));k.dot('#8b6a78',x-1,y-4-9*u,4,3)},
 'Salamandra de ascuas':(k,x,y,u,i)=>{const h=Math.round((1-u)*8);k.dot('#ff4a2a',x-1,y+8-h,4,h);k.dot('#ffb02e',x,y+9-h,2,h);k.dot('#fff2a0',x,y+7-h/2,1,h/2)},
 'Vidrio de obsidiana':(k,x,y,u,i)=>{const h=Math.round((1-u)*(3+i%3*2));if(i%2){k.dot('#3b2b5e',x-1,y+9-h,3,h);k.dot('#c9a8ff',x,y+8-h,1,h)}else k.star('#ff6a4a',x,y+2-5*u,1)},
 'Fénix del cráter':(k,x,y,u,i)=>{k.dot(u<.4?'#fff2a0':'#ff9a2e',x,y-2+4*Math.sin(i*.8),4,2);k.dot('#ff4a2a',x-1,y+4*Math.sin(i*.8),4,2);if(i%5===0)k.icon('feather',x,y+3+4*u)},
 'Medusa de luna':(k,x,y,u,i)=>{k.glow(x,y+2*Math.sin(i),5,'#8ffcff',.7);k.dot(i%2?'#8ffcff':'#ffb3f0',x,y+5*Math.sin(i*.7),2,2)},
 'Farolillo abisal':(k,x,y,u,i)=>{k.dot('#4fd0c8',x-2,y+4*Math.sin(i*.6),4);k.dot('#fff28a',x,y-4*Math.sin(i*.6));if(i%4===0)bubble(k,x,y-6*u,1)},
 'Coral de medianoche':(k,x,y,u,i)=>i%3?bubble(k,x,y+4*Math.sin(i*2)-6*u,i%2,'#ffb8dc'):k.star('#ffd9a0',x,y+4,1),
 'Nautilo de nácar':(k,x,y,u,i)=>{const a=i*.75;k.dot('#ffc48a',x+2*Math.cos(a),y+4*Math.sin(a),2,2);k.dot(WHITE,x-2*Math.cos(a),y-4*Math.sin(a),2)},
 'Escafandra de latón':(k,x,y,u,i)=>{bubble(k,x,y+5*Math.sin(i*2.1)-7*u,i%3);if(i%5===0)k.dot('#ffe35a',x,y+7,2,2)},
 'Fantasma de salón':(k,x,y,u,i)=>{k.a(.5*(1-u));k.dot('#c9b8ff',x-2,y-5+2*Math.sin(i*.6),4,10);k.dot(WHITE,x-1,y-3+2*Math.sin(i*.6),2,5)},
 'Candelabro encantado':(k,x,y,u,i)=>{k.dot(i%2?'#ffe35a':'#c98aff',x,y+5-8*u,2,3);k.dot(WHITE,x,y+7-8*u);k.dot('#6a4a86',x-2,y+8,4)},
 'Vampirín':(k,x,y,u,i)=>{if(i%4===0)k.icon('bat',x,y-2-7*u,i>>2);else{k.dot('#b81f45',x-2,y+3*Math.sin(i),4,2);k.dot('#ff4054',x,y+5)}},
 'Armadura hueca':(k,x,y,u,i)=>{k.dot('#8fe8ff',x-2,y-4+i%2*7,5);k.dot(WHITE,x-1,y-4+i%2*7,2);if(i%3===0)k.star('#ffe35a',x,y+7-5*u,1)},
 'Dama de las telarañas':(k,x,y,u,i)=>{k.dot('#cdbce8',x-2,y-5+(i%4),4);k.dot('#cdbce8',x-2,y+6-(i%4),4);if(i%4===0){k.dot('#a993d6',x,y-5,1,11)}if(i%5===0)k.dot('#ff5f8f',x,y+3*u,2,2)},
 'Cactus en flor':(k,x,y,u,i)=>{if(i%4===0)k.icon('bloom',x,y+5);else{k.dot(i%2?'#ff86c8':'#8fce6a',x,y+3*Math.sin(i*2)+4*u,2,2);k.dot('#fff8b0',x-2,y-3+i%3*3,3)}},
 'Faraón de las dunas':(k,x,y,u,i)=>{k.dot(i%2?'#ffe35a':'#ffb02e',x-2,y+6+Math.sin(i),4,3);k.dot(i%3?'#fff2a0':'#5fe0d0',x,y-3+H(i)*8,2)},
 'Nómada de la tormenta':(k,x,y,u,i)=>{for(let j=0;j<4;j++)k.dot(['#fff1d0','#ffd873','#ff9a5a','#e8694a'][j],x-2,y-6+j*4+2*Math.sin(i*.8+j),4)},
 'Escorpión de ámbar':(k,x,y,u,i)=>{if(i%4===0)k.icon('amber',x,y+4);else k.star(i%2?'#ffe26a':'#c8ff6a',x,y+4*Math.sin(i),i%3?0:1)},
 'Fénec del oasis':(k,x,y,u,i)=>{k.dot('#6ff0ff',x-2,y+7+Math.round(Math.sin(i*.9)),4,2);k.dot(WHITE,x,y+6+Math.round(Math.sin(i*.9)),2);if(i%2)k.dot('#a8f6ff',x,y+3-9*Math.sin(u*Math.PI)*H(i),1,2)},
 'Seta trampolín':(k,x,y,u,i)=>{const h=8*Math.abs(Math.sin(i*.45));k.dot('#ff5f9e',x,y+7-h,3,2);k.dot('#fff0b0',x,y+8);if(i%7===0)k.icon('shroom',x,y+6)},
 'Micelio azul':(k,x,y,u,i)=>{k.dot('#3d7fd0',x-2,y+8,4);if(i%4===0){k.glow(x,y+5,5,'#7dfcff',.8);k.icon('shroomB',x,y+5+3*u)}else k.dot('#7dfcff',x,y+6-9*u)},
 'Oruga de rocío':(k,x,y,u,i)=>{if(i%6===0)k.icon('fly',x,y-3-5*u,i);k.dot('#a8f06a',x-1,y+5+2*Math.sin(i),3);k.dot('#58d66b',x,y+6+2*Math.sin(i),3)},
 'Duende de las esporas':(k,x,y,u,i)=>k.star(['#ff86c8','#6ff0ff','#a8f06a','#ffe35a'][i%4],x,y+6*Math.sin(i*1.3)+3*u,i%2),
 'Disyóquey Pulso':(k,x,y,u,i)=>{const h=2+Math.round(9*(1-u)*Math.abs(Math.sin(i*1.9)));k.dot(i%2?'#ff4fd0':'#2ff6ff',x-1,y+9-h,3,h);k.dot(WHITE,x-1,y+8-h,3)},
 'Zorro holográfico':(k,x,y,u,i)=>{k.dot('#ff4fd8',x-2,y+4*Math.sin(i*.5),4,2);k.dot('#3ff8ff',x-2,y-4*Math.sin(i*.5),4,2)},
 'Motorista nocturno':(k,x,y,u)=>{k.a(.45*(1-u));k.dot('#2ff6ff',x-2,y-4,4,13);k.a(1-u);k.dot(WHITE,x-2,y-5,4);k.dot('#2ff6ff',x-2,y-4,4);k.dot('#ff4f8a',x-2,y+8,4,2)},
 'Invasor de ocho bits':(k,x,y,u,i)=>{const X=Math.round(x/3)*3;k.dot(['#7dff6a','#ff5fc0','#6ff0ff','#ffe35a'][i%4],X,y-4+(i*5)%12,2,2);k.dot('#7dff6a',X,y+8,2)},
 'Piruleta de feria':(k,x,y,u,i)=>{const Y=y+3*Math.sin(i*.6);k.dot(i%2?'#ff7fae':WHITE,x-2,Y,4,4);k.dot(i%2?WHITE:'#5fe8c8',x-2,Y+4,4,2)},
 'Nube de algodón':(k,x,y,u,i)=>{const r=Math.round(3+3*u);k.a(.8*(1-u));k.dot(i%2?'#ffb8dc':'#a8e8ff',x-r/2,y+3*Math.sin(i)-r/2,r,r);k.dot(WHITE,x-1,y+3*Math.sin(i)-1,2)},
 'Magdalena real':(k,x,y,u,i)=>{k.dot('#ff9ec4',x-1,y+6,4,3);k.dot(WHITE,x,y+6,2);k.dot(RAIN[i%6],x,y-4+H(i)*9+3*u,i%2?2:1,i%2?1:2)},
 'Osito de gominola':(k,x,y,u,i)=>{const c=RAIN[i%6];if(i%2)return;k.dot(INK,x-1,y+3,5,6);k.dot(c,x,y+4,3,4);k.dot(WHITE,x,y+4)},
 'Cucurucho derretido':(k,x,y,u,i)=>{k.dot(['#8fe6cf','#ff9fc4','#fff0b0'][Math.floor(i/3)%3],x-2,y+7,4,2);k.dot(WHITE,x-1,y+7);k.dot('#ff7fae',x,y+3*Math.sin(i*2),1,2)},
 'Cuco de medianoche':(k,x,y,u,i)=>{if(i%6===0)k.icon('bird',x,y-2-6*u,i,false);else k.dot(i%3?'#ffd95e':'#3f8f6a',x,y+4*Math.sin(i*.8),i%2?3:1,i%2?1:3)},
 'Guardián de la arena':(k,x,y,u,i)=>{k.dot(i%2?'#ffd35a':'#fff2b0',x-1,y-4+13*Math.min(1,u*1.3)*H(i),2,2);k.dot('#e0b050',x-2,y+8,4)},
 'Cronomante':(k,x,y,u,i)=>{if(i%5===0)clock(k,x,y,i*.2,i*.1);else k.dot(i%2?'#ffe07a':'#8fa8ff',x-1,y+(i%5-2)*3,2)},
 'Conde Péndulo':(k,x,y,u,i)=>{if(i%5===0)k.icon('gear',x,y+4,Math.floor(u*8));else k.dot('#ffcf52',x,y+7*Math.sin(i*.7),2)},
 'Antimateria':(k,x,y,u,i)=>{const Y=5*Math.sin(i*.55);k.dot(WHITE,x-2,y+Y,4,2);k.dot('#b48cff',x-2,y-Y-1,4,4);k.dot(INK,x-2,y-Y,4,2)},
 'Grieta violeta':(k,x,y,u,i)=>{if(i%3)return k.dot('#a86bff',x,y+5*Math.sin(i*3),2);const h=Math.round(8*(1-u));k.dot('#e58cff',x-1,y-h,4,2*h);k.dot('#1a0a33',x,y-h+1,2,Math.max(0,2*h-2))},
 'Astronauta a la deriva':(k,x,y,u,i)=>{k.dot(i%2?'#9a6bff':'#6fd8ff',x-2,y+2+Math.sin(i),4,2);k.star(i%2?WHITE:'#ffe9a8',x,y+6*Math.sin(i*2.1),i%3?0:1)},
 'Ojo del Vacío':(k,x,y,u,i)=>{if(i%5===0)return k.icon('eye',x,y,u>.6?1:0);k.dot('#33245f',x-1,y+3*Math.sin(i),3,3);k.dot('#ff9ff0',x,y+3*Math.sin(i))},
 'Nubecilla con sol':(k,x,y,u,i)=>{const r=Math.round(3+i%3-u*2),Y=y+5+Math.round(1.5*Math.sin(i*1.9));k.dot('#cfe4fb',x-r,Y-r+2,2*r,2*r-1);k.dot(WHITE,x-r+1,Y-r+1,2*r-1,2*r-2);if(i%4===0) k.star('#ffd84a',x,y-3-3*u,1)},
 'Jinete del trueno':(k,x,y,u,i)=>{const z=j=>Math.round(5*(Math.abs((j%8)-4)/2-1)),a=Math.min(z(i),z(i+1)),h=Math.abs(z(i)-z(i+1))+2;k.dot('#7fb0ff',x-2,y+a-1,4,h+2);k.dot('#fff05a',x-1,y+a,2,h);k.dot(WHITE,x-1,y+a);if(i%5===0)k.star('#fff05a',x,y+7,1)},
 'Tras la lluvia':(k,x,y)=>RAIN.forEach((c,j)=>k.dot(c,x-2,y-4+j*2,4,2)),
 'Grulla del alba':(k,x,y,u,i)=>{if(i%6===0)k.icon('crane',x,y-3-4*u,i);else{k.dot(WHITE,x-1,y+4*Math.sin(i*1.4)+4*u,4);k.dot(i%2?'#f04a4f':'#cdd6e8',x,y+1+4*Math.sin(i*1.4)+4*u,2)}},
 'Aeronauta de verano':(k,x,y,u,i)=>{k.dot(RAIN[i%6],x,y+6*Math.sin(i*2.3)+3*u,i%2?3:2,i%2?1:2);if(i%2)k.dot(WHITE,x-1,y,3)}
};
for(const d of N.list)if(!SHOW[d.name]||!TAIL[d.name])throw Error('Falta el efecto de '+d.name);

function aura(g,d,x,y,time,front,still=false,left=false){
 const T=frac((still?1.3:time)/4),k=tools(g,d,T,front,left?-1:1);
 g.save();g.translate(x,y);
 if(!front){glow(g,0,-2,19,d.accent,.56+.18*Math.sin(TAU*T*2));glow(g,0,-1,12,WHITE,.24+.1*Math.sin(TAU*T*2))}
 SHOW[d.name](k);
 g.restore();
}
/* Un punto de la estela: u es su edad de 0 a 1 e index lo distingue de los demás. */
function trailPoint(g,d,x,y,u,index){if(u<0||u>=1)return;const k=tools(g,d,0,true);g.save();k.a(.95*(1-u*u));TAIL[d.name](k,x,y,u,index);g.restore()}

/* Contorno de luz que late y un brillo que recorre la ropa. */
const rims=new Map(),shine=document.createElement('canvas');shine.width=56;shine.height=52;const sg=shine.getContext('2d');
function rim(d,img){if(!rims.has(img)){const c=document.createElement('canvas');c.width=56;c.height=52;const g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=d.accent;g.fillRect(0,0,56,52);rims.set(img,c)}return rims.get(img)}
function body(g,d,x,y,time,pose,still=false,left=false){
 if(still)time=1.3;
 const img=N.sprite2(d,pose,Math.floor(time*8)%PHASES),T=frac(time/4),r=rim(d,img),alpha=g.globalAlpha;
 g.save();g.translate(x,y);if(left)g.scale(-1,1);
 g.globalAlpha=alpha*(.55+.4*Math.sin(TAU*T*2));for(const [a,b] of [[-.5,0],[.5,0],[0,-.5],[0,.5]])g.drawImage(r,a-14,b-25,28,26);
 g.globalAlpha=alpha;
 sg.globalCompositeOperation='copy';sg.drawImage(img,0,0);
 const u=frac(T*2);if(u<.4&&!still){sg.globalCompositeOperation='source-atop';sg.fillStyle='#ffffff70';const p=-26+u/.4*90;sg.beginPath();sg.moveTo(p,0);sg.lineTo(p+5,0);sg.lineTo(p-15,52);sg.lineTo(p-20,52);sg.fill()}
 g.drawImage(shine,-14,-25,28,26);g.restore();
}
/* Prepara los fotogramas al elegir la skin, para no generarlos en mitad de la partida. */
function warm(d){for(let pose=0;pose<3;pose++)for(let f=0;f<PHASES;f++)rim(d,N.sprite2(d,pose,f))}
/* Vista previa con los pies en (x,y). run: largo de la estela dibujada en el sitio (0 = sin estela). */
function draw(g,d,x,y,time,pose=0,run=0,still=false){
 if(still){time=1.3;run=0}
 g.globalAlpha=1;
 if(run)for(let i=17;i>=0;i--){const step=Math.floor(time*24),u=(i+frac(time*24))/18;trailPoint(g,d,x-7-u*run,y-9,u,((step-i)%96+96)%96)}
 aura(g,d,x,y-9,time,false,still);g.globalAlpha=1;
 body(g,d,x,y,time,pose,still);
 aura(g,d,x,y-9,time,true,still);g.globalAlpha=1;
}
Object.assign(N,{aura,trailPoint,body,warm,draw});
})();
