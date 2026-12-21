/* Pobre Conejo — game logic, rendering and online sync.
   Classic script (no build step). Depends on window.PCNet from net.js.
   See AGENTS.md for the architecture and the rules for changing this file. */
{
const $=s=>document.querySelector(s);
const cv=$('#cv'),cx=cv.getContext('2d',{alpha:false}),ov=$('#ov'),hud=$('#hud');
const W=320,H=180,AL=24,AR=296,GY=152,GR=1150,JV=-345,RUN=118,MX=160,MY=64,MR=50;
const PL=[{x:AL,y:GY,w:AR-AL,g:1},{x:70,y:118,w:20},{x:142,y:118,w:36},{x:230,y:118,w:20},{x:88,y:83,w:36},{x:196,y:83,w:36},{x:70,y:48,w:20},{x:142,y:48,w:36},{x:230,y:48,w:20}];
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=v=>(typeof v==='number'&&isFinite(v))?v:0,r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cleanName=s=>(typeof s==='string'?s:'').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g,'').trim().slice(0,12);
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const fmtT=t=>{t=Math.max(0,t);const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0')};
/* ---------- worlds (public/js/worlds.js): platforms, physics, hazard calendar and scenery of each Arcade world ---------- */
const WORLDS=PCWorlds.list.filter(w=>!w.vertical||window.PCTower).concat(PCIslands.list,PCParty.list,PCGrove.worlds);let WD=WORLDS[0];
const unlockedWorld=w=>!w.goal||PCTree.total>=w.goal;
// Minigames are paused, not removed: their code and network indices stay. Set this to true to open them again.
// The end-to-end tests define PC_MINIGAMES before loading the page to keep checking them meanwhile.
const MINIGAMES_OPEN=window.PC_MINIGAMES===true;
const paused=w=>!MINIGAMES_OPEN&&!!(w.mini||w.harvest);
const worldOf=id=>WORLDS.find(w=>w.id===id&&unlockedWorld(w)&&!paused(w))||WORLDS[0];
const pickedWorld=()=>worldOf(store.get('pc-world','bosque'));
function setWorld(w){if(WD===w)return;WD=w;PL.splice(0,PL.length,...w.pl);prewarm(w)}
const phys=()=>TWP||(story.active?WORLDS[0].phys:WD.phys);

/* ---------- sprites (pixel art, dark outline added automatically) ---------- */
const OUT='#1c1730';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function spr(w,h,fn,oc=OUT){const a=mk(w,h),g=a.getContext('2d');fn((c,x,y,ww=1,hh=1)=>{g.fillStyle=c;g.fillRect(x+1,y+1,ww,hh)});
  const s=mk(w,h),sg=s.getContext('2d');sg.drawImage(a,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle=oc;sg.fillRect(0,0,w,h);
  const o=mk(w,h),og=o.getContext('2d');for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])og.drawImage(s,dx,dy);og.drawImage(a,0,0);return o}
function flip(c){const o=mk(c.width,c.height),g=o.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return o}
const pixmap=(rows,pal)=>spr(rows[0].length+2,rows.length+2,R=>rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(pal[ch])R(pal[ch],x,y)})));
const BUN_HEAD=["......w...w...",".....wpw.wpw..",".....wpw.wpw..",".....wpw.wpw..",".....wpw.wpw..","....wwwwwwwww.","...wwwwwwwwwww","...wwwwwwwwkww","...wwwwwwwwkwn","..wwwwwwwwwwws"];
const BUN_BODY=[[".twwwwwwwwwws.","ttwwwwwwwwws..","wwwwwwwwwwss..",".swwwwwwwss...","..sss..sss...."],
  [".twwwwwwwwwws.","ttwwwwwwwwws..","wwwwwwwwwwss..","..swwwwwwss...",".sss.....ss..."],
  [".twwwwwwwwwws.","ttwwwwwwwwws..","swwwwwwwwwss..","ss.swwwwss....","s.......ss...."]];
function bunnySet(w,s,p,t){const pal={w,s,p,t,k:'#1b1530',n:'#ff6f91'};const r=BUN_BODY.map(b=>pixmap(BUN_HEAD.concat(b),pal));return{r,l:r.map(flip)}}
const COL=[
  {b:'#ffffff',s:'#c6cbe2',c:'#ffffff',a:'#ff4d5e'},
  {b:'#f4b860',s:'#c27e34',c:'#ffd28a',a:'#4fd6ff'},
  {b:'#74e6bd',s:'#3baf98',c:'#87ffcf',a:'#4df3a3'},
  {b:'#caa2ff',s:'#9569ce',c:'#e1bcff',a:'#d69aff'}
];
const BS=COL.map(({b,s},i)=>bunnySet(b,s,'#ff9fb8',i===1?'#fff3dc':'#ffffff'));
function carrot(o,hi,dk,l1,l2){return spr(15,15,R=>{const ax=1.5,ay=11.5,bx=8.5,by=4.5,L=Math.hypot(bx-ax,by-ay);
  for(let y=0;y<13;y++)for(let x=0;x<13;x++){const px=x+.5,py=y+.5,u=((px-ax)*(bx-ax)+(py-ay)*(by-ay))/L/L;if(u<0||u>1.05)continue;
    const qx=ax+(bx-ax)*u,qy=ay+(by-ay)*u,d=Math.hypot(px-qx,py-qy),r=.4+2.4*Math.min(1,u);if(d>r)continue;
    const side=(px-qx)*(by-ay)-(py-qy)*(bx-ax);let c=o;if(side<0&&d>r-1.3)c=hi;if(side>0&&d>r-1)c=dk;if((Math.abs(u-.38)<.05||Math.abs(u-.66)<.05)&&side>0)c=dk;R(c,x,y)}
  R(l1,9,3,2,1);R(l1,10,1,1,3);R(l2,11,0,1,2);R(l1,11,2,2,1);R(l2,12,3,1,1);R(l1,8,2,1,1);R(l2,9,1,1,1);R(l2,12,1,1,1)})}
const CRYSTAL=carrot('#39d7fa','#efffff','#3164e8','#abedff','#fff');
const prize=()=>B[G.net?NET.me:0]?.look?.diamond?CRYSTAL:CAR;
const CAR=carrot('#f58a1f','#ffbf5a','#c4560e','#3fbf4f','#8ff07a'),GOLD=carrot('#ffd23f','#fff3a6','#d69a00','#3fbf4f','#8ff07a');
const ballCache={};
function ballSpr(r,sp){const key=r+'_'+sp;if(ballCache[key])return ballCache[key];const S=2*r+8,c=r+3;
  const img=spr(S,S,R=>{for(let y=0;y<S-2;y++)for(let x=0;x<S-2;x++){const dx=x+.5-c,dy=y+.5-c,d=Math.hypot(dx,dy);if(d>r)continue;
      const l=(-dx*.6-dy*.75)/r;R(d>r-1.2&&l<.2?'#163a7e':l>.55&&d<r*.55?'#8fc0ff':l>.15?'#3f7be0':l>-.35?'#2a5cc4':'#1c4494',x,y)}
    if(sp)for(let i=0;i<sp;i++){const an=Math.PI/4+i*Math.PI*2/sp,tx=c+Math.cos(an)*(r+1.2),ty=c+Math.sin(an)*(r+1.2);R('#ffffff',Math.round(tx-1),Math.round(ty-1),2,2);R('#ffffff',Math.round(tx+Math.cos(an)*1.6-.5),Math.round(ty+Math.sin(an)*1.6-.5),1,1)}});
  return ballCache[key]=img}
const SAW=spr(30,30,R=>{const c=13.5;for(let y=0;y<28;y++)for(let x=0;x<28;x++){const dx=x+.5-c,dy=y+.5-c,d=Math.hypot(dx,dy),an=Math.atan2(dy,dx),f=((an/(Math.PI*2/12))%1+1)%1;
  if(d<3)R(d<1.6?'#3a2b2b':'#e23b3b',x,y);else if(d<4.2)R('#9e1f2a',x,y);else if(d<9.5)R(d>8.3?'#9aa4ad':(dx+dy<-4?'#f4f7f9':'#d7dde2'),x,y);else if(d<9.5+3.6*(1-f))R(f<.25?'#f4f7f9':'#bcc5cc',x,y)}},'#2a2438');
const ANCH=pixmap([".gggg.","gbbbbg","gb..bg","gb..bg","gbbbbg",".gggg."],{g:'#c9ced6',b:'#8a5a3a'});
const LINK=pixmap([".ww.","w..w","w..w",".ww."],{w:'#f2f4f8'});
const ARROW=pixmap(["r.r","rrr",".b.",".b.",".b.",".b.",".b.",".b.",".b.",".b.",".b.","www","www",".w."],{r:'#ef3a4a',b:'#9a5a2c',w:'#e8eef4'});
const CANNON=pixmap(["....bbbbbbb...","..bbbbbbbbbbbd","..bbwwwbbbbbbd",".bbwwwwwbbbbbd",".bbwkwkwbbbbbd",".bbwwwwwbbbbbd","..bbwwwbbbbbbd","..bbw.wbbbbbbd","....bbbbbbb...","...rrrrrr.....","..rrrrrrrr....","oooooooooooo..","nnnnnnnnnnnn.."],{b:'#3f86e6',d:'#2457b0',w:'#ffffff',k:'#1c1730',r:'#e5394a',o:'#b87842',n:'#8a5530'});
const CANNON_L=flip(CANNON),CANNON_F=pixmap(["....bbbbbbb...","..bbbbbbbbbbbd","..bbwwwbbbbbbd",".bbwwwwwbbbbbd",".bbwkwkwbbbbbd",".bbwwwwwbbbbbd","..bbwwwbbbbbbd","..bbw.wbbbbbbd","....bbbbbbb...","...rrrrrr.....","..rrrrrrrr....","oooooooooooo..","nnnnnnnnnnnn.."],{b:'#ff6b6b',d:'#d23a3a',w:'#ffffff',k:'#1c1730',r:'#e5394a',o:'#b87842',n:'#8a5530'}),CANNON_FL=flip(CANNON_F);
const BOLT=pixmap(["hhhhh","hdddh",".sss.",".sds.",".sss.",".sds.",".sss.",".sds.",".sss.",".sds.",".sss.",".sds.","..s..","..s.."],{h:'#e3e7ef',d:'#7b8496',s:'#b8bfcc'});
const ICICLE=pixmap(["wwwww","wbbbw","wbbbw",".wbw.",".wbw.",".wbw.",".bbb.",".wbw.","..b..","..w..","..b..","..w..","..b..","..w.."],{w:'#ffffff',b:'#9fd6f7'});
const GEAR=spr(20,20,R=>{const c=9.5;for(let y=0;y<20;y++)for(let x=0;x<20;x++){const dx=x+.5-c,dy=y+.5-c,d=Math.hypot(dx,dy),an=Math.atan2(dy,dx),tooth=((an/(Math.PI/4))%1+1)%1<.5;
  if(d>(tooth?9.5:7.5))continue;R(d<2.5?'#2d3140':d<4.5?'#d3d9e6':d>6.8?'#6b7385':'#9aa3b5',x,y)}});
const orbCache={};
function orb(r,p,sp=0){const key=r+p.join()+sp;if(orbCache[key])return orbCache[key];const S=2*r+8,c=r+3;
  return orbCache[key]=spr(S,S,R=>{for(let y=0;y<S-2;y++)for(let x=0;x<S-2;x++){const dx=x+.5-c,dy=y+.5-c,d=Math.hypot(dx,dy);if(d>r)continue;const l=(-dx*.6-dy*.75)/r;R(d>r-1.2&&l<.2?p[0]:l>.55&&d<r*.55?p[4]:l>.15?p[3]:l>-.35?p[2]:p[1],x,y)}
    for(let i=0;i<sp;i++){const an=Math.PI/4+i*Math.PI*2/sp,tx=c+Math.cos(an)*(r+1.2),ty=c+Math.sin(an)*(r+1.2);R(p[5],Math.round(tx-1),Math.round(ty-1),2,2);R(p[5],Math.round(tx+Math.cos(an)*1.6-.5),Math.round(ty+Math.sin(an)*1.6-.5),1,1)}})}
const PAL={snow:['#5d86b8','#b6cbe6','#dfeaf7','#f4f9ff','#ffffff'],ice:['#2f5f8f','#4f8fc4','#7cc0ec','#a8dcfb','#e6f7ff','#e6f7ff'],rock:['#3f3d58','#5e5c78','#7f7d99','#a3a1bd','#cfcde2'],met:['#5a2a1a','#8a3f22','#c0602c','#e8904a','#ffd08a']};
const METEOR=orb(6,PAL.met),MINE={ice:orb(5,PAL.ice,4),rock:orb(6,PAL.rock)};
// Icy highlights and veins over the same round silhouette as the arcade mace.
const ICE_MACE=(()=>{
  const base=orb(12,PAL.ice),img=mk(base.width,base.height),g=img.getContext('2d');
  g.drawImage(base,0,0);
  const frost=[
    '.......ww......',
    '....www..w.....',
    '..ww......w....',
    '.w...b.....w...',
    '.....bb.....w..',
    '......bb....w..',
    '........bb.....',
    '.........bbb...',
    '.........b..b..',
    '........b....b.',
    '.......b......b',
  ];
  frost.forEach((row,y)=>[...row].forEach((pixel,x)=>{
    if(pixel==='.')return;
    g.fillStyle=pixel==='w'?'#f4fdff':'#d0f0ff';
    g.fillRect(x+8,y+7,1,1);
  }));
  return img;
})();
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','P':'111101111100100','+':'000010111010000'};
function txt(str,x,y,c,ctx=cx){x=Math.round(x-str.length*2+.5);y=Math.round(y);for(const pass of[0,1]){ctx.fillStyle=pass?c:OUT;let ox=x;
  for(const ch of str){const g=FONT[ch];if(g)for(let i=0;i<15;i++)if(g[i]==='1'){const px=ox+i%3,py=y+Math.floor(i/3);if(pass)ctx.fillRect(px,py,1,1);else ctx.fillRect(px-1,py-1,3,3)}ox+=4}}}

/* ---------- scenery: back layer (sky, clouds, mountains, trees, bushes) and front layer (canopy, trunks, ground, platforms) ---------- */
let sd=11;const sr=()=>(sd=(sd*16807)%2147483647)/2147483647;
const BK=mk(W,H),FG=mk(W,H);
const forestTopPlatform=Math.min(...PL.map(p=>p.y));
function disc(g,x,y,r,c){g.fillStyle=c;for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy));g.fillRect(Math.round(x-w),Math.round(y+dy),2*w+1,1)}}
{const g=BK.getContext('2d');g.fillStyle='#86d3f2';g.fillRect(0,0,W,H);
  const sil=(n,y0,y1,r0,r1)=>{const cs=[];for(let i=0;i<n;i++)cs.push([sr()*(W+40)-20,y0+sr()*(y1-y0),r0+sr()*(r1-r0)]);const top=[];for(let x=0;x<W;x++){let t=999;for(const[cx0,cy,r]of cs){const d=x-cx0;if(Math.abs(d)<r)t=Math.min(t,cy-Math.sqrt(r*r-d*d))}top.push(Math.round(t))}return top};
  const cl=sil(26,58,66,8,15);for(let x=0;x<W;x++){g.fillStyle='#d4ecf7';g.fillRect(x,cl[x]+2,1,H);g.fillStyle='#ffffff';g.fillRect(x,cl[x],1,Math.max(0,96-cl[x]))}
  const peaks=[[18,78],[64,64],[112,82],[158,62],[206,80],[252,66],[300,76]];
  for(let x=0;x<W;x++){let top=999,pk=null;for(const p of peaks){const t=p[1]+Math.abs(x-p[0])*1.15;if(t<top){top=t;pk=p}}top=Math.round(top);const lit=x<pk[0];
    g.fillStyle=lit?'#b3bbf2':'#8a92dc';g.fillRect(x,top,1,140-top);const sn=Math.round(pk[1]+9+(x%5===0?2:0)+(x%3===0?1:0));
    if(top<sn){g.fillStyle=lit?'#ffffff':'#dfe5ff';g.fillRect(x,top,1,sn-top)}}
  for(const[tx,tw]of[[66,16],[238,18]]){g.fillStyle='#7d4f2f';g.fillRect(tx,0,tw,140);g.fillStyle='#9c6740';g.fillRect(tx+3,0,4,140);g.fillStyle='#62391f';g.fillRect(tx+tw-4,0,3,140);g.fillRect(tx+9,44,1,18);g.fillRect(tx+6,86,1,14)}
  const layer=(top,c,rim,hi)=>{for(let x=0;x<W;x++){g.fillStyle=c;g.fillRect(x,top[x],1,H);g.fillStyle=rim;g.fillRect(x,top[x],1,2);if(hi&&(x*31)%17<2){g.fillStyle=hi;g.fillRect(x,top[x]+4+(x%6),2,1)}}};
  layer(sil(24,110,122,10,20),'#1d7d3a','#2f9a48');layer(sil(22,124,134,9,18),'#2c9e46','#4fc05c','#3fb052');layer(sil(20,138,146,8,16),'#38b04c','#7edd77','#5fd06a')}
{const g=FG.getContext('2d');
  for(let x=-8;x<W+8;x+=10){const y=6+sr()*10,r=9+sr()*6;disc(g,x,y,r+1,'#0f4a24');}
  for(let x=-8;x<W+8;x+=10){const y=5+sr()*9,r=8+sr()*6;disc(g,x,y,r,'#1f7a39');disc(g,x-2,y-3,Math.max(3,r-4),'#2f9445')}
  g.fillStyle='#1f7a39';g.fillRect(0,0,W,6);g.fillStyle='#57c162';for(let i=0;i<60;i++)g.fillRect(Math.floor(sr()*W),Math.floor(sr()*16),2,1);
  const trunk=x0=>{const R=x0>0;g.fillStyle='#3a1f10';g.fillRect(R?x0-1:x0,0,25,GY);g.fillStyle='#b0703f';g.fillRect(R?x0:x0,0,24,GY);
    g.fillStyle='#cf8c52';g.fillRect(x0+(R?5:13),0,3,GY);g.fillRect(x0+(R?15:4),0,2,GY);
    g.fillStyle='#7f4a27';for(let i=0;i<34;i++){const bx=x0+2+Math.floor(sr()*19),by=Math.floor(sr()*GY);g.fillRect(bx,by,1,4+Math.floor(sr()*9))}
    g.fillStyle='#3a1f10';g.fillRect(R?x0-1:x0+24,0,1,GY);
    for(let i=0;i<10;i++){const yy=GY-10+i,ww=Math.round(i*i/12);g.fillStyle='#3a1f10';g.fillRect(R?x0-1-ww:x0+24,yy,ww+1,1);g.fillStyle='#b0703f';g.fillRect(R?x0-ww:x0+24,yy,ww,1)}};
  trunk(0);trunk(AR);
  g.fillStyle='#b9773f';g.fillRect(0,GY+8,W,H-GY);for(let row=0;row<4;row++){const y0=GY+13+row*5;for(let x=0;x<W;x++){const y=y0+Math.round(Math.sin(x/5+row)*1.4);g.fillStyle=row%2?'#9a5c2c':'#cf8a4c';g.fillRect(x,y,1,2)}}
  g.fillStyle='#0f4a24';g.fillRect(0,GY-1,W,1);g.fillStyle='#38b24c';g.fillRect(0,GY,W,8);g.fillStyle='#9cf07c';g.fillRect(0,GY,W,1);g.fillStyle='#5fd06a';g.fillRect(0,GY+1,W,2);
  for(let x=0;x<W;x+=6){g.fillStyle='#0f4a24';g.fillRect(x,GY+8,6,2);g.fillStyle='#1f7a39';g.fillRect(x+1,GY+8,4,2);g.fillStyle='#38b24c';g.fillRect(x+1,GY+7,4,2);g.fillStyle='#0f4a24';g.fillRect(x+1,GY+10,4,1)}
  for(const p of PL){if(p.g)continue;const x=p.x,y=p.y,w=p.w;g.fillStyle='#0f4a24';g.fillRect(x,y-1,w,7);g.fillRect(x-1,y,w+2,5);
    g.fillStyle='#38b24c';g.fillRect(x,y,w,5);g.fillStyle='#9cf07c';g.fillRect(x+1,y,w-2,1);g.fillStyle='#5fd06a';g.fillRect(x,y+1,w,1);g.fillStyle='#24903c';g.fillRect(x,y+4,w,1);
    for(let i=0;i<w;i+=2){const l=1+((i*7+x)%3);g.fillStyle='#0f4a24';g.fillRect(x+i,y+5,2,l+1);g.fillStyle='#24903c';g.fillRect(x+i,y+5,1,l)}}}

/* ---------- sound ---------- */
let AC=null,sfxOn=store.get('pc-sfx',store.get('pc-mute','0')==='1'?'0':'1')==='1',musOn=store.get('pc-music','1')==='1';
function ac(){try{AC=AC||new AudioContext();if(AC.state==='suspended')AC.resume()}catch{}return AC}
addEventListener('pointerdown',ac);addEventListener('keydown',ac);
const bmus=$('#bmus'),bsfx=$('#bsfx');
// Pixel-art icons for the menu buttons (drawn in code like everything else; outlined by spr()).
const ICON=Object.fromEntries(Object.entries({
  play:[["a........","aaa......","aaaaa....","aaaaaaa..","aaaaaaaaa","aaaaaaa..","aaaaa....","aaa......","a........"],{a:'#7ee06a'}],
  again:[["...aaaa....",".aa....a.a.","a.......aa.","a......aaa.","a..........","a.........a",".a.......a.","..aa...aa..","....aaa...."],{a:'#ffd23f'}],
  back:[["...a.....","..aa.....",".aaaaaaaa","aaaaaaaaa",".aaaaaaaa","..aa.....","...a....."],{a:'#cfe3c8'}],
  map:[["bbbbbbbbb","bbbbbbyyb","bbbbbbyyb","bbbgbbbbb","bbgggbbgb","bgggggggg","ggggggggg"],{b:'#8fd6f5',y:'#ffd23f',g:'#4fc05c'}],
  shop:[["...aaa...","..a...a..","..a...a..","bbbbbbbbb","bbbbcbbbb","bbbcccbbb","bbbbcbbbb","bbbbbbbbb"],{a:'#f3c99e',b:'#c0703a',c:'#f28c28'}],
  coop:[[".aa...aa.","aaaa.aaaa","aaaaaaaaa","aaabaaaaa",".aaaaaaa.","..aaaaa..","...aaa...","....a...."],{a:'#ff5c7a',b:'#ffc2cf'}],
  vs:[["....aaa","...aaa.","..aaa..",".aaaaaa","...aaa.","..aaa..",".aa....","a......"],{a:'#ffd23f'}],
  music:[["...aaaaa","...aaaaa","...a...a","...a...a",".aaa.aaa","aaaaaaaa","aaa.aaa."],{a:'#ffe9cf'}],
  sfx:[["...a.....","..aa..b..","aaaa...b.","aaaa.b.b.","aaaa...b.","..aa..b..","...a....."],{a:'#ffe9cf',b:'#9fe3ff'}],
  house:[["....a....","...aaa...","..aaaaa..",".aaaaaaa.","aaaaaaaaa",".bbbbbbb.",".bbbccbb.",".bbbccbb."],{a:'#ff7a4d',b:'#f3e2bd',c:'#7d4f2f'}],
  key:[[".aaa.....","aa.aa....","a...aaaaa","aa.aa.a.a",".aaa..a.a"],{a:'#ffd23f'}],
  full:[["aaa...aaa","a.......a","a.......a",".........","....b....",".........","a.......a","a.......a","aaa...aaa"],{a:'#ffe9cf',b:'#ffd23f'}],
  wait:[["aaaaaaa",".a...a.","..aba..","...a...","..a.a..",".abbba.","aaaaaaa"],{a:'#cfe3c8',b:'#ffd23f'}]
}).map(([k,[rows,pal]])=>[k,pixmap(rows,pal).toDataURL()]));
const ico=(k,cls='')=>`<img class="pxi ${cls}" src="${ICON[k]}" alt="">`;
// Sound settings: the buttons in the cabinet bar and the "Ajustes" panel shown in the arcade menus, results and online rooms.
const setLabel=(k,on)=>`${ico(k)}<span>${k==='music'?'Música':'Efectos'}</span> <b>${on?'Sí':'No'}</b>`;
function settingsBar(){return`<div class="quick-set" role="group" aria-label="Ajustes de sonido">
  <button type="button" class="set-btn" data-a="set-mus" aria-pressed="${musOn}">${setLabel('music',musOn)}</button>
  <button type="button" class="set-btn" data-a="set-sfx" aria-pressed="${sfxOn}">${setLabel('sfx',sfxOn)}</button></div>`}
const setBtns=()=>{for(const[b,k,on]of[[bmus,'music',musOn],[bsfx,'sfx',sfxOn],...[...document.querySelectorAll('#ov [data-a="set-mus"]')].map(b=>[b,'music',musOn]),...[...document.querySelectorAll('#ov [data-a="set-sfx"]')].map(b=>[b,'sfx',sfxOn])]){
  b.innerHTML=setLabel(k,on);b.setAttribute('aria-pressed',String(on))}};setBtns();
function toggleMus(){musOn=!musOn;store.set('pc-music',musOn?'1':'0');PCMusic.setOn(AC,musOn);setBtns()}
function toggleSfx(){sfxOn=!sfxOn;store.set('pc-sfx',sfxOn?'1':'0');setBtns();sfx('car')}
bmus.addEventListener('click',toggleMus);bsfx.addEventListener('click',toggleSfx);
// Pantalla completa en móviles: al entrar intenta fijar la orientación horizontal (Android). En iPhone no hay API: basta con girar el móvil.
const bfull=$('#bfull'),fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
const fsReq=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;
const setFull=()=>{const on=!!fsEl();bfull.innerHTML=`${ico('full')}<span>${on?'Salir de pantalla completa':'Pantalla completa'}</span>`;bfull.setAttribute('aria-pressed',String(on))};
if(fsReq&&matchMedia('(pointer:coarse)').matches){bfull.hidden=false;setFull();
  bfull.addEventListener('click',async()=>{try{
    if(fsEl())await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else{await fsReq.call(document.documentElement,{navigationUI:'hide'});try{await screen.orientation.lock('landscape')}catch{}}
  }catch{}setFull()});
  document.addEventListener('fullscreenchange',setFull);document.addEventListener('webkitfullscreenchange',setFull)}
