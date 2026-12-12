// Cada isla comparte un reloj entre física, avisos y dibujo. No hay temporizadores del navegador.
window.PCIslands=(()=>{
'use strict';
const data=[
 ['volcan','El Volcán','Marea de lava','Sube cuando crezca la lava. Evita géiseres y meteoritos. Las rocas calientes se funden.','401434 b74238 ff9654 65233a ffce66'],
 ['abismo','El Abismo','Oxígeno','Nada con las cuatro direcciones y toma aire arriba o en las burbujas. Evita medusas, remolinos y peces.','134c73 125078 122445 082749 59ffe3'],
 ['mansion','Mansión Encantada','A oscuras','Cuando se apaguen las luces, busca el suelo verdadero. Los cuadros y fantasmas cobran vida.','191533 47356c 98658e 231d44 d2abff'],
 ['desierto','El Desierto','Tormenta de arena','Salta sobre escorpiones, cactus y arenas movedizas. Compensa el viento durante la tormenta.','c55157 f78c51 ffd895 944143 ffe291'],
 ['setas','Bosque de Setas','Rebotes','Setas rosas para rebotar, azules para protegerte. Esquiva esporas, plantas y setas explosivas.','14284a 165063 368980 163948 ff83ae'],
 ['neon','Ciudad Neón','Al compás','Los puentes de luz alternan cada cuatro pulsos. Esquiva drones, descargas y trenes.','10102e 39216c c13686 1a1637 5dfffa'],
 ['azucar','Reino de Azúcar','Gelatina','La gelatina te impulsa y el caramelo te frena. Evita piruletas, chocolate y caramelos rodantes.','884c9b e88baf ffd5b6 754168 97f9e3'],
 ['tiempo','Torre del Tiempo','Rebobinado','El reloj acelera, frena e invierte engranajes, péndulos y agujas. Observa el sentido del giro.','171b47 525285 d39176 30294a fddd87'],
 ['vacio','El Vacío','Cuatro gravedades','Usa las cuatro direcciones contra la gravedad cambiante. Evita planetas, grietas y agujeros negros.','07091e 211441 553181 120f30 b398ff'],
 ['cielo','El Cielo','Nubes fugaces','Las nubes se disipan. Aprovecha las corrientes ascendentes y esquiva rayos, tormentas y tornados.','3368b4 60b4dc ffcda2 5066aa e0fcff']
];
const {sin,cos,PI,abs,floor,round,hypot}=Math, tau=2*PI;
const list=data.map(([id,name,tag,desc,colors],i)=>({
 id,name,tag,desc,island:true,theme:i,palette:colors.split(' ').map(c=>'#'+c),
 phys:{...PCWorlds.list[0].phys},pl:[{x:24,y:152,w:272,g:1},...Array.from({length:9},(_,j)=>{
   const row=floor(j/3),col=j%3;
   return {x:38+col*94+round(10*sin(i*7+j)),y:118-row*35,w:44+(i+j)%3*4,j}
 })]
}));
const ink='#17132e';
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function dot(g,c,x,y,r){
 for(let a=-r;a<=r;a++){let n=floor(Math.sqrt(r*r-a*a));rect(g,c,x-n,y+a,n*2+1,1)}
}
function line(g,c,x,y,u,v,size=1){
 const n=Math.max(1,Math.ceil(hypot(u-x,v-y)));
 for(let i=0;i<=n;i++)rect(g,c,x+(u-x)*i/n,y+(v-y)*i/n,size,size)
}
function star(g,x,y,c){rect(g,c,x-2,y,5,1);rect(g,c,x,y-2,1,5)}
const cache=[];
function scene(w){
 const i=w.theme;if(cache[i])return cache[i];
 const make=()=>Object.assign(document.createElement('canvas'),{width:320,height:180});
 const bk=make(),fg=make(),g=bk.getContext('2d'),[a,b,c,d,e]=list[i].palette;
 const r=(...args)=>rect(g,...args),o=(...args)=>dot(g,...args);
 let seed=i+54;const random=n=>floor((seed=seed*16807%2147483647)/2147483647*n);
 const sky=g.createLinearGradient(0,0,0,162);
 [a,b,c].forEach((col,k)=>sky.addColorStop(k/2,col));r(sky,0,0,320,180);
 for(let j=0;j<90;j++){const x=random(320),y=random(145);if(j%11)r(e+'77',x,y,1,1);else star(g,x,y,e+'88')}
 if(i!==1){o(e+'26',228,42,37);o(e+'42',228,42,30);o(e+'c0',228,42,24)}
 if(i===2)o(b,219,36,22);
 if(i===8){o(ink,228,42,21);for(let x=-43;x<=43;x++)for(const sign of [-1,1])if(abs(x)>21||sign>0)r(e,228+x,42-x*.34+sign*7*Math.sqrt(1-x*x/1849),2,2)}
 if(i===7){
  o(d,228,42,22);
  for(let j=0;j<12;j++)o(e,228+18*sin(j*PI/6),42-18*cos(j*PI/6),1);
  line(g,e,228,42,218,36,2);line(g,e,228,42,231,25,2)
 }
 for(let layer=0;layer<2;layer++){
  g.globalAlpha=layer?.75:.42;
  for(let x=-24;x<350;x+=24){
   const y=55+random(52)+layer*39;
   if([2,5,7].includes(i)){
    r(d,x,y,23,180);r(d,x+6,y-6,10,6);
    if(i===2)for(let k=0;k<15;k++)r(d,x-3+k,y-k,29-k*2,1);
    for(let k=0;k<5;k++)for(let m=0;m<3;m++)if(random(3))r(e+'99',x+3+m*6,y+5+k*10,3,5);
    if(i===5)r(e,x,y,22,2)
   }else if(i===0||i===3){
    for(let k=0;k<108;k++)r(d,x-k*.68,y+k,13+k*1.36,1);
    if(!i){r(c,x,y,12,2);for(let k=0;k<30;k++)r(c,x+3+sin(k*.4)*2,y+k,2,1)}
    else if(x%48===0){r(d,x+2,y-19,4,22);r(d,x-4,y-8,15,3);r(d,x-4,y-14,3,7)}
   }else if(i===4||i===6){
    r(d,x,y,6,150);o(d,x+3,y,14);o(i===6?e:c,x+3,y-3,12);
    if(i===4){r(d,x-11,y+1,28,12);o(e,x,y-8,3);o(e,x+10,y-4,2)}
    else for(let j=0;j<45;j++)r(b,x+3+sin(j*.3)*j/4,y-3+cos(j*.3)*j/4,2,2)
   }else if(i===1){
    for(let k=0;k<90;k++)r(d,x+4*sin(k*.15),y+k,4,1);
    for(let k=0;k<3;k++){o(e,x+8,y-k*17,3);o(b,x+8,y-k*17,2)}
   }else if(i===9){o(e,x,y,18);o(e,x+15,y+6,12);r(e,x-20,y+10,42,6)}
   else {o(d,x,y,9);o(b,x-3,y-3,3)}
  }
 }
 g.globalAlpha=1;
 for(const x of [0,296]){r(d,x,0,24,180);for(let y=0;y<180;y+=14){r(a,x+1,y+1,22,12);r(e+'44',x+2,y+2,20,2);if(!(y%42))star(g,x+11,y+7,e)}}
 r(ink,24,152,272,28);r(d,24,155,272,25);r(e,24,152,272,2);
 for(let x=28;x<295;x+=9)r(b,x,155,6,random(7)+2);
 return cache[i]={bk,fg}
}
function active(i,j,t){
 switch(i){
 case 0:return (t+j*2)%10<8;
 case 2:return (t+j)%8<6;
 case 5:return j%3===1||(floor(t/2)+j)%2===0;
 case 9:return (t+j*1.5)%6<4.6;
 default:return true
 }
}
function bridge(g,p,i,t){
 const [,,,d,e]=list[i].palette,{x,y,w,j}=p;
 const c=i===4&&j%2?'#7cdcff':i===6&&j%2?'#ffbf57':e;
 const live=active(i,j,t);
 if(!live||!active(i,j,t+.6))g.globalAlpha=live?.56:.19;
 rect(g,ink,x-1,y-1,w+2,8);rect(g,d,x,y,w,6);rect(g,c,x,y,w,2);
 for(let k=2;k<w-2;k+=7){
  rect(g,c,x+k,y+3,3,1);
  if(i===9||i===4)dot(g,c,x+k,y+2,3)
 }
 g.globalAlpha=1
}
// Figuras compartidas por colisión y renderizado. Un aviso nunca hace daño.
function hazards(i,t){
 const out=[],add=(kind,x,y,r,h=r,warn=false)=>out.push({kind,x,y,r,h,warn});
 if(t<1.6)return out;
 const phase=t%6,lane=55+((floor(t/6)*79+i*31)%206),travel=(t*54)%340-10;
 const wave=sin(t*1.7),high=76+42*wave;
 function plume(k,top=false){
  if(phase<2.1)add(k,lane,top?76:114,7,top?76:38,phase<1.25)
 }
 switch(i){
 case 0:
  add('lava',160,176+28*cos(t*.7),136,28);
  plume('geyser');add('meteor',310-(t*59)%310,(t*86)%198-10,6);break;
 case 1:
  add('jelly',travel,high,8);add('eddy',160+72*sin(t*.71),95,7);add('fish',320-travel,119+18*cos(t),10,5);break;
 case 2:
  add('ghost',160+115*sin(t*.88),high,8);
  add('frame',lane,phase<1?35:35+(phase-1)*65,10,12,phase<1);break;
 case 3:
  add('scorpion',travel,147,9,4);add('cactus',320-travel,137-38*abs(wave),7);
  add('sand',140+60*sin(t*.41),153,22,4);break;
 case 4:
  add('spore',travel,high,5);add('plant',lane,146-18*abs(wave),8);
  if(phase<3)add('cap',320-lane,111,phase<2?7:23,phase<2?7:22,phase<2);break;
 case 5:
  plume('bolt',true);add('drone',travel,high,9,5);
  if(t%5<2.5)add('train',t%5<1?34:34+(t%5-1)*241,145,30,7,t%5<1);break;
 case 6:
  add('chocolate',160,182+24*cos(t),136,32);
  add('candy',travel,126-32*abs(wave),8);
  add('pop',160+56*cos(t*2),82+56*sin(t*2),10);break;
 case 7:{
  const p=t%12,u=floor(t/12)*6+(p<4?p:p<7?4+(p-4)*2:p<9?10+(p-7)*.5:11-(p-9)*5/3);
  add('gear',160+122*sin(u),143,9);
  add('pendulum',160+86*sin(sin(u*2)),86*cos(sin(u*2)),11);
  for(let k=1;k<=8;k++)add('hand',160+k*8*sin(u),88-k*8*cos(u),4);
  break}
 case 8:
  add('hole',160+82*sin(t*.8),85,9);add('planet',160+110*cos(t),high,8);plume('rift',true);break;
 case 9:
  add('storm',travel,40+14*wave,15,7);plume('bolt',true);add('twister',320-travel,125,7,22);break
 }
 return out
}
function prep(w,t){
 const hazardsNow=hazards(w.theme,t);
 if(t>24)hazardsNow.push(...hazards(w.theme,t-3.1).filter(h=>['meteor','jelly','ghost','cactus','spore','drone','candy','gear','planet','storm'].includes(h.kind)));
 return hazardsNow
}
function drift(w,b,t,dt,up,down,events){
 const i=w.theme;
 if(i===1||i===8){
  b.vy=(Number(down)-Number(up))*101;
  if(i===1){
   b.air=b.y<34||hypot(b.x-160,b.y-85)<14?12:(b.air??12)-dt
  }else{
   const a=floor(t/4)*PI/2;b.vy+=72*cos(a);b.vx=b.steer*106+sin(a)*72
  }
  b.drop=.1
 }
 if(i===3&&t%10>6)b.vx=b.steer*110+73;
 if(i===6&&b.on&&w.pl.some(p=>p.j%2===1&&p.y===b.y&&b.x>p.x-4&&b.x<p.x+p.w+4))b.vx*=.6;
 if(i===9&&abs(b.x-160-87*sin(t))<17)b.vy=-140;
 for(const h of events)if(['eddy','planet','hole'].includes(h.kind)){
  const dx=h.x-b.x,dy=h.y-b.y,d=hypot(dx,dy);
  if(d<52){b.vx+=dx*dt*38;b.vy+=dy*dt*22}
 }
}
function land(i,p,b){
 if(p.g)return;
 if(i===4&&p.j%2){b.inv=Math.max(b.inv,.6);return}
 if(i===4||i===6&&!(p.j%2)){b.on=0;b.spring=true;b.vy=-415}
}
function touch(b,h){return !h.warn&&abs(b.x-h.x)<h.r+3&&abs(b.y-6-h.y)<h.h+4}
function drawHazard(g,h,t){
 const {kind:k,x,y,r,h:v,warn}=h;
 const R=(c,a,b,w,l)=>rect(g,c,x+a,y+b,w,l),O=(c,a,b,n)=>dot(g,c,x+a,y+b,n);
 const gold='#ffe478',red='#ff6049',white='#fffcdf',blue='#71edff',pink='#ff75c7';
 if(warn){
  R('#ff63394d',-r,-v,r*2,v*2);
  R(gold,-1,-5,3,7);R(gold,-1,4,3,2);return
 }
 switch(k){
 case 'lava':case 'chocolate':case 'sand':
  R(k==='lava'?red:k==='sand'?'#9c4938':'#6b322e',-r,-v,2*r,64);
  for(let n=-r;n<r;n+=4)R(gold,n,-v+sin(n+t*6),4,2);
  break;
 case 'bolt':case 'rift':case 'geyser':case 'twister':
  for(let n=-v;n<v;n+=2){
   const dx=sin(n+t*23)*4,s=k==='twister'?7-5*n/v:5;
   R(k==='geyser'?red:k==='rift'?pink:blue,dx-s,n,s*2,2);R(white,dx-1,n,2,2)
  }break;
 case 'hand':O(ink,0,0,4);O(gold,0,0,3);break;
 case 'train':case 'drone':case 'storm':case 'frame':
  R(ink,-r,-v,2*r,2*v);R(k==='storm'?'#645887':red,1-r,1-v,2*r-2,2*v-2);
  for(let j=3-r;j<r-2;j+=6)R(white,j,-3,3,4);
  if(k==='drone')R(blue,-13,-6,26,2);
  break;
 case 'hole':case 'eddy':case 'gear':case 'planet':
  O(k==='gear'?gold:blue,0,0,r);O(ink,0,0,r-2);
  for(let j=0;j<6;j++)O(k==='gear'?gold:pink,cos(j*tau/6+t*3)*r,sin(j*tau/6+t*3)*r,2);break;
 default:
  if(k==='pendulum'||k==='pop')line(g,white,160,k==='pop'?82:0,x,y,2);
  if(k==='plant')R('#59c66b',-2,0,4,152-y);
  if(k==='meteor')line(g,gold,x+16,y-20,x,y,4);
  if(k==='fish'||k==='scorpion')R(red,-14,-6,5,9);
  if(k==='cactus')R('#57d68c',-10,-3,21,5);
  if(k==='ghost'||k==='jelly'||k==='scorpion')for(let j=-6;j<=6;j+=4)R(white,j,v-3,2,6);
  O(ink,0,0,r+1);O(k==='ghost'?white:k==='cactus'?'#57d68c':['jelly','pop','spore','candy'].includes(k)?pink:red,0,0,r);
  if(k==='cap'||k==='plant')R(white,-6,0,12,3);
  if(k==='pop'||k==='candy')for(let j=0;j<27;j++)O(white,cos(t*3+j*.3)*j*.3,sin(t*3+j*.3)*j*.3,1);
  else {R(ink,-4,-3,3,4);R(ink,2,-3,3,4);R(white,-4,-3,1,1)}
 }
}
function shade(g,x,y,r){
 const v=g.createRadialGradient(x,y,10,x,y,r);
 v.addColorStop(0,'#08062000');v.addColorStop(1,'#080620e5');rect(g,v,0,0,320,180)
}
function paint(g,w,t,events,me,still){
 const i=w.theme;
 for(const p of w.pl)if(!p.g)bridge(g,p,i,t);
 if(i===1){
  rect(g,'#afffff',24,23,272,1);dot(g,'#bfffff',160,85,7);dot(g,'#297d99',160,85,5);star(g,160,85,'white');
  if(me){rect(g,ink,me.x-9,me.y+2,18,4);rect(g,'#73ffff',me.x-8,me.y+3,16*Math.max(0,me.air??12)/12,2)}
 }
 if(i===9)for(let k=0;k<8;k++)star(g,160+87*sin(t)+sin(k)*9,150-(k*20+t*65)%130,'white');
 if(i===5)rect(g,'#55ffff',24,155,272*(t%.5)*2,2);
 if(i===8){const a=floor(t/4)*PI/2;g.save();g.translate(160,16);g.rotate(-a);rect(g,'white',-1,-6,3,10);for(let n=0;n<5;n++)rect(g,'white',n-4,2+n,9-n*2,1);g.restore()}
 if(i===3&&t%10>6){
  rect(g,'#ffb25155',24,0,272,152);
  for(let k=0;k<60;k++)rect(g,'#ffda92',24+(k*77+(still?0:t*150))%272,k*37%150,9,1)
 }
 if(i===2&&t%10>6&&me)shade(g,me.x,me.y,91);
 for(const h of events)drawHazard(g,h,t)
}
return {list,scene,prep,active,drift,land,touch,paint,shade,rect,dot,line,star}
})();
