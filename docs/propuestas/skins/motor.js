/* Propuesta de 50 skins: motor de dibujo. No forma parte del juego.
   El conejo clásico se amplía al doble (28 × 30 píxeles finos, medio píxel del juego cada uno) y cada skin
   decide el color de cada píxel, además de lo que se dibuja detrás y delante. Todo depende del reloj `t`
   y se repite cada 4 s, así que se puede grabar en bucle. El origen (0,0) está entre los pies. */
const HEAD=["......w...w...",".....wpw.wpw..",".....wpw.wpw..",".....wpw.wpw..",".....wpw.wpw..","....wwwwwwwww.","...wwwwwwwwwww","...wwwwwwwwkww","...wwwwwwwwkwn","..wwwwwwwwwwws"];
const BODY=[[".twwwwwwwwwws.","ttwwwwwwwwws..","wwwwwwwwwwss..",".swwwwwwwss...","..sss..sss...."],
  [".twwwwwwwwwws.","ttwwwwwwwwws..","wwwwwwwwwwss..","..swwwwwwss...",".sss.....ss..."],
  [".twwwwwwwwwws.","ttwwwwwwwwws..","swwwwwwwwwss..","ss.swwwwss....","s.......ss...."]];
const {sin,cos,floor,abs,hypot,min,max,atan2,round,sqrt,PI}=Math,TAU=2*PI,LOOP=4;
const VW=104,VH=92,OX=50,OY=82;            // vista de cada skin en píxeles finos
let g=null,t=0,pose=0;                     // lienzo, reloj y postura (0 quieto, 1 zancada, 2 salto)

/* ---------- reloj, azar fijo y color ---------- */
const frac=v=>v-floor(v);
const f=(n=1,o=0)=>frac(n*t/LOOP+o);       // 0→1, n veces por bucle
const w=(n=1,o=0)=>sin(TAU*(n*t/LOOP+o));  // onda, n veces por bucle
const N=i=>frac(sin(i*127.1+311.7)*43758.5453);
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const ease=u=>u*u*(3-2*u);
const range=n=>Array.from({length:n},(_,i)=>i);
const hexes=new Map();
function rgb(c){let v=hexes.get(c);if(!v){const s=c.slice(1);v=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));hexes.set(c,v)}return v}
const mix=(a,b,u)=>{const p=rgb(a),q=rgb(b);u=clamp(u);return'#'+p.map((v,i)=>round(v+(q[i]-v)*u).toString(16).padStart(2,'0')).join('')};
const ramp=(a,u)=>{u=clamp(u,0,.9999)*(a.length-1);const i=floor(u);return mix(a[i],a[i+1],u-i)}; // degradado
const step=(a,u)=>a[floor(clamp(u,0,.9999)*a.length)];                                             // por escalones
const SPECTRUM=['#ff4d5e','#ff9a3d','#ffe14d','#54e07a','#3ecbff','#6a6bff','#d05cff'];