addEventListener('keydown',e=>{if(e.code==='KeyM'&&e.target.tagName!=='INPUT'&&!e.repeat)toggleMus()});
function tone(type,f0,f1,dur,vol,delay=0){try{if(!ac())return;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+.02)}catch{}}
function sfx(n){if(!sfxOn)return;if(n==='jump')tone('square',380,620,.08,.045);else if(n==='car')tone('square',880,1400,.08,.06);else if(n==='gold'){tone('square',660,900,.08,.06);tone('square',990,1300,.08,.06,.08);tone('square',1320,1800,.1,.06,.16)}
  else if(n==='hit')tone('sawtooth',300,50,.4,.09);else if(n==='rev'){tone('triangle',400,800,.1,.07);tone('triangle',600,1200,.12,.07,.1)}else if(n==='warn')tone('square',520,520,.07,.035);else if(n==='bub')tone('sine',300,700,.25,.06);else if(n==='spring')tone('square',260,980,.16,.05);else if(n==='crack')tone('sawtooth',220,110,.12,.05)}

/* ---------- music: public/js/music.js (window.PCMusic): menu theme, songs per world that change with the carrots, danger filter and stings ---------- */
function music(){const tw=towerOn()&&G.ph!=='menu'&&G.ph!=='lobby';PCMusic.update(AC,musOn,{scene:G.ph==='play'?'play':G.ph==='over'?'over':'menu',n:tw?twFloor():level(),danger:G.ph==='play'&&B.some(b=>present(b)&&b.mode!==0),seed:G.q,
  world:story.active?'':tw?TW.sec:G.ph==='play'||G.ph==='over'||['arcade','host','wait'].includes(ovState)?(WD.vertical?'':WD.id):''})}
function sting(rec){PCMusic.end(ac(),musOn,rec)}

/* ---------- input ---------- */
// Preserve taps that begin and end between two animation frames.
const keys={},taps=new Set();
function pressKey(code){
  if(!keys[code]&&G.ph==='play')taps.add(code);
  keys[code]=1
}
const KS={wasd:{l:['KeyA'],r:['KeyD'],j:['KeyW'],d:['KeyS']},arr:{l:['ArrowLeft'],r:['ArrowRight'],j:['ArrowUp'],d:['ArrowDown']},
  all:{l:['KeyA','ArrowLeft','TL'],r:['KeyD','ArrowRight','TR'],j:['KeyW','ArrowUp','Space','TJ'],d:['KeyS','ArrowDown','TD']}};
KS.story1={l:['KeyA','TL'],r:['KeyD','TR'],j:['KeyW','TJ'],d:['KeyS','TD']};
KS.story2={l:['ArrowLeft','T2L'],r:['ArrowRight','T2R'],j:['ArrowUp','T2J'],d:['ArrowDown','T2D']};
const down=(set,k)=>KS[set][k].some(c=>keys[c]||taps.has(c));
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(G.ph==='play'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();if(!e.repeat)pressKey(e.code)});
addEventListener('keyup',e=>{keys[e.code]=0});
addEventListener('blur',()=>{taps.clear();for(const k in keys)keys[k]=0});
const pad=$('#pad'),storyPad=$('#story-pad');
const touchPad=matchMedia('(pointer:coarse)');
if(touchPad.matches)pad.classList.add('show');
for(const b of document.querySelectorAll('.pad button')){const k=b.dataset.k,on=v=>e=>{e.preventDefault();if(v)pressKey(k);else keys[k]=0;b.classList.toggle('down',!!v)};
  b.addEventListener('pointerdown',e=>{try{b.setPointerCapture(e.pointerId)}catch{}on(1)(e)});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,on(0))}

/* ---------- state ---------- */
// mode: 0 alive · 1 hit (flying off screen) · 2 inside the rescue bubble
const G={ph:'menu',kind:'solo',gt:0,q:0,cn:0,cp:0,fl:[0,0],banked:[0,0],reward:[],car:null,gd:null,ng:0,nt:0,hz:[],lv:0,sc:[0,0],id:1,net:0,endAt:0};
let clouds=[-10,-10,-10],islandEvents=[],challenge=null,board=null,rounds=5,eggTeams=false;
const PRED=PCParty.predictor();
// A guest draws the minigame a little in the past (view), sliding between the two host frames around that moment, so
// frames that arrive unevenly don't make the world stutter. The delay follows the measured variation of arrival times.
// Its own bunny is not delayed: it is predicted (PRED) and only moved into the drawn frame's scrolling.
const TV={q:[],o:[],R:0,lo:0,jit:0};let view=null;
function viewIn(f,now){
  const last=TV.q.at(-1);
  if(!f||f.intro||f.wait||f.done||!last||f.index!==last.index||f.round!==last.round||f.tm<last.tm-.5){
    TV.q=f?[f]:[];TV.o=f?[now-f.tm]:[];TV.lo=TV.o[0]??0;TV.jit=0;TV.R=f?f.tm:0;return}
  if(f.tm<=last.tm){if(f.tm===last.tm)TV.q[TV.q.length-1]=f;return}
  TV.q.push(f);if(TV.q.length>20)TV.q.shift();
  // Track the quickest recent transit, smoothing jitter so a single late packet
  // doesn't force two seconds of deep buffering.
  const offset=now-f.tm;
  TV.o.push(offset);if(TV.o.length>120)TV.o.shift();
  TV.lo=Math.min(...TV.o);
  TV.jit+=(Math.min(.15,offset-TV.lo)-TV.jit)*.12
}
function viewStep(dt,now){
  const q=TV.q,last=q.at(-1);if(!last)return board;
  if(q.length<2){TV.R=last.tm;return last}
  const target=now-TV.lo-clamp(.022+TV.jit*1.8,.022,.12),err=target-(TV.R+dt);
  if(Math.abs(err)>.25)TV.R=target;else TV.R+=dt*clamp(1+err*5,.8,1.2);
  TV.R=clamp(TV.R,q[0].tm,last.tm);
  let i=0;while(i<q.length-2&&q[i+1].tm<=TV.R)i++;
  const a=q[i+1].tm>q[i].tm?clamp((TV.R-q[i].tm)/(q[i+1].tm-q[i].tm),0,1):1;
  return PCParty.blend(q[i],q[i+1],a)
}
// My predicted bunny lives in the newest frame's world; in the scrolling minigames the drawn (older) frame's world sits
// elsewhere, so move it by that scroll.
function ownInView(own){
  const last=TV.q.at(-1);if(!last||!view||view===last)return own;
  const d=Math.max(0,last.tm-TV.R),R=TV.R,id=PCParty.list[last.index]?.id;
  if(id==='ola')return{...own,x:own.x+(42+Math.min(63,R*1.4))*d};
  if(id==='mina')return{...own,y:own.y+(10+Math.min(23,R*.6))*d};
  if(id==='cadena'){const fy=f=>f.objects.find(o=>o[0]==='flag')?.[2];const a=fy(last),b=fy(view);if(a!=null&&b!=null)return{...own,y:own.y-(a-b)}}
  return own
}
const inputBits=b=>+down(b.set,'l')+2*down(b.set,'r')+4*down(b.set,'j')+8*down(b.set,'d');
// A guest's input: held keys plus counters of jump (kj) and action (ka) presses. Counters survive two presences arriving
// in the same frame, which would otherwise swallow a quick tap. Bit 256 tells PCParty that bits 64/128 carry the presses.
function guestInput(b){
  const pr=b.pr||{},keys=clamp(num(pr.keys)|0,0,15);
  if(typeof pr.kj!=='number')return keys;
  const kj=num(pr.kj)|0,ka=num(pr.ka)|0,press=(b.kj!=null&&kj!==b.kj?4:0)|(b.ka!=null&&ka!==b.ka?8:0);
  b.kj=kj;b.ka=ka;return keys|256|press<<4
}
function trialStep(dt,now,visualDt){
  if(!auth()&&B[NET.me]){
    // Count presses and move my own bunny at once (prediction); the host's snapshots correct it.
    const k=inputBits(B[NET.me]),e=k&~(NET.th|0);NET.th=k;
    if(e&4)NET.kj=((NET.kj|0)+1)%1000;
    if(e&8)NET.ka=((NET.ka|0)+1)%1000;
    PRED.step(dt,now,k|256|(e&12)<<4)
  }
  if(auth()){
    if(!challenge)return;
    const inputs=B.map(b=>!present(b)?0:b.loc?inputBits(b):guestInput(b));
    challenge.step(dt,inputs,B.filter(present).map(b=>b.i));
    if(challenge.state.sound)sfx(challenge.state.sound);
    // Only the last physics step needs a drawable snapshot, unless the round ends here.
    if(visualDt===null&&!challenge.state.done)return;
    board=challenge.frame();
    if(board.done){
      G.sc=B.map(b=>present(b)?Math.min(50,board.totals[b.i]||0):0);
      gameOver()
    }
  }
  if(!board||visualDt===null)return;
  view=auth()?board:viewStep(visualDt,now);
  const own=!auth()&&PRED.pos&&ownInView(PRED.pos);
  for(const [i,x,y,f,st,dead,inv] of view.players){
    const b=B[i];if(!b)continue;
    if(own&&i===NET.me){b.x=own.x;b.y=own.y;b.f=own.face;b.st=own.st}
    else{b.x=x;b.y=y;b.f=f;b.st=st}
    b.an+=visualDt;b.mode=dead?1:0;b.inv=inv
  }
}
function drawTrial(){
  clearScr();
  if(!board)return;
  const me=G.net?NET.me:0,own=G.net&&!auth()&&PRED.pos&&B[me],f=(!auth()&&view)||board;
  PCParty.draw(cx,f,me,row=>{
    const b=B[row[0]];if(!b||!present(b))return;
    cx.save();
    const scale=clamp(row[9],.6,1.6);
    if(scale!==1){cx.translate(b.x,b.y);cx.scale(scale,scale);cx.translate(-b.x,-b.y)}
    drawB(b);cx.restore();
    if(G.net)drawPlayerTag(b,b.x,Math.max(16,b.y-(exclusiveSkin(b)==='eclipse'?38:28)*scale))
  },own?{x:own.x,y:own.y}:null,!G.net&&multiplayer(),reducedMotion.matches)
}
let NET=null,shake=0,parts=[],pops=[];
const guestName=()=>{
  const name=store.get('pc-name','');
  return PCAliases.valid(name)&&!PCAliases.reserved(name)?PCAliases.normalize(name):''
};
const myName=()=>(NET&&NET.nm)||ranks.names[0]||guestName()||'Conejo';
const playerName=b=>PCProfile.name(ranks.labelName(b.nm||'…',b.creator),b.look||{},G.ph==='lobby');
function mkB(i){return{i,x:i?230:90,y:GY,vx:0,vy:0,f:i?-1:1,on:1,mode:0,rm:0,dt:0,inv:1.2,co:0,jb:0,held:0,drop:0,st:0,an:0,bvx:0,bvy:0,loc:0,act:0,set:'all',nm:'',tx:null,ty:null,gone:0}}
let B=[mkB(0),mkB(1)];
const MAX_PLAYERS=4;
const multiplayer=()=>G.net||B[1].act;
const present=b=>b.act&&!b.gone;
const hasGuests=()=>B.some(b=>b.i>0&&present(b));
const emptyScores=()=>B.map(()=>0);
function resetB(b,inv=1.2){
  const group=B.filter(present),n=group.length;
  const x=n===1?160:n===2?(b.i?230:90):58+204*group.indexOf(b)/(n-1);
  Object.assign(b,{trail:[],x,y:GY,vx:0,vy:0,f:x>160?-1:1,on:1,mode:0,rm:0,dt:0,inv,co:0,jb:0,drop:0,st:0,tx:null,buf:[],playAt:null,lagMin:null,jit:0,saveT:0,air:15,sw:false,pull:0,boost:0,shieldAt:0,sink:0,low:0,spring:false,plat:0});
  if(inv===3&&towerOn())twPlace(b)
}
const auth=()=>!G.net||NET.role==='h';
const total=()=>G.sc.reduce((sum,n)=>sum+n,0);
const platOf=b=>PL.findIndex(p=>Math.abs(p.y-b.y)<1.5&&b.x>p.x-4&&b.x<p.x+p.w+4);

/* ---------- hazards (all positions are pure functions of game time, so both computers agree) ---------- */
// k: 0 arrow (a=x,b=speed) · 1 edge saw (a=start,b=dir,c=speed) · 2 bouncing mine (a,b=start,c,d=velocity)
//    3 spinning mace (a=start angle,b=angular speed) · 4 cannon (a=side,b=y,c=period,d=ball speed)
//    5 press (a=x,b=surface y,c=period) · 6 rolling gear (a=x,c=speed) · 7 snowball (a=x,c=speed) · 8 blizzard (a=dir,c=period)
//    9 meteor (a=start x,b=target x) · 10 laser (a=y or x,b=0 horizontal or 1 vertical,c=period).
//    Collision rectangles are stored in s.rects.
//    11 steam vent (a=x) · 12 electrified belt (a=x,b=surface y) · 13 robot gripper (a=rail center,b=work height,d=direction)
//    14 ice fissure (a=patch center,d=direction) · 15 frost wave (a,b=center) · 16 avalanche (d=direction)
//    17 gravity well (a,b=center) · 18 orbital gate (b=gap center,d=direction) · 19 phase probe (c=first stop,d=route mirror)
//    20–59 island hazards: positions, warnings, placement and drawing live in arcade-islands.js (PCIslands).
const PER=2*((AR-AL)+GY);
const WELL_RANGE=40, WELL_CORE=9;
const PHASE_STOPS=[[82,98],[160,68],[238,129]];
const LASER_LANES=[[30,52,64,78,94,116,132,146],[52,76,100,124,148,172,196,220,244,268]];
const GATE_GAPS=[92,100,108,116,124];
const METEOR_TOP=-12, METEOR_IMPACT=GY-2;
function perim(s){s=((s%PER)+PER)%PER;const h=GY,w=AR-AL;if(s<h)return[AL,GY-s];s-=h;if(s<w)return[AL+s,0];s-=w;if(s<h)return[AR,s];s-=h;return[AR-s,GY]}
function refl(v,a,b){const L=b-a,u=((v-a)%(2*L)+2*L)%(2*L);return a+(u>L?2*L-u:u)}
function hzPos(h,g){if(h.k>=20)return PCIslands.pos(h,g);const age=g-h.t0,wn=h.k===0?.6:1;if(age<wn)return{w:1,age};const t=age-wn;
  if(h.k===0){const y=-14+t*h.b+.5*55*t*t;return y>200?null:{x:h.a,y,c:[]}}
  if(h.k===1){const[x,y]=perim(h.a+h.b*h.c*t);return{x,y,rot:h.b*h.c*t/11,c:[[x,y,10]]}}
  if(h.k===2){const x=refl(h.a+h.c*t,AL+6,AR-6),y=refl(h.b+h.d*t,8,GY-6);return{x,y,c:[[x,y,5]]}}
  if(h.k===3){const ax=h.c||MX,ay=h.d||MY,an=h.a+h.b*t,x=ax+MR*Math.cos(an),y=ay+MR*Math.sin(an);return{x,y,ax,ay,c:[[x,y,12]]}}
  if(h.k===4){const x0=h.a<0?AL+8:AR-8,dir=-h.a,trav=(AR-AL)/h.d,c=[],ts=t-.6;
    for(let k=Math.max(0,Math.ceil((ts-trav)/h.c));k<=Math.floor(ts/h.c);k++){const a=ts-k*h.c;if(a>=0&&a<=trav)c.push([x0+dir*a*h.d,h.b,4])}
    const nxt=ts<0?-ts:h.c-(ts%h.c);return{x:x0,y:h.b,c,flash:nxt<.35}}
  if(h.k===5){const c=h.c,u=(t+.45)%c,top=12,b=h.b;let hy=top,wr=0;
    if(u<.45)hy=b-(b-top)*(u/.45);else if(u<c-1.1)hy=top;else if(u<c-.3){hy=top+(Math.floor(u*20)%2);wr=1}else if(u<c-.2)hy=top+(b-top)*((u-(c-.3))/.1);else hy=b;
    return{x:h.a,y:hy,hy,wr,c:[],rects:[[h.a-11,hy-7,22,7],[h.a-3,0,6,Math.max(0,hy-7)]]}}
  if(h.k===6){const x=refl(h.a+h.c*t,AL+10,AR-10);return{x,y:GY-9,rot:x/9,c:[[x,GY-9,8]]}}
  if(h.k===7){const radius=Math.min(10,6+t/8),x=refl(h.a+h.c*t,AL+radius+1,AR-radius-1),y=GY-radius-Math.abs(Math.sin(t*3.2))*16;return{x,y,radius,c:[[x,y,radius]]}}
  if(h.k===8){const u=t%h.c,on=u>=h.c-3,k=on?Math.min(1,(u-(h.c-3))/.3,(h.c-u)/.3):0;return{x:160,y:-300,c:[],wind:h.a*62*k,ww:!on&&u>=h.c-4.2}}
  if(h.k===9){const T=1.25;if(t>T+.4)return null;if(t>T)return{x:h.b,y:METEOR_IMPACT,c:[],boom:t-T};const p=t/T,x=h.a+(h.b-h.a)*p,y=METEOR_TOP+(METEOR_IMPACT-METEOR_TOP)*p;return{x,y,c:[[x,y,6]]}}
  if(h.k===10){
    const u=(t+.3)%h.c,fire=u>=h.c-.7,vertical=h.b===1;
    const beam=vertical?[h.a-2,0,4,GY]:[AL,h.a-2,AR-AL,4];
    return{x:vertical?h.a:160,y:vertical?GY/2:h.a,ch:!fire&&u>=h.c-1.7,fire,c:[],rects:fire?[beam]:[]};
  }
  if(h.k===11){
    const u=t%4.6, height=48*clamp((u-.8)/.18,0,1)*clamp((1.85-u)/.22,0,1);
    return{x:h.a,y:GY-height/2,ch:u<.8,c:[],rects:height>1?[[h.a-8,GY-height,16,height]]:[]};
  }
  if(h.k===12){
    const u=t%5.2, live=u>=.95&&u<1.6;
    return{x:h.a,y:h.b-4,ch:u<.95,c:[],rects:live?[[h.a-16,h.b-8,32,8]]:[]};
  }
  if(h.k===13){
    const u=t%6.4, parkedY=h.b-31;
    const x=h.a+h.d*24*(2*clamp((u-1.25)/1.15,0,1)-1)-h.d*48*clamp((u-2.85)/.9,0,1);
    const y=parkedY+31*clamp((u-.8)/.45,0,1)*clamp((2.85-u)/.45,0,1);
    return{x,y,ch:u<.8,c:[],rects:u>.8&&u<2.85?[[x-7,y-5,14,10]]:[]};
  }
  if(h.k===14){
    const u=t%5.8, rects=[], cracks=[];
    for(let i=0;i<3;i++){
      const phase=u-i*.42, x=h.a+h.d*(i-1)*18;
      if(phase<0||phase>=1.55)continue;
      if(phase<.72)cracks.push(x);
      else rects.push([x-9,GY-12,18,12]);
    }
    return{x:h.a,y:GY-6,c:[],cracks,rects};
  }
  if(h.k===15){
    const u=t%6.8, r=10+30*clamp((u-1)/.92,0,1), x=h.a-r, y=h.b-r, side=2*r;
    const rects=u>=1&&u<1.92?[[x,y,side,4],[x,y+side-4,side,4],[x,y+4,4,side-8],[x+side-4,y+4,4,side-8]]:[];
    return{x:h.a,y:h.b,c:[],ch:u<1,rects};
  }
  if(h.k===16){
    const u=t%8.2, p=clamp((u-1.1)/1.2,0,1), x=160+h.d*(-118+138*p), y=36+110*p*p;
    const rects=u>=1.1&&u<2.3?[[x-10,y-9,20,6],[x-17,y-3,34,9],[x-12,y+6,24,5]]:[];
    return{x,y,c:[],ch:u<1.1,dust:u>=2.3&&u<2.65,rects};
  }
  if(h.k===17){
    const u=t%5.8, pull=clamp((u-1)/.25,0,1)*clamp((3.1-u)/.3,0,1);
    return{x:h.a,y:h.b,ch:u<1,pull,c:pull>0?[[h.a,h.b,WELL_CORE]]:[]};
  }
  if(h.k===18){
    const u=t%9.4, progress=clamp((u-1.25)/3.2,0,1);
    const x=160+h.d*((AR-AL+12)*progress-(AR-AL+12)/2), top=h.b-24, bottom=h.b+24;
    const rects=u>=1.25&&u<4.45?[[x-5,0,10,top],[x-5,bottom,10,GY+2-bottom]]:[];
    return{x,y:h.b,ch:u<1.25,c:[],rects};
  }
  if(h.k===19){
    const [sx,y]=PHASE_STOPS[(h.c+Math.floor(t/2.5))%PHASE_STOPS.length];
    const u=t%2.5, x=160+(sx-160)*h.d;
    return{x,y,ch:u<.95,c:u>=.95&&u<1.47?[[x,y,15]]:[]};
  }
  return null}
const hzWarnAt=h=>h.k>=20?PCIslands.warnAt(h):h.k===0?[h.a,4]:h.k===1?perim(h.a):h.k===2?[h.a,h.b]:h.k===3?[h.c||MX,h.d||MY]:h.k===4?[h.a<0?AL+10:AR-10,h.b]:
  h.k===5?[h.a,24]:h.k===6||h.k===7?[h.a,GY-10]:h.k===8?[h.a<0?AL+12:AR-12,80]:h.k===9?[h.b,GY-4]:
  h.k===10?(h.b===1?[h.a,16]:[AL+12,h.a]):h.k===11?[h.a,GY-8]:h.k===12?[h.a,h.b-7]:h.k===13?[h.a-h.d*24,h.b-28]:
  h.k===14?[h.a-h.d*18,GY-8]:h.k===15||h.k===17?[h.a,h.b]:h.k===16?[160-h.d*118,36]:
  h.k===18?[h.d>0?AL+12:AR-12,h.b]:h.k===19?[160+(PHASE_STOPS[h.c][0]-160)*h.d,PHASE_STOPS[h.c][1]]:[AL+12,h.a];
// A hazard is immutable once published. Share the geometry for one simulation instant
// across both players, spawn checks and the three paint layers. Keep it off the wire.
const geometry=new WeakMap();
function currentHz(h){
  let entry=geometry.get(h);
  if(!entry){entry={};geometry.set(h,entry)}
  if(entry.t!==G.gt){entry.t=G.gt;entry.shape=hzPos(h,G.gt)}
  return entry.shape
}
function horizontalPush(b){
  let push=WD.island?PCIslands.push(WD,b,G.gt,G.hz):0;
  for(const h of G.hz){
    if(h.k!==8&&h.k!==17)continue;
    const s=currentHz(h);
    if(!s||s.w)continue;
    if(h.k===8){push+=s.wind;continue}
    const dx=s.x-b.x, distance=Math.hypot(dx,s.y-(b.y-6));
    if(distance>0&&distance<WELL_RANGE)push+=Math.sign(dx)*s.pull*80*(1-distance/WELL_RANGE);
  }
  return push;
}
function hits(b,h,s){if(!s||s.w)return false;const size=story.active?1:PCMods.size(rule());
  const L=b.x-3.5*size,R=b.x+3.5*size,T=b.y-10*size,Bt=b.y-1;
  if(h.k===0)return s.x+1>L&&s.x-1<R&&s.y>T&&s.y-13<Bt&&s.y<GY+2;
  for(const[x,y,r]of s.c){const nx=clamp(x,L,R),ny=clamp(y,T,Bt);if((nx-x)**2+(ny-y)**2<(r-1)**2)return true}
  for(const[x,y,w,hh]of s.rects||[])if(x<R&&x+w>L&&y<Bt&&y+hh>T)return true;return false}
