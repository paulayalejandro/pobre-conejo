/* Familia 1 · Hechos de otra cosa. Familia 2 · Mitos y criaturas. */
const FAMILIES=['Hechos de otra cosa','Mitos y criaturas','Personajes imposibles','Naturaleza desatada','Juguetes y realidades rotas'];
const SKINS=[];
const skins=(family,list)=>list.forEach(s=>SKINS.push({...s,family,id:SKINS.length+1}));

const CRANE=['.w......./.ww...ww./..wwwwwss/...wsww../....ws...','......ww./.....ww../w.wwwwsss/.wwssw.../...ss....'];
const patch=(id,a)=>a[floor(N(id)*a.length)];

skins(0,[
{n:'Mil grullas',d:'Conejo de origami con pliegues de papel washi. De su espalda se desdoblan grullas que echan a volar.',bg:['#3b2c5a','#b8506b'],
 b:p=>{const u=floor((p.x+p.y+60)/7),v=floor((p.x-p.y+60)/7),k=(u+v)%3,crease=(p.x+p.y+60)%7===0||(p.x-p.y+60)%7===0;
  const c=mix(['#ffece0','#ff8f86','#e6525f'][k],['#fff6d8','#ffc169','#ef8a3c'][k],.5+.5*w(1,(u+v)*.09));
  if(p.z==='inner')return '#8e2c4f';if(!crease&&k===1&&(p.x+2*p.y+90)%6===0)return '#ffe6b0';return crease?mix(c,'#ffffff',.45):p.l<0?mix(c,'#7a2348',.35):c},
 back(){for(const i of range(4)){const u=f(1,i/4),x=-8-34*u+4*sin(u*9+i),y=-12-50*ease(u);const q=u<.16?0:1;
   A(min(1,(1-u)*4),()=>q?S(CRANE[floor(t*7+i)%2],x-4,y-3,{w:['#fff6ea','#ffb347','#8fd8ff','#ff8fa8'][i],s:['#d8b8b0','#c9672a','#4f8fd0','#c24468'][i]}):P(['#fff6ea','#ffb347','#8fd8ff','#ff8fa8'][i],[[x-4,y],[x,y-4],[x+4,y],[x,y+4]]))}},
 front(){for(const i of range(6)){const u=f(1,i/6);A(sin(u*PI),()=>R('#fff2c9',-16+i*7+3*w(1,i*.3),-2-24*u,2,1))}}},

{n:'Vidriera viva',d:'Cristales emplomados que se encienden por turnos. La luz lo atraviesa y pinta el suelo de colores.',bg:['#120f2c','#2c2358'],o:{outline:'#0c0a18',eye:'#fff7c2',glint:null},
 back(){D('#0c0a18',1,-20,23);for(const i of range(8)){const a=TAU*i/8+PI/8,c=SPECTRUM[i%7];const col=mix(c,'#0c0a18',.42-.3*w(1,i/8));P(col,[[1+4*cos(a),-20+4*sin(a)],[1+16*cos(a-.33),-20+16*sin(a-.33)],[1+21*cos(a),-20+21*sin(a)],[1+16*cos(a+.33),-20+16*sin(a+.33)]]);R(mix(col,'#ffffff',.4),1+17*cos(a),-20+17*sin(a),2,2)}E('#5b5678',1,-20,22,22);},
 ground(){add(()=>{for(const i of range(9)){const x=-34+i*8+3*w(1,i*.2);A(.35+.3*w(1,i*.23),()=>P(SPECTRUM[(i*3)%7],[[x,1],[x+7,1],[x+11,7],[x+4,7]]))}})},
 b:p=>{const v=vor(p.x+40,p.y+60,6.5,3);if(v.e<1.05)return '#17142a';const c=patch(v.id,['#ff3d5e','#ffb01f','#22c57a','#1fa9ff','#8d53ff','#ff6fd0','#ffe76a']);
  const s=max(0,1-abs(frac((p.x-p.y+50)/80-t/LOOP)-.5)*6);return mix(mix(c,'#ffffff',.55*s),'#170f38',p.l<0?.3:.1*N(v.id+3))},
 front(){for(const i of range(5))A(max(0,w(2,i*.21)),()=>star('#fff8d0',[-9,0,5,10,7][i],[-7,-25,-13,-6,-29][i],1))}},

{n:'Kintsugi',d:'Porcelana negra rota y recompuesta con oro líquido. Los pedazos se separan y vuelven a encajar.',bg:['#241a22','#6b4a3a'],o:{outline:'#0d0b12',eye:'#ffd978',shift:p=>{const v=vor(p.x+40,p.y+70,9,11),s=max(0,w(1,.6))**2;return[(N(v.id)-.5)*7*s,(N(v.id+5)-.5)*7*s]}},
 back(){const s=max(0,w(1,.6))**2;A(s*.9,()=>{G('#ffb931',1,-12,20);G('#fff2b0',2,-12,9)})},
 b:p=>{const v=vor(p.x+40,p.y+70,9,11);if(v.e<1.25){const u=frac(p.y/30+p.x/50-t/2);return u<.2?'#fffbd6':u<.45?'#ffe07a':'#e2a02c'}
  if(p.z==='inner')return '#5c2b33';const lac=(p.x+3)**2/40+(p.y+16)**2/14<1&&p.y<-14;return p.up?'#8893ad':lac?'#3f4560':p.l<0?'#10121d':'#212537'},
 front(){for(const i of range(7)){const u=f(1,i/7);A(1-u,()=>R(i%2?'#ffd65c':'#fff4b8',[-9,-3,4,9,1,-6,7][i],-6+u*9,1,2))}
  for(const i of range(4)){const u=f(2,i/4),a=i*1.7;A(u,()=>star('#ffd65c',2+(1-u)*24*cos(a),-14+(1-u)*20*sin(a),1))}}},

{n:'Tinta sumi-e',d:'Un trazo de tinta que nunca termina de secarse. Un pincel invisible dibuja su círculo zen una y otra vez.',bg:['#efe4cd','#d9c7a4'],o:{outline:'#2b2830',eye:'#ff3b30',glint:null,nose:'#ff3b30'},
 back(){const u=f(1),k=u<.55?ease(u/.55):1,al=u>.8?(1-u)/.2:1;A(al,()=>{for(let i=0;i<150*k;i++){const a=-2+i/150*5.9,r=25+sin(i*.13),th=3.6-2.4*i/150;if(i>95&&N(i)<.4)continue;D(i%9<2?'#4a4650':'#1d1a22',1+r*cos(a),-20+r*.95*sin(a),th*.55)}});
  if(u>.55)A(al,()=>{R('#d8322b',22,-8,7,7);R('#ffe9d8',24,-7,1,5);R('#ffe9d8',26,-7,1,5);R('#ffe9d8',23,-5,5,1)})},
 b:p=>{const v=noise(p.x*.22+9,p.y*.3+w(1,p.x*.02)*.7+20);if(p.z==='inner')return '#8d8790';if(p.z==='tail')return mix('#57525e','#a9a3a8',v);return v>.68?'#77717d':v>.5?'#48434f':v>.3?'#29252f':'#141118'},
 front(){for(const i of range(6)){const u=f(1,i/6),x=[-10,-5,1,6,10,-2][i];A(1-u*.7,()=>{R('#1d1a22',x,-3+u*10,2,3-round(u*2));if(u>.7)R('#1d1a22',x-2,5,6,1)})}
  for(const i of range(8)){const u=f(1,i/8);A(sin(u*PI)*.8,()=>D('#1d1a22',-4+18*sin(i*2.3)*(1-u*.5),-22-20*u,(1-u)*1.6))}}},

{n:'Ámbar prehistórico',d:'Resina dorada translúcida con un mosquito, un helecho y burbujas de hace millones de años dentro.',bg:['#28201a','#6e4a21'],o:{outline:'#6b3208',eye:'#5b2606',glint:'#fff6c4',nose:'#c1440e'},
 back(){G('#ffae2b',1,-14,26,.55+.1*w(1))},
 b:p=>{const d=(p.y+30)/30,s=frac((p.x+p.y*.6+40)/46-t/LOOP);let c=ramp(['#ffe58a','#ffc136','#f08a12','#b84f0a'],d*.85+(p.l<0?.18:0)-(p.up?.2:0));if(s<.09)c=mix(c,'#fffbe0',.6);return c},
 front(){const K='#6a2c07';L(K,-6,-3,-2,-9);for(const i of range(4)){R(K,-7+i,-5-i*1.5,1);R(K,-3+i,-4-i*1.5,2)}
  const y=-7+.8*w(2);R('#4a1c06',3,y,5,2);R('#4a1c06',8,y-1,2,2);L('#7b3a0c',4,y+2,3,y+4);L('#7b3a0c',7,y+2,8,y+4);A(.7,()=>{L('#fff0b0',4,y-1,1,y-3);L('#fff0b0',6,y-1,5,y-4)});R(K,10,y,2,1);
  for(const i of range(6)){const u=f(1,i/6);A(.7*sin(u*PI),()=>{const x=[-9,-1,6,10,2,-4][i];R('#fff8d2',x,-3-13*u,2,1);R('#fff8d2',x,-2-13*u,1)})}
  R('#fffbe2',0,-19,4,1);R('#fffbe2',-2,-18,2,2);R('#fff4be',-1,-28,1,4);R('#fff4be',7,-28,1,4);
  for(const i of range(3)){const u=f(1,i/3),x=[-9,0,9][i],s=min(1,u*2);if(u<.5){R('#d9780f',x,-1,2,1+s*4);R('#ffd35a',x,2+s*2,2,2)}else{const q=(u-.5)*2;A(1-q,()=>{R('#d9780f',x,3+q*3,2,2);})}}}},

{n:'Mercurio',d:'Metal líquido con reflejos que corren. Las gotas del suelo se arrastran hasta él y saltan a su cuerpo.',bg:['#1c2540','#56709a'],o:{outline:'#222a44',eye:'#101426'},
 ground(){for(const r of [0,.33,.66]){const u=f(2,r);A((1-u)*.7,()=>E('#dcebff',0,2,10+24*u,1+3*u))}P('#8f9fbc',[[-19,2],[-9,0],[12,0],[20,2],[10,5],[-12,5]]);R('#f4fbff',-10,1,9);R('#d3e2f5',2,3,8)},
 b:p=>{const v=frac(p.y/11+.32*sin(p.x*.28+TAU*t/LOOP)+.12*sin(p.y*.5)-t/LOOP*2);const c=v<.12?'#ffffff':v<.3?'#dce8f8':v<.48?'#9fb0cd':v<.62?'#4d5a7c':v<.72?'#28304e':v<.86?'#7d8fb2':'#c4d3ea';return p.up?'#ffffff':p.l<0?mix(c,'#2b3454',.4):c},
 front(){for(const i of range(6)){const u=f(1,i/6),s=i%2?1:-1,x0=s*(38-4*i%9);let x,y;if(u<.6){x=x0+(s*15-x0)*ease(u/.6);y=2}else{const q=(u-.6)/.4;x=s*15*(1-q);y=2-26*sin(q*2.2)*(1-.45*q)}const r=u<.6?2.3:2.3*(1.15-(u-.6)*2);if(r>.4){D('#222a44',x,y,r+1);D('#a9bad6',x,y,r);R('#ffffff',x-1,y-1,2,1)}}
  R('#ffffff',-1,-19,4,1);R('#ffffff',-8,-9,3,1)}},

{n:'Globoflexia',d:'Retorcido a mano por un payaso. Rechina, brilla y suelta globitos que explotan en chispas.',bg:['#3d7fd1','#a9e0f5'],
 paint(){const puff=(x,y,rx,ry,c)=>{const q=.4*w(2,x*.03);rx+=q;ry-=q*.5;for(let j=-ceil(ry)-1;j<=ry+1;j++)for(let i=-ceil(rx)-1;i<=rx+1;i++){const a=(i/rx)**2+(j/ry)**2,b=(i/(rx+1))**2+(j/(ry+1))**2;if(a<=1)R(a>.62&&(i+j>0)?mix(c,'#3b0d4d',.32):(i/rx+.42)**2*7+(j/ry+.48)**2*9<1?'#ffffff':(i/rx+.25)**2+(j/ry+.3)**2<.28?mix(c,'#ffffff',.42):c,x+i,y+j);else if(b<=1)R('#4a1550',x+i,y+j)}};
  const s=pose===1?2:pose===2?3:0,e=1.2*w(2);
  puff(-6-s,-2,3.2,2.6,'#ff4f7b');puff(7+s,-2,3.2,2.6,'#ff4f7b');puff(-13,-9+e*.4,3,3,'#ffe14d');puff(-3,-8,9,5,'#ff5f8a');
  puff(-1+e*.4,-26,2.7,6.5,'#3ecbff');puff(7+e,-26,2.7,6.5,'#54e07a');puff(4,-16,9.5,5.6,'#ff5f8a');puff(5,-10,3,2,'#ffe14d');
  puff(14,-14,1.7,1.5,'#ffe14d');R('#1b1530',8,-18,2,4);R('#ffffff',8,-18);R('#ffd7e2',9,-12,3,1);L('#4a1550',-17,-9,-19,-7)},
 back(){for(const i of range(4)){const u=f(1,i/4),c=['#ffe14d','#3ecbff','#ff7fb0','#8dfa9b'][i],x=-24+16*i+3*w(1,i*.3),y=-6-58*u;if(u<.86){A(min(1,u*6),()=>{L('#ffffff',x,y+4,x+w(2,i)*2,y+11);D('#4a1550',x,y,4);D(c,x,y,3);R('#ffffff',x-1,y-2,1,2)})}else{const q=(u-.86)/.14;A(1-q,()=>{for(const k of range(8))R(c,x+(3+6*q)*cos(k*.785),y+(3+6*q)*sin(k*.785),2,1)})}}}},

{n:'Peluche remendado',d:'Retales de cuadros, lunares y pana. Una aguja encantada lo cose sin parar mientras se le escapa el relleno.',bg:['#5b4636','#c79a6c'],o:{outline:'#4a2f2a',eye:'#e6d9c0',glint:null,nose:'#b03a48'},
 b:p=>{const v=vor(p.x+44,p.y+66,10,21),k=floor(N(v.id)*5),X=p.x+60,Y=p.y+60;if(v.e<1)return (X+Y)%3?'#6a4034':'#fff2d8';
  const c=[()=>(X%4<2)!==(Y%4<2)?'#e2574c':'#f6d7b0',()=>X%4===1&&Y%4===1||X%4===3&&Y%4===3?'#fff7e2':'#4f8bb8',()=>X%3===0?'#8c6bb0':'#b590d6',()=>Y%4===0?'#6d8f3f':(X+Y)%5===0?'#b9d27a':'#94b757',()=>N(X*7+Y*13)<.3?'#d3a05a':'#e8bd7a'][k]();return p.l<0?mix(c,'#4a2430',.3):p.up?mix(c,'#ffffff',.25):c},
 front(){D('#4a2f2a',9,-15,2.7);D('#e6d9c0',9,-15,1.8);R('#4a2f2a',8,-16);R('#4a2f2a',10,-14);
  const path=u=>{const a=TAU*u;return[1+21*cos(a),-13+13*sin(a)+2*sin(5*a)]};const u=f(1);let pr=path(u-.5);for(let i=1;i<=46;i++){const q=path(u-.5+i*.0108);if(floor((i+floor(t*0))/3)%3)A(i/46,()=>L('#ff4b57',...pr,...q));pr=q}
  const [x,y]=path(u),[x2,y2]=path(u+.045);L('#3d3a4a',x+1,y+1,x2+1,y2+1);L('#f3f7ff',x,y,x2,y2);
  for(const i of range(4)){const q=f(1,i/4);A(1-q,()=>{D('#fffaf0',-12-8*q+i,-8-14*q,2-q);D('#fffaf0',-13-8*q+i,-7-14*q,1.2)})}
  R('#fffaf0',-9,-10,3,2);R('#fffaf0',-8,-12,2,2)}},

{n:'Mosaico bizantino',d:'Cientos de teselas de vidrio y pan de oro. Una ola las hace girar y otras llegan volando a completar el dibujo.',bg:['#1c2233','#4b3a5e'],o:{outline:'#4a3a2c',eye:'#1a1030'},
 back(){D('#7a5a1e',4,-17,15.5);for(let r=4;r<15;r+=3)for(let i=0;i<r*2.1;i++){const a=TAU*i/floor(r*2.1);R(step(['#b57d1e','#ffcf4a','#ffe99a','#e2a12c'],frac(N(i*r)+t/LOOP)),4+r*cos(a)-1,-17+r*sin(a)-1,2,2)}E('#c43b3b',4,-17,15,15)},
 b:p=>{const X=p.x+42,Y=p.y+60;if(X%3===0||Y%3===0)return p.up?'#c9b48a':'#8d7a5e';const i=floor(X/3),j=floor(Y/3),k=i*31+j*17,wv=frac((i+j)/22-t/LOOP),flip=wv<.16;
  if(flip)return wv<.05?'#fffbe0':wv<.1?'#ffd75a':'#c98d1e';const z=p.z==='ear'||p.z==='head'?['#2f7fd6','#4fa8ee','#1f56a8','#76d0ff']:p.z==='inner'||p.z==='tail'?['#ff6d6d','#d9364a','#ffa28a']:['#17a08a','#2fc7a4','#0e6f73','#8ce3c0'];return patch(k,z)},
 front(){for(const i of range(12)){const u=f(1,i/12),a=i*2.4,r=34*(1-ease(u))+3;A(min(1,u*3)*(u>.92?0:1),()=>{const x=1+r*cos(a+u),y=-14+r*.8*sin(a+u);R('#3a2c22',x-1,y-1,4,4);R(['#ffd75a','#4fa8ee','#ff6d6d','#2fc7a4'][i%4],x,y,2,2)})}}},

{n:'Cirio de medianoche',d:'Cera que gotea por todo el cuerpo y una llama viva en cada oreja. Se consume, pero nunca se acaba.',bg:['#150f22','#40233f'],o:{outline:'#4c2230',eye:'#3b1220',nose:'#ff7a5c'},
 back(){const k=.75+.12*w(8)+.08*w(13);G('#ff9b3a',3,-34,26*k,.75);G('#ffd98a',3,-34,12*k,.8)},
 ground(){P('#d9b89a',[[-20,3],[-12,0],[10,0],[19,2],[14,5],[-14,5]]);R('#ffeeda',-12,1,14);R('#ffeeda',5,3,6)},
 b:p=>{const h=clamp((p.y+30)/32),drip=(p.y+30)<14+6*sin(p.x*1.3)+3*sin(p.x*.7+2);let c=ramp(['#fff3c8','#ffd9a0','#f3b98d','#cf7f7f','#a4546a'],h+(p.l<0?.16:0));return drip&&p.z!=='inner'?mix(c,'#fffbea',.4):c},
 front(){for(const [i,x] of [[0,-1],[1,7]]){const s=.8*w(6,i*.4)+.4*w(11,i),h=8+1.5*w(9,i*.3);L('#3b1a22',x,-31,x,-33);for(let j=0;j<h;j++){const v=j/h,q=2.6*sin(PI*min(1,v*.75+.25))*(1-v*.55),X=x+s*v*2;R('#ff7a1f',X-q,-33-j,2*q+1);if(v<.7)R('#ffd24a',X-q*.55,-32.5-j,q*1.1+1);if(v<.35)R('#fffbe0',X-.4,-32-j,1)}}
  for(const i of range(7)){const u=f(1,i/7),x=[-10,-6,-1,3,8,11,-3][i],y0=[-9,-11,-4,-10,-9,-7,-26][i],y=y0+u*(i===6?6:9);A(u>.85?(1-u)/.15:1,()=>{R('#fff3d8',x,y0,2,y-y0+1);R('#ffffff',x,y,2,2)})}
  for(const i of range(6)){const u=f(1,i/6);A((1-u)*.9,()=>R(i%2?'#ffb545':'#ff6a3a',(i%2?7:-1)+5*sin(u*7+i),-40-10*u))}}},
]);