/* ---------- silueta: Scale2x sobre el conejo clásico, con cada píxel etiquetado por zona ---------- */
const frames=BODY.map(b=>{
  const src=HEAD.concat(b),at=(x,y)=>src[y]?.[x]??'.',cells=[],grid={};
  src.forEach((row,y)=>[...row].forEach((P,x)=>{
    const A=at(x,y-1),B=at(x+1,y),C=at(x-1,y),D=at(x,y+1);
    const q=[C===A&&C!==D&&A!==B?A:P,A===B&&A!==C&&B!==D?B:P,D===C&&D!==B&&C!==A?C:P,B===D&&B!==A&&D!==C?D:P];
    q.forEach((c,i)=>{if(c!=='.')grid[(2*x+i%2)+','+(2*y+(i>>1))]=c});
  }));
  for(const [k,c] of Object.entries(grid)){
    const [x,y]=k.split(',').map(Number),up=!grid[x+','+(y-1)],down=!grid[x+','+(y+1)],left=!grid[(x-1)+','+y],right=!grid[(x+1)+','+y];
    const z=c==='p'?'inner':c==='t'?'tail':c==='k'?'eye':c==='n'?'nose':y<10?'ear':y<20?'head':y>=26?'foot':'body';
    cells.push({x:x-14,y:y-30,z,up,down,left,right,l:up||(left&&y<20)?1:c==='s'||down||right?-1:0});
  }
  return cells;
});
/* ---------- pinceles ---------- */
function R(c,x,y,a=1,b=1){g.fillStyle=c;g.fillRect(round(x),round(y),a,b)}
function L(c,x0,y0,x1,y1,s=1){const n=max(1,round(max(abs(x1-x0),abs(y1-y0))));for(let i=0;i<=n;i++)R(c,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,s,s)}
function D(c,x,y,r){for(let j=-ceil(r);j<=ceil(r);j++){const q=r*r-j*j;if(q<0)continue;const a=floor(sqrt(q)+.3);R(c,round(x)-a,round(y)+j,2*a+1)}}
const ceil=Math.ceil;
function E(c,x,y,rx,ry,a0=0,a1=TAU,s=1){const n=ceil(max(rx,ry)*(a1-a0)*1.3);for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n;R(c,x+rx*cos(a),y+ry*sin(a),s,s)}}
function P(c,pts){g.fillStyle=c;const ys=pts.map(p=>p[1]);for(let y=floor(min(...ys));y<=max(...ys);y++){const xs=[];pts.forEach(([ax,ay],i)=>{const [bx,by]=pts[(i+1)%pts.length];if((ay<=y)!==(by<=y))xs.push(ax+(y-ay)*(bx-ax)/(by-ay))});xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)g.fillRect(round(xs[i]),y,max(1,round(xs[i+1])-round(xs[i])),1)}}
function A(a,fn){const o=g.globalAlpha;g.globalAlpha=o*clamp(a);fn();g.globalAlpha=o}
function add(fn){g.save();g.globalCompositeOperation='lighter';fn();g.restore()}
function star(c,x,y,r=2,core='#ffffff'){R(c,x-r,y,2*r+1);R(c,x,y-r,1,2*r+1);R(core,x,y)}
const glows=new Map();
function G(c,x,y,r,a=1){if(!glows.has(c)){const k=document.createElement('canvas');k.width=k.height=32;const q=k.getContext('2d'),d=q.createRadialGradient(16,16,0,16,16,16);d.addColorStop(0,c);d.addColorStop(.45,c+'88');d.addColorStop(1,c+'00');q.fillStyle=d;q.fillRect(0,0,32,32);glows.set(c,k)}
  A(a,()=>g.drawImage(glows.get(c),round(x-r),round(y-r),2*r,2*r))}