const level=()=>G.kind==='solo'?G.sc[0]:total();
const MACE_ANCHORS=[[96,64],[128,84],[MX,MY],[192,84],[224,64]];
const randomItem=items=>items[Math.floor(rand(0,items.length))];
function far(x,y){let d=1e9;for(const b of B)if(b.act&&b.mode===0)d=Math.min(d,Math.hypot(b.x-x,b.y-6-y));return d}
function addHz(k){const n=level(),h={id:G.id++,k,t0:G.gt,a:0,b:0,c:0,d:0};
  if(k>=20){if(PCIslands.add(h,{rand,n,hz:G.hz,far,alive:B.filter(b=>b.act&&b.mode===0)}))G.hz.push(h);return}
  if(k===1){let bx=160,bd=-1;for(let x=40;x<=280;x+=16){const d=far(x,GY);if(d>bd){bd=d;bx=x}}const nS=G.hz.filter(z=>z.k===1).length;h.a=(PER-(AR-AL))+(AR-bx);h.b=nS%2?-1:1;h.c=Math.min(58,40+n*.12)}
  else if(k===2){let bp=null,bd=-1;for(let i=0;i<20;i++){const x=rand(40,280),y=rand(20,130),d=far(x,y);if(d>bd){bd=d;bp=[x,y]}}
    const an=rand(.35,1.2)+Math.floor(rand(0,4))*Math.PI/2,sp=rand(58,72);h.a=bp[0];h.b=bp[1];h.c=Math.cos(an)*sp;h.d=Math.sin(an)*sp}
  else if(k===3){
    const maces=G.hz.filter(z=>z.k===3);
    const freeAnchors=MACE_ANCHORS.filter(([x,y])=>!maces.some(z=>z.c===x&&z.d===y));
    const anchors=freeAnchors.length?freeAnchors:MACE_ANCHORS;
    [h.c,h.d]=anchors[Math.floor(rand(0,anchors.length))];
    h.a=-Math.PI/2;
    h.b=(maces.length%2?-1:1)*.95;
  }
  else if(k===4){const nC=G.hz.filter(z=>z.k===4),side=nC.length%2?1:-1,used=nC.filter(z=>z.a===side).map(z=>z.b),lanes=[56,126,92,22].filter(y=>!used.includes(y));h.a=side;h.b=lanes[0]||rand(20,140);h.c=2.6;h.d=95}
  else if(k===5){const used=G.hz.filter(z=>z.k===5).map(z=>z.a);let bx=160,bd=-1;for(let x=48;x<=272;x+=8){if(used.some(u=>Math.abs(u-x)<34))continue;const d=far(x,GY-20)+rand(0,20);if(d>bd){bd=d;bx=x}}
    h.a=bx;h.b=Math.min(...PL.filter(p=>bx>p.x-8&&bx<p.x+p.w+8).map(p=>p.y));h.c=rand(3.4,4.4)}
  else if(k===6||k===7){let bx=160,bd=-1;for(let x=50;x<=270;x+=10){const d=far(x,GY-8);if(d>bd){bd=d;bx=x}}h.a=bx;h.c=(Math.random()<.5?-1:1)*(k===6?rand(40,52):rand(42,56))}
  else if(k===8){h.a=G.hz.filter(z=>z.k===8).length%2?-1:1;h.c=rand(8,11)}
  else if(k===9){const al=B.filter(b=>b.act&&b.mode===0),tg=al[Math.floor(Math.random()*al.length)];h.b=Math.round(tg&&Math.random()<.55?clamp(tg.x+rand(-14,14),AL+8,AR-8):rand(AL+8,AR-8));
    h.a=Math.round(clamp(h.b+(Math.random()<.5?-1:1)*rand(40,90),AL+4,AR-4))}
  else if(k===10){
    const active=G.hz.filter(z=>z.k===10);
    const free=LASER_LANES.map((lanes,orientation)=>lanes.filter(lane=>
      !active.some(z=>z.b===orientation&&z.a===lane)));
    const orientation=randomItem([0,1].filter(axis=>free[axis].length));
    if(orientation===undefined)return;
    h.a=randomItem(free[orientation]);h.b=orientation;h.c=r2(rand(4.6,5.6));
  }
  else if(k===11){
    const side=randomItem([-1,1].filter(d=>!G.hz.some(z=>z.k===11&&Math.sign(z.a-160)===d)));
    if(side===undefined)return;
    h.a=160+side*randomItem([48,52,60]);
  }
  else if(k===12){
    const belt=randomItem(PL.filter(p=>p.cv&&!G.hz.some(z=>z.k===12&&z.b===p.y&&z.a>=p.x&&z.a<p.x+p.w)));
    if(!belt)return;
    const offset=belt.w/2-18;
    h.a=belt.x+belt.w/2+randomItem([-offset,0,offset]);h.b=belt.y;
  }
  else if(k===13){
    const rails=[[102,82],[218,82],[160,124],[160,52]];
    const rail=randomItem(rails.filter(([x,y])=>!G.hz.some(z=>z.k===13&&z.a===x&&z.b===y)));
    if(!rail)return;
    [h.a,h.b]=rail;h.d=randomItem([-1,1]);
  }
  else if(k===14){
    const lane=randomItem([76,244,160].filter(x=>!G.hz.some(z=>z.k===14&&z.a===x)));
    if(lane===undefined)return;
    h.a=lane;h.d=randomItem([-1,1]);
  }
  else if(k===15){
    const center=randomItem([[160,87],[94,55],[226,55]].filter(([x])=>!G.hz.some(z=>z.k===15&&z.a===x)));
    if(!center)return;
    [h.a,h.b]=center;
  }
  else if(k===17){
    const center=randomItem([[108,116],[212,116],[100,39],[220,39]].filter(([x])=>!G.hz.some(z=>z.k===17&&z.a===x)));
    if(!center)return;
    [h.a,h.b]=center;
  }
  else if(k===16||k===18||k===19){
    const occupied=G.hz.filter(z=>z.k===k);
    const side=randomItem([-1,1].filter(d=>!occupied.some(z=>z.d===d)));
    if(side===undefined)return;
    h.d=side;
    if(k===18)h.b=randomItem(GATE_GAPS.filter(y=>!occupied.some(z=>z.b===y)));
    if(k===19)h.c=randomItem([0,1,2].filter(stop=>!occupied.some(z=>z.c===stop)));
  }
  else{const al=B.filter(b=>b.act&&b.mode===0),tg=al[Math.floor(Math.random()*al.length)];h.a=Math.round(tg&&Math.random()<.55?clamp(tg.x+rand(-12,12),AL+6,AR-6):rand(AL+6,AR-6));h.b=Math.min(36,18+n*.12)}
  G.hz.push(h)}
function spot(minB){
  const danger=[];
  for(const h of G.hz){
    const s=currentHz(h);if(!s)continue;
    const [px,py]=s.w?hzWarnAt(h):[s.x,s.y];
    danger.push({h,px,py})
  }
  let best=null,bs=-1;for(let i=0;i<40;i++){const x=rand(36,284),y=rand(22,140);
  if(PL.some(p=>x>p.x-6&&x<p.x+p.w+6&&y>p.y-8&&y<p.y+10))continue;
  let dh=1e9;for(const {h,px,py} of danger){dh=Math.min(dh,Math.hypot(px-x,py-y));if(h.k===10)dh=Math.min(dh,Math.abs((h.b===1?x:y)-h.a)+4);if(h.k===5&&y<h.b)dh=Math.min(dh,Math.abs(x-h.a));if(h.k===3)dh=Math.min(dh,Math.abs(Math.hypot(x-(h.c||MX),y-(h.d||MY))-MR)+4)}
  const sc=Math.min(dh,40)+Math.min(far(x,y),minB);if(sc>bs){bs=sc;best={x:Math.round(x),y:Math.round(y)}}}return best||{x:160,y:100}}
function spawnCarrot(){
  if(WD.harvest){G.car={id:G.id++,x:Math.round(rand(37,283)),y:10};return}
  G.car={id:G.id++,...spot(70)}}

/* ---------- game flow ---------- */
/* ---------- carrot bank (saved on this device) and paid continues ---------- */
// Continue after a fall to go on chasing the record. The price rises with each continue of the same game: 25, 50, 100, 150, 200…
// It is paid with the Arcade carrots won by playing (the wallet already includes this game's carrots), or else with the shared bank.
const contCost=cn=>cn<3?[25,50,100][cn]:100+50*(cn-2);
// ONE community bank for both players. Each device keeps a copy (pc-bank) plus PEND: the change made
// since the last online session (carrots won or spent playing without the other). When they meet online the
// host merges both copies without counting anything twice, then owns the bank and the guest mirrors it.
let BANK=Math.max(0,Math.floor(+store.get('pc-bank',0)||0)),PEND=Math.floor(+store.get('pc-pend',0)||0);
function bankSet(v){BANK=Math.max(0,Math.floor(v));store.set('pc-bank',BANK)}
function bankAdd(v){const before=BANK;bankSet(BANK+v);if(!G.net){PEND+=BANK-before;store.set('pc-pend',PEND)}}
function bankMerge(gb,gp){bankSet(Math.max(BANK-PEND,gb-gp)+PEND+gp);PEND=0;store.set('pc-pend',0)}
// Each finished segment credits only the local participants. A paid continue keeps the score.
let arcadeCredit=Promise.resolve();
function settleArcade(){
  const amounts=[0,0];
  const receipts=[];
  for(const b of B){
    if(!b.act||!b.loc)continue;
    const slot=G.net?0:b.i;
    const earned=Math.max(0,Math.floor(G.sc[b.i])-G.banked[b.i]);
    G.banked[b.i]+=earned;
    amounts[slot]=earned;
    receipts.push({name:b.nm,creator:b.creator,earned,slot,player:b.i});
  }
  G.reward=receipts;
  if(amounts.some(Boolean))arcadeCredit=PCArcade.credit(amounts);
  void arcadeCredit.then(()=>{
    if(G.reward===receipts&&ovState==='over'){$('#arcade-rewards').innerHTML=arcadeRewards();refreshCont()}
  });
}
function loadArcadeSkins(){
  const profiles=PCArcade.read();
  for(const b of B)if(b.act&&b.loc){
    const profile=profiles[G.net?0:b.i];
    PCOutfit.load(b,profile,G.net||!b.i);
    b.skin=profile.equipped;
    warmBunny(arcadeSprite(b.skin)||BS[b.i])
  }
}
// What this computer would pay the next continue with: the richest local wallet that has enough, else the shared bank.
function contPlan(){if(WD.mini||WD.harvest)return null;const cost=contCost(G.cn),pr=PCArcade.read(),one=G.net||!B[1].act;
  const slots=one?[0]:[0,1].sort((a,b)=>pr[b].balance-pr[a].balance);
  for(const slot of slots)if(pr[slot].balance>=cost)return{src:'w',slot,cost,who:one?'':playerLabel(slot),have:pr[slot].balance};
  if(BANK>=cost)return{src:'bank',cost};
  return null}
const contShort=()=>{const cost=contCost(G.cn),pr=PCArcade.read(),best=Math.max(pr[0].balance,G.net||!B[1].act?0:pr[1].balance,BANK);return Math.max(0,cost-best)};
// Authoritative side (solo, same computer, or online host). payer: 0 this computer pays (wallet or bank),
// Positive values identify the paying guest slot, -1 means the shared bank.
function doContinue(payer){if(G.ph!=='over')return;const cost=contCost(G.cn);
  if(payer===0){const plan=contPlan();if(!plan)return;if(plan.src==='w')void PCArcade.spend(plan.slot,cost);else bankAdd(-cost)}
  else if(payer===-1){if(BANK<cost)return;bankAdd(-cost)}
  loadArcadeSkins();
  G.cn++;G.cp=payer;G.ph='play';G.endAt=0;G.hz=G.hz.filter(h=>h.k!==0&&h.k!==9&&h.k!==WD.faller);G.nt=G.gt+1.5;
  // continuing in El Ascensor: falling traps go and Barón Topo's drill backs off below the screen
  if(towerOn()){TW.s.hazards=TW.s.hazards.filter(h=>h.k==='spikes');TW.s.wallY=Math.max(TW.s.wallY,TW.cam+H+60)}
  for(const b of B)if(present(b))resetB(b,3);
  pops.push({x:160,y:(towerOn()?TW.cam:0)+90,s:'+',t:1});sfx('rev');PCMusic.cont(ac(),musOn);show(null)}
function restart(mod=''){G.mod=mod;G.rainAt=0;clouds=[-10,-10,-10];discardDeparted();loadArcadeSkins();G.q++;G.cn=0;G.cp=0;G.banked=emptyScores();G.reward=[];G.ph='play';G.gt=0;G.hz=[];G.lv=0;G.sc=emptyScores();G.nt=WD.island?3:1;G.ng=rand(10,16);G.gd=null;G.endAt=0;parts=[];pops=[];
  TW=null;if(WD.vertical)twStart(Math.floor(Math.random()*2147483646)+1);
  for(const b of B)if(b.act)resetB(b);
  board=challenge=null;
  if(!G.net&&!WD.goal)ranks.begin(WD,G.kind);
  if(WD.mini){
    G.car=null;
    challenge=PCParty.create(WD,B.filter(present).map(b=>b.i),rounds,Math.floor(Math.random()*4294967296),eggTeams);
    board=challenge.frame()
  }else if(TW)G.car=null;else spawnCarrot();show(null)}
let rotHint=0;const rotTip=()=>{if(!rotHint&&touchPad.matches&&matchMedia('(orientation:portrait) and (max-width:540px)').matches){rotHint=1;setTimeout(()=>toast('Gira el móvil para jugar en horizontal'),400)}};
function start(kind,two){rotTip();leaveNet();setWorld(pickedWorld());G.kind=kind;B=[mkB(0),mkB(1)];B[0].act=1;B[0].loc=1;B[0].creator=ranks.isCreator(0);B[0].nm=two?ranks.names[0]||'Jugador 1':myName();
  if(two){B[0].set='wasd';B[1].act=1;B[1].loc=1;B[1].set='arr';B[1].creator=ranks.isCreator(1);B[1].nm=ranks.names[1]||'Jugador 2'}restart()}
const recKey=(mode,w=WD)=>'pc-best-'+mode+(w.id==='bosque'?'':'-'+w.id);
const bestKey=()=>recKey(G.kind);
const bestNow=()=>WD.mini&&board?Math.max(...board.totals):towerOn()?twFloor():G.kind==='vs'?Math.max(...G.sc):total();
function rankFinish(){
  if(!WD.mini&&!WD.goal&&!G.mod&&!G.cn)ranks.finish(WD,G.kind,B.filter(b=>b.act),G.q,total(),G.gt,NET?.nr)
}
function gameOver(){G.ph='over';rankFinish();settleArcade();sting(saveBest());show('over')}
function saveBest(){if(G.mod)return G.rec=false;const v=bestNow(),r=v>+store.get(bestKey(),0);if(r)store.set(bestKey(),v);bestMemo={};G.rec=r&&v>0;return G.rec}
let bestMemo={};const bestShown=()=>{const k=bestKey();if(bestMemo.k!==k)bestMemo={k,v:store.get(k,0)};return bestMemo.v};
function claimScore(v){const to=G.sc[NET.me]+v;NET.claim={to,at:performance.now()/1000};G.sc[NET.me]=to}
function award(i,v,x,y){G.sc[i]+=v;pops.push({x,y,s:'+'+v,t:.9})}
function die(b){if(b.look?.death)burst(b.x,b.y-7,'#cc82ff',22);b.mode=1;b.rm=1;b.dt=0;b.vy=-260;b.vx=0;puff(b.x,b.y-6);burst(b.x,b.y-5,'#fff59d',8);if(b.loc)shake=.3;sfx('hit')}
let puffs=[];function puff(x,y){for(let i=0;i<5;i++)puffs.push({x:x+rand(-6,6),y:y+rand(-5,5),r:rand(4,7),t:.7+rand(0,.2)})}
function burst(x,y,c,n){for(let i=0;i<n;i++)parts.push({x,y,vx:rand(-80,80),vy:rand(-120,20),l:rand(.3,.7),c})}
const RESCUE=26;
const touchesBubble=(o,b)=>o!==b&&present(o)&&o.mode===0&&Math.hypot(o.x-b.x,o.y-b.y)<RESCUE;
function freeB(b){Object.assign(b,{mode:0,rm:0,inv:1.6,vy:-220,vx:0,on:0});burst(b.x,b.y-6,'#bff3ff',16);pops.push({x:b.x,y:b.y-20,s:'+',t:.6});sfx('rev')}

function moveB(b,dt,doubleJump=false,input=null){
  const read=k=>input?input[k]:down(b.set,k);
  const L=read('l'),R=read('r'),J=read('j'),D=read('d');
  const P=phys(),tv=(R-L)*RUN*(!story.active&&rule()==='speed'?1.75:1);if(L!==R)b.f=R?1:-1;const a=b.on?P.acc:P.air;b.vx+=clamp(tv-b.vx,-a*dt,a*dt);
  if(J&&!b.held)b.jb=.12;b.held=J;b.jb-=dt;b.co=b.on?.08:b.co-dt;
  if(b.jb>0&&b.co>0){b.vy=P.jv;b.jb=0;b.co=0;b.on=0;if(b.look?.chime&&sfxOn)PCEffects.chime(tone);else sfx('jump')}
  if(doubleJump&&b.jb>0&&!b.on&&b.airJump){b.vy=P.jv;b.jb=0;b.airJump=false;b.spring=false;sfx('jump')}
  if(!J&&!b.spring&&b.vy<P.cut)b.vy=P.cut;
  return D;
}
function animateB(b,dt){b.st=!b.on?2:Math.abs(b.vx)>10?1:0;b.an+=dt}

function stepB(b,dt){if(towerOn()){twStepB(b,dt);return}
  if(b.mode===1){b.dt+=dt;if(b.y<240){b.vy+=GR*.7*dt;b.y+=b.vy*dt}
    if(G.kind==='coop'&&b.dt>=5){const s=spot(50);Object.assign(b,{mode:2,rm:2,x:s.x,y:s.y+6,bvx:Math.random()<.5?24:-24,bvy:rand(-15,15)});puff(b.x,b.y-6);sfx('bub')}return}
  if(b.mode===2){const L=down(b.set,'l'),R=down(b.set,'r'),U=down(b.set,'j'),D=down(b.set,'d');
    b.bvx=clamp(b.bvx+(R-L)*100*dt,-42,42);b.bvy=clamp(b.bvy+(D-U)*100*dt,-42,42);b.x+=b.bvx*dt;b.y+=b.bvy*dt;b.an+=dt;
    if(b.x<AL+12){b.x=AL+12;b.bvx=Math.abs(b.bvx)}if(b.x>AR-12){b.x=AR-12;b.bvx=-Math.abs(b.bvx)}if(b.y<20){b.y=20;b.bvy=Math.abs(b.bvy)}if(b.y>GY-6){b.y=GY-6;b.bvy=-Math.abs(b.bvy)}
    if(B.some(o=>touchesBubble(o,b)))freeB(b);return}
  b.inv=Math.max(0,b.inv-dt);
  const swimming=WD.id==='abismo'||WD.id==='vacio'&&PCIslands.gravity(G.gt).index!==0;
  const D=moveB(b,dt,false,swimming?{l:down(b.set,'l'),r:down(b.set,'r'),j:false,d:down(b.set,'d')}:null);
  if(WD.island){
    PCIslands.drift(WD,b,G.gt,dt,down(b.set,'j'),D,islandEvents,G.hz);
    if(b.vy>=0)b.spring=false
  }
  if(D&&b.on&&platOf(b)>0){b.drop=.2;b.on=0}b.drop-=dt;
  const P=phys(),pi=b.on?platOf(b):-1,push=(pi>=0&&PL[pi].cv||0)+horizontalPush(b);
  b.vy=Math.min(b.vy+P.g*dt*(rule()==='float'?.38:1),P.fall);const py=b.y;
  b.x=clamp(b.x+(b.vx+push+(WD.id==='copa'?PCGrove.wind(G.gt):0))*dt,AL+5,AR-5);b.y+=(b.vy+(b.pull||0))*dt;b.on=0;
  if(b.vy>=0)for(const p of PL){if(!p.g&&(b.drop>0||WD.island&&!PCIslands.active(WD.theme,p.j,G.gt,clouds)))continue;if(b.x+4>p.x&&b.x-4<p.x+p.w&&py<=p.y+.01&&b.y>=p.y){b.y=p.y;b.vy=0;b.on=1;if(WD.island)PCIslands.land(WD.theme,p,b,D,G.gt,clouds);break}}
  if(b.y>GY){b.y=GY;b.vy=0;b.on=1}if(b.y<14){b.y=14;if(b.vy<0)b.vy=0}
  animateB(b,dt);
  if(WD.island&&b.inv<=0&&(b.air<=0||islandEvents.some(h=>PCIslands.touch(b,h)))){b.air=12;die(b);return}
  let sinking=false;
  if(b.inv<=0)for(const h of G.hz)if(hits(b,h,currentHz(h))){
    if(h.k===34){sinking=true;continue}
    die(b);return
  }
  b.sink=sinking?(b.sink||0)+dt:0;
  if(b.sink>.65){die(b);return}
  const guest=G.net&&NET.role==='g';
  if(G.car&&!(guest&&NET.cl[0]===G.car.id)&&Math.hypot(b.x-G.car.x,b.y-6-G.car.y)<10){burst(G.car.x,G.car.y,'#f28c28',8);sfx('car');
    if(guest){NET.cl[0]=G.car.id;claimScore(1);pops.push({x:G.car.x,y:G.car.y-6,s:'+1',t:.9})}else{award(b.i,1,G.car.x,G.car.y-6);spawnCarrot()}}
  if(G.gd&&!(guest&&NET.cl[1]===G.gd.id)&&Math.hypot(b.x-G.gd.x,b.y-6-G.gd.y)<11){burst(G.gd.x,G.gd.y,'#ffd23f',14);sfx('gold');
    if(guest){NET.cl[1]=G.gd.id;claimScore(3);pops.push({x:G.gd.x,y:G.gd.y-6,s:'+3',t:.9})}else{award(b.i,3,G.gd.x,G.gd.y-6);G.gd=null;G.ng=G.gt+rand(12,20)}}}

function stepEffects(dt){
  let n=0;
  for(const p of parts){p.vy+=400*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt;if(p.l>0)parts[n++]=p}
  parts.length=n;
  for(const list of [pops,puffs]){
    const speed=list===pops?22:6;n=0;
    for(const p of list){p.y-=speed*dt;p.t-=dt;if(p.t>0)list[n++]=p}
    list.length=n
  }
  shake=Math.max(0,shake-dt);
}

/* ---------- El Ascensor: vertical Arcade world. The tower itself (platforms, carrots, traps, sections, camera and threat speed)
   comes from public/js/tower.js (window.PCTower); this section plays it: camera, bunnies, Barón Topo, drawing and online sync.
   World coordinates: up is negative, the first ground is at y = GY; the screen shows world y from TW.cam to TW.cam + H. ---------- */
let TW=null,TWP=null;
const towerOn=()=>!!(TW&&WD.vertical);
const twWorld=id=>worldOf(id)||WORLDS[0];
const twFloor=()=>Math.max(...G.fl);
const twSecOf=y=>{try{const s=PCTower.section(PCTower.floorAt(y))||{};return{world:typeof s.world==='string'?s.world:s.world?.id||'bosque',phys:s.phys}}catch{return{world:'bosque',phys:null}}};
const twPhys=sec=>({...(twWorld(sec.world).phys||WORLDS[0].phys),...(sec.phys||{})});
const twGround=p=>p.y>=GY-.5&&p.w>=AR-AL-2;
const twPlat=id=>id?TW.s.platforms.find(p=>p.id===id&&!p.broken):null;
function twStart(seed){
  const sec=twSecOf(GY);
  TW={seed,s:PCTower.create(seed),cam:0,hostCam:null,sec:sec.world,prev:null,fade:0,banner:null,v:0,sig:'',sendUntil:0,lastFull:0,took:new Set(),seen:new Set(),crumb:new Set(),boing:new Map(),drillX:160,dirt:0};
  G.fl=emptyScores();
}
// Put a bunny back on a platform in the lower part of the view (continues), so a continue gives no free floors.
function twPlace(b){const want=TW.cam+H*.65;let best=null,bd=1e9;
  for(const p of TW.s.platforms){if(p.broken||p.y<TW.cam+30||p.y>TW.cam+H-30)continue;const d=Math.abs(p.y-want)+(p.kind==='normal'?0:40);if(d<bd){bd=d;best=p}}
  if(best){const group=B.filter(present),step=Math.min(12,(best.w-6)/Math.max(1,group.length-1));
    b.x=clamp(best.x+best.w/2+(group.indexOf(b)-(group.length-1)/2)*step,AL+5,AR-5);b.y=best.y;b.plat=best.id}else{b.x=160;b.y=TW.cam+90}
  b.low=0;b.spring=false}
const twSpikeW=h=>{const p=TW.s.platforms.find(p=>p.id===h.platformId);return p?p.w-4:14};
// Hazards from tower.js: rock (falls, warned by a shadow), arrow (crosses sideways), spikes (on a platform). warn > 0 = still harmless.
function twHit(b,h){if(h.warn>0)return false;const L=b.x-3.5,R=b.x+3.5,T=b.y-10,Bt=b.y-1;
  if(h.k==='rock'){const nx=clamp(h.x,L,R),ny=clamp(h.y,T,Bt);return(nx-h.x)**2+(ny-h.y)**2<25}
  if(h.k==='arrow')return h.x+7>L&&h.x-7<R&&h.y+2>T&&h.y-2<Bt;
  if(h.k==='spikes'){const w=twSpikeW(h)/2;return h.x+w>L&&h.x-w<R&&h.y-5<Bt&&h.y>T}
  return false}
function twClaimed(id){return G.net&&NET.role==='g'&&NET.tc?.includes(id)}
function twStepB(b,dt){
  const top=TW.cam,bot=TW.cam+H;
  if(b.mode===1){b.dt+=dt;if(b.y<bot+80){b.vy+=GR*.7*dt;b.y+=b.vy*dt}
    if(G.kind==='coop'&&b.dt>=5){Object.assign(b,{mode:2,rm:2,x:rand(AL+40,AR-40),y:top+rand(50,90),bvx:Math.random()<.5?24:-24,bvy:rand(-15,15),low:0});puff(b.x,b.y-6);sfx('bub')}return}
  if(b.mode===2){const L=down(b.set,'l'),R=down(b.set,'r'),U=down(b.set,'j'),D=down(b.set,'d');
    b.bvx=clamp(b.bvx+(R-L)*100*dt,-42,42);b.bvy=clamp(b.bvy+(D-U)*100*dt,-42,42);b.x+=b.bvx*dt;b.y+=b.bvy*dt;b.an+=dt;
    if(b.x<AL+12){b.x=AL+12;b.bvx=Math.abs(b.bvx)}if(b.x>AR-12){b.x=AR-12;b.bvx=-Math.abs(b.bvx)}
    if(b.y<top+20){b.y=top+20;b.bvy=Math.abs(b.bvy)}if(b.y>bot-34){b.y=bot-34;b.bvy=-Math.abs(b.bvy)}
    if(B.some(o=>touchesBubble(o,b)))freeB(b);return}
  b.inv=Math.max(0,b.inv-dt);
  const on=b.on?twPlat(b.plat):null,P=twPhys(twSecOf(b.y));
  if(on?.kind==='ice')Object.assign(P,{acc:430,air:Math.min(P.air,1000)});
  TWP=P;const D=moveB(b,dt);TWP=null;
  if(D&&on&&!twGround(on)){b.drop=.2;b.on=0}b.drop-=dt;
  b.vy=Math.min(b.vy+P.g*dt,P.fall);if(b.vy>=0)b.spring=false;
  const py=b.y;b.x=clamp(b.x+b.vx*dt,AL+5,AR-5);b.y+=b.vy*dt;b.on=0;
  if(b.vy>=0)for(const p of TW.s.platforms){if(p.broken||(b.drop>0&&!twGround(p)))continue;
    if(b.x+4>p.x&&b.x-4<p.x+p.w&&py<=p.y+.01&&b.y>=p.y){b.y=p.y;b.vy=0;b.on=1;b.plat=p.id;
      if(p.kind==='spring'){b.vy=P.jv*1.75;b.on=0;b.spring=true;b.co=0;TW.boing.set(p.id,G.gt);sfx('spring')}
      else if(p.kind==='fragile'&&!(p.timer>0)){PCTower.touchPlatform(TW.s,p.id);sfx('crack');if(G.net&&NET.role==='g'){NET.tp=[...(NET.tp||[]),p.id].slice(-8)}}
      break}}
  if(!b.on&&b.vy!==0)b.plat=b.co>0?b.plat:0;
  animateB(b,dt);
  // Below the bottom of the screen: 3 s to come back up, then the bunny falls.
  if(b.y-8>bot){b.low=(b.low||0)+dt;if(b.low>=3){b.low=0;die(b);return}}else b.low=0;
  if(b.inv<=0&&b.y-3>PCTower.threatY(TW.s)){die(b);return}
  if(b.inv<=0)for(const h of TW.s.hazards)if(twHit(b,h)){die(b);return}
  const guest=G.net&&NET.role==='g';
  for(const c of TW.s.carrots){if(twClaimed(c.id)||Math.hypot(b.x-c.x,b.y-6-c.y)>=10)continue;
    burst(c.x,c.y,'#f28c28',8);sfx('car');
    if(guest){NET.tc=[...(NET.tc||[]),c.id].slice(-8);claimScore(1);pops.push({x:c.x,y:c.y-6,s:'+1',t:.9})}
    else{PCTower.takeCarrot(TW.s,c.id);award(b.i,1,c.x,c.y-6)}
    break}
  // a floor counts once the bunny stands on it, not at the top of a jump
  if(b.on){const f=PCTower.floorAt(b.y);if(f>G.fl[b.i])G.fl[b.i]=f}}
