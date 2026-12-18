/* Pobre Conejo · las diez islas del Arcade (window.PCIslands).
   Cada isla funciona como un mundo clásico: un obstáculo que cae desde el principio (faller), tres obstáculos propios que se
   acumulan según las zanahorias (sched/after) y una mecánica del mundo que avisa antes de cambiar. Los obstáculos viajan en
   G.hz con k 20–59 (4 por isla: el que cae y tres permanentes); game.js delega en pos, warnAt, add, valid y drawHz.
   Los obstáculos dependen de sus parámetros y del reloj de partida. En Cielo se comparten además las pisadas. */
window.PCIslands=(()=>{
'use strict';
const data=[
 ['volcan','El Volcán','Marea de lava','Sube al oír el aviso. La lava funde las rocas agrietadas. Busca las repisas negras y esquiva las bombas.','401434 b74238 ff9654 65233a ffce66'],
 ['abismo','El Abismo','Bolsas de aire','Mantén ↑ o ↓ para nadar. Respira en la superficie o en las burbujas azules y escapa del remolino.','134c73 125078 122445 082749 59ffe3'],
 ['mansion','Mansión Encantada','Suelos fantasma','En los apagones sigue tu farol. Los cuadros abren los ojos antes de que desaparezca el suelo que tienen debajo.','191533 47356c 98658e 231d44 d2abff'],
 ['desierto','El Desierto','Tormenta de arena','El viento cambia de lado. Salta para salir de las arenas movedizas y esquiva cactus rodantes y escorpiones.','c55157 f78c51 ffd895 944143 ffe291'],
 ['setas','Bosque de Setas','Setas mágicas','Rosa para rebotar, azul para protegerte y verde para correr. Con ↓ atraviesas los sombreros.','14284a 165063 368980 163948 ff83ae'],
 ['neon','Ciudad Neón','Último tren','Sigue los ocho pulsos de luz. Los puentes cambian al final del compás. Salta los trenes que anuncian los altavoces.','10102e 39216c c13686 1a1637 5dfffa'],
 ['azucar','Reino de Azúcar','Gelatina y caramelo','La gelatina verde te lanza y el caramelo dorado te frena. Las galletas móviles son un atajo.','884c9b e88baf ffd5b6 754168 97f9e3'],
 ['tiempo','Torre del Tiempo','Rebobinado','Las campanadas anuncian cámara lenta, retroceso y aceleración. Los engranajes que caen nunca vuelven.','171b47 525285 d39176 30294a fddd87'],
 ['vacio','El Vacío','Gravedad giratoria','La flecha marca la gravedad. Cuando gire, usa las cuatro direcciones para ir contra ella y escapar de los agujeros negros.','07091e 211441 553181 120f30 b398ff'],
 ['cielo','El Cielo','Nubes de paso','Las nubes se deshacen al pisarlas y tardan en volver. Sube con las corrientes de aire y esquiva rayos y tornados.','3368b4 60b4dc ffcda2 5066aa e0fcff']
];
const {sin,cos,PI,abs,floor,round,hypot,min,max,sqrt,ceil}=Math, tau=2*PI;
const AL=24,AR=296,GY=152;
const clamp=(v,a,b)=>max(a,min(b,v)),r2=v=>round(v*100)/100,inR=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const cyc=(t,c,o=0)=>((t+o)%c+c)%c;
// 1 inside [a,b] with linear edges of e seconds, 0 outside.
const ramp=(u,a,b,e=.15)=>clamp(min((u-a)/e,(b-u)/e),0,1);
function refl(v,a,b){const L=b-a,u=((v-a)%(2*L)+2*L)%(2*L);return a+(u>L?2*L-u:u)}
const BASE={g:1150,jv:-345,acc:2200,air:1500,fall:420,cut:-150};
// Abismo: agua (cae despacio, brazadas en drift). Vacío: gravedad baja. Cielo: caída más suave.
const PHYS=[BASE,{g:430,jv:-235,acc:1100,air:800,fall:100,cut:-200},BASE,BASE,BASE,BASE,BASE,BASE,
 {g:560,jv:-290,acc:1500,air:1000,fall:200,cut:-120},{...BASE,fall:300}];
// Ritmo y límite del obstáculo que cae (game.js usa los del Bosque si faltan).
const FALL_RATE=[1,1.1,1.2,1.5,.9,1,1,1,1.6,1.4];
const FALL_CAP=[null,null,null,n=>min(2,1+floor(n/40)),n=>min(5,2+floor(n/25)),null,null,null,n=>min(3,1+floor(n/30)),n=>min(3,1+floor(n/30))];
const TRAMP=[1,3,5]; // Setas: plataformas trampolín
const SHIELD=[0,8],BOOST=[2,6],JELLY=[0,5,6];
const DRAFTS=[111,203]; // Cielo: corrientes ascendentes
const list=data.map(([id,name,tag,desc,colors],i)=>{
 const ledges=id==='abismo'?0:9;
 const pl=[{x:AL,y:GY,w:AR-AL,g:1},...Array.from({length:ledges},(_,j)=>{
  const row=floor(j/3),col=j%3;
  return {x:38+col*94+round(10*sin(i*7+j)),y:118-row*35,w:44+(i+j)%3*4,j}
 })];
 // Azúcar: las galletas del centro van y vienen entre sus vecinas.
 if(i===6)for(const p of pl)if(p.j%3===1){
  const L=pl[p.j],R=pl[p.j+2];
  Object.assign(p,{bx:p.x,amp:min(p.x-(L.x+L.w),R.x-(p.x+p.w))-8,ph:floor(p.j/3)*2.1})
 }
 const k=20+i*4;
 return {id,name,tag,desc,island:true,theme:i,palette:colors.split(' ').map(c=>'#'+c),phys:PHYS[i],pl,
  faller:k,fallRate:FALL_RATE[i],fallCap:FALL_CAP[i],after:[k+1,k+2],
  sched:[[5,k+1],[14,k+2],[24,k+3],[34,k+1],[44,k+2],[54,k+3],[64,k+1],[74,k+2],[86,k+3],[98,k+1],[110,k+2],[122,k+3]]}
});
const P=(i,j)=>list[i].pl[j+1];
const platX=(p,t)=>p.amp?p.bx+p.amp*sin(.8*t+p.ph):p.x;
const ink='#17132e';
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function dot(g,c,x,y,r){
 g.fillStyle=c;
 for(let a=-r;a<=r;a++){const n=floor(Math.sqrt(r*r-a*a));g.fillRect(round(x-n),round(y+a),n*2+1,1)}
}
function line(g,c,x,y,u,v,size=1){
 const n=Math.max(1,Math.ceil(hypot(u-x,v-y)));
 g.fillStyle=c;
 const w=round(size);
 for(let i=0;i<=n;i++)g.fillRect(round(x+(u-x)*i/n),round(y+(v-y)*i/n),w,w)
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

/* ---------- mecánicas de cada isla (funciones puras del reloj) ---------- */
// Volcán: la marea empieza a los 20 s y vuelve cada 30 s. Avisa 3 s, sube 2,5 s, cubre el suelo 5,5 s y baja.
function lava(t){
 if(t<20)return{y:172,u:-1};
 const u=(t-20)%30;let y=172;
 if(u>=3&&u<5.5)y=172-28*(u-3)/2.5;else if(u>=5.5&&u<11)y=144;else if(u>=11&&u<13.5)y=144+28*(u-11)/2.5;
 return{y,u}
}
// Mansión: apagón de 6 s cada 24 s desde los 16 s, con 1,5 s de parpadeo antes.
function dark(t){if(t<16)return 0;const u=(t-16)%24;return u<1.5?-u-.01:u<7.5?1:0}
// Desierto: tormenta de 5 s cada 22 s desde los 14 s; avisa 2 s y alterna el sentido.
function storm(t){
 if(t<14)return{warn:0,k:0,dir:1};
 const u=(t-14)%22,dir=floor((t-14)/22)%2?-1:1;
 return{warn:u<2,k:ramp(u,2,7,.5),dir}
}
// El primer tramo conserva los saltos lunares. Después de cada aviso hay una transición suave.
const directions=[[0,1],[1,0],[0,-1],[-1,0]];
function gravity(t){
 const phase=max(0,t-6),index=floor(phase/6)%4,u=phase%6;
 const [x,y]=directions[index],next=(index+1)%4;
 return {index,x,y,next,warn:u>=4.5,force:min(1,u/.55,(6-u)/.55)}
}
function vortex(t){return {x:160+67*sin(.54*t),y:91+22*cos(.81*t)}}
function airPocket(t){return {x:160+103*cos(t*.57),y:109+19*sin(t*.97)}}

function weight(t){if(t<12)return{warn:0,k:1};const u=(t-12)%22;return{warn:u<1.5,k:1-.65*ramp(u,1.5,6.5,.4)}}
// Tiempo: a partir de los 14 s, cada 26 s: normal, campanada, cámara lenta, normal, campanada y prisa.
const WARP=[[10,1,0],[1.5,1,'slow-warn'],[5,.4,'slow'],[1.5,1,'back-warn'],[2.5,1,'back'],[2,1,0],[1.5,1,'fast-warn'],[2,1.7,'fast']];
const WARP_LEN=26,WARP_SUM=WARP.reduce((s,[d,v])=>s+d*v,0);
function warp(t){
 if(t<14)return t;
 let u=t-14,out=14+floor(u/WARP_LEN)*WARP_SUM;u%=WARP_LEN;
 for(const [d,v] of WARP){const k=min(u,d);out+=k*v;u-=k;if(u<=0)break}
 return out
}
function warpTag(t){if(t<14)return 0;let u=(t-14)%WARP_LEN;for(const [d,,tag] of WARP){if(u<d)return tag;u-=d}return 0}
// Mantener el reloj de vida de los proyectiles monótono evita que reaparezcan. Solo rebobina la maquinaria fija.
function machinery(t){
 const u=max(0,t-14);
 return warp(t)-2*(2.5*floor(u/WARP_LEN)+clamp(u%WARP_LEN-18,0,2.5))
}
// Neón: 120 pulsos por minuto; los puentes laterales cambian cada 8 pulsos (4 s).
const BEAT=.5;
const neonGroup=j=>(floor(j/3)+(j%3===2?1:0))%2;
// Las nubes se activan al pisarlas. El anfitrión comparte el instante de inicio de cada una.
function cloudStep(clouds,j,t){
 if(j>=6&&j<=8&&t-(clouds[j-6]??-10)>=3.1)clouds[j-6]=t
}
function active(i,j,t,clouds=[]){
 if(i===0&&[0,2,4].includes(j))return lava(t).y>155;
 if(i===2&&j%3!==1&&dark(t)===1)return (j+floor((t-16)/24))%2===0;
 if(i===5)return j%3===1||floor(t/4)%2===neonGroup(j);
 if(i===9&&j>=6){const age=t-(clouds[j-6]??-10);return age<1.15||age>=3.1}
 return true
}
// Avisa en el último segundo antes de que la plataforma desaparezca.
function fading(i,j,t,clouds=[]){
 if(i===0||i===2)return active(i,j,t)&&!active(i,j,t+1.4);
 if(i===5)return j%3!==1&&active(i,j,t)&&t%4>3;
 if(i===9&&j>=6){const age=t-(clouds[j-6]??-10);return age>=0&&age<1.15}
 return false
}

/* ---------- obstáculos: k 20–59 ---------- */
const red='#ff5a3c',orange='#ff9a3c',yellow='#ffe066',white='#fffcdf',cyan='#6ff6ff',pink='#ff75c7',green='#5fd36b',purple='#b77bff';
function ball(g,x,y,r,c,shine=white){dot(g,ink,x,y,r+1);dot(g,c,x,y,r);if(r>2)rect(g,shine,x-r/2,y-r/2,2,2)}
function eyes(g,x,y,dir=0,c=ink){rect(g,c,x-3+dir,y,2,2);rect(g,c,x+1+dir,y,2,2)}
function outline(g,c,x,y,w,h){rect(g,ink,x-1,y-1,w+2,h+2);rect(g,c,x,y,w,h)}
function mark(g,x,y,t){ // marca de impacto en el suelo
 if(floor(t*8)%2)return;
 rect(g,red,x-7,y,4,1);rect(g,red,x+4,y,4,1);rect(g,red,x-7,y-2,1,2);rect(g,red,x+7,y-2,1,2);rect(g,yellow,x,y-1,1,1)
}
function puffs(g,x,y,u,c,n=3){for(let k=0;k<n;k++){const v=(u*1.7+k/n)%1;dot(g,c,x+(k-1)*4+sin(u*9+k)*2,y-v*14,1+floor(v*3))}}
function spark(g,x,y,t){if(floor(t*14)%2)star(g,x,y,yellow)}
function wallVent(g,side,y,c){const x=side<0?AL-5:AR+1;rect(g,ink,x-1,y-6,6,12);rect(g,c,x,y-5,4,10);rect(g,ink,x+1,y-3,2,6)}
const mine=(c,k)=>c.hz.filter(z=>z.k===k);
function pickFar(c,cands,at){let best=null,bd=-1;for(const v of cands){const [x,y]=at(v),d=c.far(x,y)+c.rand(0,24);if(d>bd){bd=d;best=v}}return best}
function target(c,lo,hi){const a=c.alive;if(a.length&&c.rand(0,1)<.55){const b=a[floor(c.rand(0,a.length))];return clamp(round(b.x+c.rand(-14,14)),lo,hi)}return round(c.rand(lo,hi))}
const taken=(c,j)=>c.hz.some(z=>D[z.k]?.plat&&D[z.k].plat(z)===j);
const freePlats=(i,c,f=()=>true)=>list[i].pl.slice(1).filter(p=>f(p)&&!taken(c,p.j)).map(p=>p.j);
const platTop=(i,j)=>{const p=P(i,j);return[p.x+p.w/2,p.y]};
const period=(h,c,a,b)=>{h.c=r2(c.rand(a,b));h.d=r2(c.rand(0,h.c))};
const okPeriod=(h,a,b)=>inR(h.c,a,b)&&inR(h.d,0,b);
const okPlat=(i,j)=>Number.isInteger(j)&&j>=0&&j<9;
const ROWS=[146,113,78,43],UPPER=[113,78,43],PUFF=[[111,132],[203,132],[111,98],[203,98],[111,64],[203,64],[64,132],[252,132]];
const D={
 /* ----- Volcán ----- */
 20:{i:0,fall:1,wn:.8, // bomba volcánica: cae en curva hacia la marca roja
  add(h,c){h.b=target(c,AL+10,AR-10);h.a=round(clamp(h.b+(c.rand(0,1)<.5?-1:1)*c.rand(30,80),AL+4,AR-4));return true},
  pos(h,t){const T=1.5;if(t>T+.4)return null;if(t>T)return{x:h.b,y:150,boom:t-T,c:[]};
   const p=t/T,x=h.a+(h.b-h.a)*p,y=-12+162*p*p;return{x,y,p,c:[[x,y,5]]}},
  warn:h=>[h.b,146],
  cue(g,h,age,t){mark(g,h.b,151,t);dot(g,orange,h.a,3,2);spark(g,h.a,3,t)},
  draw(g,h,s,t){
   if(s.boom!=null){const r=3+s.boom*22;for(let k=0;k<6;k++){const a=PI+k*PI/5;dot(g,k%2?orange:yellow,h.b+cos(a)*r,150+sin(a)*r*.6,2)}return}
   mark(g,h.b,151,t);
   for(let k=1;k<4;k++){const p=max(0,s.p-k*.05);dot(g,k>1?red:orange,h.a+(h.b-h.a)*p,-12+162*p*p,3-floor(k/2))}
   ball(g,s.x,s.y,5,'#5a2b2b',orange);rect(g,orange,s.x-2,s.y,4,1);rect(g,yellow,s.x,s.y-2,1,3)},
  ok:h=>inR(h.a,0,320)&&inR(h.b,AL,AR)},
 21:{i:0, // salto de magma: sale del suelo, sube y vuelve a caer
  add(h,c){const used=mine(c,21).map(z=>z.a);if(used.length>=4)return false;
   const xs=[];for(let x=40;x<=280;x+=8)if(!used.some(u=>abs(u-x)<32))xs.push(x);if(!xs.length)return false;
   h.a=pickFar(c,xs,x=>[x,120]);period(h,c,3.6,4.4);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),x=h.a;if(u<1)return{x,y:148,ch:u,c:[]};if(u>2.4)return{x,y:160,c:[]};
   const p=(u-1)/1.4,y=160-420*p*(1-p);return{x,y,up:p<.5,c:y<157?[[x,y,6]]:[]}},
  warn:h=>[h.a,146],
  draw(g,h,s,t){
   if(s.ch!=null){const k=s.ch;rect(g,red,s.x-6*k,150,12*k,2);puffs(g,s.x,150,t,orange,2);return}
   if(s.y>=157)return;
   const tail=s.up?1:-1;for(let k=1;k<4;k++)dot(g,k===1?orange:red,s.x+sin(t*20+k)*1.5,s.y+tail*k*4,4-k);
   ball(g,s.x,s.y,6,red,yellow);rect(g,yellow,s.x-3,s.y+1,6,1);eyes(g,s.x,s.y-2,0)},
  ok:h=>inR(h.a,AL,AR)&&okPeriod(h,3,6)},
 22:{i:0, // fumarola: chorro de fuego desde la pared a la altura de una fila
  add(h,c){const slots=[];for(const a of [-1,1])for(const b of ROWS)if(!mine(c,22).some(z=>z.a===a&&z.b===b))slots.push([a,b]);
   if(!slots.length)return false;[h.a,h.b]=pickFar(c,slots,([a,b])=>[a<0?AL+40:AR-40,b]);period(h,c,4.4,5.2);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),len=round(96*ramp(u,1.1,2.4,.15));
   return{x:h.a<0?AL+48:AR-48,y:h.b,ch:u<1.1?u:null,len,c:[],rects:len>1?[[h.a<0?AL:AR-len,h.b-4,len,8]]:[]}},
  warn:h=>[h.a<0?AL+10:AR-10,h.b],
  draw(g,h,s,t){
   const x0=h.a<0?AL:AR;wallVent(g,h.a,h.b,'#7a3a2a');
   if(s.ch!=null)puffs(g,x0-h.a*4,h.b,t,'#9a8a90',3);
   if(s.len>1)for(let k=0;k<s.len;k+=3){const x=h.a<0?x0+k:x0-k,w=3+k/s.len*3,f=sin(k*.7+t*30);
    rect(g,red,x,h.b-w+f,3,w*2);rect(g,k<s.len*.6?yellow:orange,x,h.b-w/2+f,3,w)}},
  ok:h=>abs(h.a)===1&&ROWS.includes(h.b)&&okPeriod(h,3,6)},
 23:{i:0,plat:h=>h.a, // géiser: brota de una grieta en la plataforma
  add(h,c){const js=freePlats(0,c);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(0,j));period(h,c,4.6,5.4);return true},
  pos(h,t){const [x,y]=platTop(0,h.a),u=cyc(t,h.c,h.d),ht=round(50*ramp(u,1.2,2.3,.12));
   return{x,y:y-12,base:y,ch:u<1.2?u:null,ht,c:[],rects:ht>1?[[x-6,y-ht,12,ht]]:[]}},
  warn:h=>{const [x,y]=platTop(0,h.a);return[x,y-8]},
  draw(g,h,s,t){
   const x=s.x,y=s.base;rect(g,ink,x-5,y,10,2);rect(g,s.ch!=null&&floor(t*8)%2?yellow:red,x-4,y,8,1);
   if(s.ch!=null)puffs(g,x,y-2,t,'#e8dfe8',3);
   if(s.ht>1){rect(g,ink,x-7,y-s.ht-1,14,s.ht+1);rect(g,'#ffcf9e',x-6,y-s.ht,12,s.ht);
    for(let k=0;k<s.ht;k+=4)rect(g,white,x-4+sin(k+t*25)*2,y-k-3,3,2);dot(g,white,x,y-s.ht,6)}},
  ok:h=>okPlat(0,h.a)&&okPeriod(h,3,7)},
 /* ----- Abismo ----- */
 24:{i:1,fall:1,wn:.7, // pez: cruza nadando de pared a pared
  add(h,c){h.a=c.rand(0,1)<.5?-1:1;const a=c.alive;
   h.b=round(a.length&&c.rand(0,1)<.55?clamp(a[floor(c.rand(0,a.length))].y-6+c.rand(-10,10),26,146):c.rand(26,146));h.c=r2(c.rand(100,130));return true},
  pos(h,t){const x=h.a<0?16+h.c*t:304-h.c*t;if(x<-12||x>332)return null;const y=h.b+4*sin(t*7);return{x,y,c:[[x,y,5]]}},
  warn:h=>[h.a<0?AL+8:AR-8,h.b],
  cue(g,h,age,t){const x=h.a<0?AL+3:AR-3;for(let k=0;k<3;k++)dot(g,cyan,x+h.a*-k*3,h.b-((age*30+k*5)%14),1);
   if(floor(t*8)%2)rect(g,yellow,x-h.a*6,h.b,3,1)},
  draw(g,h,s,t){const f=-h.a,x=s.x,y=s.y,w=floor(t*10)%2;
   rect(g,ink,x-8,y-4,16,9);rect(g,orange,x-7,y-3,14,7);rect(g,yellow,x-5,y,10,2);
   rect(g,ink,x-f*10-1,y-4-w,4,10+w*2);rect(g,red,x-f*10,y-3-w,2,8+w*2);rect(g,ink,x+f*4,y-2,2,2);rect(g,white,x+f*4,y-2,1,1)},
  ok:h=>abs(h.a)===1&&inR(h.b,20,150)&&inR(h.c,60,200)},
 25:{i:1, // medusa: sube y baja despacio por una columna
  add(h,c){const used=mine(c,25).map(z=>z.a),free=[64,111,156,203,252].filter(x=>!used.includes(x));if(!free.length)return false;
   h.a=pickFar(c,free,x=>[x,92]);h.b=r2(c.rand(0,6.5));return true},
  pos(h,t){const y=92+50*cos(tau*(t+h.b)/6.5),x=h.a+3*sin(t*2);return{x,y,c:[[x,y,7]],rects:[[x-5,y+4,10,10]]}},
  warn:h=>[h.a,92+50*cos(tau*h.b/6.5)],
  draw(g,h,s,t){const x=s.x,y=s.y,p=sin(t*5)>0?1:0;
   for(let k=-4;k<=4;k+=2)for(let m=0;m<6;m++)rect(g,'#ff9be0',x+k+sin(t*4+m*.8+k)*1.5,y+5+m*2,1,2);
   dot(g,ink,x,y,8-p);dot(g,'#ff8ad8',x,y,7-p);rect(g,'#ffd0f2',x-4,y-4,4,2);rect(g,ink,x-7+p,y+1,15-p*2,2);eyes(g,x,y-1)},
  ok:h=>[64,111,156,203,252].includes(h.a)&&inR(h.b,0,7)},
 26:{i:1, // anguila: asoma de su madriguera en la pared y se lanza
  add(h,c){const slots=[];for(const a of [-1,1])for(const b of UPPER)if(!mine(c,26).some(z=>z.a===a&&z.b===b))slots.push([a,b]);
   if(!slots.length)return false;[h.a,h.b]=pickFar(c,slots,([a,b])=>[a<0?AL+50:AR-50,b]);period(h,c,4.8,5.6);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),e=u<1?0:u<1.35?(u-1)/.35:u<1.95?1:clamp((2.35-u)/.4,0,1),len=round(118*e);
   const x0=h.a<0?AL:AR,hx=x0-h.a*len;
   return{x:hx,y:h.b,len,ch:u<1?u:null,c:len>2?[[hx,h.b,5]]:[],rects:len>8?[[min(x0,hx+h.a*4),h.b-3,abs(len-4),6]]:[]}},
  warn:h=>[h.a<0?AL+10:AR-10,h.b],
  draw(g,h,s,t){const x0=h.a<0?AL:AR;rect(g,ink,h.a<0?x0-6:x0,h.b-6,6,12);
   if(s.ch!=null&&floor(t*6)%2){rect(g,yellow,h.a<0?x0-4:x0+1,h.b-2,2,2);rect(g,yellow,h.a<0?x0-4:x0+1,h.b+1,2,1)}
   if(s.len>2){for(let k=0;k<s.len;k+=2){const x=x0-h.a*k,y=h.b+sin(k*.25-t*12)*1.5;rect(g,ink,x-1,y-4,3,8);rect(g,'#5fae6b',x-1,y-3,3,6);if(k%8<2)rect(g,yellow,x,y-1,1,2)}
    ball(g,s.x,s.y,5,'#79c97f');rect(g,ink,s.x-h.a*3,s.y+1,1,3);rect(g,yellow,s.x-h.a*2,s.y-2,1,1)}},
  ok:h=>abs(h.a)===1&&UPPER.includes(h.b)&&okPeriod(h,3,7)},
 27:{i:1, // pez globo: se infla con púas durante un momento
  add(h,c){const free=PUFF.map((s,k)=>k).filter(k=>!mine(c,27).some(z=>z.a===k));if(!free.length)return false;
   h.a=pickFar(c,free,k=>PUFF[k]);period(h,c,4.2,5);return true},
  pos(h,t){const sp=PUFF[h.a],u=cyc(t,h.c,h.d);
   const r=u<1?5:u<1.25?5+10*(u-1)/.25:u<2.6?15:u<2.9?15-10*(u-2.6)/.3:5,x=sp[0]+3*sin(t*1.3),y=sp[1]+4*sin(t*1.7);
   return{x,y,r,ch:u<1?u:null,c:[[x,y,r]]}},
  warn:h=>PUFF[h.a],
  draw(g,h,s,t){const x=s.x+(s.ch!=null?sin(t*40):0),y=s.y,r=round(s.r);
   if(r>6)for(let k=0;k<12;k++){const a=k*tau/12;line(g,ink,x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+4),y+sin(a)*(r+4),1)}
   ball(g,x,y,r,'#f4d35e');rect(g,'#fff6c4',x-r+2,y+1,2*r-4,max(1,r/3));eyes(g,x,y-2);
   if(r<7){rect(g,ink,x+5,y-3,3,6);rect(g,orange,x+6,y-2,2,4)}},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<PUFF.length&&okPeriod(h,3,7)},
 /* ----- Mansión ----- */
 28:{i:2,fall:1,wn:.8, // murciélago: baja en picado y vuelve a subir
  add(h,c){h.c=c.rand(0,1)<.5?-1:1;const tg=target(c,AL+30,AR-30),a=c.alive;h.a=round(clamp(tg-h.c*55,AL,AR));
   h.b=round(a.length&&c.rand(0,1)<.6?clamp(a[floor(c.rand(0,a.length))].y-6,60,146):c.rand(70,146));return true},
  pos(h,t){const T=2.2;if(t>T)return null;const p=t/T,x=h.a+h.c*110*p,y=-10+(h.b+10)*sin(PI*p);return{x,y,c:[[x,y,5]]}},
  warn:h=>[h.a,10],
  cue(g,h,age,t){if(floor(t*6)%2){rect(g,red,h.a-3,6,2,2);rect(g,red,h.a+1,6,2,2)}},
  draw(g,h,s,t){const x=s.x,y=s.y,w=floor(t*14)%2?-3:2;
   for(const d of [-1,1]){line(g,ink,x+d*3,y,x+d*10,y+w,3);line(g,'#4a3563',x+d*3,y,x+d*9,y+w,1)}
   ball(g,x,y,4,'#4a3563','#7c62a0');rect(g,red,x-2,y-1,1,1);rect(g,red,x+1,y-1,1,1);rect(g,white,x-1,y+2,1,1);rect(g,white,x+1,y+2,1,1)},
  ok:h=>abs(h.c)===1&&inR(h.a,0,320)&&inR(h.b,40,150)},
 29:{i:2, // fantasma: flota en ocho y a ratos se desvanece (entonces no hace daño)
  add(h,c){const n=mine(c,29).map(z=>z.a),v=[0,1,2].filter(k=>!n.includes(k));if(!v.length)return false;h.a=v[0];h.b=r2(c.rand(0,tau));return true},
  pos(h,t){const v=[[118,.45,52,.9],[104,.6,40,1.3],[96,.33,58,.7]][h.a],x=160+v[0]*sin(v[1]*t+h.b),y=84+v[2]*sin(v[3]*t+h.b*1.7);
   const u=cyc(t,7.5,h.b),al=u<5?1:u<5.5?1-(u-5)/.5:u<6.5?0:(u-6.5)*.6;
   return{x,y,al,c:al>=1?[[x,y,7]]:[]}},
  warn(h){const v=[[118,.45,52,.9],[104,.6,40,1.3],[96,.33,58,.7]][h.a];return[160+v[0]*sin(h.b),84+v[2]*sin(h.b*1.7)]},
  draw(g,h,s,t){if(s.al<=0)return;g.globalAlpha=s.al<1?.15+s.al*.5:1;const x=s.x,y=s.y;
   dot(g,ink,x,y,8);rect(g,ink,x-8,y,17,9);dot(g,'#f2eeff',x,y,7);rect(g,'#f2eeff',x-7,y,15,7);
   for(let k=-6;k<=5;k+=4)rect(g,'#f2eeff',x+k,y+7+(floor(t*6+k)%2),3,2);
   rect(g,ink,x-4,y-2,2,3);rect(g,ink,x+2,y-2,2,3);rect(g,ink,x-1,y+3,3,2);g.globalAlpha=1},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<3&&inR(h.b,0,7)},
 30:{i:2,plat:h=>h.a, // armadura: baja el hacha hacia un lado de su plataforma (alterna)
  add(h,c){const js=freePlats(2,c);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(2,j));period(h,c,4,4.8);return true},
  pos(h,t){const [x,y]=platTop(2,h.a),cy=y-12,u=cyc(t,h.c,h.d),dir=floor((t+h.d)/h.c)%2?1:-1;
   const q=u<1?0:u<1.25?(u-1)/.25:u<1.55?1:u<2.05?1-(u-1.55)/.5:0,th=PI/2-dir*PI/2*q;
   const ax=x+20*cos(th),ay=cy-20*sin(th);return{x,y:cy,ax,ay,dir,ch:u<1?u:null,c:q>.05?[[ax,ay,6]]:[]}},
  warn:h=>{const [x,y]=platTop(2,h.a);return[x,y-26]},
  draw(g,h,s,t){const x=s.x,y=s.y+12;
   line(g,ink,x,s.y,s.ax,s.ay,3);line(g,'#8a6a4a',x,s.y,s.ax,s.ay,1);
   outline(g,'#9aa3b8',x-4,y-14,8,14);rect(g,'#c9d2e6',x-3,y-13,2,12);outline(g,'#9aa3b8',x-3,y-20,6,6);
   rect(g,ink,x-2,y-18,4,1);if(s.ch!=null&&floor(t*8)%2)rect(g,red,x-2+s.dir,y-18,3,1);
   dot(g,ink,s.ax,s.ay,6);dot(g,'#d9e1f2',s.ax,s.ay,5);rect(g,white,s.ax-2,s.ay-2,2,2)},
  ok:h=>okPlat(2,h.a)&&okPeriod(h,3,6)},
 31:{i:2,plat:h=>h.a, // baúl: da un salto y muerde al cerrarse
  add(h,c){const js=freePlats(2,c);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(2,j));period(h,c,3.8,4.6);return true},
  pos(h,t){const [x,base]=platTop(2,h.a),u=cyc(t,h.c,h.d),j=u>=.9&&u<1.8,q=j?(u-.9)/.9:0,y=base-40*4*q*(1-q);
   return{x,y,open:j&&q<.8,ch:u<.9?u:null,c:[],rects:j?[[x-8,y-11,16,11]]:[]}},
  warn:h=>{const [x,y]=platTop(2,h.a);return[x,y-14]},
  draw(g,h,s,t){const x=s.x+(s.ch!=null&&s.ch>.4?sin(t*50):0),y=s.y,o=s.open?4:0;
   outline(g,'#8b5a2b',x-8,y-8,16,8);rect(g,yellow,x-8,y-6,16,1);
   outline(g,'#a36a35',x-8,y-12-o,16,4);rect(g,yellow,x-1,y-9-o,2,2);
   if(o){for(let k=-6;k<=5;k+=3)rect(g,white,x+k,y-8,2,2);rect(g,red,x-6,y-7,12,1)}},
  ok:h=>okPlat(2,h.a)&&okPeriod(h,3,6)},
 /* ----- Desierto ----- */
 32:{i:3,fall:1,wn:.8, // rodadora: cruza el suelo dando botes
  add(h,c){h.a=c.rand(0,1)<.5?-1:1;h.c=r2(c.rand(78,96));h.b=r2(c.rand(16,26));return true},
  pos(h,t){const x=h.a<0?14+h.c*t:306-h.c*t;if(x<-12||x>332)return null;const y=146-h.b*abs(sin(t*PI/.6));return{x,y,c:[[x,y,6]]}},
  warn:h=>[h.a<0?AL+10:AR-10,144],
  cue(g,h,age,t){const x=h.a<0?AL+4:AR-4;puffs(g,x,150,t,'#e9c48f',3)},
  draw(g,h,s,t){const x=s.x,y=s.y,a=-h.a*t*8;dot(g,ink,x,y,7);dot(g,'#54ad66',x,y,6);
   for(let k=0;k<5;k++){const b=a+k*1.26;line(g,'#ffec93',x+cos(b)*4,y+sin(b)*4,x+cos(b)*8,y+sin(b)*8,1)}},
  ok:h=>abs(h.a)===1&&inR(h.b,8,40)&&inR(h.c,40,160)},
 33:{i:3,plat:h=>h.a>=0?h.a:-1, // escorpión: patrulla una plataforma y lanza el aguijón
  add(h,c){const ground=[70,160,250].filter(x=>!mine(c,33).some(z=>z.a<0&&z.b===x)).map(x=>-x);
   const opts=[...freePlats(3,c),...ground];if(!opts.length)return false;
   const o=pickFar(c,opts,v=>v>=0?platTop(3,v):[-v,GY]);if(o>=0){h.a=o;h.b=0}else{h.a=-1;h.b=-o}h.d=r2(c.rand(0,60));return true},
  pos(h,t){let L,R,y;if(h.a>=0){const p=P(3,h.a);L=p.x+6;R=p.x+p.w-6;y=p.y}else{L=h.b-40;R=h.b+40;y=GY}
   const v=L+(24*t+h.d),x=refl(v,L,R),dir=floor((v-L)/(R-L))%2?-1:1,u=cyc(t,3),st=ramp(u,2.2,2.7,.12);
   const sx=x-dir*4+dir*12*st,sy=y-11+3*st;return{x,y,dir,sx,sy,c:[[x,y-3,4],[sx,sy,3]]}},
  warn:h=>{if(h.a>=0){const [x,y]=platTop(3,h.a);return[x,y-8]}return[h.b,GY-8]},
  draw(g,h,s,t){const x=s.x,y=s.y,d=s.dir,w=floor(t*10)%2;
   for(let k=-2;k<=2;k++)rect(g,ink,x+k*3,y-2+((k+w)&1),1,2);
   rect(g,ink,x-7,y-7,14,6);rect(g,'#c0673a',x-6,y-6,12,4);rect(g,'#e89a5c',x-5,y-6,10,1);
   for(const o of [-2,2]){rect(g,ink,x+d*7,y-6+o,4,3);rect(g,'#c0673a',x+d*8,y-5+o,2,1)}rect(g,ink,x+d*3,y-5,1,1);
   line(g,ink,x-d*4,y-5,s.sx,s.sy-1,3);line(g,'#c46b3a',x-d*4,y-5,s.sx,s.sy-1,1);dot(g,yellow,s.sx,s.sy,1)},
  ok:h=>(okPlat(3,h.a)||(h.a===-1&&inR(h.b,64,256)))&&inR(h.d,0,60)},
 34:{i:3, // arena movediza: un tramo del suelo se abre y te traga
  add(h,c){const used=mine(c,34).map(z=>z.a);if(used.length>=3)return false;const xs=[];for(let x=50;x<=270;x+=10)if(!used.some(u=>abs(u-x)<54))xs.push(x);
   if(!xs.length)return false;h.a=pickFar(c,xs,x=>[x,GY]);period(h,c,5,6);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),open=ramp(u,1.2,3.6,.2);return{x:h.a,y:GY-4,ch:u<1.2?u:null,open,c:[],rects:open>.5?[[h.a-18,146,36,8]]:[]}},
  warn:h=>[h.a,GY-6],
  draw(g,h,s,t){const x=h.a;
   for(let k=-16;k<16;k+=5)rect(g,'#b5653f',x+k,153,3,1);
   if(s.ch!=null){for(let k=0;k<3;k++){const r=(s.ch*20+k*6)%18;rect(g,'#7a3f2e',x-r,151,2,1);rect(g,'#7a3f2e',x+r-1,151,2,1)}}
   if(s.open>0){const w=round(18*s.open);rect(g,ink,x-w,150,2*w,4);rect(g,'#5a2b24',x-w+1,151,2*w-2,3);
    for(let k=0;k<5;k++){const a=t*6+k*1.25;rect(g,'#e9b76a',x+cos(a)*w*.7,152+sin(a)*1,2,1)}}},
  ok:h=>inR(h.a,40,280)&&okPeriod(h,3,7)},
 35:{i:3,plat:h=>h.a, // cactus: dispara tres púas hacia arriba
  add(h,c){const js=freePlats(3,c);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(3,j));period(h,c,4.2,5);return true},
  pos(h,t){const [x,y]=platTop(3,h.a),u=cyc(t,h.c,h.d),c=[];
   if(u>=.9&&u<2.4){const k=(u-.9)*100;for(const [dx,dy] of [[-.7,-.7],[0,-1],[.7,-.7]]){const nx=x+dx*k,ny=y-12+dy*k;if(ny>2&&nx>AL&&nx<AR)c.push([nx,ny,3])}}
   return{x,y:y-8,base:y,ch:u<.9?u:null,c,rects:[[x-3,y-14,6,14]]}},
  warn:h=>{const [x,y]=platTop(3,h.a);return[x,y-18]},
  draw(g,h,s,t){const x=s.x,y=s.base;
   outline(g,'#3fa65a',x-3,y-14,6,14);outline(g,'#3fa65a',x-7,y-10,3,5);outline(g,'#3fa65a',x+4,y-9,3,4);rect(g,'#7fe08f',x-2,y-13,1,11);
   if(s.ch!=null&&floor(t*10)%2)star(g,x,y-16,white);
   for(const [nx,ny] of s.c){rect(g,ink,nx-1,ny-1,3,3);rect(g,white,nx,ny,1,1)}},
  ok:h=>okPlat(3,h.a)&&okPeriod(h,3,7)},
 /* ----- Setas ----- */
 36:{i:4,fall:1,wn:.6, // espora: baja despacio balanceándose
  add(h,c){h.a=target(c,AL+20,AR-20);h.b=r2(c.rand(34,44));h.d=r2(c.rand(0,tau));return true},
  pos(h,t){const y=-8+h.b*t;if(y>158)return null;const x=h.a+16*sin(t*2.2+h.d);return{x,y,c:[[x,y,4]]}},
  warn:h=>[h.a+16*sin(h.d),8],
  cue(g,h,age,t){const x=h.a+16*sin(h.d);dot(g,'#c9f27a',x,4,1+floor(age*4)%2)},
  draw(g,h,s,t){const x=s.x,y=s.y;for(let k=0;k<8;k++){const a=k*tau/8+t;rect(g,'#9be15d',x+cos(a)*6,y+sin(a)*6,1,1)}
   ball(g,x,y,4,'#c9f27a');rect(g,'#6fae3a',x-1,y,3,1)},
  ok:h=>inR(h.a,AL,AR)&&inR(h.b,20,60)&&inR(h.d,0,7)},
 37:{i:4,plat:h=>h.a>=0?h.a:-1, // planta carnívora: se estira hacia arriba y muerde
  add(h,c){const ground=[111,203,40,280].filter(x=>!mine(c,37).some(z=>z.a<0&&z.b===x)).map(x=>-x);
   const opts=[...freePlats(4,c,p=>!TRAMP.includes(p.j)),...ground];if(!opts.length)return false;
   const o=pickFar(c,opts,v=>v>=0?platTop(4,v):[-v,GY]);if(o>=0){h.a=o;h.b=0}else{h.a=-1;h.b=-o}period(h,c,4,4.8);return true},
  pos(h,t){const [x,base]=h.a>=0?platTop(4,h.a):[h.b,GY],u=cyc(t,h.c,h.d),e=ramp(u,1,2.5,.25),hy=base-8-44*e;
   return{x,y:hy,base,e,ch:u<1?u:null,c:e>0?[[x,hy,7]]:[],rects:e>0?[[x-1,hy,3,base-hy]]:[]}},
  warn:h=>h.a>=0?platTop(4,h.a).map((v,k)=>k?v-10:v):[h.b,GY-10],
  draw(g,h,s,t){const x=s.x+(s.ch!=null&&s.ch>.5?sin(t*40):0),y=s.y,b=s.base;
   rect(g,ink,x-2,y,5,b-y);rect(g,'#4caf50',x-1,y,3,b-y);rect(g,ink,x-6,b-3,13,3);rect(g,'#4caf50',x-5,b-2,11,1);
   if(s.e<=0){dot(g,ink,x,y+1,5);dot(g,'#4caf50',x,y+1,4);rect(g,'#e84a5f',x-1,y-3,3,2);return}
   const m=3;dot(g,ink,x,y,7);dot(g,'#e84a5f',x,y,6);rect(g,ink,x-6,y-m/2,13,m+1);
   for(let k=-4;k<=4;k+=3){rect(g,white,x+k,y-2,1,2);rect(g,white,x+k+1,y+1,1,2)}},
  ok:h=>(okPlat(4,h.a)&&!TRAMP.includes(h.a)||(h.a===-1&&inR(h.b,AL,AR)))&&okPeriod(h,3,6)},
 38:{i:4, // seta explosiva: se hincha y revienta
  add(h,c){const used=mine(c,38).map(z=>z.a);if(used.length>=3)return false;const xs=[];for(let x=40;x<=280;x+=10)if(!used.some(u=>abs(u-x)<48))xs.push(x);
   if(!xs.length)return false;h.a=pickFar(c,xs,x=>[x,GY]);period(h,c,5,6);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),boom=u>=1.3&&u<1.7?8+24*(u-1.3)/.4:0;return{x:h.a,y:GY-8,ch:u<1.3?u:null,boom,c:boom?[[h.a,GY-10,boom]]:[]}},
  warn:h=>[h.a,GY-12],
  draw(g,h,s,t){const x=h.a,y=GY,sw=s.ch!=null?round(s.ch*3):0;
   if(s.boom){const r=round(s.boom);for(let k=0;k<14;k++){const a=k*tau/14;dot(g,k%2?pink:yellow,x+cos(a)*r,y-10+sin(a)*r*.8,2)}return}
   outline(g,'#f4e6d0',x-2,y-6,4,6);dot(g,ink,x,y-7,7+sw);dot(g,s.ch!=null&&floor(t*(4+s.ch*10))%2?'#fff07a':'#ff8a2a',x,y-7,6+sw);
   rect(g,ink,x-7-sw,y-6,15+2*sw,2);rect(g,white,x-3,y-11-sw,2,2);rect(g,white,x+2,y-9,2,2)},
  ok:h=>inR(h.a,AL,AR)&&okPeriod(h,3,7)},
 39:{i:4, // seta saltarina: salta de plataforma en plataforma por una columna
  add(h,c){const free=[0,1,2].filter(k=>!mine(c,39).some(z=>z.a===k));if(!free.length)return false;
   h.a=pickFar(c,free,k=>platTop(4,k+3));h.d=r2(c.rand(0,7));return true},
  pos(h,t){const col=h.a,pts=[[P(4,col).x+P(4,col).w/2,GY],platTop(4,col),platTop(4,col+3),platTop(4,col+6),platTop(4,col+3),platTop(4,col)];
   const T=1.2,v=t+h.d,k=floor(v/T)%6,f=v%T,A=pts[k],B=pts[(k+1)%6];
   if(f<.3)return{x:A[0],y:A[1]-6,sq:1,c:[[A[0],A[1]-5,5]]};
   const q=(f-.3)/.9,x=A[0]+(B[0]-A[0])*q,y=A[1]+(B[1]-A[1])*q-4*26*q*(1-q)-6;return{x,y,c:[[x,y,6]]}},
  warn:h=>{const p=P(4,h.a);return[p.x+p.w/2,GY-10]},
  draw(g,h,s,t){const x=s.x,y=s.y+(s.sq?2:0),w=s.sq?8:7;
   rect(g,ink,x-3,y,7,6);rect(g,'#f4e6d0',x-2,y,5,5);dot(g,ink,x,y-1,w);dot(g,'#7a63d6',x,y-1,w-1);rect(g,ink,x-w,y,2*w+1,2);
   rect(g,white,x-3,y-4,2,2);rect(g,white,x+2,y-3,2,2);eyes(g,x,y+2)},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<3&&inR(h.d,0,8)},
 /* ----- Neón ----- */
 40:{i:5,fall:1,wn:.5, // nota: cae a saltos, al compás
  add(h,c){h.a=target(c,AL+8,AR-8);return true},
  pos(h,t){const n=floor(t/.25),f=(t%.25)/.25,y=-8+22*(n+min(1,f*4));if(y>162)return null;return{x:h.a,y,c:[[h.a,y,5]]}},
  warn:h=>[h.a,8],
  cue(g,h,age,t){if(floor(age*4)%2===0)dot(g,pink,h.a,4,2)},
  draw(g,h,s,t){const x=s.x,y=s.y,c=floor(s.y/22)%2?cyan:pink;
   rect(g,ink,x+2,y-13,3,13);rect(g,c,x+3,y-12,1,11);rect(g,ink,x+3,y-14,6,4);rect(g,c,x+4,y-13,4,2);
   dot(g,ink,x,y,5);dot(g,c,x,y,4);rect(g,white,x-2,y-2,2,1)},
  ok:h=>inR(h.a,AL,AR)},
 41:{i:5,plat:h=>h.a, // dron: rodea una plataforma
  add(h,c){const js=freePlats(5,c);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(5,j));h.d=c.rand(0,1)<.5?-1:1;h.b=r2(c.rand(0,1));return true},
  pos(h,t){const p=P(5,h.a),x0=p.x-10,x1=p.x+p.w+10,y0=p.y-24,y1=p.y+14,w=x1-x0,ht=y1-y0,L=2*(w+ht);
   let s=cyc(h.b*L+h.d*55*t,L),x,y;
   if(s<w){x=x0+s;y=y0}else if((s-=w)<ht){x=x1;y=y0+s}else if((s-=ht)<w){x=x1-s;y=y1}else{s-=w;x=x0;y=y1-s}
   return{x,y,c:[[x,y,5]]}},
  warn:h=>{const p=P(5,h.a);return[p.x-10,p.y-24]},
  draw(g,h,s,t){const x=s.x,y=s.y,w=floor(t*20)%2;
   rect(g,ink,x-8,y-6,16,2);rect(g,cyan,x-7+w,y-6,5,1);rect(g,cyan,x+2-w,y-6,5,1);
   outline(g,'#3a3f6b',x-4,y-4,8,7);rect(g,red,x-1,y-2,2,2);if(floor(t*4)%2)rect(g,yellow,x-1,y+3,2,1)},
  ok:h=>okPlat(5,h.a)&&abs(h.d)===1&&inR(h.b,0,1)},
 42:{i:5,plat:h=>h.a>=0?h.a:-1, // arco eléctrico entre dos postes, al compás
  add(h,c){const ground=[70,250].filter(x=>!mine(c,42).some(z=>z.a<0&&z.b===x)).map(x=>-x);
   const opts=[...freePlats(5,c,p=>p.j%3===1),...ground];if(!opts.length)return false;
   const o=pickFar(c,opts,v=>v>=0?platTop(5,v):[-v,GY]);if(o>=0){h.a=o;h.b=0}else{h.a=-1;h.b=-o}h.c=4;h.d=BEAT*floor(c.rand(0,8));return true},
  pos(h,t){let x0,x1,y;if(h.a>=0){const p=P(5,h.a);x0=p.x+3;x1=p.x+p.w-3;y=p.y}else{x0=h.b-30;x1=h.b+30;y=GY}
   const u=cyc(t,h.c,h.d),live=u>=1&&u<1.6;return{x:(x0+x1)/2,y:y-8,x0,x1,base:y,live,ch:u<1?u:null,c:[],rects:live?[[x0,y-9,x1-x0,5]]:[]}},
  warn:h=>h.a>=0?platTop(5,h.a).map((v,k)=>k?v-12:v):[h.b,GY-12],
  draw(g,h,s,t){const y=s.base;
   for(const x of [s.x0,s.x1]){outline(g,'#3a3f6b',x-1,y-12,3,12);dot(g,ink,x,y-13,3);dot(g,s.live||s.ch!=null&&floor(t*8)%2?cyan:'#4a6f8f',x,y-13,2)}
   if(s.live)for(let x=s.x0;x<s.x1;x+=3){const o=floor(sin(x*1.7+t*60)*2.5);rect(g,cyan,x,y-8+o,3,1);rect(g,white,x,y-7+o,2,1)}
   else if(s.ch!=null&&s.ch>.5)spark(g,s.x0+(s.x1-s.x0)*((t*3)%1),y-8,t)},
  ok:h=>(okPlat(5,h.a)&&h.a%3===1||(h.a===-1&&inR(h.b,60,260)))&&h.c===4&&inR(h.d,0,4)},
 43:{i:5, // altavoz: lanza una onda de sonido a lo largo de una fila
  add(h,c){const slots=[];for(const a of [-1,1])for(const b of [GY,118,83])if(!mine(c,43).some(z=>z.a===a&&z.b===b))slots.push([a,b]);
   if(!slots.length)return false;[h.a,h.b]=pickFar(c,slots,([a,b])=>[a<0?AL+30:AR-30,b]);h.c=4;h.d=BEAT*floor(c.rand(0,8));return true},
  pos(h,t){const u=cyc(t,h.c,h.d),k=u-1,x=(h.a<0?AL:AR)-h.a*150*k,on=k>=0&&x>AL-4&&x<AR+4;
   return{x:on?x:(h.a<0?AL+20:AR-20),y:h.b-8,on,ch:u<1?u:null,c:[],rects:on?[[x-13,h.b-14,26,13]]:[]}},
  warn:h=>[h.a<0?AL+10:AR-10,h.b-8],
  draw(g,h,s,t){const x0=h.a<0?AL-6:AR,y=h.b-14,p=s.ch!=null&&floor(t*8)%2?1:0;
   outline(g,'#2a2450',x0,y,6,13);dot(g,ink,x0+3,y+4,2+p);dot(g,pink,x0+3,y+4,1+p);dot(g,ink,x0+3,y+10,1);
   if(s.ch!=null)for(let k=0;k<12;k++)rect(g,pink,29+k*23,y+12,12,1);
   if(s.on){
    outline(g,'#392c6e',s.x-13,y,26,12);rect(g,cyan,s.x-13,y,26,2);
    for(let n=-10;n<12;n+=6)rect(g,white,s.x+n,y+3,4,4);
    rect(g,pink,s.x-13,y+9,26,2);dot(g,yellow,s.x-h.a*12,y+7,2)
   }},
  ok:h=>abs(h.a)===1&&[GY,118,83].includes(h.b)&&h.c===4&&inR(h.d,0,4)},
 /* ----- Azúcar ----- */
 44:{i:6,fall:1,wn:.6, // caramelo: cae girando y bota una vez
  add(h,c){h.a=target(c,AL+12,AR-12);h.d=c.rand(0,1)<.5?-1:1;return true},
  pos(h,t){if(t<1.4){const y=-10+158*(t/1.4)**2;return{x:h.a,y,c:[[h.a,y,5]]}}
   const b=t-1.4;if(b>.6)return null;const x=h.a+h.d*50*b,y=148-60*b+150*b*b;return{x,y,c:[[x,y,5]]}},
  warn:h=>[h.a,8],
  cue(g,h,age,t){if(floor(t*8)%2)rect(g,pink,h.a-2,3,5,2)},
  draw(g,h,s,t){const x=s.x,y=s.y,f=floor(t*10)%2;
   rect(g,ink,x-10,y-3+f,4,6-2*f);rect(g,yellow,x-9,y-2+f,2,4-2*f);rect(g,ink,x+7,y-3+f,4,6-2*f);rect(g,yellow,x+8,y-2+f,2,4-2*f);
   ball(g,x,y,5,'#ff5d8f');rect(g,white,x-3+f*2,y-4,2,9)},
  ok:h=>inR(h.a,AL,AR)&&abs(h.d)===1},
 45:{i:6, // gominola: bota por toda la isla
  add(h,c){if(mine(c,45).length>=4)return false;let best=[160,60],bd=-1;for(let k=0;k<16;k++){const x=c.rand(40,280),d=c.far(x,100);if(d>bd){bd=d;best=x}}
   h.a=round(best);h.c=r2((c.rand(0,1)<.5?-1:1)*c.rand(40,55));h.b=r2(c.rand(70,100));h.d=r2(c.rand(0,1.4));return true},
  pos(h,t){const x=refl(h.a+h.c*t,AL+8,AR-8),f=cyc(t,1.4,h.d)/1.4,y=146-h.b*4*f*(1-f);return{x,y,f,c:[[x,y,6]]}},
  warn:h=>[h.a,146-h.b*4*(h.d/1.4)*(1-h.d/1.4)],
  draw(g,h,s,t){const sq=s.f<.06||s.f>.94?2:0,col=['#ff6fa3','#7be0ff','#ffd34d','#8ef07d'][h.id%4];
   dot(g,ink,s.x,s.y+sq,7-sq);rect(g,ink,s.x-7-sq,s.y-2+sq,15+2*sq,6-sq);dot(g,col,s.x,s.y+sq,6-sq);rect(g,col,s.x-6-sq,s.y-1+sq,13+2*sq,4-sq);rect(g,white,s.x-3,s.y-3+sq,2,2)},
  ok:h=>inR(h.a,AL,AR)&&inR(abs(h.c),20,80)&&inR(h.b,40,120)&&inR(h.d,0,1.4)},
 46:{i:6, // cascada de chocolate: cae del techo hasta la primera superficie
  add(h,c){const used=mine(c,46).map(z=>z.a);if(used.length>=4)return false;const xs=[];for(let x=40;x<=280;x+=8)if(!used.some(u=>abs(u-x)<32))xs.push(x);
   if(!xs.length)return false;h.a=pickFar(c,xs,x=>[x,100]);period(h,c,4.5,5.5);return true},
  pos(h,t,g){const x=h.a,u=cyc(t,h.c,h.d);let floorY=GY;
   for(const p of list[6].pl)if(!p.g){const px=platX(p,g);if(x>px-4&&x<px+p.w+4)floorY=min(floorY,p.y)}
   const head=min(floorY,10+(u-1.1)*420),tail=u>2.1?10+(u-2.1)*420:10,on=u>=1.1&&tail<floorY;
   return{x,y:50,floorY,head,tail,on,ch:u<1.1?u:null,c:[],rects:on?[[x-5,tail,10,head-tail]]:[]}},
  warn:h=>[h.a,20],
  draw(g,h,s,t){const x=h.a;outline(g,'#6b3b2a',x-6,0,12,9);rect(g,'#8d5238',x-4,7,8,2);
   if(s.ch!=null)for(let k=0;k<2;k++)dot(g,'#5a2e1f',x-2+k*4,10+((s.ch*30+k*7)%20),1);
   if(s.on){rect(g,ink,x-6,s.tail,12,s.head-s.tail);rect(g,'#7b4129',x-5,s.tail,10,s.head-s.tail);
    for(let y=s.tail;y<s.head;y+=6)rect(g,'#b0704c',x-3+((y/6+floor(t*20))%3),y,2,3);
    if(s.head>=s.floorY-1)for(let k=-2;k<=2;k++)dot(g,'#7b4129',x+k*4,s.floorY-2-abs(k),2)}},
  ok:h=>inR(h.a,AL,AR)&&okPeriod(h,3,7)},
 47:{i:6,plat:h=>h.a, // piruleta giratoria sobre una galleta fija
  add(h,c){const js=freePlats(6,c,p=>p.j%3!==1);if(!js.length)return false;h.a=pickFar(c,js,j=>platTop(6,j));h.d=c.rand(0,1)<.5?-1:1;h.b=r2(c.rand(0,tau));return true},
  pos(h,t){const [px,py]=platTop(6,h.a),th=h.b+h.d*1.7*t,x=px+24*cos(th),y=py-2+24*sin(th);return{x,y,px,py:py-2,c:[[x,y,7]]}},
  warn:h=>{const [x,y]=platTop(6,h.a);return[x,y-10]},
  draw(g,h,s,t){line(g,ink,s.px,s.py,s.x,s.y,3);line(g,white,s.px,s.py,s.x,s.y,1);dot(g,ink,s.px,s.py,2);
   ball(g,s.x,s.y,7,'#ff7bc0');for(let k=0;k<16;k++){const a=k*.7+t*4;rect(g,white,s.x+cos(a)*k*.38,s.y+sin(a)*k*.38,1,1)}},
  ok:h=>okPlat(6,h.a)&&h.a%3!==1&&abs(h.d)===1&&inR(h.b,0,7)},
 /* ----- Tiempo (su reloj va más lento o más rápido; ver warp) ----- */
 48:{i:7,fall:1,wn:.6, // engranaje suelto
  add(h,c){h.a=target(c,AL+8,AR-8);return true},
  pos(h,t){const y=-10+170*(t/1.5)**2;if(y>165)return null;return{x:h.a,y,rot:t*8,c:[[h.a,y,6]]}},
  warn:h=>[h.a,8],
  cue(g,h,age,t){if(floor(t*8)%2)dot(g,yellow,h.a,3,2)},
  draw(g,h,s,t){for(let k=0;k<8;k++){const a=s.rot+k*PI/4;rect(g,ink,s.x+cos(a)*7-2,s.y+sin(a)*7-2,4,4);rect(g,'#e3b55b',s.x+cos(a)*7-1,s.y+sin(a)*7-1,2,2)}
   ball(g,s.x,s.y,6,'#e3b55b');dot(g,ink,s.x,s.y,2)},
  ok:h=>inR(h.a,AL,AR)},
 49:{i:7, // péndulo colgado del techo
  add(h,c){const free=[96,160,224].filter(x=>!mine(c,49).some(z=>z.a===x));if(!free.length)return false;
   h.a=pickFar(c,free,x=>[x,80]);h.b=r2(c.rand(78,100));h.d=r2(c.rand(0,tau));return true},
  pos(h,t){const th=1.05*sin(tau*t/3.2+h.d),x=h.a+h.b*sin(th),y=2+h.b*cos(th);return{x,y,c:[[x,y,9]]}},
  warn:h=>{const th=1.05*sin(h.d);return[h.a+h.b*sin(th),2+h.b*cos(th)]},
  draw(g,h,s,t){line(g,ink,h.a,2,s.x,s.y,3);line(g,'#c9a55b',h.a,2,s.x,s.y,1);outline(g,'#c9a55b',h.a-3,0,6,3);
   ball(g,s.x,s.y,9,'#e3b55b');dot(g,'#b5863a',s.x,s.y,5);rect(g,white,s.x-1,s.y-4,2,2)},
  ok:h=>[96,160,224].includes(h.a)&&inR(h.b,60,110)&&inR(h.d,0,7)},
 50:{i:7, // manecillas que giran alrededor de un eje
  add(h,c){const spots=[[111,100],[203,100],[160,66]],free=[0,1,2].filter(k=>!mine(c,50).some(z=>z.a===k));if(!free.length)return false;
   h.a=pickFar(c,free,k=>spots[k]);h.d=c.rand(0,1)<.5?-1:1;h.b=r2(c.rand(0,tau));return true},
  pos(h,t){const [x,y]=[[111,100],[203,100],[160,66]][h.a],a=h.b+h.d*1.1*t,b=-h.b-h.d*.5*t,c=[];
   for(let k=8;k<=36;k+=6)c.push([x+cos(a)*k,y+sin(a)*k,3]);for(let k=8;k<=20;k+=6)c.push([x+cos(b)*k,y+sin(b)*k,3]);
   return{x,y,a,b,c}},
  warn:h=>[[111,100],[203,100],[160,66]][h.a],
  draw(g,h,s,t){for(const [an,L,w] of [[s.b,22,3],[s.a,38,3]]){line(g,ink,s.x,s.y,s.x+cos(an)*(L+1),s.y+sin(an)*(L+1),w+2);line(g,'#f2d58a',s.x,s.y,s.x+cos(an)*L,s.y+sin(an)*L,w-1)}
   ball(g,s.x,s.y,4,'#c9a55b');dot(g,ink,s.x,s.y,1)},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<3&&abs(h.d)===1&&inR(h.b,0,7)},
 51:{i:7, // campana: al sonar suelta una onda circular
  add(h,c){const free=[70,160,250].filter(x=>!mine(c,51).some(z=>z.a===x));if(!free.length)return false;
   h.a=pickFar(c,free,x=>[x,60]);period(h,c,5.5,6.5);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),c=[];let r=0;
   if(u>=1.1&&u<2.3){r=8+130*(u-1.1)/1.2;const n=ceil(tau*r/7);for(let k=0;k<n;k++){const a=k*tau/n,x=h.a+cos(a)*r,y=16+sin(a)*r;if(y>0&&y<158&&x>AL-4&&x<AR+4)c.push([x,y,3])}}
   return{x:h.a,y:16,r,ch:u<1.1?u:null,u,c}},
  warn:h=>[h.a,26],
  draw(g,h,s,t){const sw=s.ch!=null?sin(t*18)*3:0,x=h.a+sw;line(g,ink,h.a,0,x,8,2);
   rect(g,ink,x-7,10,14,12);rect(g,'#e3b55b',x-6,11,12,10);rect(g,ink,x-9,20,18,3);rect(g,'#f2d58a',x-8,21,16,1);dot(g,ink,x,24,2);
   if(s.r){const n=ceil(tau*s.r/3);for(let k=0;k<n;k++){const a=k*tau/n,px=h.a+cos(a)*s.r,py=16+sin(a)*s.r;if(py>0&&py<156&&px>AL&&px<AR){rect(g,'#f2d58a',px-1,py-1,2,2)}}}},
  ok:h=>[70,160,250].includes(h.a)&&okPeriod(h,4,8)},
 /* ----- Vacío ----- */
 52:{i:8,fall:1,wn:.8, // asteroide: cruza despacio en línea recta
  add(h,c){h.a=c.rand(0,1)<.5?-1:1;const a=c.alive;h.b=round(c.rand(20,140));
   h.c=round(a.length&&c.rand(0,1)<.6?clamp(a[floor(c.rand(0,a.length))].y-6,20,146):c.rand(20,146));return true},
  pos(h,t){const L=hypot(292,h.c-h.b),p=t*62/L;if(p>1)return null;const x=h.a<0?14+292*p:306-292*p,y=h.b+(h.c-h.b)*p;return{x,y,rot:t*2,c:[[x,y,7]]}},
  warn:h=>[h.a<0?AL+10:AR-10,h.b],
  cue(g,h,age,t){const x=h.a<0?AL+4:AR-4;if(floor(t*8)%2)for(let k=0;k<3;k++)rect(g,purple,x-h.a*k*4,h.b+(h.c-h.b)*k*4/292,2,1)},
  draw(g,h,s,t){const x=s.x,y=s.y;dot(g,ink,x,y,8);dot(g,'#8d7f9e',x,y,7);
   for(let k=0;k<3;k++){const a=s.rot+k*2.1;dot(g,'#5d4f6e',x+cos(a)*3.5,y+sin(a)*3.5,1+k%2)}rect(g,'#c4b8d4',x-4,y-5,3,1)},
  ok:h=>abs(h.a)===1&&inR(h.b,10,150)&&inR(h.c,10,150)},
 53:{i:8, // planeta en órbita alrededor de un punto
  add(h,c){const spots=[[111,83],[203,83],[160,100],[160,48]],free=[0,1,2,3].filter(k=>!mine(c,53).some(z=>z.a===k));if(!free.length)return false;
   h.a=pickFar(c,free,k=>spots[k]);h.b=round(c.rand(36,48));h.d=c.rand(0,1)<.5?-1:1;h.c=r2(c.rand(0,tau));return true},
  pos(h,t){const [cx,cy]=[[111,83],[203,83],[160,100],[160,48]][h.a],a=h.c+h.d*.9*t,x=cx+h.b*cos(a),y=cy+h.b*sin(a);return{x,y,cx,cy,c:[[x,y,8]]}},
  warn:h=>{const [cx,cy]=[[111,83],[203,83],[160,100],[160,48]][h.a];return[cx+h.b*cos(h.c),cy+h.b*sin(h.c)]},
  draw(g,h,s,t){for(let k=0;k<24;k++){const a=k*tau/24;if(k%2)rect(g,'#b398ff44',s.cx+cos(a)*h.b,s.cy+sin(a)*h.b,1,1)}
   ball(g,s.x,s.y,8,['#5fb2ff','#ff8a5c','#7be08a','#e6c45c'][h.a]);rect(g,ink,s.x-13,s.y+1,27,3);rect(g,'#e6dcff',s.x-12,s.y+2,25,1)},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<4&&inR(h.b,30,52)&&abs(h.d)===1&&inR(h.c,0,7)},
 54:{i:8, // grieta: el espacio se rasga en vertical
  add(h,c){const slots=[];for(const a of [70,111,160,203,250])if(!mine(c,54).some(z=>z.a===a))slots.push(a);if(!slots.length)return false;
   h.a=pickFar(c,slots,x=>[x,96]);h.b=[60,100,128][floor(c.rand(0,3))];period(h,c,5.4,6.4);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),wd=round(10*ramp(u,1.2,3,.3));return{x:h.a,y:h.b,wd,ch:u<1.2?u:null,c:[],rects:wd>1?[[h.a-wd/2,h.b-36,wd,72]]:[]}},
  warn:h=>[h.a,h.b],
  draw(g,h,s,t){const x=h.a,y=h.b;
   if(s.ch!=null){for(let k=-34;k<34;k+=3)if(floor(k+t*20)%4)rect(g,'#b398ff',x+sin(k*.4)*1.5,y+k,1,2)}
   if(s.wd>1){for(let k=-36;k<36;k++){const o=sin(k*.35+t*8)*1.5,w=s.wd*(1-abs(k)/40);rect(g,ink,x-w/2-1+o,y+k,w+2,1);rect(g,'#ff8ce6',x-w/2+o,y+k,w,1);rect(g,white,x-1+o,y+k,2,1)}}},
  ok:h=>[70,111,160,203,250].includes(h.a)&&[60,100,128].includes(h.b)&&okPeriod(h,4,8)},
 55:{i:8, // agujero negro: crece y encoge
  add(h,c){const spots=[[64,132],[252,132],[160,24],[111,64],[203,64]],free=[0,1,2,3,4].filter(k=>!mine(c,55).some(z=>z.a===k));if(!free.length)return false;
   h.a=pickFar(c,free,k=>spots[k]);h.d=r2(c.rand(0,4));return true},
  pos(h,t){const [x,y]=[[64,132],[252,132],[160,24],[111,64],[203,64]][h.a],r=5+8*(.5+.5*sin(tau*(t+h.d)/4));return{x,y,r,c:[[x,y,r]]}},
  warn:h=>[[64,132],[252,132],[160,24],[111,64],[203,64]][h.a],
  draw(g,h,s,t){const r=round(s.r);for(let k=0;k<10;k++){const a=t*2+k*tau/10,d=r+3+((k*3+t*12)%6);rect(g,k%2?purple:'#ff8ce6',s.x+cos(a)*d,s.y+sin(a)*d*.5,2,1)}
   dot(g,purple,s.x,s.y,r+2);dot(g,ink,s.x,s.y,r+1);dot(g,'#05030f',s.x,s.y,r)},
  ok:h=>Number.isInteger(h.a)&&h.a>=0&&h.a<5&&inR(h.d,0,4)},
 /* ----- Cielo ----- */
 56:{i:9,fall:1,wn:1, // rayo: la nube oscura avisa y cae un relámpago
  add(h,c){h.a=target(c,AL+8,AR-8);return true},
  pos(h,t){if(t>.35)return null;return{x:h.a,y:80,c:[],rects:[[h.a-3,0,6,GY]]}},
  warn:h=>[h.a,20],
  cue(g,h,age,t){const x=h.a;dot(g,'#4a4f6e',x-5,8,6);dot(g,'#4a4f6e',x+5,9,5);dot(g,'#5d6386',x,6,6);
   if(age>.5)for(let y=18;y<GY;y+=8)if(floor(y/8+t*10)%2)rect(g,'#fff6a855',x,y,1,4)},
  draw(g,h,s,t){const x=h.a;dot(g,'#3a3f5e',x,7,7);let px=x;
   for(let y=10;y<GY;y+=8){const nx=x+((y*7+h.id*13)%9)-4;line(g,'#fff6a8',px,y,nx,y+8,3);line(g,white,px,y,nx,y+8,1);px=nx}
   for(let k=-2;k<=2;k++)rect(g,'#fff6a8',x+k*4,GY-2-abs(k),2,2)},
  ok:h=>inR(h.a,AL,AR)},
 57:{i:9, // pájaro: cruza volando y vuelve a entrar por el otro lado
  add(h,c){const free=[30,66,100,136].filter(y=>!mine(c,57).some(z=>z.b===y));if(!free.length)return false;
   h.b=pickFar(c,free,y=>[160,y]);h.d=c.rand(0,1)<.5?-1:1;h.c=r2(c.rand(70,85));h.a=round(c.rand(0,300));return true},
  pos(h,t){const L=272+40,x=AL-20+cyc(h.a+h.d*h.c*t,L),y=h.b+12*sin(2.4*t+h.a);return{x,y,c:x>AL-6&&x<AR+6?[[x,y,5]]:[]}},
  warn:h=>[clamp(AL-20+cyc(h.a,312),AL+10,AR-10),h.b],
  draw(g,h,s,t){if(s.x<AL-6||s.x>AR+6)return;const x=s.x,y=s.y,f=h.d,w=floor(t*10)%2?-4:2;
   line(g,ink,x-2,y,x-6,y+w,3);line(g,white,x-2,y,x-6,y+w,1);ball(g,x,y,4,'#ff9a5a');rect(g,yellow,x+f*5,y,3,2);rect(g,ink,x+f*2,y-2,1,1)},
  ok:h=>[30,66,100,136].includes(h.b)&&abs(h.d)===1&&inR(h.c,40,120)&&inR(h.a,0,320)},
 58:{i:9, // tornado: recorre el suelo de lado a lado
  add(h,c){const n=mine(c,58);if(n.length>=2)return false;h.d=r2(n.length?(n[0].d+PI)%tau:c.rand(0,tau));return true},
  pos(h,t){const x=160+112*sin(.35*t+h.d);return{x,y:GY-18,c:[],rects:[[x-5,GY-30,10,30],[x-9,GY-36,18,7]]}},
  warn:h=>[160+112*sin(h.d),GY-20],
  draw(g,h,s,t){const x=s.x;for(let k=0;k<36;k+=2){const w=3+k*.3,o=sin(k*.5+t*14)*2;rect(g,ink,x-w-1+o,GY-k-2,2*w+2,2);rect(g,k%4?'#c9d6e8':'#eef4ff',x-w+o,GY-k-2,2*w,2)}},
  ok:h=>inR(h.d,0,7)},
 59:{i:9, // nube de granizo sobre una columna
  add(h,c){const free=[64,111,156,203,252].filter(x=>!mine(c,59).some(z=>z.a===x));if(!free.length)return false;
   h.a=pickFar(c,free,x=>[x,100]);period(h,c,4.6,5.4);return true},
  pos(h,t){const u=cyc(t,h.c,h.d),c=[];for(let k=0;k<9;k++){const s=1.2+k*.18;if(u<s)continue;const y=26+(u-s)*170;if(y<GY)c.push([h.a+((k*5)%3-1)*7,y,3])}
   return{x:h.a,y:20,ch:u<1.2?u:null,c}},
  warn:h=>[h.a,26],
  draw(g,h,s,t){const x=h.a,dk=s.ch!=null&&s.ch>.4||s.c.length;
   for(const [dx,dy,r] of [[-8,20,7],[0,16,9],[9,20,7]]){dot(g,ink,x+dx,dy,r+1);dot(g,dk?'#7c86a8':'#eef4ff',x+dx,dy,r)}
   for(const [px,py] of s.c){rect(g,ink,px-2,py-2,5,5);rect(g,white,px-1,py-1,3,3)}},
  ok:h=>[64,111,156,203,252].includes(h.a)&&okPeriod(h,3,7)}
};
function pos(h,g){
 const d=D[h.k];if(!d)return null;
 const wn=d.wn??1,age=g-h.t0;if(age<wn)return{w:1,age};
 const clock=d.fall?warp:machinery;
 const t=d.i===7?clock(g)-clock(h.t0+wn):age-wn,s=d.pos(h,t,g);
 if(s&&!s.c)s.c=[];
 return s
}
const warnAt=h=>D[h.k]?D[h.k].warn(h):[160,90];
// Solo el anfitrión (o el ordenador sin red) crea obstáculos: c trae azar, zanahorias, obstáculos y conejos vivos.
function add(h,c){const d=D[h.k];return !!d&&d.add(h,c)!==false}
function valid(h,w){const d=D[h.k];return !!(d&&w&&w.island&&d.i===w.theme&&d.ok(h))}
const isFaller=k=>!!D[k]?.fall;
function drawHz(g,h,s,t,layer,tri){
 const d=D[h.k];if(!d||!s)return;
 if(s.w){if(layer!==2)return;if(d.fall)d.cue(g,h,s.age,t);else{const [x,y]=d.warn(h);tri(x,y,s.age)}return}
 if(layer===1)d.draw(g,h,s,t)
}