const snake=(x0,y0,ang,len,amp,ph,cols,r=1.7,o)=>{const pts=range(len).map(i=>{const u=i/len,a=ang,s=amp*u*sin(i*.42-TAU*t/LOOP*3+ph);return[x0+cos(a)*i-sin(a)*s,y0+sin(a)*i+cos(a)*s]});tube(pts,u=>r*(1-.35*u),cols,o);return pts.at(-1)};

skins(1,[
{n:'Quimera',d:'Melena de león, cuernos de carnero y una cola que es una serpiente con ideas propias.',bg:['#46304a','#d08a4e'],
 b:p=>{const c=p.z==='foot'?['#6d5140','#4d372e','#38251f']:p.z==='inner'?['#c96a4a','#c96a4a','#9c4636']:['#ffd58a','#e8a950','#b9752f'];return N(p.x*7+p.y*31)<.13&&p.z!=='foot'?c[2]:tone(p,c)},
 back(){const [x,y]=snake(-11,-7,-2.25+.12*w(1),24,5,0,u=>u*24%5<2?'#c8f05a':'#3c9a48',2);const m=w(3)>.3;D('#1c1730',x,y,4);D('#4bb356',x,y,3);R('#fff36b',x-2,y-2,2,2);R('#1c1730',x-2,y-1);if(m)L('#ff4668',x-3,y,x-8,y-1+w(8))},
 front(){for(let i=0;i<22;i++){const a=PI*.32+i/21*PI*1.28,r=9.5+(i%2)*3+w(2,i*.13);const x=2+r*.95*cos(a),y=-14+r*.85*sin(a);if(x>8)continue;D('#4a1a20',x,y,2.7)}for(let i=0;i<22;i++){const a=PI*.32+i/21*PI*1.28,r=9+(i%2)*3+w(2,i*.13);const x=2+r*.95*cos(a),y=-14+r*.85*sin(a);if(x>7)continue;D(i%3?'#b5402c':'#e0662f',x,y,1.8);R('#ff9d4a',x-1,y-1)}
  const horn=(cx,cy,s)=>{const pts=range(26).map(i=>{const a=-.6-i*.2,r=6.2-i*.16;return[cx-s*r*cos(a)*.9,cy+r*sin(a)]});tube(pts,u=>2.1*(1-.6*u),(u,i)=>i%4<2?'#f3dfb4':'#bd9560','#402a24')};horn(-3,-18,1);
  const b=f(2);if(b<.45)A(1-b,()=>{for(const i of range(5))D(i%2?'#ffd84a':'#ff7a2a',15+b*26+i*1.5,-11-b*5+i%3,2.4-b*3)})}},

{n:'Kraken de bolsillo',d:'Ocho tentáculos asoman bajo su barriga, y uno zarandea un barquito que nunca llega a puerto.',bg:['#0d2438','#1d6a78'],o:{outline:'#1b0f33',eye:'#fff27a',glint:null},
 back(){for(const i of [0,1,2,3]){const a=-PI+.35+i*.28+.1*w(1,i*.2);snake(-6+i*2,-4,a,25-i*2,6,i*1.6,u=>mix('#7c3cc0','#ff7eb6',u),2.6,'#1b0f33')}
  const [x,y]=snake(6,-5,-.62+.1*w(1),25,5,2,u=>mix('#7c3cc0','#ff7eb6',u),2.5,'#1b0f33');const r=.18*w(2);g.save();g.translate(round(x),round(y)-3);g.rotate(r);P('#6b3d22',[[-7,0],[7,0],[4,4],[-4,4]]);R('#b9743c',-7,0,14,1);R('#3b2216',0,-10,1,10);P('#fff4dc',[[-5,-9],[5,-9],[6,-2],[-6,-2]]);R('#e2434b',-5,-6,11,2);g.restore()},
 b:p=>{const v=vor(p.x+40,p.y+60,5,4),pul=.5+.5*w(1,N(v.id));if(p.z==='inner')return '#ff8fbd';if(v.e>2.6)return mix('#a45be0','#6ff3e0',pul);return tone(p,['#a964e6','#7c3cc0','#4d2390'])},
 front(){for(const i of [0,1,2]){const pts=snake(-7+i*7,-3,.9-i*.35+.15*w(1,i*.3),13,4,i*2,u=>mix('#8a47cf','#ff9cc6',u),2.2,'#1b0f33')}
  for(const i of range(7)){const u=f(1,i/7);A(sin(u*PI),()=>{const x=-22+i*8+2*w(3,i),y=-4-48*u;R('#b9fbff',x,y,3,1);R('#b9fbff',x-1,y+1,1,2);R('#b9fbff',x+3,y+1,1,2);R('#ffffff',x,y+1);R('#b9fbff',x,y+3,3,1)})}}},

{n:'Doctor de la peste',d:'Máscara de pico, un cuervo en el lomo y un incensario que balancea un humo verde muy poco recomendable.',bg:['#1f2a26','#5e7350'],o:{outline:'#0e0c12',eye:'#2a2530',glint:null,nose:'#2a2530'},
 b:p=>{if(p.z==='ear'||p.z==='inner')return tone(p,['#6d6672','#47414e','#2f2a36']);if(p.y>-11){const fold=(p.x+40)%5===0;return fold?'#16131c':tone(p,['#4a4454','#2f2a38','#1d1924'])}return tone(p,['#5a5362','#3a3442','#26212d'])},
 back(){const a=.75*w(1),x0=-9,y0=-20,x=x0-6+24*sin(a-.55),y=y0+22*cos(a-.55);for(let i=0;i<9;i++)R(i%2?'#ffd77a':'#a9782c',x0+(x-x0)*i/9,y0+(y-y0)*i/9,1,2);
  for(const i of range(12)){const u=f(1,i/12);A((1-u)*.7,()=>D(i%3?'#7ee04e':'#c9ff7a',x-10*u+5*sin(u*8+i),y-3-32*u,1.4+3.4*u))}D('#3b2612',x,y+1,4);D('#d79b36',x,y+1,3);R('#fff0a8',x-2,y,2,1);R('#4a2f12',x-2,y+2,5,1);R('#adff5c',x-1,y+2,1,1);R('#adff5c',x+1,y+2)},
 front(){P('#0e0c12',[[8,-20],[13,-18],[25,-9],[24,-7],[9,-9]]);P('#c9a474',[[9,-19],[13,-17],[23,-9],[10,-10]]);P('#8f6b45',[[11,-12],[23,-9],[10,-10]]);L('#f2d6a2',11,-18,17,-14);R('#5b3f28',16,-12);R('#5b3f28',18,-11);
  D('#3b2612',7,-15,4);D('#d79b36',7,-15,3.2);D('#a21c2c',7,-15,2);R('#ffb3a0',6,-17,2,1);A(.5+.5*w(2),()=>G('#ff4a4a',7,-15,5));
  R('#0e0c12',-11,-23,29,4);R('#37303f',-10,-22,27,2);R('#574e61',-10,-22,18,1);P('#0e0c12',[[-5,-23],[11,-23],[9,-31],[-3,-31]]);R('#37303f',-3,-30,12,7);R('#8a2230',-4,-25,14,2);R('#574e61',-3,-30,2,5);
  for(const x of [-2,6]){P('#0e0c12',[[x-2,-30],[x+4,-30],[x+4,-39],[x+2,-41],[x,-41],[x-2,-39]]);R('#6d6672',x-1,-39,4,9);R('#47414e',x+2,-39,1,9);R('#a8687c',x+1,-38,1,7)}
  const h=w(3)>.75;S(h?'...kk.../..kkkky./.kkkkk../kkkbk.../kkbk..../.y.y....':'....kk../...kkkky/.kkkkk../kkkbk.../kkbk..../.y.y....',-19,-18,{k:'#2d2742',b:'#6f63a0',y:'#ffb93a'},{o:'#0b0910',flip:true});R('#ff4a4a',h?-15:-16,-17)}},

{n:'Catrina',d:'Huesos de azúcar pintados a mano, corona de cempasúchil y velas que se encienden a su paso.',bg:['#2a1038','#a1366f'],o:{outline:'#0f0a18',eye:'#ff2f7d',glint:'#ffd9ec',nose:'#1b1026'},
 b:p=>{if(bone(p))return p.y<-10&&p.y>-20?(p.l<0?'#e6d6e0':'#fffaf2'):p.l<0?'#cdbccf':'#f6ecec';return p.z==='inner'?'#48204c':tone(p,['#3c2a50','#231733','#160e22'])},
 ground(){for(const [i,x] of [[0,-32],[1,-25],[2,24],[3,31]]){const h=[7,4,5,8][i];R('#0f0a18',x-2,3-h,5,h+1);R(['#ff6fa8','#ffd24a','#5fe0d0','#ff8a3a'][i],x-1,3-h,3,h);const q=w(7,i*.3)*.7;G('#ffb545',x,-h,8,.55);R('#ffe58a',x+q*.5,-1-h,1,3);R('#ff8a2a',x-1+q,-h,3,2)}},
 front(){const F=[['#ff3f86',5,-13],['#24c7b7',2,-16],['#ffb01f',-3,-14]];for(const [c,x,y] of F){R(c,x-1,y);R(c,x+1,y);R(c,x,y-1);R(c,x,y+1)}for(const i of range(6)){const a=i*TAU/6;R(i%2?'#24c7b7':'#ffb01f',8.5+3*cos(a),-15.5+3.4*sin(a))}R('#ff3f86',4,-19);R('#24c7b7',10,-19);
  for(const [i,x,y,r] of [[0,-6,-20,3],[1,0,-22,3.6],[2,7,-22,3.6],[3,13,-20,3],[4,3.5,-20,2.6]]){D('#5a1c10',x,y,r+1);for(let k=0;k<9;k++){const a=k*.7+i;D(k%2?'#ff8a1f':'#ffb52e',x+r*.6*cos(a),y+r*.6*sin(a),1.2)}R('#fff0a0',x-1,y-1,2,2)}
  for(const i of range(9)){const u=f(1,i/9),a=u*7+i*.7,r=12+16*u;A(sin(u*PI),()=>{R(i%2?'#ffa51f':'#ff5e9c',r*cos(a),-6-40*u+4*sin(a),2,2);R('#ffe27a',r*cos(a),-6-40*u+4*sin(a))})}}},

{n:'Hidra de dos orejas',d:'Sus orejas son dos cabezas de dragón que no se llevan bien: una escupe fuego y la otra, ácido.',bg:['#132a2c','#3b7a55'],o:{eye:'#ffe45c',glint:null},
 b:p=>{if(p.z==='ear'||p.z==='inner')return null;const X=p.x+40,Y=p.y+60,s=(X+(Y%4<2?0:2))%4===0||Y%2===0&&(X+Y)%4===1;if(p.y>-7&&p.x>-7&&p.x<9&&p.z==='body')return Y%2?'#ffe9a8':'#d9b465';return s?tone(p,['#39c486','#148a68','#0c5a54']):tone(p,['#7bf0a8','#25ab78','#127062'])},
 front(){for(const [i,x,c,d,e] of [[0,-2,'#25ab78',['#ff5a1f','#ffd84a'],-1],[1,7,'#3a86c8',['#9dff3a','#eaffa8'],1]]){const lean=3*w(1,i*.45)+(i?4:-4),pts=range(17).map(j=>{const u=j/17;return[x+lean*u*u*1.4+2*sin(u*4+TAU*t/LOOP*2+i*2),-18-j*1.05]});tube(pts,u=>2.8-u*.7,(u,j)=>j%3?c:mix(c,'#0a3040',.35));for(const j of [3,7,11])R('#ffd34a',pts[j][0]-(i?3:-2),pts[j][1]);
   const [hx,hy]=pts.at(-1),fr=f(2,i*.5),open=fr<.4,k=i?1:-1;const pal={g:c,l:mix(c,'#ffffff',.45),y:'#ffef6a',k:'#1c1730',t:'#ffffff',h:'#ffe1a0',r:'#c22b4a'};
   S(open?'h......./.hgg..../ggggggg./glykgggg/ggggrtr./gggrr.../.gggggg.':'h......./.hgg..../ggggggg./glykgggg/ggggggg./.ggttgg.',i?hx-3:hx-4,hy-6,pal,{flip:!i});
   if(open){const q=fr/.4;for(const n of range(8)){const v=(n+q*3)/11;A((1-v)*(1-q*.4),()=>D(n%2?d[0]:d[1],hx+k*(6+v*18*(.5+q)),hy-1+3*sin(n*2+t*9)*v+(i?v*9:-v*3),.9+2.4*v))}}}
  R('#ffd34a',-10,-12);R('#ffd34a',-6,-13);R('#ffd34a',-13,-10)}},

{n:'Gólem de ruinas',d:'Bloques de templo, musgo y runas que se encienden en orden. Las piedras del suelo levitan y se le unen.',bg:['#23323a','#7b8f7a'],o:{outline:'#1d1f27',eye:'#6dfff0',glint:'#ffffff',nose:'#5a626b',shift:p=>{const i=floor((p.y+60)/6),j=floor((p.x+60+(i%2)*4)/8);return[.9*w(1,N(i*9+j)),1.1*w(1,N(i+j*7))]}},
 b:p=>{const i=floor((p.y+60)/6),j=floor((p.x+60+(i%2)*4)/8),e=(p.y+60)%6===5||(p.x+60+(i%2)*4)%8===7,h=(p.y+60)%6===0;if(p.up&&N(p.x+50)<.8||(p.y+60)%6===1&&p.up)return N(p.x*3+80)<.5?'#8fce4e':'#5c9b3c';if(e)return '#2e333d';const c=patch(i*13+j,['#a3a99f','#8b9390','#b3ab96']);return h?mix(c,'#ffffff',.3):N(p.x*5+p.y*17)<.12?mix(c,'#2e333d',.35):p.l<0?mix(c,'#39404b',.4):c},
 back(){for(const i of range(7)){const u=f(1,i/7),s=i%2?1:-1,x=s*(30-12*ease(u)+i%3*3),y=2-34*ease(u),r=3-u;A(u>.85?(1-u)/.15:1,()=>{R('#1d1f27',x-r-1,y-r-1,2*r+3,2*r+2);R('#8b9390',x-r,y-r,2*r+1,2*r);R('#c5cabb',x-r,y-r,2*r+1,1);if(i%3===0)R('#6dfff0',x,y-1,1,2)})}},
 front(){const G1=[[-7,-8,'a.a/.a./a.a'],[-1,-8,'aaa/a../aa.'],[5,-8,'.a./aaa/.a.'],[1,-17,'a../aaa/..a'],[-3,-26,'a/a/a'],[6,-26,'a/a/a']];G1.forEach(([x,y,r],i)=>{const k=max(0,w(1,-i/6))**1.5;S(r,x,y,{a:mix('#4b5a60','#7dfff2',k)},{o:null});if(k>.3)G('#4ff5e6',x+1,y+1,6,k*.7)});
  L('#5c9b3c',-9,-6,-10,-1+w(1));L('#8fce4e',11,-9,12,-4+w(1,.4));R('#ff9ac0',-10,0+w(1))}},

{n:'Momia del faraón',d:'Vendas que se desenrollan, tocado de oro y lapislázuli y una fila de escarabajos que entra y sale de su cuerpo.',bg:['#3a2438','#d8944a'],o:{outline:'#3d2a22',eye:'#6dffb0',glint:'#e9fff2',nose:'#2b1a1c'},
 b:p=>{const v=p.y+60+round(p.x*.28+1.4*sin(p.x*.4)),k=(v%5+5)%5;if(p.z==='inner')return '#6b4636';if(p.y>-18&&p.y<-12&&p.x>4&&p.z==='head')return '#2b1a1c';if(k===0)return '#8d6d4a';if(N(v*3+floor((p.x+30)/9))<.12)return '#4a3028';return k===1||p.up?'#fff3d2':p.l<0?'#c5a679':'#ead6a8'},
 back(){for(const i of range(3)){const pts=range(26).map(j=>[-11-j*.95,-15+i*6+(.3+j*.09)*sin(j*.33-TAU*t/LOOP*2+i*.7)-j*(.55-i*.25)]);pts.forEach(([x,y],j)=>{R('#3d2a22',x,y-1,1,5);R(j%6===0?'#a98a5e':'#ead6a8',x,y,1,3)})}},
 front(){P('#3d2a22',[[-6,-22],[12,-22],[13,-19],[-4,-18],[-8,-6],[-13,-5]]);for(let y=-21;y<-6;y++){const x0=-6-max(0,(y+18)*.5),x1=y<-18?12:-4-max(0,(y+18)*.33);for(let x=round(x0);x<x1;x++)R(((y-(y<-18?0:x*.3)|0)+60)%4<2?'#ffcf3f':'#2456c4',x,y)}R('#fff0a0',-5,-21,16,1);
  const y=-26+.4*w(2);tube([[11,-19],[13,-21],[13,-23],[12,-25],[13,-27]],()=>1.2,['#ffcf3f','#fff0a0']);R('#ff3b4a',14,-28);
  for(const i of range(5)){const u=f(1,i/5),x=-38+76*u,on=x>-13&&x<11,sy=on?-1-10*sin((x+13)/24*PI):4;S(floor(t*10+i)%2?'.cc./cbbc/.cc.':'c..c/.bb./cbbc',x,sy-3,{b:'#1fd0c0',c:'#0d5f78'},{o:'#0c1d2e'})}
  G('#4dffa0',9,-15,6,.4+.3*w(2))}},

{n:'Gorgona',d:'Seis serpientes por melena. Una ola de piedra le recorre el cuerpo y se deshace en polvo antes de llegar a los ojos.',bg:['#1b2b38','#5a8f7c'],o:{eye:'#fff04a',glint:null,nose:'#ff7d8f'},
 b:p=>{const y=-34+40*(.5-.5*cos(TAU*t/LOOP))+2*sin(p.x*.9),stone=p.y>y&&p.y>-13,X=p.x+40,Y=p.y+60;if(p.z==='inner')return '#e88fa0';if(stone){const c=N(p.x*3+p.y*7)<.16?'#7b7f88':'#a9adb2';return p.y-y<1.5?'#e9ecec':tone(p,[mix(c,'#ffffff',.3),c,'#6a6e78'])}return (X+(Y%4<2?0:2))%4===0?'#1f7f55':tone(p,['#9df07c','#4fc36c','#24835a'])},
 back(){for(const i of [0,1,2]){const [x,y]=snake(-3+i*4,-20,-2.7+i*.42,19-i,5,i*1.9,u=>u*20%4<2?'#3aa968':'#8fe06a',1.9);S('.gg../gggg./krggg/ggggg/.ddd.',x-3,y-3,{g:'#8fe06a',d:'#3aa968',r:'#ff3d55',k:'#ffe94a'})}},
 front(){for(const i of [0,1,2]){const [x,y]=snake(1+i*4,-20,-1.75+i*.52,17,5,i*2.3+1,u=>u*20%4<2?'#2f945e':'#b6f27a',1.9);S('.gg../gggg./krggg/ggggg/.ddd.',x-2,y-3,{g:'#b6f27a',d:'#4fc36c',r:'#ff3d55',k:'#ffe94a'},{flip:true});if(f(3,i/3)<.3){L('#ff5d7a',x+3,y,x+6,y-1)}}
  const y=-34+40*(.5-.5*cos(TAU*t/LOOP));if(y>-13&&y<0)for(const i of range(7))R('#d5d8d6',-11+i*3.6,y+2*N(i+floor(t*12)),1,2);
  const k=max(0,w(1,.1));A(k*.55,()=>add(()=>P('#ffe94a',[[11,-16],[44,-24],[44,-6],[11,-14]])));A(k,()=>star('#fff04a',9,-15,3));R('#ffce3a',-7,-10,14,1);R('#fff2a8',-1,-10,3,2)}},

{n:'Oni del trueno',d:'Siete tambores suenan uno tras otro a su espalda. Cada golpe descarga un rayo.',bg:['#1a1838','#5a4a8a'],o:{outline:'#171033',eye:'#ffe95c',glint:null,nose:'#ffb0a0'},
 back(){const k=f(2)*7;E('#4a2430',1,-15,26,26,PI*1.06,PI*1.94);E('#8a4a30',1,-15,25,25,PI*1.06,PI*1.94);for(const i of range(7)){const a=PI*1.06+i*PI*.147,x=1+25*cos(a),y=-15+25*sin(a),hit=max(0,1-abs(k-i)*1.1);const r=4.6+hit;if(hit)G('#fff27a',x,y,12,hit);D('#171033',x,y,r+1);D('#c9342f',x,y,r);D(hit>.4?'#ffffff':'#ffeccb',x,y,r-1.4);R('#1f1a40',x-1,y-2,2,2);R('#1f1a40',x,y,2,2);
   if(hit>.45){let px=x,py=y;for(const j of range(5)){const nx=x+(N(i*7+j)-.5)*13+cos(a)*j*3,ny=y-4-j*4;L('#ffffff',px,py,nx,ny);L('#ffe04a',px+1,py,nx+1,ny);px=nx;py=ny}}}},
 b:p=>{const X=p.x+40,Y=p.y+60;if(p.z==='body'&&p.y>-7||p.z==='foot')return sin(X*1.1+sin(Y*.8)*2)>.45?'#2a1a22':tone(p,['#ffe07a','#ffbe3a','#d98a22']);if(p.z==='inner')return '#ffb0a0';return tone(p,['#6fc1ff','#2f7fe0','#1c4ea6'])},
 front(){tube(range(9).map(i=>[-1-i*.5,-20-i*.9+i*i*.02]),u=>2*(1-u*.8),['#fff0c0','#ffffff'],'#3a2030');tube(range(9).map(i=>[11+i*.45,-19-i*.95]),u=>2*(1-u*.8),['#fff0c0','#ffffff'],'#3a2030');
  R('#ffffff',9,-11,1,3);R('#ffffff',12,-12,1,3);L('#171033',5,-19,10,-17,2);for(const i of range(3))P('#ffffff',[[-6+i*6,-6],[-3+i*6,-6],[-5+i*6,-2]]);
  tube(range(28).map(i=>{const a=PI*.95-i*.055;return[1+13*cos(a),-11+4*sin(a)]}),()=>.6,u=>frac(u*5)<.5?'#dff3ff':'#ffffff','#5a86c8');
  for(const i of range(6)){const u=f(3,i/6),a=i*1.05;A(1-u,()=>L('#fff27a',2+(8+u*14)*cos(a),-13+(8+u*14)*sin(a),2+(11+u*14)*cos(a+.15),-13+(11+u*14)*sin(a+.15)))}}},

{n:'Escarabajo Hércules',d:'Coraza tornasolada que se abre para mostrar unas alas que zumban. Y un cuerno que no cabe por las puertas.',bg:['#1f3a2a','#96b04a'],o:{eye:'#ffd84a',glint:null,nose:'#2a1a2a'},
 b:p=>{if(p.z==='foot')return tone(p,['#5a4a3a','#33272c','#1f171c']);const h=frac(p.x*.035-p.y*.03+t/LOOP);if(p.z==='ear'||p.z==='inner')return p.z==='inner'?'#e8a23a':tone(p,['#7a5a30','#4a3428','#2c1e1e']);const c=ramp(['#1f8f5a','#38d08a','#4bd6d8','#6a7cff','#b45ae8','#1f8f5a'],h);return p.up?mix(c,'#ffffff',.55):p.l<0?mix(c,'#12122a',.5):(p.x+p.y*2+90)%9===0?mix(c,'#12122a',.3):c},
 back(){const o=ease(clamp(w(1)*1.6)),z=f(12)<.5;if(o>.05){A(.65*o,()=>{for(const s of [0,1]){const a=-2.5+s*.45+(z?.2:-.1);for(let i=4;i<27;i++)for(let k=-3;k<=3;k++){const x=-6+i*cos(a)-k*sin(a)*sin(i/27*PI)*1.2,y=-10+i*sin(a)+k*cos(a)*sin(i/27*PI)*1.2;R((i+k*2)%6===0?'#ffffff':'#ffe9a0',x,y)}}})}},
 front(){const o=ease(clamp(w(1)*1.6));for(const s of [1,0]){const dy=-o*(s?10:4),dx=-o*(s?7:4);g.save();g.translate(round(-2+dx),round(-10+dy));g.rotate(-o*(s?.75:.3));for(let j=-4;j<=4;j++){const q=round(9*sqrt(1-(j/4.6)**2));R('#1c1730',-q-1,j,2*q+2);if(abs(j)<4)for(let i=-q;i<q;i++){const h=frac(i*.045+j*.04+s*.1-t/LOOP);R(j===-3?'#eafff0':i%5===0?'#1a5a52':ramp(['#2bbf7a','#58e6b0','#54b8ff','#9a6bff','#2bbf7a'],h),i,j)}}g.restore()}
  tube(range(24).map(i=>{const u=i/24;return[9+17*u,-19-15*sin(u*2.3)]}),u=>2.6*(1-u*.65),(u,i)=>i%6===0?'#7a5a30':'#2f2230');tube(range(12).map(i=>[14+i*.9,-12-i*.35-sin(i*.25)*2]),u=>1.7*(1-u*.6),['#2f2230','#7a5a30']);R('#ffcb5a',22,-31,2,1);
  for(const i of range(6)){const u=f(1,i/6);A(sin(u*PI),()=>star('#ffe45c',-28+i*11+4*w(1,i*.3),-2-26*u,i%2))}}},
]);