// Camera, tower generation, threat, platform riders and the section banner. Runs on every computer.
function twTick(dt,now){const s=TW.s;
  let cam=TW.cam-Math.max(0,num(PCTower.cameraSpeed(s)))*dt;
  for(const b of B)if(b.act&&!b.gone&&b.mode===0)cam=Math.min(cam,b.y-74);
  if(TW.hostCam!=null)cam=Math.min(cam,TW.hostCam);
  TW.cam=cam;
  const was=new Map(s.platforms.map(p=>[p.id,p.x]));
  PCTower.step(s,dt,TW.cam);PCTower.updateThreat(s,dt,TW.cam);
  for(const b of B)if(b.act&&b.loc&&b.mode===0&&b.on){const p=twPlat(b.plat);if(p&&was.has(p.id))b.x=clamp(b.x+p.x-was.get(p.id),AL+5,AR-5)}
  for(const p of s.platforms)if(p.broken&&!TW.crumb.has(p.id)){TW.crumb.add(p.id);for(let i=0;i<p.w;i+=5)parts.push({x:p.x+i,y:p.y+2,vx:rand(-30,30),vy:rand(-40,10),l:rand(.4,.8),c:'#9a6a3f'})}
  if(auth())for(const b of B)if(b.act&&!b.loc&&b.mode===0&&b.st!==2)G.fl[b.i]=Math.max(G.fl[b.i],PCTower.floorAt(b.y));
  for(const h of s.hazards)if(!TW.seen.has(h.id)){TW.seen.add(h.id);if(h.warn>0&&h.y<TW.cam+H)sfx('warn')}
  const sec=twSecOf(TW.cam+H*.6).world;
  if(sec!==TW.sec){TW.prev=TW.sec;TW.sec=sec;TW.fade=1;TW.banner={text:'¡'+twWorld(sec).name+'!',t:2.4};sfx('gold')}
  TW.fade=Math.max(0,TW.fade-dt/1.4);if(TW.banner&&(TW.banner.t-=dt)<=0)TW.banner=null;
  // Barón Topo's drill follows the lowest bunny and throws dirt
  const ty=PCTower.threatY(s),low=B.filter(b=>b.act&&!b.gone&&b.mode===0).sort((a,b)=>b.y-a.y)[0];
  TW.drillX+=((low?low.x:160)-TW.drillX)*Math.min(1,dt*1.2);
  if(ty<TW.cam+H+30&&!reducedMotion.matches&&(TW.dirt+=dt)>.05){TW.dirt=0;parts.push({x:TW.drillX+rand(-8,8),y:ty-26,vx:rand(-90,90),vy:rand(-160,-60),l:rand(.4,.8),c:Math.random()<.5?'#8a5a3a':'#c49a6c'})}
  if(G.net&&NET.role==='h'){const sig=s.platforms.map(p=>p.id+(p.broken?'b':p.timer>0?'t':'')).join()+'|'+s.carrots.map(c=>c.id).join()+'|'+s.hazards.map(h=>h.id).join();
    if(sig!==TW.sig){TW.sig=sig;TW.v++;TW.sendUntil=now+.4}}}
function twPack(){const now=performance.now()/1000,o={sd:TW.seed,v:TW.v,cam:r1(TW.cam),fl:G.fl,gt:r2(G.gt)};
  // The tower travels whole, but only after a change (and a few times a second so moving parts stay in step).
  if(now<TW.sendUntil||now-TW.lastFull>.25){TW.lastFull=now;try{o.d=PCTower.serialize(TW.s)}catch{}}
  return o}
function twApply(t,ph,newRound){if(!t||typeof t!=='object'||!WD.vertical||ph==='lobby')return;const sd=num(t.sd)>>>0;
  if(!TW||TW.seed!==sd||newRound)twStart(sd);
  TW.hostCam=clamp(num(t.cam),-1e7,GY);
  if(Array.isArray(t.fl))for(const i of B.keys())G.fl[i]=Math.max(G.fl[i],clamp(Math.floor(num(t.fl[i])),0,1e6));
  if(typeof t.d==='string'&&t.d.length<7000){try{const s=PCTower.deserialize(t.d);if(s&&Array.isArray(s.platforms)){
      const lag=clamp(G.gt-num(t.gt),0,.25);if(lag>0){PCTower.step(s,lag,TW.cam);PCTower.updateThreat(s,lag,TW.cam)}TW.s=s;
    for(const id of NET.tc||[])if(!s.carrots.some(c=>c.id===id))NET.tc=NET.tc.filter(x=>x!==id)}}catch{}}}
// host side: carrots claimed and fragile platforms stepped on by the guest
function twGuestInput(pr,i){
  for(const id of(Array.isArray(pr.tc)?pr.tc:[]).slice(-8)){if(TW.took.has(id))continue;TW.took.add(id);const c=TW.s.carrots.find(c=>c.id===id);
    if(c){PCTower.takeCarrot(TW.s,id);award(i,1,c.x,c.y-6);burst(c.x,c.y,'#f28c28',8)}}
  for(const id of(Array.isArray(pr.tp)?pr.tp:[]).slice(-8)){const p=TW.s.platforms.find(p=>p.id===id);if(p&&!(p.timer>0)&&!p.broken)PCTower.touchPlatform(TW.s,id)}}

/* drawing */
const rot90=img=>{const o=mk(img.height,img.width),g=o.getContext('2d');g.translate(img.height,0);g.rotate(Math.PI/2);g.drawImage(img,0,0);return o};
const ARROW_L=rot90(ARROW),ARROW_R=flip(ARROW_L);
// Barón Topo at the drill (same character as in the story mode)
const TOPO=pixmap(['...y..y..y....','...yyyyyyy....','....ggggg.....','..bbbbbbbbbb..','..bwwbbwwbb..','.bbwkwbwkwbb.','.bbbppnnppbbb.','..bbbbbbbbbb..',
  '..rrrrrrrrrr..','.rrrrrryrrrrr.'],{y:'#f6c451',g:'#b48036',b:'#714e69',w:'#cfe8ff',k:'#241a2c',p:'#dfa28c',n:'#56344c',r:'#8a3558'});
const twDecorCache={};
// A tileable parallax layer per section (drawn behind the platforms, moves slower than the camera).
function twDecor(id){if(twDecorCache[id])return twDecorCache[id];const c=mk(W,240),g=c.getContext('2d');let seed=id.length*977+7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const R=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  if(id==='bosque'){for(let i=0;i<7;i++){const x=Math.floor(r()*W),y=Math.floor(r()*240);R('#ffffff99',x,y,26,5);R('#ffffff99',x+5,y-3,14,3)}
    for(let i=0;i<9;i++){const x=AL+Math.floor(r()*(AR-AL)),y=Math.floor(r()*240);R('#2f944566',x,y,2,22);disc(g,x+1,y+24,4,'#2f944566')}}
  else if(id==='fabrica'){for(const x of[60,150,250]){R('#2a223866',x,0,8,240);for(let y=10;y<240;y+=40)R('#5a627888',x-2,y,12,4)}
    for(let i=0;i<5;i++){const y=Math.floor(r()*240);R('#2a223855',AL,y,AR-AL,5)}}
  else if(id==='nieve'){for(let i=0;i<60;i++)R(i%5?'#ffffffaa':'#e3f2ffaa',Math.floor(r()*W),Math.floor(r()*240),i%7?1:2,i%7?1:2);
    for(let i=0;i<6;i++){const x=AL+Math.floor(r()*(AR-AL-30)),y=Math.floor(r()*240);R('#ffffff66',x,y,30,3);for(let k=0;k<30;k+=6)R('#bfe8ff77',x+k+2,y+3,2,4+k%5)}}
  else{for(let i=0;i<70;i++)R(i%9?'#ffffffcc':'#ffd9a0',Math.floor(r()*W),Math.floor(r()*240),i%11?1:2,i%11?1:2);
    disc(g,240,60,10,'#7f7d9955');disc(g,80,170,6,'#a3a1bd55')}
  return twDecorCache[id]=c}
function twWalls(id,alpha){const fg=sceneOf(twWorld(id)).fg,e=enlargeSprite(fg),cam=TW.cam,s=renderScale===arcadeScale?2:1,src=s===2?e:fg;
  cx.globalAlpha=alpha;for(let y=Math.floor(cam/96)*96;y<cam+H;y+=96){const dy=snapPixel(y-cam);
    cx.drawImage(src,0,20*s,AL*s,96*s,0,dy,AL,96);cx.drawImage(src,AR*s,20*s,(W-AR)*s,96*s,AR,dy,W-AR,96)}cx.globalAlpha=1}
function twBack(id,alpha){cx.globalAlpha=alpha;drawSprite(sceneOf(twWorld(id)).bk,0,0);
  const d=twDecor(id),off=((-TW.cam*.4)%240+240)%240;cx.drawImage(d,0,snapPixel(off)-240);cx.drawImage(d,0,snapPixel(off));cx.globalAlpha=1}
const TW_STYLE={bosque:['#0f4a24','#38b24c','#9cf07c','#24903c'],fabrica:[OUT,'#8f98ad','#d3d9e6','#5b6377'],nieve:['#2f5f8f','#dfeaf7','#ffffff','#7cc0ec'],luna:[OUT,'#7f7d99','#cfcde2','#5e5c78']};
function twDrawPlat(p){if(p.broken)return;const sec=twSecOf(p.y).world;let[o,base,hi,dk]=TW_STYLE[sec]||TW_STYLE.bosque;
  if(p.kind==='ice')[o,base,hi,dk]=['#2f5f8f','#a8dcfb','#e6f7ff','#4f8fc4'];if(p.kind==='fragile')[o,base,hi,dk]=['#4a2a14','#c48a52','#e8b77c','#8a5530'];
  const shake=p.kind==='fragile'&&p.timer>0?(blink(G.gt,20)?1:-1):0,x=snapPixel(p.x)+shake,y=snapPixel(p.y),w=Math.round(p.w);
  if(twGround(p)){box(o,AL,y-1,AR-AL,H);box(base,AL,y,AR-AL,6);box(hi,AL,y,AR-AL,1);box(dk,AL,y+6,AR-AL,H);return}
  box(o,x-1,y-1,w+2,7);box(base,x,y,w,5);box(hi,x+1,y,w-2,1);box(dk,x,y+4,w,1);
  if(p.kind==='fragile')for(let i=5;i<w-3;i+=9){box('#4a2a14',x+i,y+1,1,3);box('#4a2a14',x+i+1,y+3,2,1)}
  if(p.kind==='ice')for(let i=3;i<w-3;i+=8)box('#ffffff',x+i,y+2,3,1);
  if(p.kind==='moving'){box('#ffd23f',x+2,y+2,2,1);box('#ffd23f',x+1,y+2,1,1);box('#ffd23f',x+w-4,y+2,2,1);box('#ffd23f',x+w-2,y+2,1,1)}
  if(p.kind==='spring'){const bg=TW.boing.get(p.id),sq=bg!=null&&G.gt-bg<.2,cxp=x+Math.floor(w/2),h=sq?3:6;
    box(OUT,cxp-6,y-h-2,13,h+2);for(let i=0;i<h;i+=2)box('#c9ced6',cxp-5,y-h+i,11,1);box('#ef3a4a',cxp-5,y-h-1,11,2)}}
function twDrawHz(h){const x=snapPixel(h.x),y=snapPixel(h.y);
  if(h.k==='spikes'){const w=Math.round(twSpikeW(h)),x0=x-(w>>1);if(h.warn>0&&!blink(h.warn,8))return;for(let i=0;i<w;i+=4){box(OUT,x0+i,y-5,4,5);box('#e8eef4',x0+i+1,y-4,2,4);box('#ffffff',x0+i+1,y-4,1,1)}return}
  if(h.k==='rock'){ // shadow on the first platform below while it is warned and falling
    let sy=null;for(const p of TW.s.platforms)if(!p.broken&&p.y>h.y&&h.x>p.x-4&&h.x<p.x+p.w+4&&(sy===null||p.y<sy))sy=p.y;
    if(sy!==null&&sy<TW.cam+H){const k=h.warn>0?clamp(1-h.warn,0,1):1,r=Math.round(3+5*k);cx.globalAlpha=.45;box('#1c1730',x-r,sy-2,2*r+1,2);cx.globalAlpha=1}
    if(h.warn>0){if(blink(h.warn,7)){const ty=Math.round(Math.max(TW.cam,h.y)+2);box(OUT,x-4,ty,9,6);box('#ff4d5e',x-3,ty+1,7,1);box('#ff4d5e',x-2,ty+2,5,1);box('#ff4d5e',x-1,ty+3,3,1)}return}
    blit(MINE.rock,h.x,h.y);return}
  if(h.k==='arrow'){if(h.warn>0){if(blink(h.warn,8)){const left=h.vx>0,ax=left?AL+3:AR-10;box(OUT,ax,y-4,8,9);box('#ff4d5e',left?ax+1:ax+5,y-1,2,3);box('#ff4d5e',left?ax+3:ax+3,y-2,2,5);box('#ff4d5e',left?ax+5:ax+1,y-3,2,7)}return}
    const img=h.vx<0?ARROW_L:ARROW_R;drawSprite(img,x-(img.width>>1),y-(img.height>>1))}}
function twDrawTopo(){const ty=PCTower.threatY(TW.s),bottom=TW.cam+H+4;if(ty>bottom+40)return;const t=reducedMotion.matches?0:G.gt,top=Math.round(ty),dx=Math.round(TW.drillX);
  // drill bit: a cone of bands that slide up to look like it is turning
  for(let i=0;i<28;i++){const w=Math.max(1,Math.round(22*(1-i/28))),y=top-2-i;box(OUT,dx-(w>>1)-1,y,w+2,1);box(((i+Math.floor(t*24))%6)<3?'#d3d9e6':'#7b8496',dx-(w>>1),y,w,1)}
  box(OUT,dx-13,top-3,27,6);box('#ffd23f',dx-12,top-2,25,4);for(let i=0;i<25;i+=6)box('#222',dx-12+i,top-2,3,4);
  drawSprite(TOPO,dx+14,top-12);
  // the dirt wall
  for(let x=0;x<W;x++){const edge=top+Math.round(Math.sin(x/6+t*2)*2+Math.sin(x/17)*2);box('#3a2418',x,edge-1,1,bottom-edge+1);box('#8a5a3a',x,edge,1,3);
    for(let y=edge+5+((x*7)%9);y<bottom;y+=11)if((x*13+y*7)%5===0)box((x+y)%3?'#5a3a28':'#c49a6c',x,y,2,2)}}
function twOverlay(){ // screen space
  for(const b of B)if(b.act&&!b.gone&&b.mode===0&&b.low>0){const x=Math.round(clamp(b.x,AL+8,AR-8)),left=Math.max(1,Math.ceil(3-b.low));
    if(blink(b.low,6)){box(OUT,x-6,H-16,13,9);box(COL[b.i].a,x-5,H-15,11,1);box(COL[b.i].a,x-4,H-14,9,1);box(COL[b.i].a,x-3,H-13,7,1);box(COL[b.i].a,x-2,H-12,5,1);box(COL[b.i].a,x-1,H-11,3,1)}
    txt(String(left),x,H-26,'#ffffff')}
  const ty=PCTower.threatY(TW.s)-TW.cam;if(ty<H+30){cx.globalAlpha=clamp((H+30-ty)/120,0,.35);box('#ff4d5e',0,H-6,W,6);box('#ff4d5e',0,H-3,W,3);cx.globalAlpha=1}
  if(TW.banner){const k=TW.banner.t,a=clamp(Math.min(k,2.4-k)*3,0,1);cx.globalAlpha=a;cx.font='700 16px Silkscreen, monospace';cx.textAlign='center';cx.textBaseline='middle';
    cx.lineJoin='round';cx.lineWidth=4;cx.strokeStyle=OUT;cx.strokeText(TW.banner.text,W/2,58);cx.fillStyle='#ffd23f';cx.fillText(TW.banner.text,W/2,58);cx.globalAlpha=1;cx.textAlign='start';cx.textBaseline='alphabetic'}}
function twDraw(){const cam=snapPixel(TW.cam);
  twBack(TW.sec,1);if(TW.fade>0&&TW.prev)twBack(TW.prev,TW.fade);
  cx.save();cx.translate(0,-cam);
  // floor plaques every 5 floors against the right wall (the left side is under the screen HUD)
  let f=PCTower.floorAt(cam+H+2);for(let y=Math.ceil(cam+H);y>cam-4;y--){const g=PCTower.floorAt(y);if(g!==f){f=g;if(g%5===0&&g>0){const w=String(g).length*4+7;box(OUT,AR-2-w,y-5,w,11);box('#4a2c1a',AR-1-w,y-4,w-2,9);txt(String(g),AR-2-w/2,y-2,'#ffd23f')}}}
  for(const p of TW.s.platforms)if(p.y>cam-10&&p.y<cam+H+10)twDrawPlat(p);
  for(const h of TW.s.hazards)if(h.k==='spikes')twDrawHz(h);
  const bob=snapPixel(Math.sin(G.gt*5));for(const c of TW.s.carrots)if(c.y>cam-10&&c.y<cam+H+10&&!twClaimed(c.id))drawSprite(prize(),snapPixel(c.x)-7,snapPixel(c.y)-8+bob);
  if(G.net)drawOnlinePlayers();else for(const b of B)drawB(b);
  for(const h of TW.s.hazards)if(h.k!=='spikes')twDrawHz(h);
  twDrawTopo();drawEffects();cx.restore();
  twWalls(TW.sec,1);if(TW.fade>0&&TW.prev)twWalls(TW.prev,TW.fade);
  twOverlay()}
function tick(dt,now,visualDt){
  if(G.ph==='play'){
    const pg=G.gt;if(auth())G.gt+=dt;else stepGuestClock(dt,now);
    for(const h of G.hz)if(h.k!==0&&h.k!==9&&h.k!==WD.faller&&pg<h.t0+1&&G.gt>=h.t0&&Math.floor((G.gt-h.t0)*3)!==Math.floor((pg-h.t0)*3))sfx('warn');
    if(WD.mini){trialStep(dt,now,visualDt);return}
    if(WD.island){
      islandEvents=PCIslands.prep(WD,G.gt);
      if(WD.id==='neon'&&musOn&&Math.floor(pg*2)!==Math.floor(G.gt*2)){
        const note=Math.floor(G.gt*2)%8===0?660:330;tone('triangle',note,note*.5,.07,.045)
      }
    }
    if(towerOn())twTick(dt,now);
    for(const b of B){if(!present(b))continue;if(b.loc)stepB(b,dt);else stepRemoteB(b,dt,now)}
    // Each rescue has its own recipient, even when two bubbles overlap.
    if(G.net)for(const o of B){
      if(!present(o)||o.mode!==2||!touchesBubble(B[NET.me],o))continue;
      NET.sv[o.i]++;o.mode=o.rm=0;o.saveT=now;burst(o.x,o.y-6,'#bff3ff',16);sfx('rev')
    }
    if(WD.harvest){
      if(auth()){
        if(G.car&&(G.car.y+=dt*76)>GY)spawnCarrot();
        if(G.gt>=30)gameOver();
      }
      return
    }
    if(auth()){const n=level();
      if(rule()==='rain'&&G.gt>=G.rainAt){addHz(9);G.rainAt=G.gt+.65}
      if(!towerOn()){{const SC=WD.sched;while(G.lv<SC.length&&n>=SC[G.lv][0]){addHz(SC[G.lv][1]);G.lv++}
      if(G.lv>=SC.length&&n>=SC[SC.length-1][0]+12*(G.lv-SC.length+1)){addHz(WD.after[G.lv%2]);G.lv++}
      if(G.gt>=G.nt){if(G.hz.filter(h=>h.k===WD.faller).length<(WD.fallCap?WD.fallCap(n):Math.min(4,2+Math.floor(n/30))))addHz(WD.faller);G.nt=G.gt+Math.max(.9,2.2*Math.pow(.98,n))*rand(.85,1.15)*(WD.fallRate||1)}
      let count=0;for(const h of G.hz)if(currentHz(h)!==null)G.hz[count++]=h;G.hz.length=count}
      if(G.gd&&G.gt>G.gd.u){G.gd=null;G.ng=G.gt+rand(12,20)}
      if(!G.gd&&G.gt>G.ng){const s=spot(40);G.gd={id:G.id++,x:s.x,y:s.y,u:G.gt+4.5}}}
      if(!B.some(b=>present(b)&&b.mode===0)){if(!G.endAt)G.endAt=G.gt+1.3;else if(G.gt>=G.endAt)gameOver()}else G.endAt=0}}
  stepEffects(dt)}

/* ---------- drawing ---------- */
const blink=(t,f=10)=>Math.floor(t*f)%2===0;
function warnTri(x,y,age){if(!blink(age,7))return;x=Math.round(clamp(x,AL+8,AR-8));y=Math.round(clamp(y,12,GY-4));
  cx.fillStyle=OUT;for(let r=0;r<13;r++)cx.fillRect(x-Math.floor(r/2)-1,y-11+r,Math.floor(r/2)*2+3,1);
  cx.fillStyle='#ffd23f';for(let r=1;r<12;r++)cx.fillRect(x-Math.floor(r/2),y-11+r,Math.floor(r/2)*2+1,1);cx.fillStyle='#fff7c2';cx.fillRect(x,y-9,1,2);
  cx.fillStyle=OUT;cx.fillRect(x,y-7,1,4);cx.fillRect(x,y-2,1,1)}
// Keep arcade coordinates at 320×180 while painting to a larger canvas.
const arcadeScale=2, enlargedSprites=new WeakMap();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let renderScale=1;
function setRenderScale(scale){
  if(renderScale===scale)return;
  renderScale=scale;
  cv.width=W*scale;cv.height=H*scale;
  cx.setTransform(scale,0,0,scale,0,0);
}

function enlargeSprite(img){
  const cached=enlargedSprites.get(img);
  if(cached)return cached;
  const {width:w,height:h}=img;
  const base=img.getContext('2d').getImageData(0,0,w,h);
  const input=new Uint32Array(base.data.buffer);
  const enlarged=mk(w*arcadeScale,h*arcadeScale);
  const g=enlarged.getContext('2d');
  const data=g.createImageData(enlarged.width,enlarged.height);
  const output=new Uint32Array(data.data.buffer);
  const stride=enlarged.width;

  // Scale2x refines diagonal corners using only colours already in the sprite.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const above=Math.max(0,y-1)*w,here=y*w,below=Math.min(h-1,y+1)*w;
    const center=input[here+x],north=input[above+x],south=input[below+x];
    const west=input[here+Math.max(0,x-1)],east=input[here+Math.min(w-1,x+1)];
    const out=y*arcadeScale*stride+x*arcadeScale;
    const corner=north!==south&&west!==east;
    output[out]=corner&&west===north?west:center;
    output[out+1]=corner&&north===east?east:center;
    output[out+stride]=corner&&west===south?west:center;
    output[out+stride+1]=corner&&south===east?east:center;
  }
  g.putImageData(data,0,0);
  enlargedSprites.set(img,enlarged);
  return enlarged;
}

const classicFrame=i=>enlargeSprite(BS[0].r[i]);
const umbra=PCUmbra(classicFrame);

function drawSprite(img,x,y){
  if(renderScale===arcadeScale)cx.drawImage(enlargeSprite(img),x,y,img.width,img.height);
  else cx.drawImage(img,x,y);
}

function blit(img,x,y){drawSprite(img,snapPixel(x-img.width/2),snapPixel(y-img.height/2))}
function drawSaw(s){cx.save();cx.translate(snapPixel(s.x),snapPixel(s.y));cx.rotate(s.rot);drawSprite(SAW,-15,-15);cx.restore()}
function drawHz(h,layer){const s=currentHz(h);if(!s)return;
  if(h.k>=20){PCIslands.drawHz(cx,h,s,G.gt,layer,warnTri);return}
  if(h.k===9){
    if(layer!==1)return;
    if(s.boom==null)drawMeteorGuide(h,s);
    if(!s.w)drawMeteor(h,s);
    return;
  }
  if(s.w){if(layer!==2)return;if(h.k===0){if(blink(s.age,9)){const x=Math.round(h.a);cx.fillStyle=OUT;cx.fillRect(x-4,2,9,7);cx.fillStyle='#ff4d5e';cx.fillRect(x-2,4,5,1);cx.fillRect(x-1,5,3,1);cx.fillRect(x,6,1,1);cx.fillStyle='#ffffff';cx.fillRect(x-3,3,7,1)}return}
    const[x,y]=hzWarnAt(h);if(h.k===3){cx.fillStyle='#ffd23f66';for(let a=0;a<6.28;a+=.1)cx.fillRect(Math.round(x+MR*Math.cos(a)),Math.round(y+MR*Math.sin(a)),1,1)}warnTri(x,h.k===1?(y>=GY?y-8:y):y,s.age);return}
  if(h.k===0){
    // Show arrows over the leaves, then let platforms and ground cover them as before.
    const aboveCanopyLayer=WD.id==='bosque'&&s.y<forestTopPlatform;
    if(layer!==(aboveCanopyLayer?1:0))return;
    const img=WD.id==='fabrica'?BOLT:WD.id==='nieve'?ICICLE:ARROW;
    drawSprite(img,Math.round(s.x)-(img.width>>1),Math.round(s.y)-15);
    return
  }
  if(h.k===5){if(layer===0)drawPress(h,s);else if(layer===2&&s.wr)pressWarn(h,s);return}
  if(h.k===8){if(layer===2)drawWind(h,s);return}
  if(h.k===1){if(layer===0)drawSaw(s);return}
  if(layer!==1)return;
  if(h.k===2){blit(MINE[WD.mine]||ballSpr(5,4),s.x,s.y);return}
  if(h.k===6){cx.save();cx.translate(snapPixel(s.x),snapPixel(s.y));cx.rotate(s.rot);drawSprite(GEAR,-11,-11);cx.restore();return}
  if(h.k===7){blit(orb(Math.round(s.radius),PAL.snow),s.x,s.y);return}
  if(h.k===10){drawLaser(h,s);return}
  if(h.k===11){drawSteamVent(h,s);return}
  if(h.k===12){drawElectricBelt(h,s);return}
  if(h.k===13){drawGripper(h,s);return}
  if(h.k===14){drawFissure(s);return}
  if(h.k===15){drawFrostWave(s);return}
  if(h.k===16){drawAvalanche(h,s);return}
  if(h.k===17){drawGravityWell(s);return}
  if(h.k===18){drawOrbitalGate(h,s);return}
  if(h.k===19){drawPhaseProbe(s);return}
  if(h.k===3){for(let i=1;i<6;i++)blit(LINK,s.ax+(s.x-s.ax)*i/6.6,s.ay+(s.y-s.ay)*i/6.6);blit(ANCH,s.ax,s.ay);blit(WD.id==='nieve'?ICE_MACE:ballSpr(12,0),s.x,s.y);return}
  if(h.k===4){for(const[x,y]of s.c)blit(ballSpr(4,0),x,y);const f=s.flash&&blink(G.gt,16),L=h.a<0;drawSprite(L?(f?CANNON_F:CANNON):(f?CANNON_FL:CANNON_L),L?AL-6:AR-10,Math.round(h.b)-6)}}