/* ---------- plataformas, física del conejo local y dibujo de la mecánica ---------- */
function bridge(g,p,i,t,clouds,still){
 const [,,,d,e]=list[i].palette,{y,w,j}=p,x=round(p.x);
 const live=active(i,j,t,clouds),warn=fading(i,j,t,clouds);
 if(i===2&&j%3!==1){
  const mid=x+round(w/2);
  outline(g,'#9b6749',mid-8,y-25,16,19);rect(g,'#271931',mid-6,y-23,12,15);
  dot(g,'#835381',mid,y-16,5);
  for(const off of [-3,1])rect(g,warn||!live?red:white,mid+off,y-17,2,warn||!live?4:1)
 }
 if(!live)g.globalAlpha=.18;else if(warn&&(still||floor(t*8)%2))g.globalAlpha=.45;
 if(i===4&&(TRAMP.includes(j)||SHIELD.includes(j)||BOOST.includes(j))){
  const cap=SHIELD.includes(j)?cyan:BOOST.includes(j)?green:'#ff6f9f'; // seta trampolín
  rect(g,ink,x-1,y-3,w+2,9);rect(g,cap,x,y-2,w,7);rect(g,'#ffc2d6',x+2,y-2,w-4,1);
  for(let k=4;k<w-3;k+=9)dot(g,white,x+k,y+1,1);rect(g,'#f4e6d0',x+w/2-3,y+6,6,4);
 }else if(i===6&&!p.amp){
  const jelly=JELLY.includes(j);
  outline(g,jelly?'#2cd4a0':'#b3682c',x,y,w,7);
  rect(g,jelly?'#a4ffcf':'#fabe4e',x+1,y,w-2,2);
  for(let n=5;n<w;n+=10)rect(g,jelly?white:'#ef9e36',x+n,y+(jelly?3:6),3,jelly?1:4)
 }else if(i===9&&j>=6){ // nube
  for(let k=3;k<w;k+=8){dot(g,ink,x+k,y+2,5);}for(let k=3;k<w;k+=8)dot(g,'#f4fbff',x+k,y+2,4);rect(g,'#d6e8f8',x,y+4,w,2)
 }else if(i===6&&p.amp){ // galleta que se mueve
  rect(g,ink,x-1,y-1,w+2,8);rect(g,'#e6b06b',x,y,w,6);rect(g,'#ffd79c',x,y,w,2);for(let k=4;k<w-3;k+=7)rect(g,'#6b3b2a',x+k,y+3,2,2)
 }else{
  const c=i===0&&[0,2,4].includes(j)?orange:i===6&&j%2?'#ffbf57':i===5&&j%3===1?'#ffffff':e;
  rect(g,ink,x-1,y-1,w+2,8);rect(g,d,x,y,w,6);rect(g,c,x,y,w,2);
  for(let k=2;k<w-2;k+=7)rect(g,c,x+k,y+3,3,1);
  if(i===0&&[0,2,4].includes(j))for(let k=6;k<w;k+=12)line(g,warn?yellow:red,x+k,y,x+k-3,y+5,2)
 }
 g.globalAlpha=1
}
function prep(w,t){
 const i=w.theme;
 if(i===6)for(const p of w.pl)if(p.amp){const a=.8*t+p.ph;p.x=p.bx+p.amp*sin(a);p.cv=p.amp*.8*cos(a)}
 if(i===0){const L=lava(t);if(L.y<151)return[{kind:'lava',y:L.y}]}
 return []
}
const AIR=15,SURF=36;
// La aceleración se limita por segundo y siempre queda margen para nadar o salir de un campo.
function drift(w,b,t,dt,up,down,events,hz=[]){
 const i=w.theme,control=Number(down)-Number(up);
 if(i===1){
  const air=airPocket(t),v=vortex(t),dx=v.x-b.x,dy=v.y-b.y+6;
  if(up&&!b.sw&&!b.on&&b.vy>-180)b.vy=-165;
  b.sw=up;
  const target=control*100+(control?0:24)+clamp((dx+dy)*.65,-40,40)*max(0,1-hypot(dx,dy)/50);
  b.vy+=clamp(target-b.vy,-600*dt,600*dt)-w.phys.g*dt;
  b.air=b.y<SURF+8||hypot(b.x-air.x,b.y-6-air.y)<15||b.inv>1?AIR:(b.air??AIR)-dt;
  if(down)b.drop=.16
 }
 if(i===8){
  const d=gravity(t);
  if(d.index){
   const target=control*110+d.y*d.force*55;
   b.vy+=clamp(target-b.vy,-700*dt,700*dt)-w.phys.g*dt;
   if(down)b.drop=.16
  }else b.vy-=w.phys.g*(1-weight(t).k)*dt;
  // La atracción vertical se suma al desplazamiento en game.js, igual que el empuje lateral.
  b.pull=attraction(b,t,hz,1)
 }
 if(i===4)b.boost=max(0,(b.boost||0)-dt);
 if(i===9)for(const x of DRAFTS)if(abs(b.x-x)<11&&b.y>24)b.vy=max(b.vy-1500*dt,-170)
}
function attraction(b,t,hz,axis){
 let v=0;
 for(const h of hz)if(h.k===53||h.k===55){
  const s=pos(h,t);if(!s||s.w)continue;
  const dx=s.x-b.x,dy=s.y-b.y+6,d=max(1,hypot(dx,dy));
  v+=(axis?dy:dx)/d*max(0,1-d/55)*(h.k===55?62:32)
 }
 return clamp(v,-36,36)
}
function push(w,b,t,hz=[]){
 if(w.theme===1){const v=vortex(t),dx=v.x-b.x,dy=v.y-b.y+6;return clamp((dx-dy)*2,-50,50)*max(0,1-hypot(dx,dy)/50)}
 if(w.theme===3){const s=storm(t);return s.dir*48*s.k}
 if(w.theme===4&&b.boost>0)return b.vx*.34;
 if(w.theme===6&&b.on&&w.pl.some(p=>!p.g&&!p.amp&&!JELLY.includes(p.j)&&b.y===p.y&&b.x>=p.x-3&&b.x<=p.x+p.w+3))return -b.vx*.54;
 if(w.theme===8){const d=gravity(t);return d.x*d.force*62+attraction(b,t,hz,0)}
 return 0
}
function land(i,p,b,down,t=0,clouds=[]){
 if(p.g||down)return;
 if(i===9)cloudStep(clouds,p.j,t);
 if(i===4&&SHIELD.includes(p.j)&&t>=(b.shieldAt??0)){b.inv=max(b.inv,1.4);b.shieldAt=t+6}
 if(i===4&&BOOST.includes(p.j))b.boost=1.1;
 if(i===4&&TRAMP.includes(p.j)||i===6&&JELLY.includes(p.j)){b.on=0;b.spring=true;b.vy=i===4?-440:-405}
}
function touch(b,h){return h.kind==='lava'?b.y>h.y+1:false}
function shade(g,x,y,r){
 const v=g.createRadialGradient(x,y,10,x,y,r);
 v.addColorStop(0,'#08062000');v.addColorStop(1,'#080620e5');rect(g,v,0,0,320,180)
}
function banner(g,text,t,still){
 if(!still&&floor(t*4)%2)return;
 g.font='700 10px Silkscreen, monospace';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3;
 g.strokeStyle=ink;g.strokeText(text,160,30);g.fillStyle='#ffd23f';g.fillText(text,160,30);g.textAlign='start';g.textBaseline='alphabetic'
}
function paint(g,w,t,events,locals,still,clouds=[]){
 const i=w.theme,[,,,,e]=list[i].palette;
 if(i===9)for(const x of DRAFTS)for(let k=0;k<7;k++){const y=150-((k*21+(still?0:t*70))%128);rect(g,'#ffffff66',x-6+(k*5)%12,y,1,6)}
 if(i===7){const tag=warpTag(t);if(tag==='slow')rect(g,'#6ab7ff22',0,0,320,180);if(tag==='fast')rect(g,'#ff6a5a1c',0,0,320,180)}
 if(i===5){const b=(t%BEAT)/BEAT;if(!still&&b<.25)rect(g,e+'55',AL,GY,AR-AL,2)}
 for(const p of w.pl)if(!p.g)bridge(g,p,i,t,clouds,still);
 if(i===5)for(let k=0;k<8;k++)rect(g,k<=floor(t/BEAT)%8?cyan:'#43245e',116+k*11,160,8,3);
 if(i===1){
  const a=airPocket(t),v=vortex(t);
  dot(g,cyan,a.x,a.y,7);dot(g,'#286690',a.x,a.y,6);star(g,a.x,a.y,white);
  for(let k=0;k<34;k++){const ang=k*.46+(still?0:t*3);rect(g,'#68eaffaa',v.x+k*cos(ang)*.76,v.y+k*sin(ang)*.52,2,2)}
 }
 if(i===0){const L=lava(t);
  if(L.y<170){rect(g,red,AL,L.y,AR-AL,180-L.y);for(let x=AL;x<AR;x+=4)rect(g,x%8?orange:yellow,x,L.y-1+round(sin(x*.3+t*4)),4,2)}
  if(L.u>=0&&L.u<4.8){if(!still)for(let k=0;k<6;k++)dot(g,orange,AL+20+k*46,150-((t*20+k*7)%6),1);banner(g,'¡Sube la lava!',t,still)}}
 if(i===1){
  rect(g,'#afffff',AL,SURF,AR-AL,1);for(let x=AL;x<AR;x+=12)rect(g,'#dfffff',x+round(still?0:(t*8)%12),SURF-1,4,1);
  for(const me of locals)if(me.mode===0&&me.air!=null&&me.air<AIR-.05){const k=max(0,me.air)/AIR,low=k<.33&&(still||floor(t*6)%2);
   rect(g,ink,me.x-9,me.y-20,18,4);rect(g,low?'#ff6a5a':'#73ffff',me.x-8,me.y-19,16*k,2)}
  if(locals.some(me=>me.mode===0&&me.air!=null&&me.air<5))banner(g,'¡Sube a respirar!',t,still)
 }
 if(i===2){const k=dark(t);
  if(!still&&k<0&&floor(-k*12)%2)rect(g,'#08062099',0,0,320,180);
  if(k<0)banner(g,'¡Apagón!',t,still);
  if(k===1){
   for(const p of w.pl)if(!p.g&&active(i,p.j,t))rect(g,'#d2abff40',p.x,p.y,p.w,1)}}
 if(i===3){const s=storm(t);
  if(s.warn){if(!still)for(let k=0;k<8;k++)rect(g,'#ffda92',s.dir>0?AL+((t*60+k*9)%30):AR-((t*60+k*9)%30),20+k*16,6,1);banner(g,s.dir>0?'Tormenta → ':'← Tormenta',t,still)}
  if(s.k>0){g.globalAlpha=s.k;rect(g,'#ffb25140',0,0,320,180);
   for(let k=0;k<50;k++)rect(g,'#ffda92',AL+cyc(k*77+(still?0:s.dir*t*170),AR-AL),k*37%150,9,1);g.globalAlpha=1}}
 if(i===7){const tag=warpTag(t);if(tag==='back-warn'||tag==='back')banner(g,tag==='back'?'◀◀ Rebobinando':'¡Marcha atrás!',t,still);if(tag==='slow-warn')banner(g,'Cámara lenta',t,still);if(tag==='fast-warn')banner(g,'¡El reloj se acelera!',t,still)}
 if(i===8){const s=weight(t),d=gravity(t);
  const a=d.warn?d.next:d.index;
  g.save();g.translate(160,14);g.rotate(-a*PI/2);dot(g,ink,0,0,9);
  rect(g,d.warn?yellow:cyan,-1,-6,3,9);for(let n=0;n<6;n++)rect(g,d.warn?yellow:cyan,n-5,1+n,11-2*n,1);g.restore();
  if(d.warn)banner(g,'¡Gira la gravedad!',t,still);
  if(s.k<1&&!still)for(let k=0;k<12;k++)rect(g,'#b398ff88',AL+(k*53)%272,150-((t*30+k*29)%140),1,2)}
}
// Una sola máscara con un hueco de luz por jugador local.
let fog;
function lights(g,lamps){
 if(!fog)fog=Object.assign(document.createElement('canvas'),{width:320,height:180}).getContext('2d');
 fog.clearRect(0,0,320,180);rect(fog,'#080620e8',0,0,320,180);
 fog.globalCompositeOperation='destination-out';
 for(const [x,y,r] of lamps){
  const v=fog.createRadialGradient(x,y,16,x,y,r);v.addColorStop(0,'black');v.addColorStop(1,'transparent');
  rect(fog,v,0,0,320,180)
 }
 fog.globalCompositeOperation='source-over';g.drawImage(fog.canvas,0,0)
}
return {list,lights,dark,gravity,cloudStep,airPocket,scene,prep,active,drift,push,land,touch,paint,shade,rect,dot,line,star,pos,warnAt,add,valid,isFaller,drawHz,warp}
})();