/* Dibujo por filas de texto con contorno. pal: letra→color. o: contorno, x: reflejo horizontal. */
function S(rows,x,y,pal,{o='#1c1730',flip=false,tall=false}={}){
  rows=rows.split('/');x=round(x);y=round(y);const W=max(...rows.map(r=>r.length));
  const put=(i,j)=>[x+(flip?W-1-i:i),y+(tall?rows.length-1-j:j)];
  for(const pass of o?[0,1]:[1])rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const c=pal[r[i]];if(!c)continue;const [a,b]=put(i,j);if(pass)R(c,a,b);else{R(o,a-1,b,3);R(o,a,b-1,1,3)}}});
}
/* Tubo con contorno siguiendo una curva: tentáculos, cuernos, serpientes… */
function tube(pts,r,cols,o='#1c1730'){pts.forEach(([x,y],i)=>D(o,x,y,r(i/pts.length)+1));pts.forEach(([x,y],i)=>D(typeof cols==='function'?cols(i/pts.length,i):cols[0],x,y,r(i/pts.length)));if(typeof cols!=='function')pts.forEach(([x,y],i)=>{const q=r(i/pts.length);if(q>=1&&cols[1])R(cols[1],x-q*.4,y-q*.5)})}
/* Celdas irregulares: índice de celda y distancia a su borde. */
function vor(x,y,s,seed=0){let a=1e9,b=1e9,id=0;const gx=floor(x/s),gy=floor(y/s);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const k=(gx+i)*57+(gy+j)*131+seed,d=hypot((gx+i+.15+.7*N(k))*s-x,(gy+j+.15+.7*N(k+9))*s-y);if(d<a){b=a;a=d;id=k}else if(d<b)b=d}return{id,e:b-a}}
const noise=(x,y)=>{const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j),h=(a,b)=>N(a*37+b*113);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
/* Esqueleto del conejo, para las skins que lo enseñan. */
function bone(p){const {x,y}=p;
  if(p.z==='ear'||p.z==='inner')return abs(x-(x<4?-1.5:6.5))<1&&y>-29&&y!==-25;
  if(y<-10){const a=((x-4)/9)**2+((y+15)/4.6)**2;return a<1&&!(x>=6&&x<=10&&y>=-17&&y<=-14)&&!(y===-12&&x>4&&x%2===0)&&!(x>11&&y===-14)}
  if(p.z==='foot')return !p.up&&(p.down||x%4<2);
  if(p.z==='tail')return x%3===0&&y%3===0;
  const spine=round(-9+x*.12);return y===spine||y===spine+1&&x%2===0||(x>-8&&x<7&&x%3===0&&y>spine&&y<-3+abs(x)*-.1)||(y>=-4&&(x===-8||x===5));
}
/* ---------- conejo ---------- */
const OUTLINE='#1c1730';
/* Pinta la silueta: color(p) devuelve el color, o null para dejar el hueco. */
function rabbit(color,{outline=OUTLINE,eye='#1b1530',glint='#ffffff',nose='#ff6f91',shift}={}){
  const px=[],set=new Set();
  for(const p of frames[pose]){
    let c=p.z==='eye'?eye:p.z==='nose'?nose:null;
    if(c===null||c==='')c=color(p);else if(color(p)===null)c=null;
    if(!c)continue;
    const [dx,dy]=shift?shift(p):[0,0],x=p.x+round(dx),y=p.y+round(dy);
    px.push([c,x,y]);set.add(x*1000+y);
  }
  if(outline)for(const [,x,y] of px)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])if(!set.has((x+i)*1000+y+j))R(outline,x+i,y+j);
  for(const [c,x,y] of px)R(c,x,y);
  if(eye&&glint&&!shift&&color({x:8,y:-16,z:'head',l:0}))R(glint,8,-16);
}
const tone=(p,a)=>a[1-p.l];               // [luz, medio, sombra]
/* Una skin: {n nombre, d idea, bg cielo, b color del cuerpo, o opciones, back, front, lift} */
function drawSkin(skin,ctx,time,mode='quieto'){
  g=ctx;t=time;
  const beat=frac(t*2.5);pose=mode==='corriendo'?(beat<.5?0:1):mode==='saltando'?(frac(t)<.62?2:0):0;
  const hop=mode==='corriendo'?(beat<.5?0:-1):mode==='saltando'?(frac(t)<.62?-20*sin(PI*frac(t)/.62):0):0;
  g.save();g.translate(OX,OY);
  skin.ground?.();
  A(.3,()=>{const s=1+hop/40;for(let j=-1;j<=1;j++)R('#0a0714',-12*s,1+j,24*s-abs(j)*4)});
  g.translate(0,round(hop+(skin.lift?.()||0)));
  skin.back?.();
  if(skin.paint)skin.paint();else rabbit(skin.b,typeof skin.o==='function'?skin.o():skin.o);
  skin.front?.();
  g.restore();g.globalAlpha=1;
}