// new worlds: press, blizzard, meteor and laser drawings, plus the moving scenery (belts, snowfall)
const box=(c,x,y,w,h)=>{cx.fillStyle=c;cx.fillRect(x,y,w,h)};
function drawPress(h,s){const x=Math.round(h.a),hy=Math.round(s.hy);box(OUT,x-4,0,8,hy-6);box('#9aa3b5',x-3,0,6,hy-6);box('#d3d9e6',x-2,0,1,hy-6);
  box(OUT,x-12,hy-8,24,9);box('#5b6377',x-11,hy-7,22,7);box('#8f98ad',x-11,hy-7,22,1);for(let i=0;i<22;i+=4){box('#ffd23f',x-11+i,hy-3,2,3);box('#222',x-9+i,hy-3,2,3)}}
function pressWarn(h,s){if(!blink(G.gt,8))return;const x=Math.round(h.a);for(let y=Math.round(s.hy)+3;y<h.b-2;y+=5)box('#ff4d5e',x,y,1,3);box(OUT,x-11,h.b-3,23,3);box('#ff4d5e',x-10,h.b-2,21,1)}
function drawWind(h,s){const dir=h.a,vt=reducedMotion.matches?0:performance.now()/1000;
  if(s.ww&&blink(G.gt,6))for(const y of[46,92,132])for(let k=0;k<2;k++){const x=(dir>0?AL+6:AR-6)+dir*k*7; // ">>" or "<<" on the windward side
    for(let r=0;r<4;r++){const ox=x+dir*r;box(OUT,ox-1,y-4+r,3,2);box(OUT,ox-1,y+3-r,3,2)}for(let r=0;r<4;r++){const ox=x+dir*r;box('#ffffff',ox,y-3+r,1,1);box('#ffffff',ox,y+3-r,1,1)}}
  if(!s.wind)return;cx.globalAlpha=Math.min(.7,Math.abs(s.wind)/62*.7);
  for(let i=0;i<18;i++){const L=8+(i%3)*5,x=(((i*67+vt*280*dir)%360)+360)%360-20,y=20+(i*41)%126;box('#ffffff',Math.round(x),y,L,1)}cx.globalAlpha=1}
function drawMeteorGuide(h,s){
  const x=Math.round(h.b), y=METEOR_IMPACT;
  cx.save();
  cx.beginPath();cx.moveTo(s.w?h.a:s.x,s.w?METEOR_TOP:s.y);cx.lineTo(h.b,y);
  cx.setLineDash([8,5]);
  cx.lineWidth=5;cx.strokeStyle=OUT;cx.stroke();
  cx.lineWidth=2.5;cx.strokeStyle='#ffbf5b';cx.stroke();
  cx.restore();
  box(OUT,x-11,y-1,23,4);box(OUT,x-2,y-8,5,9);
  box('#ff8c40',x-10,y,21,2);box('#ffbf5b',x-1,y-7,3,7);
  box('#fff3c9',x-3,y,7,1);
}
function drawMeteor(h,s){if(s.boom!=null){const r=Math.round(4+s.boom*30);cx.globalAlpha=Math.max(0,1-s.boom/.4);disc(cx,s.x,s.y,r,'#ffb347');disc(cx,s.x,s.y,Math.max(1,r-4),'#fff3a6');cx.globalAlpha=1;return}
  const rise=METEOR_IMPACT-METEOR_TOP,L=Math.hypot(h.b-h.a,rise),dx=(h.b-h.a)/L,dy=rise/L;
  for(let i=5;i>0;i--){const c=i<2?'#fff3a6':i<4?'#ffb347':'#e8665f',r=Math.max(1,5-i);disc(cx,s.x-dx*i*4,s.y-dy*i*4,r,c)}blit(METEOR,s.x,s.y)}
function drawLaser(h,s){
  const vertical=h.b===1, lane=Math.round(h.a), start=vertical?0:AL, end=vertical?GY:AR;
  const stripe=(color,along,across,length,width)=>{
    if(vertical)box(color,across,along,width,length);
    else box(color,along,across,length,width);
  };
  if(s.fire){
    cx.globalAlpha=.35;stripe('#ff4d5e',start,lane-4,end-start,8);cx.globalAlpha=1;
    stripe('#ff4d5e',start,lane-2,end-start,4);
    stripe('#ffb3bd',start,lane-1,end-start,2);
    stripe('#ffffff',start,lane,end-start,1);
  }else if(s.ch){
    for(let i=start+2;i+4<=end;i+=7)stripe('#ff8191',i,lane-1,4,2);
  }
  for(const [at,lens] of [[vertical?0:AL-9,6],[end,1]]){
    stripe(OUT,at,lane-4,9,9);
    stripe('#5e5c78',at+1,lane-3,7,7);
    stripe(s.fire||s.ch?'#ffb3bd':'#a3364a',at+lens,lane-1,2,3);
  }
}
function drawSteamVent(h,s){
  const x=h.a;
  box(OUT,x-12,GY-4,24,7);box('#798999',x-11,GY-3,22,4);
  for(let i=-9;i<=9;i+=4)box('#343847',x+i,GY-2,2,3);
  if(s.ch){
    box('#ffb655',x-11,GY-5,4,2);box('#ffb655',x+7,GY-5,4,2);
    for(let i=0;i<3;i++)box('#f7efe0',x-5+i*4,GY-11-i*3,2,3);
  }
  if(!s.rects.length)return;
  const top=Math.round(s.rects[0][1]);
  box('#becedb',x-6,top,12,GY-top);
  const drift=reducedMotion.matches?0:Math.floor(G.gt*18);
  for(let y=top;y<GY;y+=3){
    const side=(Math.floor((y+drift)/6)%2)*2-1;
    box('#e0e5e9',x-7+side,y,14,Math.min(3,GY-y));
    box('#fff9ec',x-3+side*2,y,7,Math.min(2,GY-y));
  }
}
function drawElectricBelt(h,s){
  const x=h.a,y=h.b,live=s.rects.length>0;
  box(OUT,x-16,y,32,4);box('#546074',x-15,y,30,3);
  const lamp=live?'#86f3ff':s.ch?'#ffbf57':'#869397';
  for(let i=-14;i<=14;i+=7)box(lamp,x+i,y,2,2);
  if(live){
    box('#426ad2',x-16,y-7,32,7);box('#86f3ff',x-16,y-4,32,2);
    for(let i=-15;i<15;i+=6){box('#daffff',x+i,y-8,3,2);box('#daffff',x+i+2,y-6,2,3)}
  }else if(s.ch){
    for(let i=-15;i<15;i+=6)box('#ffbf57',x+i,y-6,3,1);
  }
}
function drawGripper(h,s){
  const x=Math.round(s.x),y=Math.round(s.y),railY=h.b-39,active=s.rects.length>0;
  box(OUT,h.a-31,railY,62,4);box('#8693a4',h.a-30,railY+1,60,2);
  box(OUT,x-3,railY+3,6,y-railY-4);box('#8693a4',x-2,railY+3,4,y-railY-4);
  box(OUT,x-7,y-5,14,7);box('#f0b547',x-6,y-4,12,5);
  box(OUT,x-7,y+1,5,4);box(OUT,x+2,y+1,5,4);
  box('#c58034',x-6,y+1,3,3);box('#c58034',x+3,y+1,3,3);
  box(active?'#ff685b':'#a2bcc5',x-2,y-3,4,2);
  if(active)box('#f0b547',x-4,y+1,8,2);
  if(s.ch)for(let i=-24;i<=24;i+=6)box('#f0b547',h.a+i,h.b,3,1);
}
function drawFissure(s){
  for(const x of s.cracks){
    box('#274871',x-8,GY-2,16,3);box('#286eab',x-6,GY-4,9,2);box('#78dfff',x-2,GY-3,8,1);
  }
  for(const [x,y,w,hh] of s.rects){
    box('#294e82',x,y+5,w,hh-5);
    for(let i=0;i<w;i+=6){
      const top=y+(i===6?0:3);
      box('#68b8e4',x+i,top,6,GY-top);box('#b0eaff',x+i+1,top+1,3,GY-top-2);
      box('#f1ffff',x+i+2,top+2,1,4);
    }
  }
}
function drawFrostWave(s){
  const x=s.x,y=s.y;
  if(s.ch){
    for(const dx of [-11,8])for(const dy of [-11,8]){
      box('#3768a0',x+dx,y+dy,3,3);box('#e8ffff',x+dx+1,y+dy+1,1,1);
    }
  }
  box('#416d9a',x-5,y-2,11,5);box('#416d9a',x-2,y-5,5,11);
  box('#edffff',x-4,y,9,1);box('#edffff',x,y-4,1,9);
  for(const [rx,ry,w,h] of s.rects){
    box('#4479bc',Math.round(rx),Math.round(ry),Math.round(w),Math.round(h));
    box('#bff7ff',Math.round(rx)+1,Math.round(ry)+1,Math.round(w)-2,Math.round(h)-2);
  }
}
function drawAvalanche(h,s){
  const start=160-h.d*118;
  if(s.ch){
    for(let i=0;i<=9;i++){
      const x=Math.round(start+h.d*138*i/9),y=36+Math.round(110*(i/9)**2);
      box('#4979ad',x-2,y,4,3);box('#e8ffff',x-1,y,2,1);
    }
    box('#4979ad',start-12,30,24,8);box('#f1ffff',start-11,30,22,4);box('#8cc7ec',start-9,35,18,2);
  }
  for(const [rx,ry,w,hh] of s.rects){
    const x=Math.round(rx),y=Math.round(ry);
    box('#557fae',x,y,w,hh);box('#bad9ef',x+1,y+1,w-2,hh-2);box('#fffaff',x+3,y+1,w-6,2);
    for(let i=3;i<w-3;i+=7)box('#e5f3ff',x+i,y+3+(i%2),4,2);
  }
  if(s.dust){
    const x=160+h.d*20;
    for(let i=-16;i<=16;i+=8)box('#e5f3ff',x+i,GY-3-(i%3)**2,5,2);
  }
}
function drawGravityWell(s){
  const {x,y,pull}=s;
  if(s.ch||pull>0){
    const shift=pull>0&&!reducedMotion.matches?Math.floor(G.gt*18)%12:0;
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6, r=WELL_RANGE-(i%3)*3-shift;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      box('#9c81ed',Math.round(x+dx*r)-1,Math.round(y+dy*r)-1,3,3);
      box('#e4caff',Math.round(x+dx*(r-5)),Math.round(y+dy*(r-5)),2,2);
    }
  }
  disc(cx,x,y,WELL_CORE,pull>0?'#e4adff':'#7355ab');
  disc(cx,x,y,WELL_CORE-2,'#241337');
  box(s.ch?'#f4c8ff':'#a086f0',x-2,y-2,5,5);
  box('#26183e',x-1,y-1,3,3);
}
function drawOrbitalGate(h,s){
  const start=h.d>0?AL+2:AR-2, y=s.y;
  if(s.ch){
    for(let py=13;py<GY;py+=6){
      if(py+3>y-24&&py<y+24)continue;
      box('#ffe3a2',start-1,py,3,3);
    }
    box('#86ffdb',start,y-24,16*h.d,2);box('#86ffdb',start,y+24,16*h.d,2);
    for(let i=0;i<5;i++){
      const x=start+(7+i)*h.d;
      box('#86ffdb',x,y-4+i,2,2);
      box('#86ffdb',x,y+4-i,2,2);
    }
  }
  if(!s.rects.length)return;
  cx.save();cx.beginPath();cx.rect(AL,0,AR-AL,GY+2);cx.clip();
  for(const [rx,ry,w,h] of s.rects){
    const x=Math.round(rx);
    box('#28616e',x,ry,w,h);box('#9affdb',x+2,ry,2,h);box('#d8fff1',x+7,ry,1,h);
    for(let py=ry+3;py+3<ry+h;py+=7)box('#82dbbe',x+3,py,4,2);
  }
  const x=Math.round(s.x);
  for(const py of [y-28,y+24]){
    box(OUT,x-7,py,14,4);box('#b0e1e2',x-5,py+1,10,2);
  }
  cx.restore();
}
function drawPhaseProbe(s){
  const {x,y}=s;
  if(s.ch){
    for(const dx of [-16,12])for(const dy of [-16,12]){
      box('#ffd58d',x+dx,y+dy,5,1);box('#ffd58d',x+dx+(dx<0?0:4),y+dy,1,5);
    }
    box('#936fa8',x-5,y-2,10,5);box('#ffe4b2',x-3,y,6,1);
  }else if(s.c.length){
    disc(cx,x,y,15,'#895791');disc(cx,x,y,12,'#dc9fbe');disc(cx,x,y,8,'#ffe8b1');
    box(OUT,x-9,y-3,19,7);box('#f3d9fc',x-5,y-4,11,6);
    box('#a2eeff',x-3,y-3,7,2);box('#ffc372',x-7,y+1,15,2);
  }
}
const sceneOf=w=>w.goal?PCGrove.scene(w):w.island||w.mini?PCIslands.scene(w):w.id==='bosque'?{bk:BK,fg:FG}:PCWorlds.paint(w);
// Prepare the world's scenery and every hazard sprite at high resolution when the world is chosen,
// so nothing is generated (canvas readback + Scale2x) in the middle of a game when a hazard first appears.
const warmed=new WeakSet();
function prewarm(w){
  if(warmed.has(w))return;
  warmed.add(w);
  const sc=sceneOf(w),imgs=[sc.bk,sc.fg,...(w.vertical?WORLDS.filter(o=>!o.vertical&&!o.island&&!o.mini).flatMap(o=>[sceneOf(o).bk,sceneOf(o).fg]):[]),CAR,GOLD,ARROW,BOLT,ICICLE,GEAR,METEOR,MINE.ice,MINE.rock,SAW,ANCH,LINK,CANNON,CANNON_L,CANNON_F,CANNON_FL,ballSpr(5,4),ballSpr(12,0),ballSpr(4,0)];
  if(w.id==='nieve')imgs.push(ICE_MACE);
  for(let r=6;r<=10;r++)imgs.push(orb(r,PAL.snow));
  // Draw each sprite once (almost invisible, the next frame repaints everything) so the browser uploads it to the
  // graphics card now; otherwise the first frame that shows a new hazard stalls while that happens.
  cx.save();cx.globalAlpha=.01;for(const img of imgs){const e=enlargeSprite(img);cx.drawImage(e,0,0,2,2);cx.drawImage(img,0,0,2,2);cx.rotate(.3);cx.drawImage(e,0,0,2,2);cx.rotate(-.3)}cx.restore()}
function drawWorldFx(){const vt=reducedMotion.matches?0:performance.now()/1000;
  if(!WD.island)for(const p of PL)if(p.cv){const d=p.cv>0?1:-1,off=((vt*p.cv)%6+6)%6;for(let x=p.x+5+off;x<p.x+p.w-6;x+=6){const ix=Math.round(x);box('#ffd23f',ix,p.y+1,1,1);box('#ffd23f',ix+d,p.y+2,1,1);box('#ffd23f',ix,p.y+3,1,1)}}
  if(WD.id==='nieve')for(let i=0;i<40;i++){const x=((i*71+vt*(10+i%5*4))%330)-5,y=((i*37+vt*(16+i%4*5))%175);box(i%6?'#ffffff':'#e3f2ff',Math.round(x),Math.round(y),i%7?1:2,i%7?1:2)}}
// Skins of the original four worlds and of the later ones share this interface.
const skinArt=d=>d.island?PCIslandSkins:PCWorldSkins;
const arcadeSprites=new Map(),arcadePreviews=new Map();
function arcadeSprite(id){
  const design=PCArcade.skin(id);
  if(!design)return null;
  if(!arcadeSprites.has(id)){
    const base=bunnySet(design.fur,design.shade,design.accent,design.trim);
    const r=base.r.map((frame,i)=>PCArcade.dress(frame,design,i));
    arcadeSprites.set(id,{r,l:r.map(flip),design});
  }
  return arcadeSprites.get(id);
}
function arcadePreview(id,slot){
  const key=id||-(slot+1);
  if(!arcadePreviews.has(key))arcadePreviews.set(key,(arcadeSprite(id)||BS[slot]).r[0].toDataURL());
  return arcadePreviews.get(key);
}
function drawArcadeTrail(b,design){
  if(!design?.trail||reducedMotion.matches)return;
  const x=b.x,y=b.y-6;
  const duration=design.island ? .42 : design.world ? (design.tail==='comet' ? .72 : .5) : .25;
  const samples=b.trail??=[];
  const last=samples.at(-1);
  if(last&&(G.gt<last.t||Math.hypot(x-last.x,y-last.y)>45))samples.length=0;
  if(!samples.length||G.gt-samples.at(-1).t>=(design.island?.024:.045))samples.push({x,y,t:G.gt,index:(last?.index??0)+1});
  while(samples.length>1&&(samples.length>16||G.gt-samples[0].t>duration))samples.shift();
  for(const point of samples){
    const age=G.gt-point.t;
    if(age<.04||Math.hypot(x-point.x,y-point.y)<5)continue;
    if(design.world){
      skinArt(design).trailPoint(cx,design,point.x,point.y-(design.island?3:0),age/duration,point.index);
      continue
    }
    cx.globalAlpha=(1-age/.26)*.85;
    cx.fillStyle=age<.13?design.accent:design.trim;
    const size=age<.13?3:2;
    const px=Math.round(point.x),py=Math.round(point.y);
    if(design.outfit===1){ // nieve
      cx.fillRect(px-1,py,3,1);cx.fillRect(px,py-1,1,3);
    }else if(design.outfit===3){ // burbujas
      cx.strokeStyle=cx.fillStyle;cx.strokeRect(px+.5,py+.5,size,size);
    }else if(design.outfit===7){ // chispas mágicas
      cx.fillRect(px,py,2,2);cx.fillRect(px-2,py+1,1,1);cx.fillRect(px+3,py-2,1,1);
    }else{
      cx.fillRect(px,py,design.outfit===0?size+2:size,design.outfit===0?1:size);
    }
  }
  cx.globalAlpha=1;
}
const snapPixel=v=>Math.round(v*renderScale)/renderScale;
function exclusiveSkin(b){return b.loc?ranks.wearing(G.net?0:b.i):b.creatorSkin||''}
const rule=()=>G.mod?PCMods.active(G.mod,G.gt):'';
function drawB(b,divine=exclusiveSkin(b),time=G.gt,players=B){
  if(!b.act||b.gone)return;
  const size=players===B?PCMods.size(rule()):1;
  if(players===B&&(b.look||size!==1||b.emote)){
    PCOutfit.draw(cx,b,time,reducedMotion.matches,divine,size,()=>drawBody(b,divine,time,players),snapPixel(b.x),snapPixel(b.y));
  }else drawBody(b,divine,time,players)
}
function drawBody(b,divine,time,players){
  if(!b.act||b.gone)return;
  const costume=divine==='umbra'?umbra:PCEclipse;
  if(divine&&b.mode!==2){
    if(b.inv>0)cx.globalAlpha=reducedMotion.matches ? .78 : .8+.18*Math.cos(time*16);
    costume.draw(cx,b,time,reducedMotion.matches,players);
    cx.globalAlpha=1;
    if(!b.mode&&players===B&&!G.net&&B[1].act)drawPlayerTag(b,b.x,b.y-(divine==='eclipse'?39:26));
    return
  }
  const s=arcadeSprite(b.skin)||BS[b.i],fr=b.st===1?(Math.floor(b.an*12)%2?1:0):b.st,img=(b.f>0?s.r:s.l)[fr];const x=snapPixel(b.x-img.width/2),y=snapPixel(b.y)-img.height+1;
  if(b.mode===1){if(b.y>(towerOn()?TW.cam:0)+200)return;cx.save();cx.translate(x,y+img.height);cx.scale(1,-1);drawSprite(img,0,0);cx.restore();return}
  if(b.mode===2){const bx=snapPixel(b.x),by=snapPixel(b.y-6+Math.sin(b.an*3)*1.5);
    if(divine)costume.draw(cx,{...b,y:by+8},time,true);
    else drawSprite(s.r[0],bx-img.width/2,by+8-img.height);
    cx.globalAlpha=.28;disc(cx,bx,by,13,'#bff3ff');cx.globalAlpha=1;cx.strokeStyle='#e8fbff';cx.lineWidth=1;cx.beginPath();cx.arc(bx+.5,by+.5,13,0,7);cx.stroke();
    cx.fillStyle='#fff';cx.fillRect(bx-8,by-8,3,2);cx.fillRect(bx-9,by-6,1,2);cx.fillRect(bx+7,by+6,2,1);if(!G.net&&B[1].act)drawPlayerTag(b,bx,by-23-(img.height-17));return}
  const design=PCArcade.skin(b.skin);
  drawArcadeTrail(b,design);
  if(design?.world&&!design.tenIslands)skinArt(design).aura(cx,design,snapPixel(b.x),snapPixel(b.y)-9,G.gt,false,reducedMotion.matches,b.f<0);
  if(b.inv>0)cx.globalAlpha=reducedMotion.matches ? .78 : .8+.18*Math.cos(G.gt*16);
  const statue=b.emote==='statue'&&time-b.at<1.6;
  const gilded=b.look?.pure||statue;
  if(design?.tenIslands&&!gilded)PCTenIslands.draw(cx,design,snapPixel(b.x),snapPixel(b.y),G.gt,fr,reducedMotion.matches,b.f<0);
  else if(design?.island&&!gilded)PCIslandSkins.body(cx,design,snapPixel(b.x),snapPixel(b.y),G.gt,fr,reducedMotion.matches,b.f<0);
  else drawSprite(gilded?PCRelics.gild(img):img,x,y);
  cx.globalAlpha=1;
  if(design?.world&&!design.tenIslands)skinArt(design).aura(cx,design,snapPixel(b.x),snapPixel(b.y)-9,G.gt,true,reducedMotion.matches,b.f<0);
  if(!G.net&&B[1].act)drawPlayerTag(b,b.x,y-10)
}
// The labels never change. Rasterize the outlined glyphs and arrow just once per seat.
const playerTags=COL.map(({c,a},i)=>{
  const tag=mk(10,12),g=tag.getContext('2d');
  txt('P'+(i+1),5,1,c,g);
  g.fillStyle=OUT;g.fillRect(2,8,7,3);g.fillRect(4,11,3,1);
  g.fillStyle=a;g.fillRect(3,8,5,1);g.fillRect(4,9,3,1);g.fillRect(5,10,1,1);
  return tag
});
function drawPlayerTag(b,x,y){
  const h=b.mode===2?7:12;
  cx.drawImage(playerTags[b.i],0,0,10,h,snapPixel(x)-5,snapPixel(y)-1,10,h)
}
function drawOnlinePlayers(){
  for(const b of B)if(!b.loc)drawB(b);
  drawB(B[NET.me]);
  // Keep the numbers readable when several players land on the same spot.
  const tags=[];
  for(const b of B){
    if(!present(b)||b.mode===1)continue;
    const skin=exclusiveSkin(b);
    const offset=skin==='eclipse'?13:!skin&&PCArcade.skin(b.skin)?.world?7:0;
    const y=Math.max((towerOn()?snapPixel(TW.cam):0)+1,snapPixel(b.y)-(b.mode===2?29:26)-offset);
    let x=snapPixel(b.x);
    for(const offset of [0,-11,11,-22,22,-33,33]){
      const candidate=snapPixel(b.x)+offset;
      if(candidate<6||candidate>W-6||tags.some(t=>Math.abs(t.x-candidate)<10&&Math.abs(t.y-y)<11))continue;
      x=candidate;break
    }
    tags.push({x,y});drawPlayerTag(b,x,y)
  }
}
function drawEffects(){
  for(const p of puffs){const k=Math.max(0,p.t/.9),r=Math.round(p.r*(1.4-k*.4));disc(cx,p.x,p.y,r+1,'#c9d6e8');disc(cx,p.x-1,p.y-1,r,'#ffffff')}
  for(const p of parts){cx.fillStyle=p.c;cx.fillRect(snapPixel(p.x),snapPixel(p.y),2,2)}
  for(const p of pops)txt(p.s,p.x,p.y,p.s==='+3'?'#ffd23f':'#ffffff');
}
let staticWorld=null;
function draw(){
  const playing=G.ph==='play'||G.ph==='over';
  // The menu overlay is HTML. Leave a stationary background on the canvas.
  const stationary=!playing&&WD.id!=='nieve'&&WD.id!=='fabrica'&&!parts.length&&!pops.length&&!puffs.length&&!shake;
  if(stationary&&staticWorld===WD)return;
  staticWorld=stationary?WD:null;
  setRenderScale(playing?arcadeScale:1);
  cx.imageSmoothingEnabled=false;cx.save();
  if(shake>0)cx.translate(Math.round(rand(-2,2)),Math.round(rand(-2,2)));
  if(playing&&WD.mini){drawTrial();cx.restore();return}
  if(playing&&towerOn()){twDraw();cx.restore();drawScr();return}
  if(playing&&rule()==='flip'){cx.translate(0,H);cx.scale(1,-1)}
  const sc=sceneOf(WD);drawSprite(sc.bk,0,0);
  if(playing)for(const h of G.hz)drawHz(h,0);
  drawSprite(sc.fg,0,0);drawWorldFx();
  if(WD.goal)PCGrove.paint(cx,WD,G.gt);
  if(playing&&WD.island)PCIslands.paint(cx,WD,G.gt,islandEvents,WD.id==='abismo'?B.filter(b=>b.loc&&present(b)):[],reducedMotion.matches,clouds);
  if(playing){const bob=snapPixel(Math.sin(G.gt*5));
    if(G.car&&!(G.net&&NET.role==='g'&&NET.cl[0]===G.car.id)){
      if(WD.harvest)PCShop.star(cx,G.car.x,G.car.y,'#ffcc42',5);
      else drawSprite(prize(),Math.round(G.car.x)-7,Math.round(G.car.y)-8+bob);
    }
    if(G.gd&&!(G.net&&NET.role==='g'&&NET.cl[1]===G.gd.id)&&(G.gd.u-G.gt>1.2||blink(G.gt,8))){drawSprite(GOLD,Math.round(G.gd.x)-7,Math.round(G.gd.y)-8+bob);if(blink(G.gt,3)){cx.fillStyle='#fff';cx.fillRect(Math.round(G.gd.x)+5,Math.round(G.gd.y)-8,1,3);cx.fillRect(Math.round(G.gd.x)+4,Math.round(G.gd.y)-7,3,1)}}
    for(const h of G.hz)drawHz(h,1);
    if(G.net)drawOnlinePlayers();else for(const b of B)drawB(b);
    if(WD.id==='mansion'&&PCIslands.dark(G.gt)===1){
      const alive=B.filter(b=>present(b)&&b.mode!==1),locals=alive.filter(b=>b.loc);
      PCIslands.lights(cx,(locals.length?locals:alive).map(b=>[b.x,b.y-6,78]))
    }
    for(const b of B)if(present(b)&&!b.mode){
      if(b.sink){box('#20132a',b.x-9,b.y-24,18,4);box('#ffb251',b.x-8,b.y-23,16*(1-Math.min(1,b.sink/.65)),2)}
      if(b.boost>0)for(let k=1;k<4;k++)box('#8efa73',b.x-b.f*(6+k*3),b.y-2*k,3,1)
    }
    for(const h of G.hz)drawHz(h,2)
  }
  drawEffects();
  cx.restore();drawScr()}
