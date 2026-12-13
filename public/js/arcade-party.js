// Motor de pruebas cortas. La simulación se ejecuta en el anfitrión o en el ordenador local.
window.PCParty=(()=>{
'use strict';
const {floor,round,abs,hypot,sin,cos,min,max,PI}=Math;
const clamp=(v,a,b)=>max(a,min(v,b)),near=(a,x,y,r=13)=>hypot(a.x-x,a.y-y)<r;
const rows=[
 // id, nombre, categoría, fondo, tiempo, modalidad, ayuda
 ['ladron','El ladrón de zanahorias',3,3,90,'duel','Salta sobre tus rivales para robar. Vuelve a tu casa de color para guardar la mochila.'],
 ['ola','¡Que viene la ola!',4,9,0,'race','Corre a la derecha y salta troncos y barrancos. Busca las balsas. Récord en metros.'],
 ['cristal','Suelo de cristal',4,1,0,'race','Las baldosas se rompen al pisarlas. Rojo rompe las vecinas y verde las regenera. Sobrevive.'],
 ['rey','El rey de la colina',3,7,90,'duel','Atrapa la corona y consérvala 45 s. Salta encima de su dueño para arrebatársela.'],
 ['mina','Al centro de la Tierra',4,0,0,'race','Excava con ↓. Busca gemas y fósiles, esquiva la lava y usa las raíces para subir. Huye del techo.'],
 ['huevo','El último huevo',3,4,90,'duel','Recoge madera. Usa ↓ en casa para construir y en la base rival para romper. Sin huevo no reapareces.'],
 ['gusano','El gusano gigante',5,3,65,'team','Atrae al gusano bajo los cristales y sal cuando tiemble la tierra. Rompe tres.'],
 ['cosecha','La gran cosecha',3,4,60,'race','En tu parcela pulsa ↓ para plantar, regar y cosechar. Espera para ganar más. Salta para espantar cuervos.'],
 ['apagon','Apagón',5,2,75,'team','Reúne las tres llaves, recarga la luz y pisa los interruptores amarillos a la vez. Toca a un amigo atrapado para rescatarlo.'],
 ['orbita','Conejos orbitales',5,8,70,'team','Corre alrededor de los planetas y salta hacia las estrellas. Reúne seis y alcanza el portal.'],
 ['mutacion','Mutación',4,6,60,'race','Cada 10 s cambia tu poder y el objetivo. Sigue la consigna de arriba.'],
 ['pintura','Guerra de pintura',3,5,90,'duel','Pisa para pintar. Las caídas largas salpican. Recoge cubos y evita que la lluvia borre tu color.'],
 ['jefes','Cazajefes',5,0,0,'team','Supera las seis batallas. Activa los objetivos dorados y esquiva al jefe. Cada golpe cambia su ataque.'],
 ['reflejo','El reflejo',6,1,60,'team','Mueve a tu doble en espejo. Alcanza las dos madrigueras a la vez sin tocar las espinas.'],
 ['ecos','Ecos del pasado',6,7,0,'race','Recoge zanahorias. Cada 15 s una copia repite tus pasos. Evita las sombras.'],
 ['cadena','Conejos encadenados',6,9,80,'pair','Escalad juntos hasta la bandera. La cuerda elástica os permite levantar al compañero que cae.'],
 ['infinita','La madriguera infinita',6,2,0,'race','Cumple las órdenes antes de que se agote el tiempo. En cada sala tendrás menos segundos.'],
 ['eclipse','El eclipse',6,8,70,'team','Pulsa ↓ para cruzar de dimensión. Activa los dos sellos de cada color y toca el portal de arriba.'],
 ['fiesta','Fiesta Conejil',7,5,0,'duel','Pruebas al azar sin repetir. Gana 5, 3, 2 o 1 puntos por posición. La última ronda vale el doble.']
];
const list=rows.map(([id,name,group,theme,time,mode,desc],index)=>({
 id,name,group,theme,time,mode,desc,index,mini:true,tag:mode==='duel'?'Versus':mode==='team'||mode==='pair'?'En equipo':'Desafío',
 min:mode==='duel'||mode==='pair'?2:1,pl:[],phys:PCWorlds.list[0].phys
}));
const titles=['Rey Espantapájaros','Reina de Hielo','Devoramundos','Gran Relojero','Barón Topo','Conejo del Vacío'];
const tasks=['Enciende las hogueras','Rompe los cristales','Salta entre planetas','Bloquea los engranajes','Guía el taladro a la pared','Toca los sellos antes que tu sombra'];
const powers=['Gigante','Diminuto','Fantasma','Alas','Imán','Hielo','Teletransporte','Clones'];
const orders=['No te muevas','Pisa el suelo rojo','Salta tres veces','Escóndete en la casa','Toca la zanahoria azul','Atrapa el huevo','Entra en la burbuja','Toca el techo'];
const colors=['#ff5269','#42cfff','#58ed9d','#ca8bff','#ffdb62','#fff4dc','#201833','#936246','#4c4870','#ff8d49','#88ffff','#bcde68'];
const r1=v=>round(v*10)/10;
const PLANETS=[[69,65,21],[172,50,19],[250,111,24],[120,130,20]];
function orbit(p,dx,dt,t,sound){
 if(p.planet>=0){
  const [x,y,r]=PLANETS[p.planet];
  p.angle+=dx*dt*(p.planet===1?2:4);
  p.x=x+(r+5)*cos(p.angle);p.y=y+(r+5)*sin(p.angle)+5;
  if(p.jump||p.planet===2&&t%10>8){
   p.vx=192*cos(p.angle);p.vy=192*sin(p.angle);p.planet=-1;p.cool=.22;sound('jump')
  }
 }else{
  p.vx=clamp(p.vx+dx*dt*240,-210,210);
  for(const [j,[x,y,r]] of PLANETS.entries()){
   if(j===2&&t%10>8)continue;
   const a=x-p.x,b=y-p.y+5,d=max(1,hypot(a,b));
   if(!p.cool&&d<r+6){p.planet=j;p.angle=Math.atan2(-b,-a);break}
   p.vx+=a*dt*6700/(d*d);p.vy+=b*dt*6700/(d*d)
  }
  p.x+=dt*p.vx;p.y+=dt*p.vy;
  if(p.x<26||p.x>294)p.vx*=-1;
  if(p.y<30||p.y>162)p.vy*=-1;
  p.x=clamp(p.x,26,294);p.y=clamp(p.y,30,162)
 }
}
// One bunny's movement for one step. The host runs it for every player; a guest runs it for its own bunny as a
// prediction against the last snapshot it received (c.ghost: no scrolling, deaths, scores, sounds or world changes).
// raw: bits 1 left, 2 right, 4 jump, 8 action. With bit 256, bits 64/128 are the jump/action presses (guests send press
// counters, so a quick tap survives two presences arriving in the same frame); otherwise presses come from held edges.
function move(p,raw,dt,c){
 const {id,power,order,floors,t}=c,key=raw&15,press=raw&256?(raw>>4)&12:key&~p.held;
 p.held=key;p.action=!!(press&8);p.jump=!!(press&4);
 const dx=Number(!!(key&2))-Number(!!(key&1));
 p.inv=max(0,p.inv-dt);p.cool=max(0,p.cool-dt);
 if(dx)p.face=dx;
 if(p.trapped)return;
 if(id==='orbita'){orbit(p,dx,dt,t,c.sound);return}
 if(id==='eclipse'&&p.action){p.dim=1-p.dim;c.sound('bub')}
 if(id==='mutacion'){
  p.scale=power===0?1.55:power===1?.62:1;
  if(power===6&&p.jump)p.x=clamp(p.x+58*p.face,30,290);
  if(power===7)c.emit('shadow',p.x-p.face*28,p.y,0,0,5,p.i+1)
 }
 const speed=c.ghost?p.top||118:id==='ladron'?max(65,126-p.bag*6):id==='rey'&&p.i===c.owner?max(68,118-p.score):id==='ola'?151:118;
 p.top=speed;
 p.vx+=(speed*dx-p.vx)*min(1,dt*(power===5||id==='jefes'&&c.boss===1?3:22));
 // A press shortly before landing still jumps (0.12 s, as in Arcade): it also absorbs the network's timing differences.
 p.buf=p.jump?.12:max(0,(p.buf||0)-dt);
 if(p.buf>0&&(p.on||power===3||p.grace>0)){
  p.vy=-326;p.on=false;p.grace=0;p.buf=0;c.sound('jump');p.jumps=(p.jumps||0)+1;c.jumped(p)
 }
 if(power===3&&key&4)p.vy=-132;
 if(!c.ghost&&id==='ola')p.x-=dt*(42+min(63,t*1.4));
 if(!c.ghost&&id==='mina')p.y-=dt*(10+min(23,t*.6));
 p.x=clamp(p.x+p.vx*dt,29,291);
 const before=p.y;
 p.vy=clamp(p.vy+(order===7?-650:950)*dt,-340,390);
 p.y+=p.vy*dt;p.on=false;p.grace=max(0,(p.grace||0)-dt);
 if(p.y<30){p.y=30;p.vy=0}
 if(!c.ghost&&id==='mina'&&p.y<=31)p.dead=true;
 if(p.vy>=0)for(const f of floors){
  if(f.off||p.x+3<f.x||p.x-3>f.x+f.width||before>f.y+2||p.y<f.y)continue;
  if(id==='eclipse'&&f.dim>=0&&p.dim!==f.dim)continue;
  if(id==='mina'&&key&8&&!p.cool){
   f.off=true;p.cool=.18;c.sound('crack');
   if(f.c===0)c.hurt(p);
   else if(f.c===2)p.vy=-238;
   else {
    c.gain(p,f.c===4?4:f.c===5?8:1);
    if(f.c===8)for(const other of floors)if(other.y===f.y&&abs(other.x-f.x)<=26)other.off=true
   }
   break
  }
  if(id==='cristal'&&!f.until)f.until=t+max(.18,.65-t*.008);
  if(!c.ghost&&id==='pintura'){
   const splash=p.vy>310||p.paint>t;
   f.c=p.i;
   if(splash)for(const q of floors)if(abs(q.x-f.x)<(p.paint>t?71:24)&&q.y===f.y)q.c=p.i
  }
  p.on=true;p.y=f.y;p.vy=0;p.grace=.08;break
 }
 if(!c.ghost&&id==='ola'){
  p.score=floor(c.cam/6);
  if(p.x<45||floors.some(f=>f.log&&near(p,f.x+27,f.y,13)))p.dead=true
 }
 if(!c.ghost&&id==='cristal')p.score=floor(t*10);
 if(id==='cadena'&&p.y>177&&!p.dead){p.y=177;p.vy=0}
 if(!c.ghost&&p.y>185)p.dead=true
}
const player=(i,x,y)=>({i,x,y,vx:0,vy:0,face:1,on:false,held:0,score:0,life:3,bag:0,cool:0,inv:0,dead:false,dim:0,scale:1,angle:0,planet:-1,light:10,history:[]});
function create(w,ids,count=5,seed=1,teams=false){
 let state=seed>>>0;
 const rand=n=>floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*n);
 const shuffle=a=>{for(let i=a.length-1;i;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const party=w.id==='fiesta';
 const deck=party?shuffle(list.slice(0,-1)).slice(0,count):[w];
 const totals=[0,0,0,0],wins=[0,0,0,0],jumps=[0,0,0,0];
 let n=-1,s;
 function next(){
  const game=deck[++n],id=game.id;
  const ps=ids.map((i,j)=>player(i,ids.length===1?160:47+j*226/(ids.length-1),152));
  s={game,id,ps,t:0,limit:party?min(35,game.time||35):game.time,intro:party?4:1.75,wait:0,
   message:'',objects:[],floors:[],items:[],last:-1,progress:0,clock:0,boss:0,stage:0,targets:[],dark:false,cam:0,
   ended:false,done:false,win:false,summary:'',theme:game.theme};
  const {floors,items}=s;
  function platform(x,y,width,c=8){floors.push({x,y,width,c})}
  platform(24,152,272);
  for(let j=0;j<3;j++)for(let k=0;k<3;k++)platform(36+k*94+(j%2?7:0),117-35*j,54);
  for(const [j,p] of ps.entries()){
   p.home=p.x;p.slot=j;p.side=teams&&ids.length===4?j%2:j;
   if(id==='ola'){p.x=115+j*15;p.y=133}
   if(id==='cristal')p.y=37;
   if(id==='mina')p.y=52;
   if(id==='orbita'){p.planet=j;p.angle=-PI/2}
   if(id==='reflejo')p.x=138-j*12;
   if(id==='apagon')p.trapped=false;
   if(id==='cosecha'){p.plots=[0,0,0];p.growth=[0,0,0]}
  }
  if(['ola','mina','orbita','cristal','cadena','pintura'].includes(id))floors.length=0;
  if(['cosecha','infinita','gusano'].includes(id))floors.length=1;
  if(id==='cristal')for(let j=0;j<4;j++)for(let k=0;k<12;k++)platform(28+k*22,38+j*36,22,[10,10,10,0,10,2][rand(6)]);
  if(id==='pintura')for(let j=0;j<4;j++)for(let k=0;k<12;k++)if(!j||k%4!==j)platform(28+k*22,152-j*36,22);
  if(id==='cadena'){
   platform(24,152,272);
   for(let j=1;j<=16;j++)platform(118+82*sin(j*1.16),152-j*32,86)
  }
  if(id==='apagon'){
   floors.slice(1).forEach(f=>{f.x+=rand(21)-10;f.width=42+rand(18)});
   shuffle(floors.slice(1)).slice(0,3).forEach(f=>items.push([f.x+24,f.y-8]))}
  if(id==='huevo'){
   const sides=[...new Set(ps.map(p=>p.side))];
   s.bases=sides.map((i,j)=>({x:43+j*234/(sides.length-1||1),hp:3,wall:0,side:i}));
   for(const p of ps)p.x=p.home=s.bases[p.side].x
  }
  if(id==='mina')for(let j=0;j<9;j++)digRow(52+22*j);
  if(id==='ola')for(let j=0;j<6;j++)platform(j*83+12,133,78);
  if(id==='eclipse')s.seals=[[58,109,0],[248,74,0],[60,39,1],[252,109,1]];
  if(id==='rey')s.owner=-1;
  if(id==='jefes'&&party)s.boss=rand(6);
  if(id==='mutacion')s.powers=shuffle(powers.map((_,i)=>i));
  if(id==='infinita')s.orders=shuffle(orders.map((_,i)=>i));
  if(id==='gusano')s.rocks=[66,160,254];
  if(id==='orbita')s.planets=PLANETS.map(a=>a.slice());
 }
 function digRow(y){
  const safe=rand(10);
  for(let j=0;j<10;j++){
   const k=j===safe?1:rand(14);
   s.floors.push({x:30+j*26,y,width:26,c:k===0?0:k<3?4:k===3?2:k===4?5:k===5?8:7})
  }
 }
 next();
 function finish(success=false){
  if(s.ended)return;
  s.ended=true;s.win=success;
  const team=['pair','team'].includes(s.game.mode);
  for(const p of s.ps){
   if(team)p.score=success?max(1,p.score+5):p.score;
   p.score=floor(p.score);
   const place=s.ps.filter(q=>!q.left&&q.score>p.score).length;
   if(p.left)continue;
   if(!place&&(!team||success))wins[p.i]++;
   totals[p.i]+=party?(team?(success?5:0):[5,3,2,1][place])*(n===deck.length-1?2:1):p.score
  }
  s.summary=team?(success?'¡Prueba superada!':'Reto pendiente'):s.game.name;
  if(n===deck.length-1)s.done=true;else s.wait=4
 }
 const emit=(k,x,y,a=0,b=0,c=5,o=0)=>s.objects.push(o?[k,round(x),round(y),round(a),round(b),c,o]:[k,round(x),round(y),round(a),round(b),c]);
 const label=(x,y,str,c=5,o=0)=>s.objects.push(o?['txt',round(x),round(y),String(str),0,c,o]:['txt',round(x),round(y),String(str),0,c]);
 function gain(p,v=1){p.score+=v;s.sound='car'}
 function hurt(p){
  if(p.inv>0||p.dead)return;
  p.inv=1.5;p.vy=-176;s.sound='hit';
  if(--p.life<=0)p.dead=true
 }
 function respawn(p){Object.assign(p,{x:p.home,y:148,vy:0,vx:0,inv:1.4})}
 function step(dt,inputs,active){
  if(s.done)return;
  if(s.ended){s.sound='';if((s.wait-=dt)<=0)next();return}
  const {ps,id,items,floors}=s;
  s.objects=[];s.sound='';s.message='';
  for(const p of ps)if(!active.includes(p.i)){p.dead=true;p.left=true}
  if(active.length<(party?2:s.game.min)){finish();s.done=true;return}
  if(s.intro>0){s.intro=max(0,s.intro-dt);return}
  s.t+=dt;
  const t=s.t,stage=floor(t/10),change=stage!==s.last;
  s.last=stage;
  const live=()=>ps.filter(p=>!p.dead);
  const power=id==='mutacion'?s.powers[stage%8]:-1;
  const order=id==='infinita'?s.orders[s.stage%8]:-1;
  const second=floor(t)!==floor(t-dt);
  // Prepare moving terrain before landing tests.
  if(id==='ola'){
   const speed=42+min(63,t*1.4);
   s.cam+=dt*speed;s.theme=[9,4,3,0][floor(s.cam/900)%4];
   for(const f of floors)f.x-=speed*dt;
   while(floors[0].x+floors[0].width<0)floors.shift();
   const edge=floors.at(-1),end=edge.x+edge.width;
   if(end<335){
    const type=rand(4);
    floors.push({x:end+10+rand(25),y:clamp(edge.y+rand(3)*22-22,89,145),width:54+rand(37),c:type===1?4:7,log:type===2});
    if(!type)floors.push({x:end+20,y:max(52,edge.y-32),width:48,c:2})
   }
   for(const f of floors)if(f.log)emit('box',f.x+20,f.y-11,13,11,7);
   emit('wave',42,0);s.message='¡Huye! '+floor(s.cam/6)+' m'
  }
  if(id==='cristal'){
   for(const f of floors){
    if(f.until&&t>=f.until){
     f.off=true;f.until=0;
     for(const q of floors)if(q!==f&&abs(q.x-f.x)<=23&&q.y===f.y){
      if(f.c===0)q.off=true;
      if(f.c===2){q.off=false;q.until=0}
     }
    }
   }
   s.message='¡No te pares!'
  }
  if(id==='mina'){
   const speed=10+min(23,t*.6);
   s.cam+=speed*dt;
   for(const f of floors)f.y-=speed*dt;
   while(floors[0].y<0)floors.shift();
   if(floors.at(-1).y<180)digRow(floors.at(-1).y+22);
   s.theme=[0,8,3,0][floor(s.cam/350)%4];
   emit('box',24,12,272,9,0);s.message='↓ Excava · '+floor(s.cam/4)+' m'
  }
  if(id==='cadena'){
   const shift=dt*(live().some(p=>p.y<65)?76:3);
   s.cam+=shift;
   for(const f of floors)f.y+=shift;
   const flag=floors.at(-1);emit('flag',flag.x+43,flag.y,0,0,4);
   s.message='Subid juntos · '+min(16,floor(s.cam/32))+'/16'
  }
  if(id==='eclipse'){
   floors.slice(1).forEach((f,j)=>{f.dim=j%3===1?-1:(j+floor(t/6))%2;f.c=f.dim<0?8:f.dim?3:4});
   for(const f of floors)if(f.dim>=0&&s.seals.some(([x,y])=>x>=f.x&&x<=f.x+f.width&&y===f.y-8))f.dim=-1
  }
  if(id==='pintura'){
   for(const f of floors)if(f.y===80){
    f.base??=f.x;f.x=f.base+9*sin(t*2)
   }
  }
  if(id==='pintura'&&second&&floor(t)%15===0){
   for(const f of floors)if(!rand(3))f.c=8;
  }
  if(id==='jefes'&&s.boss===2)floors.slice(1).forEach((f,j)=>{f.off=(floor(t/2)+j)%5===0});
  else if(id==='jefes')for(const f of floors)f.off=false;
  s.power=power;s.order=order;
  const ctx={id,t,floors,power,order,boss:s.boss,owner:s.owner,cam:s.cam,ghost:false,emit,hurt,gain,
   sound:v=>{s.sound=v},jumped:p=>{jumps[p.i]++}};
  for(const p of live())move(p,inputs[p.i]||0,dt,ctx);
  for(const f of floors)if(!f.off&&f.y>=15&&f.y<179)emit(id==='mina'?'block':'floor',f.x,f.y,f.width,f.until?100+min(80,max(0,round((f.until-t)*100))):f.dim>=0?f.dim+1:0,f.until?9:f.c);
  objectives(t,dt,power,order,change,second);
  if(s.ended)return;
  if(!live().length||s.limit&&t>=s.limit)finish();
  else if(['ola','cristal','mina','ecos','infinita'].includes(id)&&ps.length>1&&live().length===1){
   gain(live()[0]);finish()
  }
 }
 function objectives(t,dt,power,order,change,second){
  const {ps,id,items,floors}=s,alive=ps.filter(p=>!p.dead);
  const scatter=(k,count,gold=false)=>{
   while(items.length<count){
    const f=floors[rand(floors.length)];
    items.push([f.x+7+rand(f.width-14),f.y-6,gold&&rand(6)===0?4:9])
   }
   for(const [x,y,c] of items)emit(k,x,y,0,0,c)
  };
  if(id==='ladron'||id==='rey'){
   const crown=id==='rey';
   if(crown){
    s.message='Corona · 45 s';
    if(s.owner<0||!alive.some(p=>p.i===s.owner)){
     emit('crown',160,38);
     s.owner=alive.find(p=>near(p,160,45))?.i??-1
    }
   }else{scatter('carrot',6,true);s.message='Regresa a tu casa para guardar'}
   for(const p of alive){
    for(const q of alive)if(q!==p&&!q.inv&&abs(q.x-p.x)<14&&q.y-p.y>4&&q.y-p.y<18&&p.vy>20){
     p.vy=-247;q.inv=1.1;s.sound='bub';
     if(crown&&s.owner===q.i)s.owner=p.i;
     if(!crown){const v=Math.ceil(q.bag/2);p.bag+=v;q.bag-=v}
    }
    if(crown){
     if(p.i===s.owner){
      p.score+=dt;emit('crown',p.x,p.y-22,0,0,5,p.i+1);emit('star',p.x-13*p.face,p.y-7,0,0,4,p.i+1);
      if(p.score>=45)return finish()
     }
    }else{
     emit('home',p.home,152,0,0,p.i);
     const j=items.findIndex(([x,y])=>near(p,x,y));
     if(j>=0){p.bag+=items.splice(j,1)[0][2]===4?3:1;s.sound='car'}
     if(near(p,p.home,152,16)&&p.bag){p.bank=(p.bank||0)+p.bag;p.bag=0;s.sound="gold"}
     if(p.bag){emit('ball',p.x-7*p.face,p.y-5,min(9,4+p.bag),0,7,p.i+1);label(p.x+10,p.y-18,p.bag,5,p.i+1)}
     p.score=p.bag+(p.bank||0);
    }
   }
  }
  if(id==='huevo'){
   scatter('wood',4);s.message=s.bases.length<ps.length?'P1 + P3 contra P2 + P4 · ↓ en las bases':'↓ Construye o ataca · pisa al rival';
   for(const b of s.bases){
    if(b.hp)emit('egg',b.x,145,0,0,b.side);
    label(b.x,120,b.hp+' + '+b.wall,b.side);
    for(let i=0;i<b.wall;i++)emit('box',b.x-14,150-i*5,28,4,7)
   }
   for(const p of alive){
    const j=items.findIndex(([x,y])=>near(p,x,y));
    if(j>=0){items.splice(j,1);p.bag++;s.sound='car'}
    label(p.x+9,p.y-14,p.bag,4,p.i+1);
    for(const b of s.bases)if(p.action&&near(p,b.x,152,21)&&b.hp){
     if(b.side===p.side){if(p.bag&&b.wall<4){p.bag--;b.wall++}}
     else if(!p.cool){p.cool=.55;if(b.wall)b.wall--;else b.hp--;gain(p)}
    }
    for(const q of alive)if(q.side!==p.side&&!q.inv&&p.vy>0&&near(p,q.x,q.y-12,10)){
     if(s.bases[q.side].hp)respawn(q);else q.dead=true;
     p.vy=-230;gain(p,2)
    }
   }
   const sides=new Set(alive.filter(p=>!p.dead).map(p=>p.side));
   if(sides.size===1||s.limit&&t>=s.limit){
    const scores=s.bases.map(b=>ps.filter(p=>p.side===b.side).reduce((a,p)=>a+p.score,0)+b.hp*2+(sides.has(b.side)&&sides.size===1?50:0));
    for(const p of ps)p.score=scores[p.side];return finish()
   }
  }
  if(id==='gusano'){
   const u=t%4;
   if(u<1.6&&alive.length)s.worm=alive[floor(t/4)%alive.length].x;
   const x=s.worm||160;
   for(const a of s.rocks)emit('star',a,82,0,0,10);
   if(u<2.6){emit('box',x-12,148,24,4,0);label(x,133,'!',4)}
   else{
    const y=152-120*sin((u-2.6)*PI/1.4);
    for(let k=0;k<6;k++)emit('monster',x,y+k*18,10+s.progress,0,9);
    s.rocks=s.rocks.filter(a=>{
     if(abs(x-a)>17||y>82)return true;
     s.progress++;s.sound='gold';for(const p of alive)gain(p,3);return false
    });
    for(const p of alive)if(p.y>=y-8&&abs(p.x-x)<15)hurt(p)
   }
   if(s.progress){const x=28+(t*54)%265;emit('monster',x,148,5,0,0);for(const p of alive)if(near(p,x,148,10))hurt(p)}
   s.message='Guía al gusano · '+s.progress+'/3';if(!s.rocks.length)return finish(true)
  }
  if(id==='cosecha'){
   const rain=t%15>12;s.message=rain?'¡Lluvia!':'↓ Planta, riega y recoge · ↑ Ahuyenta';
   if(rain)for(let k=0;k<12;k++)emit('box',33+22*k,(t*85+k*31)%142+13,1,6,10);
   const crow=floor(t/7)%ps.length;
   for(const p of alive){
    const cx=160+(p.slot-(ps.length-1)/2)*66;
    if(!p.ready){p.x=cx;p.ready=true}
    if(floor(t/8)%2&&near(p,cx,115,16)&&!p.fed){
     p.fed=true;p.growth=p.growth.map(v=>v+3);s.sound='gold'
    }
    if(!(floor(t/8)%2))p.fed=false;
    else if(!p.fed)emit('star',cx,115,0,0,4);
    p.x=clamp(p.x,cx-30,cx+30);
    const danger=p.slot===crow&&t%7>4;
    if(danger&&p.jump)p.scared=t+3;
    const mole=37+(t*35)%250;
    if(near(p,mole,152,9))p.vy=-185;
    if(p.slot===0)emit('monster',mole,156,5,0,7);
    if(danger&&!(p.scared>t)){
     emit('monster',cx,87+(t%7-4)*16,7,0,6);
     if(t%7>6.8)p.plots[floor(t/7)%3]=0
    }
    for(let j=0;j<3;j++){
     const x=cx+19*(j-1);
     if(p.action&&abs(x-p.x)<10){
      if(p.plots[j]<2){p.plots[j]++;p.growth[j]=0;s.sound='bub'}
      else if(p.growth[j]>=2){gain(p,min(6,floor(p.growth[j])));p.plots[j]=0}
     }
     if(rain&&p.plots[j]===1)p.plots[j]=2;
     if(p.plots[j]===2)p.growth[j]+=dt*(rain?2:1);
     emit('box',x-8,150,17,5,p.i);
     if(p.plots[j])emit('crop',x,144,min(6,p.growth[j]),0,p.plots[j]===1?10:2)
    }

   }
  }
  if(id==='apagon'){
   s.dark=true;const x=160+110*cos(t*1.6),y=100+45*sin(t*2);
   emit('monster',x,y,8,0,0);emit('star',160,144,0,0,10);
   for(const [x,y] of items)emit('key',x,y);
   for(const p of alive){
    if(p.trapped){
     emit('ball',p.x,p.y-6,13,0,3,p.i+1);
     if(alive.some(q=>!q.trapped&&near(p,q.x,q.y,20))){p.trapped=false;p.inv=2}
     continue
    }
    p.light=near(p,160,152,23)?10:max(0,p.light-dt);
    if(!p.inv&&abs(p.vx)>10&&near(p,x,y)){
     if(alive.length>1)p.trapped=true;else hurt(p)
    }
    const j=items.findIndex(([x,y])=>near(p,x,y));
    if(j>=0){items.splice(j,1);gain(p,2)}
   }
   if(alive.every(p=>p.trapped))return finish();
   s.message='Llaves '+(3-items.length)+'/3 · Luz en el centro';
   if(!items.length){
    const pads=alive.length>1?[54,266]:[160];s.message='Pisad las placas amarillas';
    for(const x of pads)emit('box',x-12,148,24,5,4);
    if(pads.every(x=>alive.some(p=>near(p,x,152,16))))return finish(true)
   }
  }
  if(id==='orbita'){
   const j=s.progress%4;
   s.planets.forEach(([x,y,r],k)=>{
    if(k===2&&t%10>8)return;
    emit('planet',x,y,r,0,k===2&&t%10>6?0:[3,10,9,2][k])
   });
   const [x,y,r]=s.planets[j],a=x+r+7;
   emit(s.progress<6?'star':'home',a,y,0,0,4);
   const cx=26+(t*75)%268;emit('monster',cx,99,5,0,9);emit('ball',162,94,8,0,6);
   for(const p of alive){
    if(near(p,cx,99,9))hurt(p);
    if(near(p,162,94,32)&&p.planet<0){p.vx+=(162-p.x)*dt*18;p.vy+=(94-p.y)*dt*18;if(near(p,162,94))hurt(p)}
    if(near(p,a,y,15)){if(s.progress>=6)return finish(true);s.progress++;gain(p);break}
   }
   s.message=s.progress<6?'Estrellas '+s.progress+'/6':'¡Al portal!'
  }
  if(id==='mutacion'||id==='ecos'){
   const mut=id==='mutacion',goal=mut?floor(t/10)%3:0;
   if(change&&mut)items.length=0;
   if(goal!==1)scatter(goal===2?'star':'carrot',4);
   s.message=mut?powers[power]+' · '+['Recoge zanahorias','Quédate arriba','Caza estrellas'][goal]:'Evita tus ecos · '+(15-floor(t%15))+' s';
   for(const p of alive){
    if(goal===1&&p.y<=51)p.score+=dt*2;
    const j=items.findIndex(([x,y])=>near(p,x,y,power===4?48:13*p.scale)||power===7&&near(p,x+p.face*28,y));
    if(j>=0){items.splice(j,1);gain(p)}
    if(!mut){
     const idx=floor(t*12);
     p.history[idx%1081]=[p.x,p.y];
     for(let q=1;q<=6&&idx>=q*180;q++){
      const old=p.history[(idx-q*180)%1081];if(!old)continue;
      emit('shadow',...old);
      if(near(p,...old,10))hurt(p)
     }
    }else{
     const x=160+122*sin(t*2),y=96+50*cos(t);
     emit('monster',x,y,6,0,0);if(power!==2&&near(p,x,y,12*p.scale)&&!p.inv){p.score=max(0,p.score-2);respawn(p)}
    }
   }
  }
  if(id==='pintura'){
   scatter('bucket',1);s.message=t%15>=14?'¡Viene lluvia!':'Pinta el mapa · %';
   for(const p of alive){
    if(near(p,...items[0])){p.paint=t+3;items.length=0;s.sound='gold';break}
   }
   for(const p of alive)p.score=round(100*floors.filter(f=>f.c===p.i).length/floors.length)
  }
  if(id==='jefes'){
   const j=s.boss,h=s.progress;
   s.theme=[3,1,8,7,0,2][j];
   s.message=t-s.clock<2?titles[j]:tasks[j]+' · '+h+'/3';
   const x=160+86*sin(t*(.7+h*.18)),y=46+14*sin(t*2);
   emit('boss',x,y,j,0,[9,10,3,4,7,6][j]);
   const f=floors[1+(j*4+h*5)%9],a=j===4?(h%2?34:286):f.x+24,b=j===4?151:f.y-6;
   emit(['fire','star','planet','gear','flag','star'][j],a,b,8,0,4);
   const period=3.6-h*.4,u=(t-s.clock)%period;
   if(j===4){
    if(u<1&&alive.length)s.aim=alive[0].x;
    const aim=s.aim||160;
    emit('box',aim-11,u<1.6?150:60,22,u<1.6?3:95,0);
    if(u>=1.6&&abs(aim-a)<20)s.strike=true
   }
   for(let k=0;k<=h;k++){
    const angle=t*1.6+2*k;
    const px=j===0?30+(k*77+t*77)%260:j===1?52+((k*78+floor(t/2)*61)%210):j===3?160+65*cos(angle):x+29*cos(angle);
    const py=j===0?109+33*sin(angle):j===1?t%2*92:j===3?88+65*sin(angle):y+38+27*sin(angle);
    if(j===4||j===5)break;
    emit(j===3?'gear':'monster',px,py,7,0,j===1?10:0);
    for(const p of alive)if(near(p,px,py,12))hurt(p)
   }
   for(const p of alive){
    if(j===4&&u>1.6&&abs(p.x-s.aim)<13)hurt(p);
    if(j===5){emit('shadow',320-p.x,p.y,0,0,5,-(p.i+1));if(abs(p.x-160)<6)hurt(p)}
    if(j===4?s.strike:near(p,a,b,15)){
     s.strike=false;s.clock=t;s.progress++;gain(p,2);
     if(s.progress===3){
      s.progress=0;s.boss++;
      if(party||s.boss===6)return finish(true);
      for(const q of ps)if(!q.left){q.dead=false;q.life=3;respawn(q)}
     }
     break
    }
   }
  }
  if(id==='reflejo'){
   s.message='Llega a las dos casas en espejo';
   const y=[152,117,82][s.progress],x=[43,60,67][s.progress];
   emit('home',x,y,0,0,1);emit('home',320-x,y,0,0,3);
   for(const p of alive){
    emit('mirror',320-p.x,p.y,0,0,p.i,-(p.i+1));
    const spike=100+23*sin(t*2);
    emit('monster',spike,148,5,0,0);emit('monster',320-spike,148,5,0,0);
    if(!p.inv&&(near(p,spike,148,10)||near(p,320-spike,148,10))){hurt(p);respawn(p)}
    if((near(p,x,y,10)||near(p,320-x,y,10))&&p.on){gain(p,3);if(++s.progress===3)return finish(true);break}
   }
  }
  if(id==='cadena'){
   for(let i=1;i<alive.length;i++){
    const p=alive[i-1],q=alive[i],x=q.x-p.x,y=q.y-p.y,d=hypot(x,y)||1;
    const k=max(0,d-54)/d;
    emit('line',p.x,p.y-7,q.x,q.y-7,d>78?0:4);
    if(k){
     p.x+=x*k*.33;q.x-=x*k*.33;
     if(y>0){q.y-=y*k*.66;q.vy-=y*k*dt*100}
     else{p.y+=y*k*.66;p.vy+=y*k*dt*100}
    }
   }
   const flag=floors.at(-1);
   if(alive.every(p=>p.y>=171))return finish();
   for(const p of alive)p.score=max(p.score,floor((s.cam+152-p.y)/32));
   if(alive.every(p=>p.y<=flag.y+10&&p.on))return finish(true)
  }
  if(id==='infinita'){
   const duration=max(5,12-s.stage*.45),age=t-s.clock;
   s.message=orders[order]+' · '+Math.ceil(duration-age)+' s';
   const x=s.stage%2?70:250;
   if(order===1)emit('box',x-24,148,48,5,0);
   if(order===3)emit('home',x,152,0,0,2);
   if(order===4)for(let k=0;k<4;k++)emit('carrot',55+70*k,142,0,0,k===s.stage%4?1:9);
   if(order===5)emit('egg',x,22+125*age/duration,0,0,4);
   if(order===6)emit('ball',x,111,12,0,10);
   for(const p of alive){
    if(order===0&&(abs(p.vx)>1||p.jump)&&age>.4)p.failed=true;
    if([!p.failed,near(p,x,152,24),p.jumps>=3,near(p,x,152),near(p,55+70*(s.stage%4),142),near(p,x,22+125*age/duration,16),near(p,x,111,16),p.y<=31][order])p.ok=true
   }
   if(age>duration||order!==0&&alive.every(p=>p.ok)){
    for(const p of alive){if(p.ok&&!p.failed)gain(p);else p.dead=true;p.ok=p.failed=false;p.jumps=0}
    s.stage++;s.clock=t
   }
  }
  if(id==='eclipse'){
   s.message='↓ Cambia de dimensión · '+(4-s.seals.length)+'/4';
   for(const [x,y,d] of s.seals)emit('star',x,y,0,0,d?3:4);
   if(!s.seals.length)emit('home',160,47,0,0,2);
   for(const p of alive){
    emit('ball',p.x,p.y-23,4,0,p.dim?3:4,p.i+1);
    const j=s.seals.findIndex(([x,y,d])=>d===p.dim&&near(p,x,y));
    if(j>=0){s.seals.splice(j,1);gain(p,2)}
    const x=160+110*sin(t),y=p.dim?117:82;
    emit('monster',x,y,6,0,p.dim?3:4);if(near(p,x,y,10))hurt(p);
    if(!s.seals.length&&near(p,160,47,17))return finish(true)
   }
  }
 }
 function frame(){
  const {ps,objects,theme,game,intro,wait,limit,t,done,message,summary}=s;
  return {objects,theme,duos:s.bases?.length===2&&ps.length===4,index:game.index,round:n+1,count:deck.length,totals:totals.slice(),wins:wins.slice(),jumps:jumps.slice(),
   time:round(limit?max(0,limit-t):t),intro:max(0,Math.ceil(intro)),wait:max(0,Math.ceil(wait)),done,message,summary,
   tm:round(t*1000)/1000,pw:s.power??-1,od:s.order??-1,bs:s.boss,
   players:ps.map(p=>[p.i,r1(p.x),r1(p.y),p.face,p.on?abs(p.vx)>6?1:0:2,p.dead?1:0,p.inv>0?1:0,floor(p.score),p.life,p.scale,round(p.light),
    round(p.vx),round(p.vy),(p.on?1:0)|(p.dim?2:0)|(p.trapped?4:0)|(p.cool>0?8:0)|min(15,Math.ceil((p.buf||0)*100))<<4|(p.planet+1)<<8,round(p.top||118)])}
 }
 return {step,frame,get state(){return s}}
}
// Only bounded data may reach the canvas. Never interpret a received string as an instruction or HTML.
function receive(raw){
 if(!raw||!Array.isArray(raw.players)||!Array.isArray(raw.objects)||!Array.isArray(raw.totals)||!Array.isArray(raw.wins))return null;
 const num=x=>Number.isFinite(x)?clamp(x,-10000,10000):0;
 const str=x=>typeof x==='string'?x.slice(0,70):'';
 const index=Number.isInteger(raw.index)&&list[raw.index]?raw.index:0;
 const theme=Number.isInteger(raw.theme)&&PCIslands.list[raw.theme]?raw.theme:0;
 const arr=a=>Array.from({length:4},(_,i)=>max(0,floor(num(a[i]))));
 const int=(x,a,b)=>Number.isInteger(x)?clamp(x,a,b):a;
 return {index,theme,duos:raw.duos===true,players:raw.players.slice(0,4).filter(a=>Array.isArray(a)&&a.length===15&&[0,1,2,3].includes(a[0])).map(a=>a.map(num)),
  objects:raw.objects.slice(0,144).filter(a=>Array.isArray(a)&&(a.length===6||a.length===7)).map(([k,x,y,a,b,c,o])=>{
   const row=[str(k),clamp(num(x),-360,680),clamp(num(y),-190,370),k==='txt'?str(a):clamp(num(a),-320,320),clamp(num(b),-180,180),num(c)];
   if(int(o,-4,4))row.push(int(o,-4,4));return row}),
  message:str(raw.message),summary:str(raw.summary),totals:arr(raw.totals),wins:arr(raw.wins),jumps:arr(Array.isArray(raw.jumps)?raw.jumps:[]),intro:num(raw.intro),wait:num(raw.wait),round:num(raw.round),count:num(raw.count),time:num(raw.time),done:!!raw.done,
  tm:max(0,num(raw.tm)),pw:int(raw.pw,-1,7),od:int(raw.od,-1,7),bs:int(raw.bs,0,6)}
}
// A guest predicts its own bunny so it answers the keys at once instead of after a round trip to the host.
// sync() starts from the host's latest state for this bunny and replays the local inputs the host had not yet received:
// those after ack (the send time, in this computer's clock, of the newest presence the host has applied). The host has
// already moved the bunny for age seconds since then with those keys, so that much replay time is skipped, but presses
// made meanwhile still count. step() keeps moving it every frame. Corrections fade out instead of jumping.
function predictor(){
 let p=null,c=null,id='',lane=null,ox=0,oy=0;const log=[];
 const none=()=>{};
 function run(raw,dt){
  const was=floor(c.t/6);c.t+=dt;
  if(id==='cristal')for(const f of c.floors)if(f.until&&c.t>=f.until){f.off=true;f.until=0}
  if(id==='eclipse'&&floor(c.t/6)!==was)for(const f of c.floors)if(f.dim>=0)f.dim=1-f.dim;
  move(p,raw,dt,c);
  // Gravity well of Conejos orbitales (its damage is the host's business).
  if(id==='orbita'&&p.planet<0&&near(p,162,94,32)){p.vx+=(162-p.x)*dt*18;p.vy+=(94-p.y)*dt*18}
  // Conejos encadenados: the rope pulls towards the partners' last known positions.
  if(id==='cadena')for(const q of c.rope){
   const x=q.x-p.x,y=q.y-p.y,d=hypot(x,y)||1,k=max(0,d-54)/d;
   if(!k)continue;
   // As on the host: of the two, only the lower bunny is lifted.
   if(q.after?y<=0:y<0){p.y+=y*k*.66;p.vy+=y*k*dt*100}
   p.x+=x*k*.33
  }
  if(lane){p.x=clamp(p.x,lane[0],lane[1]);if(near(p,37+(c.t*35)%250,152,9))p.vy=-185}
 }
 function sync(f,me,ack,age=0){
  const at=f&&f.players.findIndex(r=>r[0]===me),row=at>=0?f.players[at]:null;
  const was=p&&{x:p.x+ox,y:p.y+oy};
  id=f?list[f.index]?.id:'';
  if(!row||row[5]||f.intro||f.wait||f.done||!(ack>0)){p=null;ox=oy=0;return}
  const floors=[];
  for(const [k,x,y,a,b,col] of f.objects)if(k==='floor'||k==='block')floors.push({x,y,width:a,c:col,dim:b>=100?-1:b-1,until:b>=100?f.tm+(b-100)/100:0});
  c={id,t:f.tm,power:f.pw,order:f.od,boss:f.bs,ghost:true,floors,emit:none,sound:none,jumped:none,hurt:none,gain:none};
  const flags=row[13];
  p={i:me,x:row[1],y:row[2],face:row[3]||1,vx:row[11],vy:row[12],on:!!(flags&1),grace:flags&1?.08:0,dim:flags&2?1:0,
   trapped:!!(flags&4),cool:flags&8?.1:0,buf:(flags>>4&15)/100,top:row[14],scale:row[9],held:0,inv:0,jumps:0,planet:(flags>>8&7)-1,angle:0};
  if(p.planet>=0){const [x,y]=PLANETS[p.planet];p.angle=Math.atan2(p.y-5-y,p.x-x)}
  // Rope neighbours in the host's order of live bunnies: the one before me and the one after me.
  const alive=f.players.filter(r=>!r[5]),k=alive.indexOf(row);
  c.rope=[alive[k-1],alive[k+1]].map((r,j)=>r&&{x:r[1],y:r[2],after:j===1}).filter(Boolean);
  if(id==='cosecha'){const cx=160+(at-(f.players.length-1)/2)*66;lane=[cx-30,cx+30]}else lane=null;
  let skip=age,carry=0;
  for(const e of log){
   if(e.t<=ack+1e-4)continue;
   if(skip>1e-6){
    carry|=e.k&192;
    if(skip>=e.dt-1e-6){skip-=e.dt;continue}
    const rest=e.dt-skip;skip=0;run(e.k|carry,rest);carry=0;continue
   }
   run(e.k|carry,e.dt);carry=0
  }
  ox=oy=0;
  if(was){const dx=was.x-p.x,dy=was.y-p.y;if(dx*dx+dy*dy<48*48){ox=dx;oy=dy}}
 }
 function step(dt,now,raw){
  log.push({t:now,dt,k:raw});
  while(log.length&&log[0].t<now-1.5)log.shift();
  if(!p)return;
  run(raw,dt);
  const k=Math.exp(-dt*14);ox*=k;oy*=k;if(abs(ox)<.05)ox=0;if(abs(oy)<.05)oy=0
 }
 return {sync,step,reset(){p=null;ox=oy=0;log.length=0},
  get pos(){return p&&{x:p.x+ox,y:p.y+oy,face:p.face,st:p.on?abs(p.vx)>6?1:0:2}}}
}
// Between two received frames (a from 0 to 1): what moved a little slides, the rest switches halfway.
function blend(f0,f1,a){
 if(!f0||f0===f1||a>=1)return f1;
 const mix=(u,v,lim)=>abs(v-u)<lim?u+(v-u)*a:a<.5?u:v;
 let objects=a<.5?f0.objects:f1.objects;
 if(f0.objects.length===f1.objects.length)objects=f1.objects.map((o,i)=>{
  const q=f0.objects[i];if(q[0]!==o[0]||q[6]!==o[6])return a<.5?q:o;
  const r=o.slice();r[1]=mix(q[1],o[1],24);r[2]=mix(q[2],o[2],24);
  if(o[0]==='line'){r[3]=mix(q[3],o[3],24);r[4]=mix(q[4],o[4],24)}
  return r});
 const players=f1.players.map(o=>{
  const q=f0.players.find(r=>r[0]===o[0]);if(!q)return o;
  const r=o.slice();r[1]=mix(q[1],o[1],40);r[2]=mix(q[2],o[2],40);return r});
 return {...f1,objects,players}
}
const {rect,dot,line,star}=PCIslands;
function text(g,x,y,value,c='#fff6d8',size=8){
 g.font='bold '+size+'px monospace';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle=colors[6];g.fillText(value,x+1,y+1);g.fillStyle=c;g.fillText(value,x,y)
}
function sprite(g,[k,x,y,a,b,i]){
 const color=colors[i]||colors[5],ink=colors[6],cream=colors[5],gold=colors[4],r=clamp(a,1,25);
 const R=(c,u,v,w,h)=>rect(g,c,x+u,y+v,w,h),D=(c,u,v,n)=>dot(g,c,x+u,y+v,n);
 switch(k){
 case 'txt':text(g,x,y,a,color);break;
 case 'floor':R(ink,-1,0,a+2,8);R(color,0,0,a,5);R('#ffffff80',0,0,a,2);R('#00000044',2,4,a-4,2);break;
 case 'block':R(ink,0,0,a,22);R(color,1,1,a-2,20);R('#ffffff55',1,1,a-2,2);R('#26133455',7,8,7,3);R('#26133455',16,14,5,4);if(i===4||i===5)star(g,x+11,y+10,cream);break;
 case 'box':R(ink,-1,-1,a+2,b+2);R(color,0,0,a,b);R('#ffffff77',1,0,a-2,2);break;
 case 'wave':for(let j=0;j<175;j+=9){D('#357ed0',-28,j,26);D('#78eaff',-12,j,12);D(cream,-4,j,5)}break;
 case 'line':line(g,color,x,y,a,b,2);break;
 case 'crown':R(ink,-10,-6,20,11);R(gold,-8,0,16,4);for(let j=-1;j<2;j++)R(gold,j*6-2,-4,4,6);R(colors[0],-1,0,2,2);break;
 case 'egg':D(color,0,0,8);D(cream,0,-2,6);R(color,-2,-4,4,4);break;
 case 'home':D(color,0,-5,13);D(ink,0,-4,8);R(color,-14,-2,28,8);star(g,x,y-9,cream);break;
 case 'fire':D(colors[0],0,0,7);D(gold,0,-4,5);D(cream,0,0,3);break;
 case 'flag':R(cream,0,-30,2,30);R(color,2,-30,14,10);break;
 case 'wood':R(ink,-7,-4,14,8);R('#d59053',-6,-3,12,6);R(cream,-5,-3,2,6);break;
 case 'key':D(gold,0,-5,5);D(ink,0,-5,2);R(gold,-1,0,3,7);R(gold,0,4,5,3);break;
 case 'crop':R(color,-2,-4-a,4,10+a);R(color,-5,-3-a,10,3);if(a>=2)D(colors[9],0,1,r);break;
 case 'carrot':R(ink,-5,-6,10,10);R(color,-4,-5,8,7);R(color,-2,2,4,3);R('#9af343',-2,-9,4,4);R(cream,-3,-4,4,2);break;
 case 'bucket':R(cream,-6,-7,12,13);for(let j=0;j<4;j++)R(colors[j],-6+j*3,-5,3,9);break;
 case 'planet':D(ink,0,0,r+1);D(color,0,0,r);D('#00000035',0,3,max(1,r-4));D('#ffffff66',-r*.4,-r*.4,floor(r/4));break;
 case 'gear':case 'ball':D(ink,0,0,r+1);D(color,0,0,r);D(cream,-2,-2,1);break;
 case 'star':for(let j=0;j<7;j++){R(color,-j,6-j,2*j+1,1);R(color,-j,j-6,2*j+1,1)}star(g,x,y,cream);break;
 case 'shadow':case 'mirror':
  g.save();g.globalAlpha=.76;R(k==='mirror'?colors[10]:ink,-7,-13,14,13);
  for(const d of [-5,2]){R(k==='mirror'?colors[10]:ink,d,-20,4,9);R('#ff6882',d,-10,3,3)}g.restore();break;
 case 'boss':
  if(a===5)for(const d of [-16,6])R(ink,d,-36,10,26);
  if(a===0){R('#784421',-14,-26,28,14);R(gold,-25,-16,50,5)}
  if(a===1)for(let j=-2;j<3;j++)R('#82eeff',j*7,-26+abs(j)*3,5,18);
  if(a===2)D('#c961ff',0,0,23);
  if(a===3)for(let j=0;j<10;j++)D(gold,19*cos(j*.628),19*sin(j*.628),5);
  if(a===4)for(let j=0;j<10;j++)R('#b8b5d7',j-10,15+j*2,20-j*2,2);
  D(ink,0,0,19);D(color,0,0,16);
  for(const d of [-11,5]){R(cream,d,-4,6,6);R('#e93255',d+2,-3,3,4)}
  R(ink,-8,6,16,4);R(cream,-6,6,3,4);R(cream,3,6,3,4);break;
 case 'monster':D(ink,0,0,r+1);D(color,0,0,r);R(cream,-4,-3,3,4);R(cream,2,-3,3,4);R(ink,-3,2,6,2);break
 }
}
function draw(g,f,me,bunny,own){
 const game=list[f.index];
 g.save();g.drawImage(PCIslands.scene(PCIslands.list[f.theme]).bk,0,0);
 const mine=f.players.find(p=>p[0]===me);
 const dx=own&&mine?own.x-mine[1]:0,dy=own&&mine?own.y-mine[2]:0,tag=me+1;
 for(const obj of f.objects){
  const o=obj[6];
  if((dx||dy)&&(o===tag||o===-tag)){const moved=obj.slice(0,6);moved[1]+=o>0?dx:-dx;moved[2]+=dy;sprite(g,moved)}
  else sprite(g,obj)
 }
 if(game.id==='apagon'&&mine)PCIslands.shade(g,mine[1]+dx,mine[2]+dy,44+clamp(mine[10],0,10)*8);
 for(const p of f.players)if(!p[5])bunny(p);
 rect(g,'#130d29e8',0,0,320,15);
 text(g,160,8,f.message||game.name,colors[5],8);text(g,302,8,f.time+'s',colors[4]);
 if(f.count>1)text(g,18,8,f.round+'/'+f.count,colors[4]);
 rect(g,'#130d29ea',0,164,320,16);
 f.players.forEach(([i,,,,,dead,,,life],j)=>{
  const p=f.players[j],lives=['jefes','gusano','ecos','orbita','apagon','reflejo','eclipse','mina'].includes(game.id);
  text(g,(j+.5)*320/f.players.length,172,'P'+(i+1)+' '+p[7]+(dead?' ×':lives?' ♥'+life:''),colors[i],9)
 });
 if(f.intro||f.wait){
  rect(g,'#100d22ed',11,36,298,106);rect(g,colors[4],11,36,298,2);
  text(g,160,52,f.wait?'Clasificación':game.name,colors[4],13);
  if(f.wait){
   const ranked=[...f.players].sort((a,b)=>f.totals[b[0]]-f.totals[a[0]]);
   ranked.forEach(([i],j)=>text(g,160,70+j*13,'P'+(i+1)+'   '+f.totals[i]+' puntos',colors[i],10))
  }else{
   const lines=[''];for(const word of game.desc.split(' ')){
    if(lines.at(-1).length+word.length>51)lines.push('');
    lines[lines.length-1]+=' '+word
   }
   lines.forEach((v,j)=>text(g,160,74+j*12,v,colors[5],9))
  }
  text(g,160,129,(f.count>1&&f.round===f.count&&!f.wait?'¡Puntos dobles!  ':'')+(f.wait?'Siguiente en ':'Empieza en ')+(f.intro||f.wait),colors[4],10)
 }
 g.restore()
}
const badges=['carrot','wave','planet','crown','gear','egg','monster','crop','key','planet','shadow','bucket','boss','mirror','shadow','line','home','star','crown'];
function cover(w,g){
 const k=badges[w.index];g.save();g.translate(160,94);g.scale(3,3);
 if(k==='line'){sprite(g,['line',-22,5,22,-5,4]);sprite(g,['mirror',-22,13,0,0,1]);sprite(g,['mirror',22,3,0,0,1])}
 else if(k==='wave'){for(let x=-42;x<50;x+=10)dot(g,'#70ebff',x,12+sin(x*.1)*7,9)}
 else sprite(g,[k,0,k==='shadow'||k==='mirror'?9:0,k==='boss'?0:k==='crop'?4:13,0,[9,1,10,4,9,2,9,2,4,3,6,4,9,1,6,4,2,3,4][w.index]]);
 g.restore()
}
return {list,create,receive,predictor,blend,draw,cover}
})();