// A fixed bitmap clock keeps the hundredths off the DOM layout path. Keep a
// textual time for screen readers, updating once a second and at game over.
const scr=$('#scrhud'),digits=mk(44,7);
{
  const g=digits.getContext('2d');
  for(let n=0;n<=10;n++){
    const bits=n===10?'000010000010000':FONT[n];
    for(const shadow of [1,0]){
      g.fillStyle=shadow?OUT:'#fff';
      for(let i=0;i<15;i++)if(bits[i]==='1')g.fillRect(4*n+i%3+shadow,1+Math.floor(i/3)+shadow,1,1)
    }
  }
}
let scrClock=null,scrScore=null,scrFloor=null,scrTw=false,clockCtx=null,lastTime='';
function clearScr(){
  if(!scrClock)return;
  scr.replaceChildren();scrClock=scrScore=scrFloor=clockCtx=null;lastTime=''
}
function drawScr(){
  if(G.ph!=='play'&&G.ph!=='over'){clearScr();return}
  const tw=towerOn();if(scrClock&&scrTw!==tw)clearScr();
  if(!scrClock){scrTw=tw;
    scr.innerHTML=(tw?'<span class="bx fl">Planta <b>0</b></span>':'')+'<span class="bx"><i class="clk"></i><canvas class="digits" width="28" height="7" aria-hidden="true"></canvas><span class="arcade-sr">0</span></span><span class="bx"><i class="crt"></i>0</span>';
    const clock=scr.children[tw?1:0];
    clockCtx=clock.querySelector('canvas').getContext('2d');
    scrFloor=tw?scr.firstChild.lastChild.firstChild:null;scrClock=clock.lastChild.firstChild;scrScore=scr.lastChild.lastChild;
  }
  if(scrFloor){const f=G.kind==='vs'&&multiplayer()?B.filter(b=>b.act).map(b=>G.fl[b.i]).join(' · '):String(twFloor());if(scrFloor.data!==f)scrFloor.data=f}
  const ticks=Math.floor(Math.max(0,G.gt-(G.ph==='over'?1.3:0))*100),seconds=fmtT(ticks/100);
  const time=seconds+':'+String(ticks%100).padStart(2,'0');
  if(time!==lastTime){
    const w=4*time.length;
    if(clockCtx.canvas.width!==w)clockCtx.canvas.width=w;
    for(let i=0;i<time.length;i++)if(lastTime.length!==time.length||time[i]!==lastTime[i]){
      clockCtx.clearRect(4*i,0,4,7);
      clockCtx.drawImage(digits,(time[i]===':'?10:+time[i])*4,0,4,7,4*i,0,4,7)
    }
    lastTime=time;
  }
  const label=G.ph==='over'?time:seconds;
  const score=G.kind==='vs'?B.filter(b=>b.act).map(b=>G.sc[b.i]).join(' · '):String(total());
  if(scrClock.data!==label)scrClock.data=label;
  if(scrScore.data!==score)scrScore.data=score;
}

/* ---------- HUD & overlays ---------- */
let hudCache='',hudState=[];
function drawHud(){
  // Avoid formatting and comparing markup (including inline sprite data) on every frame.
  const two=multiplayer(),state=[WD,G.ph,G.kind,G.net,two,NET?.code,board?.index,board?.round,board?.count,rule()];
  if(!WD.mini){
    if(!G.net)state.push(Math.floor(G.gt));
    for(const b of B)state.push(b.act,b.loc,b.gone,b.nm,b.creator,G.sc[b.i],G.fl[b.i])
  }
  if(hudCache&&state.length===hudState.length&&state.every((v,i)=>v===hudState[i]))return;
  hudState=state;
  const pl=i=>`<span class="pl"><span class="chip" style="background:${COL[i].c}"></span>${playerName(B[i])} <span class="arcade-score">${carrotIcon}<strong class="n">${G.sc[i]}</strong><span class="arcade-sr"> zanahorias en esta partida</span></span></span>`,tm=fmtT(G.gt);
  let h;if(G.ph==='menu'||G.ph==='lobby')h=G.net?`<span class="pl">Sala ${esc(NET.code)}</span>`:'';
  else if(WD.mini&&board){
    h='<span class="mid">'+PCParty.list[board.index].name+(board.count>1?' · '+board.round+'/'+board.count:'')+'</span>'
  }
  else if(G.net){
    h=B.filter(b=>b.act).map(b=>`<span class="pl online-player${b.loc?' mine':''}${b.gone?' left':''}" title="${esc(b.nm)}${b.loc?' (tú)':''}">
      <strong style="color:${COL[b.i].c}">P${b.i+1}${towerOn()?' ↑'+G.fl[b.i]:''}</strong><span class="player-name">${playerName(b)}</span>
      <span class="arcade-score">${carrotIcon}<strong class="n">${G.sc[b.i]}</strong></span></span>`).join('')
  }
  else if(towerOn()){const r=`récord planta ${bestShown()}`;h=pl(0)+`<span class="mid">${WD.name} · planta ${G.kind==='vs'&&two?G.fl[0]+' · '+G.fl[1]:twFloor()} · ${tm} · ${G.kind==='vs'&&two?'versus':r}${G.net?' · sala '+esc(NET.code):''}</span>`+(two?pl(1):'')}
  else if(!two)h=pl(0)+`<span class="mid">${WD.name} · ${tm} · récord ${bestShown()}</span>`;
  else h=pl(0)+`<span class="mid">${WD.name} · ${tm} · ${G.kind==='coop'?'juntos '+total()+' · récord '+bestShown():'versus'}</span>`+pl(1);
  if(G.mod&&G.ph==='play')h+='<span class="mid">'+PCShop.items.get(rule()).name+'</span>';
  if(h!==hudCache){hud.innerHTML=h;hudCache=h}}
let ovState=null;
function show(st,extra){
  if(!st)document.querySelector('.pc-visit')?.close();
  PCOutfit.visible(!st&&G.ph==='play',G.gt);
  $('#exit-trial').hidden=!!st||!WD.mini;
  ovState=st;if(!st){ov.hidden=true;ov.innerHTML='';return}ov.hidden=false;ov.innerHTML=`<div class="card">${screens[st](extra)}</div>`;
  if(st==='shop'||st==='over')refreshRoundOptions();
  if(st==='arcade'||st==='menu')ov.classList.toggle('pc-garden',PCTree.total>=100000);
  if(st==='shop'){
    paintExclusives(performance.now()/1000,true);market.paint(performance.now()/1000,true);PCTree.refresh()
  }
  if(st==='ranks')void ranks.refresh();
  if(['arcade','host','over','ranks'].includes(st))ov.scrollTop=0;
  const f=ov.querySelector('input,button.hot,button');if(f&&st!=='over'&&!matchMedia('(pointer:coarse)').matches)f.focus({preventScroll:true})}
const menuArt={
  bunny:BS[0].r[0].toDataURL(),
  partner:BS[1].l[0].toDataURL(),
  carrot:CAR.toDataURL()
};
const carrotIcon=`<img class="arcade-carrot" src="${menuArt.carrot}" alt="">`;
const carrotCount=amount=>`<span class="arcade-count">${carrotIcon}<strong>${amount.toLocaleString('es-ES')}</strong><span>zanahorias</span></span>`;
const playerLabel=slot=>'Jugador '+(slot+1);
const walletLabel=(name,player,creator=false)=>`<span class="wallet-name"><i class="wallet-player" data-player="${player}" aria-hidden="true"></i>${ranks.labelName(name,creator)}</span>`;
function arcadeRewards(){
  const profiles=PCArcade.read();
  return G.reward.map(({name,creator,earned,slot,player})=>`
    <div class="arcade-wallet">
      ${walletLabel(name,player,creator)}
      ${carrotCount(profiles[slot].balance)}
      <span class="wallet-earned">+${earned.toLocaleString('es-ES')} en esta ronda</span>
    </div>`).join('');
}
const miniScore=(w,value)=>w.id==='cristal'?(num(+value)/10).toFixed(1)+' s':esc(value)+' '+({ola:'m',pintura:'%',rey:'s'}[w.id]||'pts');
const menuRecord=mode=>{const w=pickedWorld(),v=store.get(recKey(mode,w),0);return w.mini?miniScore(w,v):esc(v)+(w.vertical?' plantas':'')};
const thumbs={};
function worldThumb(w){if(!thumbs[w.id]){const c=mk(W,H),g=c.getContext('2d'),sc=sceneOf(w);g.drawImage(sc.bk,0,0);g.drawImage(sc.fg,0,0);
  if(w.island)PCIslands.paint(g,w,3,PCIslands.prep(w,3),[],true);
  if(w.mini)PCParty.cover(w,g);
  thumbs[w.id]=c.toDataURL()}return thumbs[w.id]}
const shelves=['Clásicos','Aventura','Fantasía','Rivales','Desafíos','En equipo','Ingenio','Fiesta'];
const groupOf=w=>w.group??(w.island?1+Math.floor(w.theme/5):0);
const PAUSED_TEXT='Los minijuegos están deshabilitados por el momento.';
const lockIcon='<svg class="lock" viewBox="0 0 14 16" aria-hidden="true"><path fill="#1c1730" d="M3 0h8v1h1v1h1v5h1v9H0V7h1V2h1V1h1z"/><path fill="#cfd8e6" d="M4 1h6v1h1v1h1v4h-2V4H9V3H5v1H4v3H2V3h1V2h1z"/><path fill="#ffc53a" d="M1 8h12v7H1z"/><path fill="#fff0a8" d="M1 8h12v1H1z"/><path fill="#c47a1e" d="M1 14h12v1H1z"/><path fill="#1c1730" d="M6 10h2v1h1v1H8v2H6v-2H5v-1h1z"/></svg>';
const chains='<span class="chains" aria-hidden="true"><i></i><i></i></span>';
let pausedShelf=null; // locked shelf being looked at; the chosen world does not change
const shelfPaused=n=>!WORLDS.some(w=>groupOf(w)===n&&!paused(w));
function worldPicker(sel,pre,label){
 const group=pausedShelf??groupOf(sel),locked=shelfPaused(group),set=WORLDS.filter(w=>unlockedWorld(w)&&groupOf(w)===group);
 const button=(n,name)=>`<button data-a="shelf-${n}" aria-pressed="${group===n}"${shelfPaused(n)?` class="shelf-locked" aria-label="${name.replace('★ ','')} · deshabilitado por el momento"`:''}>${shelfPaused(n)?lockIcon:''}${name}</button>`;
 return `<fieldset class="world-picker"><legend>${label}</legend>
 <div class="shelves">
 <div><strong>${PCTree.total>=500000?16:15} mundos</strong>${shelves.slice(0,3).map((v,i)=>button(i,v)).join('')}</div>
 <div><strong>${PCTree.total>=250000?19:18} juegos</strong>${shelves.slice(3,7).map((v,i)=>button(i+3,v)).join('')}</div>
 ${button(7,'★ Fiesta Conejil')}</div>
 <div class="world-grid" style="--wn:${set.length}">${set.map(w=>paused(w)?`
  <button class="world-card locked" data-a="locked-${w.id}" aria-disabled="true"><span class="lock-art"><img src="${worldThumb(w)}" alt="">${chains}${lockIcon}</span><strong>${w.name}</strong><span>Deshabilitado</span></button>`:`
  <button class="world-card" data-a="${pre}-${w.id}" aria-pressed="${w===sel}"><img src="${worldThumb(w)}" alt=""><strong>${w.name}</strong><span>${w.tag}</span></button>`).join('')}</div>
  ${locked?`<p class="world-desc locked-note" role="status"><b>${PAUSED_TEXT}</b> Volverán más adelante. Mientras tanto, sigue elegido ${sel.name}.</p></fieldset>`:`<p class="world-desc"><b>${sel.name} · ${sel.min||1}–4 jugadores</b> · ${sel.desc}</p>
  ${group===7?'<div class="rounds">'+[5,10,15].map(n=>`<button data-a="rounds-${n}" aria-pressed="${rounds===n}">${n} rondas</button>`).join('')+'</div>':''}
  ${sel.id==='huevo'&&pre==='hworld'?`<div class="rounds"><button data-a="teams" aria-pressed="${eggTeams}">2 contra 2 · requiere 4 ${eggTeams?'✓':''}</button></div>`:''}</fieldset>`}`
}
const menuOption=(action,title,description,icon)=>`
  <button class="menu-option" data-a="${action}">
    <span class="menu-icon" aria-hidden="true">${icon}</span>
    <span class="menu-option-copy"><strong>${title}</strong><span>${description}</span></span>
    <span class="menu-arrow" aria-hidden="true">→</span>
  </button>`;
// Big, picture-first buttons for the arcade screens (before and after a game, and the online rooms).
const tile=(action,title,sub,icon,{hot=false,id='',on=null,cls=''}={})=>`<button class="tile${hot?' hot':''}${cls?' '+cls:''}" data-a="${action}"${id?` id="${id}"`:''}${on===null?'':` aria-pressed="${on}"`}>
  <span class="tile-ico" aria-hidden="true">${icon}</span><strong>${title}</strong>${sub?`<small>${sub}</small>`:''}</button>`;
const keycaps=ks=>`<span class="keys" aria-hidden="true">${ks.map(k=>`<kbd>${k}</kbd>`).join('')}</span>`;
let shopSlot=0,collectionOpen=false,shopBusy=false;
const allWorldSkins=PCArcade.catalogue.filter(d=>d.world);
let worldSkins=allWorldSkins;
let previewIndex=0,lastExclusiveFrame=-1;
function paintExclusives(time,force=false){
  if(!ranks.isCreator(shopSlot)||(!force&&time-lastExclusiveFrame<1/30))return;
  const scene=$('#eclipse-view');
  if(scene){
    umbra.preview($('#umbra-view'),time,reducedMotion.matches);
    PCEclipse.preview(scene,time,reducedMotion.matches);
    lastExclusiveFrame=time;
  }
}
function selectPreview(index){
  previewIndex=(index+worldSkins.length)%worldSkins.length;
  const design=worldSkins[previewIndex],profile=PCArcade.read()[shopSlot];
  const fresh=worldSkins===PCTenIslands.list;
  $('#look-name').textContent=design.name;
  $('#look-detail').textContent=design.description||'';
  $('[data-a="look-new"]').setAttribute('aria-pressed',String(fresh));
  $('[data-a="look-all"]').setAttribute('aria-pressed',String(!fresh));
  $('#look-position').textContent=(previewIndex+1)+' / '+worldSkins.length;
  $('#look-status').textContent=profile.equipped===design.id&&!ranks.wearing(shopSlot)?'En uso':profile.owned.includes(design.id)?'En tu colección':'Por desbloquear';
  for(const button of ov.querySelectorAll('[data-look]')){
    button.hidden=fresh&&!worldSkins.some(d=>d.world===button.dataset.look);
    button.setAttribute('aria-pressed',String(button.dataset.look===design.world));
  }
  paintPreview(performance.now()/1000)
}
function paintPreview(time){
  const scene=$('#look-scene');
  if(!scene)return;
  const d=worldSkins[previewIndex],still=reducedMotion.matches,t=still?0:time;
  const g=scene.getContext('2d'),x=62,y=21;
  // Twice the logical size, like the game, for the half-pixel diagonals.
  g.setTransform(2,0,0,2,0,0);
  g.clearRect(0,0,92,42);
  g.imageSmoothingEnabled=false;
  if(d.tenIslands){
    arcadeSprite(d.id);
    const frame=Math.floor(t*6)%2;
    PCTenIslands.draw(g,d,46,30-frame,t,frame,still,false);
    return
  }
  if(d.island){PCIslandSkins.draw(g,d,x,y+9,t,Math.floor(t*12)%2,48,still);return}
  // A short running loop with the same particles and stars as the game.
  const phase=t*12;
  for(let i=11;i>0;i--){
    const u=(i+phase%1)/12;
    PCWorldSkins.trailPoint(g,d,x-u*57,y+3,u,Math.floor(phase)-i+12)
  }
  g.globalAlpha=1;
  PCWorldSkins.aura(g,d,x,y,t,false,still);
  g.drawImage(arcadeSprite(d.id).r[Math.floor(phase)%2],x-12,y-14);
  PCWorldSkins.aura(g,d,x,y,t,true,still);
}
function gallery(){
  return `<details class="lookbook">
    <summary>Ver las ${allWorldSkins.length} skins de los mundos</summary>
    <div class="look-worlds look-series">
      <button data-a="look-all">Todos los mundos</button>
      <button data-a="look-new">Las diez islas · 50 nuevas</button>
    </div>
    <div class="look-worlds">${WORLDS.filter(w=>allWorldSkins.some(d=>d.world===w.id)).map(w=>`<button data-a="look-${w.id}" data-look="${w.id}">${w.name}</button>`).join('')}</div>
    <div class="look-view">
    <div class="look-stage">
      <button data-a="look-prev" aria-label="Skin anterior">◀</button>
      <canvas id="look-scene" width="184" height="84" aria-hidden="true"></canvas>
      <button data-a="look-next" aria-label="Skin siguiente">▶</button>
    </div>
    <div class="look-caption" aria-live="polite"><strong id="look-name"></strong>
      <span id="look-position"></span><span id="look-status"></span></div>
    <div id="look-detail"></div>
    </div>
  </details>`
}
ov.addEventListener('toggle',event=>{
  if(event.target.matches('.lookbook')&&event.target.open){
    selectPreview(previewIndex);
    event.target.scrollIntoView({block:'center'})
  }
},true);
let shopOpening=false;
const roundShop=()=>G.ph==='over'&&(ovState==='shop'||shopOpening);
const guestRequested=()=>NET?.role==='g'&&(NET.ctPending||NET.mapPending||NET.rq!==NET.rqAt);
const roundPending=()=>!!(NET?.next||NET?.nextAction||guestRequested());
const guestReady=()=>!!(NET?.nextAction&&!NET.otherShopping&&!roundShop()&&G.ph==='over');

function refreshRoundOptions(){
  if(ovState!=='over'&&ovState!=='shop')return;
  const pending=roundPending();
  const status=$('#round-status');
  if(status){
    const changingMap=(NET?.next?.action||NET?.nextAction)==='lobby'||NET?.mapPending;
    const text=NET?.otherShopping
      ? (pending?(changingMap?'El selector de mapas se abrirá cuando todos salgan de la tienda.':
        'La partida empezará cuando todos salgan de la tienda.'):'Hay alguien en la tienda.')
      : pending?(changingMap?'Volviendo a la sala para elegir mapa…':'Preparando la partida en la misma sala…'):'';
    if(status.textContent!==text)status.textContent=text;
    status.hidden=!text;
  }
  const shop=$('[data-a="shop"]');
  if(shop)shop.disabled=shopOpening||!!NET?.next||guestReady();
  const again=$('[data-a="again"]');
  if(again)again.disabled=pending||shopBusy||(G.net&&NET.role==='h'&&!hasGuests());
  const map=$('[data-a="change-world"]');
  if(map)map.disabled=pending||shopOpening;
  const cont=$('[data-a="cont"]');
  if(cont)cont.disabled=pending||!contPlan()||(G.net&&NET.role==='h'&&!hasGuests());
}

function requestRound(action,payer=0){
  if(G.ph!=='over'||((WD.mini||WD.harvest)&&action==='cont')||(action==='cont'&&(payer===0?!contPlan():payer===-1&&BANK<contCost(G.cn)))||(action==='lobby'&&!G.net))return;
  if(!G.net){
    requestRoundLocally(action,payer);
  }else if(NET.role==='h'){
    if(!hasGuests()&&action==='lobby')requestRoundLocally(action,payer);
    else if(hasGuests()&&!NET.next)NET.next={action,payer};
  }else if(!roundPending()){
    if(action==='cont'){NET.cw=contPlan()?.src==='w'?1:0;NET.ct=(NET.ct||0)+1;NET.ctPending=true}
    else if(action==='lobby'){NET.mr=(NET.mr||0)+1;NET.mapPending=true}
    else NET.rq++;
  }
  refreshRoundOptions();
}

function advanceOnlineRound(){
  if(G.ph!=='over'||!NET.next||roundShop()||NET.otherShopping)return;
  const guests=B.filter(b=>b.i&&present(b));
  if(!guests.length||guests.some(b=>b.miss||!currentRound(b.pr)||b.pr.ready!==NET.next.action))return;
  const {action,payer}=NET.next;
  NET.next=null;
  requestRoundLocally(action,payer);
}

function requestRoundLocally(action,payer){
  if(action==='cont')doContinue(payer);
  else if(action==='lobby'){
    discardDeparted();resetArcadeLobby();
    show('host');
    refreshLobby();
  }else restart();
}

async function openSkinShop(){
  const from=ovState;
  if(!['arcade','over'].includes(from)||shopOpening||
    (from==='over'&&(NET?.next||guestReady())))return;
  const room=NET,q=G.q,cn=G.cn;
  shopOpening=true;
  refreshRoundOptions();
  try{await Promise.all([arcadeCredit,ranks.ready])}finally{shopOpening=false}
  if(ovState!==from||NET!==room||G.q!==q||G.cn!==cn){refreshRoundOptions();return}
  market.reset();shopSlot=0;collectionOpen=false;show('shop');
}

function contTile(){const plan=contPlan(),cost=contCost(G.cn);
  return tile('cont',G.cn?'Seguir otra vez':'Seguir',`${cost} zanahorias${plan?plan.src==='bank'?' · banco común':plan.who?' · paga '+plan.who:'':''}`,`<img src="${menuArt.carrot}" alt="">`,{hot:!!plan})}
function contNote(){const plan=contPlan(),two=multiplayer(),next=contCost(G.cn+1);
  if(!plan)return `${two?'Os':'Te'} faltan ${contShort()} zanahorias de Arcade para seguir. Mantienes las zanahorias, el tiempo y los obstáculos.`;
  return `Sigue donde caíste, con las mismas zanahorias, tiempo y obstáculos, para batir el récord.${G.cn?` Continuaciones: ${G.cn}.`:''} La siguiente costará ${next}.`}
function refreshCont(){if(ovState!=='over')return;const t=$('[data-a="cont"]');if(t){const d=document.createElement('div');d.innerHTML=contTile();t.replaceWith(d.firstElementChild)}
  const n=$('#cont-note');if(n)n.textContent=contNote();$('#ag')?.classList.toggle('hot',!contPlan());refreshRoundOptions()}
const ranks=PCRanks({worlds:WORLDS.filter(w=>!w.mini&&!w.goal),esc,ov,show,carrot:carrotIcon});
ov.addEventListener('rank-select',e=>act('world-'+e.detail));
const market=PCMarket({ov,ranks,refresh:()=>{loadArcadeSkins();show('shop')},slot:()=>shopSlot,
  hero:id=>(arcadeSprite(id)||BS[0]).r[0],toast,esc,still:()=>reducedMotion.matches,sound:()=>{if(sfxOn)PCEffects.chime(tone)}});
const screens={
  ranks:()=>ranks.render(),
  story:()=>story.overlay(),
  menu:()=>`
    <div class="main-menu">
      <div class="menu-title">
        <img src="${menuArt.bunny}" alt="" width="16" height="17">
        <h2>Pobre Conejo</h2>
      </div>
      <div class="menu-options">
        ${menuOption('story-open','Modo Historia','Explora el Bosque por niveles',`<img src="${menuArt.carrot}" alt="">`)}
        ${menuOption('arcade','Arcade','Sobrevive a las trampas y desbloquea skins',`<img src="${menuArt.bunny}" alt="">`)}
      </div>
    </div>`,
  arcade:()=>`
    <div class="main-menu arcade-menu">
      <div class="menu-title"><h2>Arcade</h2>${ranks.button()}</div>
      ${worldPicker(pickedWorld(),'world','Elige una categoría')}
      <div class="arcade-wallets" role="group" aria-label="Saldos personales en este ordenador">
        ${PCArcade.read().map(({balance},slot)=>`<div class="arcade-wallet">
          ${walletLabel(playerLabel(slot),slot)}
          ${carrotCount(balance)}
        </div>`).join('')}
      </div>
      <div class="menu-options">
        ${pickedWorld().min===2?'':menuOption('solo','Un jugador','Bate tu récord',`<img src="${menuArt.bunny}" alt="">`)}
        ${menuOption('local','Dos en el mismo ordenador',pickedWorld().mini?'WASD y flechas':'Cooperativo o versus',`<img src="${menuArt.bunny}" alt=""><img src="${menuArt.partner}" alt="">`)}
        ${menuOption('online','Jugar online','De 2 a 4 jugadores · Crear sala o unirse','↔')}
        ${menuOption('shop','Tienda de Arcade','Skins, mascotas, madrigueras y mucho más',`<img src="${menuArt.carrot}" alt="">`)}
      </div>

      <div class="menu-foot"><button class="arcade-back" data-a="back">${ico('back')} Volver al inicio</button><div class="menu-records" aria-label="Récords de arcade">
        <strong>Récords · ${pickedWorld().name}</strong>
        <span>Solo <b>${menuRecord('solo')}</b></span>
        <span>Cooperativo <b>${menuRecord('coop')}</b></span>
        <span>Versus <b>${menuRecord('vs')}</b></span>
      </div>${settingsBar()}</div>
    </div>`,
  shop:result=>{
    const profiles=PCArcade.read();
    const {balance,owned,equipped}=profiles[shopSlot];
    const current=PCArcade.skin(equipped),divine=ranks.wearing(shopSlot);
    const complete=owned.length===PCArcade.catalogue.length;
    const fromRound=G.ph==='over';
    const slots=fromRound&&(G.net||!B[1].act)?[0]:[0,1];
    return `<div class="arcade-shop">
      <div class="shop-header"><h2>Tienda de Arcade</h2>
      ${fromRound?'':'<button data-a="arcade">Volver</button>'}</div>
      ${fromRound?`<div class="row"><button data-a="shop-back">Volver a resultados</button>
        <button class="hot" data-a="again">Jugar otra vez</button></div>
        ${G.net?'<p class="small" id="round-status" role="status" hidden></p>':''}`:''}
      <div class="shop-profiles" aria-label="Perfiles de este ordenador">
        ${slots.map(slot=>`<button data-a="profile-${slot}" aria-pressed="${shopSlot===slot}">
          ${walletLabel(G.net?myName():playerLabel(slot),G.net?NET.me:slot,G.net&&ranks.isCreator(0))}
          ${carrotCount(profiles[slot].balance)}
        </button>`).join('')}
      </div>
      ${market.tabs()}
      ${!market.skins?market.panel(profiles[shopSlot],shopSlot):`
      ${ranks.isCreator(shopSlot)?`<section class="eclipse-card umbra-card">
        <canvas id="umbra-view" width="208" height="128" aria-label="Umbra y su agujero negro con estrellas en espiral"></canvas>
        <div><small>✦ DIVINA · SOLO PARA ALEJOO</small>
          <strong>Umbra</strong><span>Corazón del Vacío</span>
          <button data-a="umbra" aria-pressed="${divine==='umbra'}">${divine==='umbra'?'Equipada · Quitar':'Equipar'}</button>
        </div>
      </section>
      <section class="eclipse-card">
        <canvas id="eclipse-view" width="208" height="128" aria-label="Aureón con cuatro alas y corona solar"></canvas>
        <div><small>✦ DIVINA · SOLO PARA ALEJOO</small>
          <strong>Aureón</strong><span>Dios del Eclipse</span>
          <button data-a="divine" aria-pressed="${divine==='eclipse'}">${divine==='eclipse'?'Equipada · Quitar':'Equipar'}</button>
        </div>
      </section>`:''}
      <div class="shop-offer">
        <img class="shop-preview" src="${arcadePreview(equipped,G.net?NET.me:shopSlot)}" alt="">
        <div>
          <strong>${divine?'Reserva · ':''}${current?.name||'Conejo clásico'}</strong>${current?.world?` <span class="look-family">${current.family}</span>`:''}
          <p class="shop-balance">${owned.length} de ${PCArcade.catalogue.length} skins</p>
          <p class="small" role="status">${result?`Has desbloqueado ${result.name}${divine?'. Tu skin exclusiva sigue equipada.':' y ya la llevas puesta.'}`:complete?'¡Colección completa!':'Recibe una skin al azar de las que te faltan.'}</p>
          <button class="hot" data-a="buy-skin" ${complete||balance<PCArcade.COST?'disabled':''}>Desbloquear · ${PCArcade.COST} zanahorias</button>
        </div>
      </div>
      ${gallery()}
      <details class="shop-collection" ${collectionOpen?'open':''}>
        <summary>Mi colección</summary>
        <div class="skin-grid">${[0,...owned].map(id=>{
          const item=PCArcade.skin(id);
          return `<button data-a="equip-${id}" aria-pressed="${!divine&&id===equipped}">
            <img src="${arcadePreview(id,G.net?NET.me:shopSlot)}" alt=""><span>${item?.name||'Conejo clásico'}</span>
            <small>${!divine&&id===equipped?'En uso':item?.world?item.family:item?.trail?'Con estela':'Equipar'}</small>
          </button>`;
        }).join('')}</div>
      </details>`}
      ${fromRound?'':'<p class="small">En solitario y online se usa el perfil Jugador 1 de este ordenador.</p>'}
    </div>`;
  },
  local:()=>`<div class="room"><h2>Dos en este ordenador</h2>
    <div class="who"><span class="who-p"><img src="${menuArt.bunny}" alt=""> Jugador 1 ${keycaps(['W','A','S','D'])}</span><span class="who-p"><img src="${menuArt.partner}" alt=""> Jugador 2 ${keycaps(['←','↑','↓','→'])}</span></div>
    <div class="tiles two">${tile('lcoop','Cooperativo','Os rescatáis con la burbuja',ico('coop'),{hot:true})}${tile('lvs','Versus','Gana quien coja más zanahorias',ico('vs'))}</div>
    <div class="foot"><button data-a="arcade">${ico('back')} Volver</button>${settingsBar()}</div></div>`,
  online:(m)=>`<div class="room"><h2>Jugar online</h2>
    <div class="name-row"><label for="nm"><img src="${menuArt.bunny}" alt=""> Tu nombre</label><input id="nm" maxlength="12" data-letters placeholder="3 a 12 letras" autocomplete="off" value="${esc(ranks.names[0]||guestName())}" ${ranks.names[0]?'readonly':''}>${ranks.labelName('',ranks.isCreator(0))}</div>
    <div class="tiles two">${tile('create','Crear sala','Comparte el código con tus amigos',ico('house'),{hot:true})}
      <div class="tile join-tile"><span class="tile-ico" aria-hidden="true">${ico('key')}</span><label for="code"><strong>Unirse con código</strong></label>
        <div class="row"><input id="code" maxlength="4" autocomplete="off" placeholder="ABCD" style="text-transform:uppercase"><button data-a="join">Entrar</button></div></div></div>
    <p class="small" id="st">${m?esc(m):'De 2 a 4 jugadores, cada uno en su dispositivo.'}</p>
    <div class="foot"><button data-a="arcade">${ico('back')} Volver</button>${settingsBar()}</div></div>`,
  host:()=>`<div class="room"><h2>${G.q>0?'Elegir mapa':'Sala creada'}</h2>
    <div class="room-top"><div class="code-box"><span>Código de sala</span><div class="code">${esc(NET.code)}</div></div><ul class="pls" id="pls"></ul></div>
    ${worldPicker(WD,'hworld','Mundo de la partida')}
    <div class="tiles two mode" style="${WD.mini?'display:none':''}">${tile('mcoop','Cooperativo','Juntos contra las trampas',ico('coop'),{id:'mc',on:NET.kind==='coop'})}${tile('mvs','Versus',WD.vertical?'A ver quién sube más':'A ver quién coge más',ico('vs'),{id:'mv',on:NET.kind==='vs'})}</div>
    <div class="small" id="rank-ready"></div>
    ${!WD.mini&&!WD.vertical&&!WD.harvest?PCMods.select():''}
    <button class="hot start" data-a="go" id="go" disabled>${ico('play')} Empezar</button>
    <div class="foot"><button data-a="quit">${ico('back')} Salir de la sala</button>${settingsBar()}</div></div>`,
  wait:()=>`<div class="room"><h2>Sala ${esc(NET.code)}</h2>
    <ul class="pls" id="pls"></ul>
    <div class="small" id="rank-ready"></div>
    <div class="wait-box">${ico('wait','spin')}<p id="ws">Buscando la sala…</p></div>
    <div class="foot"><button data-a="quit">${ico('back')} Salir de la sala</button>${settingsBar()}</div></div>`,
  over:()=>{const two=multiplayer(),tm=fmtT(G.gt-1.3);let h,p;
    const fl=n=>`planta ${n}`,car=n=>`${n} ${n===1?'zanahoria':'zanahorias'}`;
    if(WD.mini&&board){
      const team=['pair','team'].includes(WD.mode);
      const ranked=B.filter(present).sort((a,b)=>board.totals[b.i]-board.totals[a.i]);
      const first=ranked[0],top=first&&board.totals[first.i];
      const medals=b=>{
        const labels=[];
        if(board.jumps[b.i]&&board.jumps[b.i]===Math.max(...board.jumps))labels.push('Muelles de oro');
        if(board.wins[b.i]&&board.wins[b.i]===Math.max(...board.wins))labels.push('As de la pista');
        return ' · '+board.wins[b.i]+' victorias · '+board.jumps[b.i]+' saltos'+(labels.length?' · ★ '+labels.join(' · '):'')
      };
      h=team?esc(board.summary):ranked.length<2?WD.name:top===board.totals[ranked[1].i]?'¡Empate!':'¡Gana '+playerName(first)+'!';
      if(WD.id==='huevo'&&ranked.length===4&&board.duos&&board.totals[0]!==board.totals[1])
        h=board.totals[0]>board.totals[1]?'¡Ganan P1 y P3!':'¡Ganan P2 y P4!';
      p='<div class="podium">'+ranked.map((b,j)=>`<div><b style="color:${COL[b.i].c}">${team?'':(j+1)+' · '}P${b.i+1} ${playerName(b)}</b> · ${miniScore(WD,board.totals[b.i])}${WD.id==='fiesta'?medals(b):''}</div>`).join('')+'</div><p>Récord '+miniScore(WD,bestShown())+' · Hasta 50 zanahorias por partida</p>'
    }else if(towerOn()){
      if(!two){h=G.rec?'¡Nuevo récord de altura!':'¡Te pilló el Barón Topo!';p=`<div class="big">Planta ${G.fl[0]}</div><p>${car(G.sc[0])} en ${tm} · récord: ${fl(store.get(bestKey(),0))}</p>`}
      else{
        const group=B.filter(b=>b.act),name=b=>(G.net?'P'+(b.i+1)+' ':'')+playerName(b);
        const detail=group.map(b=>name(b)+': '+fl(G.fl[b.i])+' · '+car(G.sc[b.i])).join(' / ');
        if(G.kind==='coop'){
          h='Fin de la subida';
          p=`<div class="big">Planta ${twFloor()}</div><p>${car(total())} juntos en ${tm} · ${detail} · récord: ${fl(store.get(bestKey(),0))}</p>`
        }else{
          const top=group.filter(b=>G.fl[b.i]===twFloor()),carrots=Math.max(...top.map(b=>G.sc[b.i]));
          const leaders=top.filter(b=>G.sc[b.i]===carrots);
          h=leaders.length===1?'¡Gana '+name(leaders[0])+'!':'¡Empate!';
          p=`<div class="big">Planta ${group.map(b=>G.fl[b.i]).join(' – ')}</div><p>${detail} · ${tm}${top.length>1&&leaders.length===1?' · desempata por zanahorias':''}</p>`
        }
      }
    }else if(!two){h='¡Te pillaron!';p=`<div class="big">${G.sc[0]} ${G.sc[0]===1?'zanahoria':'zanahorias'}</div><p>Aguantaste ${tm} en ${WD.name} · récord: ${store.get(bestKey(),0)}</p>`}
    else{
      const group=B.filter(b=>b.act),leaders=group.filter(b=>G.sc[b.i]===bestNow());
      const name=b=>(G.net?'P'+(b.i+1)+' ':'')+playerName(b);
      const detail=group.map(b=>name(b)+': '+G.sc[b.i]).join(' · ');
      if(G.kind==='coop'){
        h='Fin de la partida';
        p=`<div class="big">${total()} zanahorias</div><p>${tm} juntos en ${WD.name} · ${detail}${G.mod?'':' · récord: '+store.get(bestKey(),0)}</p>`
      }else{
        h=leaders.length===1?'¡Gana '+name(leaders[0])+'!':'¡Empate!';
        p=`<div class="big">${group.map(b=>G.sc[b.i]).join(' – ')}</div><p>${detail} · ${WD.name} · ${tm}</p>`
      }
    }
    if(WD.harvest&&G.kind!=='vs')h='¡Cosecha terminada!';
    const scores=WD.mini&&board?board.totals:towerOn()?G.fl:G.sc;
    const best=Math.max(...scores);
    p+=B.filter(present).map(b=>PCProfile.result(b,G.kind==='vs'?scores[b.i]===best&&best>0:G.rec)).join('');
    const can=!!contPlan(),map=G.net&&(NET.role==='h'||NET.mapChange);
    return`<div class="room results"><h2>${h}</h2>${p}<div id="arcade-rewards" class="arcade-wallets" role="group" aria-label="Saldos personales">${arcadeRewards()}</div>
    ${G.mod?'<p>Partida libre · '+PCShop.items.get(G.mod).name+' · sin récords</p>':WD.mini||WD.goal?'':ranks.result(G.cn)}
    <div class="tiles ${map?'four':'three'}">
      ${tile('again','Otra vez','Empezar de nuevo',ico('again'),{hot:!can,id:'ag'})}
      ${WD.mini||WD.harvest?'':contTile()}
      ${map?tile('change-world','Cambiar mapa','Elegir otro mundo',ico('map')):''}
      ${tile('shop','Tienda','Skins nuevas',ico('shop'))}
    </div>
    ${WD.mini||WD.harvest?'':'<p class="small bank-note" id="cont-note">'+contNote()+'</p>'}
    ${G.net?'<p class="small" id="round-status" role="status" hidden></p>':''}
    <div class="foot"><button data-a="quit">${ico('back')} Volver a Arcade</button>${settingsBar()}</div></div>`},
  msg:(m)=>`<h2>Vaya</h2><p>${esc(m)}</p><div class="btns"><button class="hot" data-a="quit">Volver a Arcade</button></div>`};
let toastT=0;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}
function rankReadiness(){
  const el=$('#rank-ready');
  if(!el||!NET)return;
  const mod=PCMods.valid($('#pc-rule')?.value||NET.previewMod);
  el.hidden=!!WD.mini||!!WD.goal||NET.nr.rankReady==null;
  if(mod){el.hidden=false;el.textContent=PCShop.items.get(mod).name+' · sin clasificación';return}
  if(!el.hidden)el.textContent=NET.nr.rankReady?'🏆 Competitivo activo · Terminad la partida juntos.':
    'Partida libre · Para competir, entrad con cuentas distintas antes de uniros.'
}
function showPlayers(){
  rankReadiness();
  const list=$('#pls');if(!list)return;
  const group=B.filter(present),key=group.map(b=>[b.tk,b.nm,b.creator,b.outfit].join('/')).join(',');
  if(list.dataset.roster===key)return;
  list.dataset.roster=key;
  list.innerHTML=group.map(b=>`<li><strong style="color:${COL[b.i].c}">P${b.i+1}</strong> ${PCOutfit.throne(b,BS[b.i].r[0])}<button class="pc-link" data-visit="${esc(b.nm)}">${playerName(b)}</button>${b.loc?' (tú)':''}</li>`).join('');
}
function refreshLobby(){
  if(ovState!=='host')return;
  showPlayers();
  const go=$('#go'),count=B.filter(present).length;
  go.disabled=!hasGuests()||WD.id==='huevo'&&eggTeams&&count!==4;
  go.innerHTML=ico('play')+(go.disabled?'Esperando jugadores':'Empezar')+' · '+count+'/'+MAX_PLAYERS;
  for(const[id,k]of[['#mc','coop'],['#mv','vs']])$(id).setAttribute('aria-pressed',String(NET.kind===k))
}
function refreshWait(){
  if(ovState!=='wait')return;
  if(NET.hostSeen)showPlayers();else rankReadiness();
  const msg=NET.hostSeen?`Conectado con ${B[0].nm}. ${B.filter(present).length}/4 jugadores · ${G.kind==='vs'?'Versus':'Cooperativo'} en ${WD.name}. ${WD.mini?WD.desc:'Esperando a que empiece…'}`
    :(NET.tries>5?`No encuentro a nadie en la sala ${NET.code}. Revisa el código y comprueba que la sala esté abierta.`:'Buscando la sala…');
  if($('#ws').textContent!==msg)$('#ws').textContent=msg
}
ov.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el&&!el.disabled)act(el.dataset.a)});
ov.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='code'){e.preventDefault();act('join')}});
function saveName(){
  const input=$('#nm');
  if(!input||ranks.names[0])return true;
  const name=PCAliases.normalize(input.value);
  if(name&&(!PCAliases.valid(name)||PCAliases.reserved(name))){
    $('#st').textContent=PCAliases.reserved(name)?'Ese alias está reservado. Inicia sesión con tu cuenta.':PCAliases.rule;
    input.focus();return false
  }
  store.set('pc-name',name);return true
}
$('#exit-trial').onclick=()=>{
  if(G.ph==='play'&&WD.mini&&confirm(G.net?'¿Salir de la sala? Si eres anfitrión, la partida terminará para todos.':'¿Volver a Arcade y abandonar la partida?'))act('quit')
};
ov.addEventListener('change',e=>{if(e.target.id==='pc-rule')rankReadiness()});
async function launchMod(id){
  const room=NET;
  if(room.launching)return;
  room.launching=true;
  try{
    if(!await PCShop.transact(0,'consume',id)){toast('No quedan usos.');return}
    if(room===NET&&G.ph==='lobby'&&hasGuests())restart(id);
    else await PCArcade.update(ps=>{const e=ps[0].extras;e.owned[id]=(e.owned[id]||0)+1});
  }finally{room.launching=false}
}
function act(a){
  if(market.busy||NET?.launching)return;
  if(a==='ranks'){ranks.open(pickedWorld().id);return}
  if(a==='rank-result'){ranks.open(WD.id,true);return}
  const hostMenu=ovState==='host';
  if(!/^(shelf|locked|set|mcoop|mvs)/.test(a))pausedShelf=null;
  if(a.startsWith('locked-')){
    toast(PAUSED_TEXT);
    const card=ov.querySelector(`[data-a="${a}"]`);
    if(!reducedMotion.matches)card?.animate([0,-3,3,-2,2,0].map(x=>({transform:`translateX(${x}px)`})),280);
    return
  }
  if(a.startsWith('shelf-')){
    const shelf=Number(a.slice(6));
    if(shelfPaused(shelf)){
      pausedShelf=shelf;show(ovState);if(hostMenu)refreshLobby();
      ov.querySelector(`[data-a="${a}"]`)?.focus({preventScroll:true});return
    }
    const w=WORLDS.find(w=>groupOf(w)===Number(a.slice(6)));
    if(w)act((hostMenu?'hworld-':'world-')+w.id);return
  }
  if(a.startsWith('rounds-')||a==='teams'){
    if(a==='teams')eggTeams=!eggTeams;else rounds=Number(a.slice(7));
    show(ovState);if(hostMenu)refreshLobby();return
  }
  if(a.startsWith('story-')){story.action(a.slice(6));return}
  if(a==='set-mus'){toggleMus();return}if(a==='set-sfx'){toggleSfx();return}
  if(a.startsWith('world-')||a.startsWith('hworld-')){const host=a[0]==='h';if(host&&!(NET?.role==='h'&&G.ph==='lobby'))return;
    const w=worldOf(a.slice(host?7:6));pausedShelf=null;store.set('pc-world',w.id);setWorld(w);show(host?'host':'arcade');if(host)refreshLobby();ov.querySelector(`[data-a="${a}"]`)?.focus({preventScroll:true});return}
  if(a==='shop'){void openSkinShop();return}
  if(a.startsWith('look-')){
    if(a==='look-new'||a==='look-all'){
      worldSkins=a==='look-new'?PCTenIslands.list:allWorldSkins;
      selectPreview(0)
    }else if(a==='look-prev'||a==='look-next')selectPreview(previewIndex+(a==='look-next'?1:-1));
    else {
      selectPreview(worldSkins.findIndex(d=>d.world===a.slice(5)));
      $('.look-view').scrollIntoView({block:'nearest'});
    }
    return
  }
  if(a==='shop-back'){if(!shopBusy)show('over');return}
  if(a==='profile-0'||a==='profile-1'){
    if(shopBusy)return;
    market.clearPreview();shopSlot=Number(a.slice(-1));collectionOpen=false;show('shop');
    ov.querySelector(`[data-a="${a}"]`).focus({preventScroll:true});return
  }
  if(a==='divine'||a==='umbra'||a==='buy-skin'||a.startsWith('equip-')){void changeSkin(a);return}
  if(a==='local'&&pickedWorld().mini){start(['team','pair'].includes(pickedWorld().mode)?'coop':'vs',1);return}
  if(a==='solo')start('solo',0);else if(a==='local')show('local');else if(a==='lcoop')start('coop',1);else if(a==='lvs')start('vs',1);
  else if(a==='online')show('online');else if(a==='arcade')show('arcade');else if(a==='back')show('menu');
  else if(a==='create'){if(saveName())netCreate()}else if(a==='join'){if(saveName())netJoin(($('#code')?.value||'').toUpperCase().replace(/[^A-Z]/g,''))}
  else if(a==='mcoop'||a==='mvs'){NET.kind=a==='mcoop'?'coop':'vs';refreshLobby()}
  else if(a==='go'&&hasGuests()){G.kind=WD.mini?(['team','pair'].includes(WD.mode)?'coop':'vs'):NET.kind;const mod=PCMods.valid($('#pc-rule')?.value);if(mod)void launchMod(mod);else restart()}
  else if(a==='change-world'){requestRound('lobby')}
  else if(a==='cont'||a==='again'){
    if(shopBusy||shopOpening)return;
    if(ovState==='shop')show('over');
    requestRound(a);
  }
  else if(a==='quit'){leaveNet();setWorld(pickedWorld());G.ph='menu';B=[mkB(0),mkB(1)];show('arcade')}}

async function changeSkin(action){
  if(ovState!=='shop'||shopBusy)return;
  shopBusy=true;
  const slot=shopSlot;
  const button=ov.querySelector(`[data-a="${action}"]`);
  if(button)button.disabled=true;
  const back=$('[data-a="shop-back"]');
  if(back)back.disabled=true;
  refreshRoundOptions();
  collectionOpen=ov.querySelector('.shop-collection').open;
  let result;
  try{
    if(action==='buy-skin')result=await PCArcade.buy(slot);
    else if(action==='divine'||action==='umbra'){
      const skin=action==='umbra'?'umbra':'eclipse';
      if(ranks.isCreator(slot))await ranks.setExclusive(slot,skin,ranks.wearing(slot)!==skin);
    }else{
      const skin=ranks.wearing(slot);
      if(skin)await ranks.setExclusive(slot,skin,false);
      await PCArcade.equip(slot,Number(action.slice(6)));
    }
  }catch{
    toast('No se pudo cambiar la skin. Comprueba tu sesión y vuelve a intentarlo.');
  }finally{
    shopBusy=false;
    if(back)back.disabled=false;
    loadArcadeSkins();
    refreshRoundOptions();
  }
  if(ovState==='shop'&&slot===shopSlot){
    show('shop',result);
    const next=ov.querySelector(`[data-a="${action}"]:enabled`)||ov.querySelector('.shop-collection summary');
    next?.focus({preventScroll:true});
  }
}

/* ---------- online: everything travels as presence state through a "room" (see public/js/net.js) ---------- */
async function joinRoom(code){const room=await PCNet.getRoom();if(!room){show('online',PCNet.unavailableMessage());return null}
  try{return await room.join('pobre-'+code.toLowerCase(),ranks.names[0]||guestName())}catch(e){show('online',e?.code==='alias'?e.message:e?.code==='limit_reached'?'Sala llena. El máximo es de 4 jugadores.':'No se ha podido entrar en la sala ('+(e&&e.code||'error')+'). '+PCNet.retryHint());return null}}
function resetArcadeLobby(){
  G.mod='';G.ph='lobby';G.sc=emptyScores();G.hz=[];G.car=G.gd=null;G.gt=0;G.endAt=0;G.reward=[];
  parts=[];pops=[];puffs=[];shake=0;
}
function freshGame(nr,code,role){
  NET={nm:cleanName(nr.identity?.name)||myName(),nr,code,role,tk:Math.random().toString(36).slice(2,12),me:role==='h'?0:-1,
    kind:'coop',cl:[0,0],sv:Array(MAX_PLAYERS).fill(0),rq:0,rqAt:0,miss:0,tries:0};
  if(PCNet.kind()==='ws')nr.onRankReady=rankReadiness;
  G.net=1;G.cn=G.cp=0;B=[mkB(0),mkB(1)];resetArcadeLobby();
  // Prepare the 24 running/jumping frames before the first shared frame needs them.
  for(const set of BS)warmBunny(set)
}
function warmBunny(set){
  if(set.design?.island)PCIslandSkins.warm(set.design);
  for(const img of set.r)enlargeSprite(img);
  for(const img of set.l)enlargeSprite(img)
}
function discardDeparted(){
  for(const b of B)if(b.gone)B[b.i]=mkB(b.i);
  while(B.length>2&&!B.at(-1).act)B.pop();
}
async function netCreate(){const st=$('#st');if(st)st.textContent='Creando sala…';const L='ABCDEFGHJKMNPQRSTUVWXYZ';let code='';for(let i=0;i<4;i++)code+=L[Math.floor(Math.random()*L.length)];
  const nr=await joinRoom(code);if(!nr)return;leaveNet();
  freshGame(nr,code,'h');setWorld(pickedWorld());G.q=0;
  Object.assign(B[0],{act:1,loc:1,nm:myName(),creator:nr.certified&&nr.identity?.creator===true,tk:NET.tk});loadArcadeSkins();show('host');refreshLobby()}
async function netJoin(code){if(!/^[A-Z]{4}$/.test(code)){const st=$('#st');if(st)st.textContent='El código son 4 letras.';return}
  const st=$('#st');if(st)st.textContent='Entrando…';const nr=await joinRoom(code);if(!nr)return;leaveNet();
  freshGame(nr,code,'g');G.q=-1;show('wait');
  const iv=setInterval(()=>{if(!NET||NET.nr!==nr){clearInterval(iv);return}NET.tries++;refreshWait();if(NET.tries>12)clearInterval(iv)},800)}
function leaveNet(){if(NET&&NET.nr){try{NET.nr.leave().catch(()=>{})}catch{}}NET=null;G.net=0}
function packB(b,now){
  const moving=G.ph==='play'&&b.mode===0;
  const vx=moving?b.vx+(b.on?(PL[platOf(b)]?.cv||0):0)+horizontalPush(b):b.mode===2?b.bvx:0;
  return [r1(b.x),r1(b.y),b.f,b.st,b.mode,b.inv>0?1:0,b.skin||0,r1(vx),r1(b.mode===2?b.bvy:b.vy),Math.round(now%1e5*1000)/1000,
    ...(b.outfit||b.emote?[WD.id==='cielo'?clouds.map(r2):null,PCOutfit.pack(b,G.gt)]:WD.id==='cielo'?[clouds.map(r2)]:[])];
}
// The other bunny is drawn from a small buffer of its recent positions, slightly in the past, so uneven message arrival
// (normal on the internet) still gives smooth movement. Samples carry the sender's clock (index 9); the delay adapts to the jitter.
function applyB(b,a,now,snap=false,history=false){if(!Array.isArray(a))return;const tw=towerOn(),x=clamp(num(a[0]),0,320),y=tw?clamp(num(a[1]),-1e7,1e7):clamp(num(a[1]),-40,260),m0=clamp(num(a[4])|0,0,2),m=m0===2&&b.saveT&&now-b.saveT<1.5?0:m0;
  // Los contactos de hasta tres nubes viajan en el reloj compartido. El primero fija la caída.
  if(!history&&WD.id==='cielo'&&G.ph==='play'&&Array.isArray(a[10]))for(let j=0;j<3;j++){
    const at=a[10][j];
    if(!Number.isFinite(at)||at<0||at>G.gt+.2||at<G.gt-3.1)continue;
    if(NET.role==='h')PCIslands.cloudStep(clouds,j+6,at);
    else if(b.i===0)clouds[j]=at
  }
  const jump=snap||b.tx===null||m!==b.rm||Math.hypot(x-b.tx,y-b.ty)>60;
  if(jump){b.x=x;b.y=y;b.buf=[];b.playAt=null}
  b.tx=x;b.ty=y;b.sampleAt=now;b.netVx=clamp(num(a[7]),-230,230);b.netVy=clamp(num(a[8]),-500,550);
  b.f=a[2]<0?-1:1;b.st=clamp(num(a[3])|0,0,2);b.rm=m;b.inv=a[5]?.5:0;b.skin=PCArcade.skin(a[6])?.id||0;
  const ts=num(a[9]);
  if(ts>0){const lag=now-ts;
    if(b.lagMin==null||Math.abs(lag-b.lagMin)>5){
      b.lagMin=lag;b.jit=0;b.buf=[];b.playAt=null
    }
    else if(lag<b.lagMin)b.lagMin=lag;else b.lagMin+=(lag-b.lagMin)*.002;
    b.jit+=(Math.min(.3,lag-b.lagMin)-b.jit)*.08;
    // Keep the entire buffer on the sender's clock. A new latency minimum
    // must not stretch or compress the interval between consecutive samples.
    const t=ts,buf=b.buf||(b.buf=[]);
    if(!buf.length||t>buf[buf.length-1].t){buf.push({t,x,y,vx:b.netVx,vy:b.netVy,f:b.f,st:b.st});if(buf.length>24)buf.shift()}}
  else{b.buf=null;b.playAt=null;b.lagMin=null}
}
function stepRemoteB(b,dt,now){
  if(b.tx===null)return;
  let x=b.tx,y=b.ty;const buf=b.buf;
  if(buf&&buf.length){
    // Slew playback toward the new delay instead of jumping backwards when jitter grows.
    const target=now-b.lagMin-clamp(.018+b.jit*1.8,.018,.11),last=buf[buf.length-1];
    const next=b.playAt==null?target:b.playAt+dt;
    const rt=b.playAt=Math.abs(target-next)>.2?target:next+clamp((target-next)*5,-.08,.08)*dt;
    let shown;
    if(rt>=last.t){const a=Math.min(rt-last.t,.065);x=last.x+last.vx*a;y=last.y+last.vy*a;shown=last}
    else if(rt<=buf[0].t){x=buf[0].x;y=buf[0].y;shown=buf[0]}
    else{let i=buf.length-2;while(i>0&&buf[i].t>rt)i--;const p=buf[i],q=buf[i+1],u=(rt-p.t)/(q.t-p.t||1);x=p.x+(q.x-p.x)*u;y=p.y+(q.y-p.y)*u;shown=u<.5?p:q}
    // facing and animation frame follow the delayed position, not the newest message
    if(b.mode===0){b.f=shown.f;b.st=shown.st}
    x=clamp(x,0,320);if(!towerOn())y=Math.min(y,GY);
  }else if(b.mode===0){const ahead=Math.min(now-b.sampleAt,.065);x=clamp(b.tx+b.netVx*ahead,AL+5,AR-5);y=b.ty+b.netVy*ahead;if(!towerOn())y=clamp(y,14,GY)}
  const k=1-Math.exp(-dt*(buf&&buf.length?110:28));
  b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;b.an+=dt;
}
// Guest world clock. The host's clock runs in real time, so the guest follows "now + offset", where the offset comes from the
// least-delayed recent update (delayed messages would otherwise make obstacles speed up and slow down). Without news it
// keeps going for a moment and then eases to a stop, in case the host's tab is frozen.
function stepGuestClock(dt,now){
  const age=now-NET.clockAt,rate=age<.08?1:Math.max(0,1-(age-.08)/.2);
  if(!rate)return;
  const err=now+NET.clkOff-(G.gt+dt*rate);
  if(Math.abs(err)>.5&&age<.08){G.gt=now+NET.clkOff;return}
  G.gt+=dt*rate*clamp(1+err*2,.9,1.1);
}
const r3=v=>Math.round(v*1000)/1000;
// Per seat: send time (in that guest's clock) of the newest presence already applied, and ms simulated since then.
function trialAcks(){const ok=b=>!b.loc&&b.pr&&b.prAt!=null&&num(b.pr.ts)>0;
  return{ak:B.map(b=>ok(b)?r3(num(b.pr.ts)):0),ag:B.map(b=>ok(b)?Math.round((NET.outAt-b.prAt)*1000):0)}}
function packW(){const lob=G.ph==='lobby';return{mod:lob?PCMods.valid($('#pc-rule')?.value):G.mod,...(WD.mini&&!lob?{trial:board,...trialAcks()}:{}),wd:WORLDS.indexOf(WD),bk:BANK,players:B.map(b=>b.act?[b.tk,b.nm,b.gone]:null),ph:G.ph,k:lob?(WD.mini?(['team','pair'].includes(WD.mode)?'coop':'vs'):NET.kind):G.kind,q:G.q,cn:G.cn,cp:G.cp,mapChange:true,shop:roundShop()||NET.otherShopping,next:NET.next?.action||'',gt:r2(G.gt),s:G.sc.slice(),c:G.car?[G.car.id,G.car.x,G.car.y]:0,g:G.gd?[G.gd.id,G.gd.x,G.gd.y,r2(G.gd.u)]:0,
  h:G.hz.map(h=>[h.id,h.k,r2(h.t0),r2(h.a),r2(h.b),r2(h.c),r2(h.d)]),...(towerOn()&&!lob?{tw:twPack()}:{})}}
function applyW(w,now){if(!w||typeof w!=='object')return;const prev=G.ph,ph=['lobby','play','over'].includes(w.ph)?w.ph:'lobby';G.kind=w.k==='vs'?'vs':'coop';setWorld(WORLDS[clamp(Math.floor(num(w.wd)),0,WORLDS.length-1)]);
  if(typeof w.bk==='number'&&(w.bk!==BANK||PEND)){bankSet(clamp(num(w.bk),0,1e7));PEND=0;store.set('pc-pend',0)}
  const cn=clamp(Math.trunc(num(w.cn)),0,1e7),q=clamp(Math.trunc(num(w.q)),0,1e7);
  const sameRound=q===G.q,fresh=prev!=='play'||!sameRound||cn!==G.cn;
  NET.previewMod=ph==='lobby'?PCMods.valid(w.mod):'';
  G.mod=ph!=='lobby'&&!WD.mini&&!WD.vertical?PCMods.valid(w.mod):'';
  NET.mapChange=w.mapChange===true;
  NET.otherShopping=w.shop===true&&!roundShop();
  NET.nextAction=ph==='over'&&['again','cont','lobby'].includes(w.next)?w.next:'';
  if((ph==='play'&&fresh)||(ph==='lobby'&&prev!=='lobby')){
    NET.ctPending=false;NET.mapPending=false;NET.rqAt=NET.rq
  }
  if(ph==='lobby'&&prev!=='lobby')resetArcadeLobby();
  if(ph==='over'&&NET.ctPending&&!contPlan())NET.ctPending=false;
  if(WD.mini&&ph!=='lobby'){
    board=PCParty.receive(w.trial);viewIn(board,now);const ak=Array.isArray(w.ak)?num(w.ak[NET.me]):0,ag=Array.isArray(w.ag)?clamp(num(w.ag[NET.me]),0,1000):0;PRED.sync(board,NET.me,ak>0?ak:NaN,ag/1000);
    // Once the round is over nothing moves any more: show everyone where the host left them.
    if(board&&ph!=='play'){view=board;for(const [i,x,y] of board.players)if(B[i]){B[i].x=x;B[i].y=y}}
  }
  else if(board||view||fresh){board=view=null;PRED.reset();viewIn(null)}
  if(!WD.vertical||ph==='lobby')TW=null;else twApply(w.tw,ph,!sameRound);
  if(ph==='play'&&fresh){
    loadArcadeSkins();
    const continuing=sameRound&&cn===G.cn+1;
    if(!sameRound){clouds=[-10,-10,-10];G.banked=emptyScores();G.reward=[];NET.tc=[];NET.tp=[];parts=[];pops=[]}
    if(continuing){
      if(w.cp===NET.me)void PCArcade.spend(0,contCost(G.cn));
      pops.push({x:160,y:(towerOn()?TW.cam:0)+90,s:'+',t:1});sfx('rev');PCMusic.cont(ac(),musOn)
    }
    for(const b of B)if(present(b))resetB(b,continuing?3:1.2);
    NET.cl=[0,0];NET.claim=null;
  }
  G.q=q;G.cn=cn;G.ph=ph;
  G.sc=B.map(b=>b.act?clamp(Math.floor(num(w.s?.[b.i])),0,1e7):0);
  // Only predict the local player's pickup until the host resolves competing claims.
  if(NET.claim){
    if(ph!=='play'||G.sc[NET.me]>=NET.claim.to||now-NET.claim.at>1.2)NET.claim=null;
    else G.sc[NET.me]=NET.claim.to
  }
  G.car=Array.isArray(w.c)?{id:num(w.c[0]),x:num(w.c[1]),y:num(w.c[2])}:null;
  G.gd=Array.isArray(w.g)?{id:num(w.g[0]),x:num(w.g[1]),y:num(w.g[2]),u:num(w.g[3])}:null;
  // The compact WebSocket update reuses the already validated obstacle list.
  if(fresh||!w.h||NET.lastHazards!==w.h){
    NET.lastHazards=w.h;
    G.hz=(Array.isArray(w.h)?w.h:[]).slice(0,80).filter(Array.isArray).map(a=>({id:num(a[0]),k:num(a[1]),t0:num(a[2]),a:num(a[3]),b:num(a[4]),c:num(a[5]),d:num(a[6])}))
    .filter(h=>Number.isInteger(h.k)&&h.k>=20?PCIslands.valid(h,WD):Number.isInteger(h.k)&&h.k>=0&&h.k<=19&&(h.k!==0||h.b>0)&&(h.k!==4||(h.c>.5&&h.d>0))&&(![5,8,10].includes(h.k)||h.c>2)
      &&(h.k!==10||(h.b===0&&h.a>=0&&h.a<=GY)||(h.b===1&&h.a>=AL+5&&h.a<=AR-5))
      &&(h.k<11||h.k>13||(WD.id==='fabrica'&&h.a>=AL+31&&h.a<=AR-31))
      &&(h.k!==12||(h.b>=30&&h.b<=GY))&&(h.k!==13||(h.b>=45&&h.b<=GY-5&&Math.abs(h.d)===1))
      &&(h.k<14||h.k>16||WD.id==='nieve')&&(h.k!==14||(h.a>=AL+27&&h.a<=AR-27&&Math.abs(h.d)===1))
      &&(h.k!==15||(h.a>=AL+40&&h.a<=AR-40&&h.b>=40&&h.b<=GY-40))&&(h.k!==16||Math.abs(h.d)===1)
      &&(h.k<17||WD.id==='luna')&&(h.k!==17||(h.a>=AL+WELL_RANGE&&h.a<=AR-WELL_RANGE&&h.b>=30&&h.b<=GY-10))
      &&(h.k<18||Math.abs(h.d)===1)&&(h.k!==18||(h.b>=65&&h.b<=GY-24))
      &&(h.k!==19||(Number.isInteger(h.c)&&h.c>=0&&h.c<PHASE_STOPS.length)));
  }
  if(ph==='play'){
    NET.clockAt=now;NET.clockGt=Math.max(0,num(w.gt));const off=NET.clockGt-now;
    if(fresh||NET.clkOff==null||off>NET.clkOff||NET.clkOff-off>.5)NET.clkOff=off;else NET.clkOff+=(off-NET.clkOff)*.01;
    if(fresh||NET.clockGt-G.gt>.5)G.gt=NET.clockGt;
  }else if(ph==='over')G.gt=Math.max(0,num(w.gt));
  if(ph==='play'&&(prev!=='play'||ovState))show(null);
  if(ph==='over'&&prev!=='over'){if(prev==='play'&&sameRound){rankFinish();settleArcade()}sting(saveBest());show('over')}
  if(ph==='lobby'&&ovState!=='wait'&&ovState!=='msg')show('wait');
  refreshRoundOptions()}
// The host assigns stable slots by session, independent of the order of peers on each device.
// Each client reads motion directly from the sender, without a second trip through the host.
const validToken=t=>typeof t==='string'&&/^[a-z0-9]{1,16}$/.test(t);
const currentRound=pr=>pr?.q===G.q&&pr.cn===G.cn;
function readBunny(b,pr,now){
  if(b.pr===pr)return;
  const previous=b.pr;
  b.pr=pr;
  PCOutfit.read(b,pr.b?.[11],G.gt);
  b.creatorSkin=NET.nr.certified?readCreatorSkin(pr):'';
  const oldSkin=b.skin;
  if(WD.mini&&G.ph!=='lobby'){b.skin=PCArcade.skin(pr.b?.[6])?.id||0;return}
  const earlier=NET.nr.takeMotion?.(pr);
  if(earlier?.length&&G.ph==='play'){
    for(const sample of earlier)applyB(b,sample,now,false,true);
  }
  applyB(b,pr.b,now);b.mode=b.rm;
  if(G.ph==='lobby'&&b.skin&&b.skin!==oldSkin)warmBunny(arcadeSprite(b.skin));
  const me=B[NET.me];
  if(G.ph==='play'&&me.mode===2&&previous&&num(pr.sv?.[me.i])>num(previous.sv?.[me.i]))freeB(me)
}
function admitGuests(guests){
  for(const [tk,pr] of guests){
    if(B.some(b=>b.tk===tk))continue;
    const i=B.findIndex(b=>!b.act);
    if(i<0&&B.length===MAX_PLAYERS)break;
    const b=mkB(i<0?B.length:i);
    B[b.i]=Object.assign(b,{act:1,tk,nm:cleanName(pr.nm)||'Invitado',creator:NET.nr.certified&&pr.creator===true});
    G.sc[b.i]=0;
    bankMerge(clamp(num(pr.bk),0,1e7),clamp(num(pr.pd),-1e7,1e7));
    toast(b.nm+' ha entrado en la sala');refreshLobby()
  }
}
function hostIn(guests,now,gap){
  if(G.ph==='lobby')admitGuests(guests);
  let shopping=false,changed=false;
  for(const b of B){
    if(!b.i||!present(b))continue;
    const pr=guests.get(b.tk);
    if(!pr){
      b.miss=(b.miss||0)+gap;
      if(b.miss>3){
        toast(b.nm+' se ha ido');b.gone=1;b.mode=1;changed=true;
        if(G.ph==='lobby'){discardDeparted();refreshLobby()}
        if(NET.next?.payer===b.i||!hasGuests())NET.next=null;
      }
      continue
    }
    b.miss=0;
    if(G.ph!=='lobby'&&!currentRound(pr))continue;
    if(G.ph==='over'&&pr.shop===true)shopping=true;
    const prev=b.pr;
    if(pr===prev)continue;
    readBunny(b,pr,now);b.prAt=now;changed=true;
    if(G.ph==='over'&&prev){
      if(num(pr.mr)>num(prev.mr))requestRound('lobby');
      if(num(pr.ct)>num(prev.ct))requestRound('cont',pr.cw===1?b.i:-1);
      if(num(pr.rq)>num(prev.rq))requestRound('again')
    }
    if(G.ph==='play'&&towerOn())twGuestInput(pr,b.i);
    if(G.ph==='play'&&Array.isArray(pr.cl)){
      if(G.car&&pr.cl[0]===G.car.id){award(b.i,1,G.car.x,G.car.y-6);burst(G.car.x,G.car.y,'#f28c28',8);spawnCarrot()}
      if(G.gd&&pr.cl[1]===G.gd.id){award(b.i,3,G.gd.x,G.gd.y-6);burst(G.gd.x,G.gd.y,'#ffd23f',14);G.gd=null;G.ng=G.gt+rand(12,20)}
    }
  }
  if(changed&&G.ph==='lobby')showPlayers();
  NET.otherShopping=shopping;
  if(G.ph==='over'){advanceOnlineRound();if(changed)refreshRoundOptions()}
}
function roomError(message){
  leaveNet();G.ph='menu';show('msg',message)
}
function applyRoster(w){
  if(!Array.isArray(w?.players)){roomError('Esta sala usa otra versión del juego. Actualizad la página.');return false}
  const slots=w.players.slice(0,MAX_PLAYERS);
  if(!Array.isArray(slots[0])||!validToken(slots[0][0]))return false;
  const me=slots.findIndex((row,i)=>i>0&&Array.isArray(row)&&row[0]===NET.tk&&!row[2]);
  if(me<0){
    if(NET.me>=0)roomError('Se ha perdido tu plaza en la sala.');
    else if(w.ph!=='lobby')roomError('La partida ya ha empezado. Vuelve a entrar cuando el grupo esté en la sala.');
    else if(slots.length===MAX_PLAYERS&&slots.every(Boolean))roomError('Sala llena. El máximo es de 4 jugadores.');
    return false
  }
  const joining=NET.me<0;
  NET.me=me;
  for(let i=0;i<slots.length;i++){
    const row=slots[i];
    if(!Array.isArray(row)||!validToken(row[0])){if(B[i]?.act||!B[i])B[i]=mkB(i);continue}
    if(B[i]?.tk!==row[0])B[i]=Object.assign(mkB(i),{tk:row[0],act:1,loc:i===me?1:0,nm:cleanName(row[1])||'Conejo',creator:NET.nr.certified&&row[3]===true});
    B[i].gone=row[2]?1:0;
    if(B[i].gone)B[i].mode=1
  }
  B.length=slots.length;
  if(joining)loadArcadeSkins();
  return true
}
function netIn(now){
  const gap=NET.tIn?clamp(now-NET.tIn,0,.25):0;NET.tIn=now;
  const guests=new Map();let host=null;
  for(const peer of NET.nr.peers()){
    const pr=peer.presence;
    if(peer.sameTab||peer.kind!=='viewer'||!pr)continue;
    if(pr.r==='h')host=pr;
    if(pr.r==='g'&&validToken(pr.tk))guests.set(pr.tk,pr)
  }
  if(NET.role==='h'){hostIn(guests,now,gap);return}
  if(!host){
    if(NET.hostSeen&&(NET.miss+=gap)>3)roomError('Se ha perdido la conexión con la partida de '+B[0].nm+'.');
    return
  }
  NET.miss=0;
  if(host!==NET.lastPr){
    const sameRoster=NET.hostSeen&&Array.isArray(host.w?.players)&&host.w.players===NET.lastPr?.w?.players;
    NET.lastPr=host;
    if(!sameRoster&&!applyRoster(host.w))return;
    NET.hostSeen=true;
    applyW(host.w,now);readBunny(B[0],host,now);
    if(G.ph==='lobby')refreshWait()
  }
  if(!NET.hostSeen)return;
  for(const b of B){
    if(!b.i||b.loc||!present(b))continue;
    const pr=guests.get(b.tk);
    if(pr&&(G.ph==='lobby'||currentRound(pr))&&b.pr!==pr){readBunny(b,pr,now);if(G.ph==='lobby')showPlayers()}
  }
}
function netOut(now){
  const me=B[NET.me],playing=G.ph==='play',trial=playing&&WD.mini&&!!me,fast=PCNet.kind()!=='claude';
  // Publish direction, jump, drop and rescue changes on the first eligible frame.
  // The host of a trial already sends at display rate, with no input bits.
  const sig=!playing||!me?'':!trial?inputBits(me)+'.'+me.mode:
    NET.role==='g'?inputBits(me)+'.'+(NET.kj|0)+'.'+(NET.ka|0):'';
  const urgent=fast&&!!sig&&sig!==NET.inSig&&now-(NET.sent??-1)>=1/70;
  const iv=fast&&trial&&NET.role==='h'?1/60:1/30;
  const early=now+(trial ? .004 : .001)<(NET.nextSend||0);
  if(early&&!urgent)return;
  // An early send starts a fresh interval. Never add its unused time to the next tick.
  NET.nextSend=(early?now:Math.max(now-iv/2,NET.nextSend||now))+iv;NET.outAt=now;
  const p={r:NET.role,nm:myName(),b:me?packB(me,playing?now:0):null,sv:NET.sv.slice()};
  if(NET.role==='h')p.w=packW();
  else Object.assign(p,{...(trial?{keys:inputBits(me),kj:NET.kj|0,ka:NET.ka|0,ts:r3(now)}:{}),cl:NET.cl.slice(),...(towerOn()?{tc:NET.tc||[],tp:NET.tp||[]}:{}),rq:NET.rq,mr:NET.mr||0,q:G.q,ct:NET.ct||0,cw:NET.cw||0,cn:G.cn,
    shop:roundShop(),ready:guestReady()?NET.nextAction:'',bk:BANK,pd:PEND,tk:NET.tk});
  if(!playing){
    const key=JSON.stringify(p);
    if(key===NET.sentKey&&now-NET.sent<1)return;
    NET.sentKey=key
  }else NET.sentKey=null;
  NET.inSig=sig;NET.sent=now;NET.nr.presence(p).catch(()=>{})
}
addEventListener('pagehide',leaveNet);

const story=PCStory({cx,W,H,BK,wearing:ranks.wearing,heroArt:BS[0].r[0],CAR,ARROW,ANCH,LINK,mkB,drawB,drawSaw,blit,ballSpr,
  pixmap,down,moveB,animateB,hits,clamp,fmtT,esc,store,show,hud,bankAdd,gravity:GR,burst,
  bankRead:()=>[BANK,PEND],bankMerge,
  bankCredit:()=>bankSet(BANK+1),
  bankSync(value){bankSet(value);PEND=0;store.set('pc-pend',0)},
  clearEffects(){parts=[];pops=[];puffs=[];shake=0},stepEffects,drawEffects,sfx,
  setScene(scene,carrots,local){
    G.ph=scene==='play'?'play':'menu';G.kind='solo';G.sc[0]=carrots;
    const twoPads=local&&scene==='play'&&touchPad.matches;
    storyPad.classList.toggle('show',twoPads);
    pad.classList.toggle('story-first',twoPads);
  },
  menu(){G.ph='menu';hudCache='';show('menu')}});
addEventListener('keydown',e=>story.key(e));
addEventListener('pagehide',story.closeOnline);

/* ---------- loop ---------- */
let last=performance.now();
// Arcade runs in real time: a slow or uneven frame is split into steps of at most 1/60 s instead of slowing the game down,
// so the host's clock (and with it every obstacle on the guest's screen) never drifts from real time.
function runFrame(t,paint=true){const raw=Math.max(0,(t-last)/1000);last=t;try{
  if(story.active){
    const dt=Math.min(.15,raw);
    staticWorld=null;setRenderScale(story.inLevel?arcadeScale:1);
    story.step(dt,t/1000);music();story.draw();story.drawHud(BANK);
    clearScr();
  }else{const span=Math.min(raw,.25),n=Math.max(1,Math.ceil(span*60-.01)),h=span/n,now=t/1000;
    // Process each presence once per frame, even when physics needs multiple steps.
    if(G.net)netIn(now);
    for(let i=1;i<=n;i++)tick(h,now-span+h*i,i===n?span:null);
    if(G.net)netOut(now);
    music();if(paint){
      PCOutfit.visible(G.ph==='play'&&!ovState,G.gt);
      market.paint(now);
      draw();drawHud();
      if(ovState==='shop'&&!reducedMotion.matches){
        paintExclusives(now);
        if(ov.querySelector('.lookbook[open]'))paintPreview(now)
      }
    }}
}catch(e){console.error(e)}finally{taps.clear()}}
function frame(t){runFrame(t);requestAnimationFrame(frame)}
// Browsers stop requestAnimationFrame in a hidden tab. In an online game the other player still needs this tab to move
// (the host runs the world), so a worker timer keeps the game ticking 30 times a second without painting.
// Keep the timer asleep while the display supplies frames.
(function(){
  let worker=null,timer=null;
  function onTick(){if(document.hidden&&G.net&&!story.active)runFrame(performance.now(),false)}
  function visibility(){
    if(!document.hidden){
      worker?.terminate();worker=null;clearInterval(timer);timer=null;
      if(!G.net&&!story.active)last=performance.now();
      return
    }
    if(!G.net||story.active||worker||timer)return;
    const url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'}));
    try{worker=new Worker(url);worker.onmessage=onTick}
    catch{timer=setInterval(onTick,33)}
    finally{URL.revokeObjectURL(url)}
  }
  document.addEventListener('visibilitychange',visibility)
})();
if(PCNet.debug)window.__PC={classicFrame,umbra,mkB,applyB,stepRemoteB,get board(){return board},get challenge(){return challenge},get world(){return WD.id},setWorld:id=>setWorld(worldOf(id)),G,get story(){return story.run},get B(){return B},die,addHz,hzPos,hits,restart,get TW(){return TW},get NET(){return NET},get BANK(){return BANK}};
PCTree.sync().then(()=>{
  ov.classList.toggle('pc-garden',PCTree.total>=100000);
  if(ovState==='arcade'&&PCTree.total>=250000)show('arcade');
}).catch(()=>{});
setWorld(pickedWorld());prewarm(WD);PCNet.getRoom();show('menu');requestAnimationFrame(frame);
}
