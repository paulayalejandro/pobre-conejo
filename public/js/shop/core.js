/* Each department owns its catalogue and its behaviour. Only this module
   knows the wallet format. Nothing here can unlock account-only items. */
const PCShop=(()=>{
  const sections=new Map(),items=new Map();
  function add(id,title,goods,features={}){
    const section=Object.assign(features,{id,title,list:[]});
    sections.set(id,section);
    for(const [key,[name,cost,group=key,note='']] of Object.entries(goods)){
      if(items.has(key))throw Error(key);
      const item={id:key,name,cost,group,note,section:id};
      section.list.push(item);items.set(key,item);
    }
    return section;
  }
  const empty=()=>({owned:{},on:{},levels:{}});
  function clean(raw){
    const e=empty();
    for(const item of items.values()){
      const {id,group,section}=item,n=raw?.owned?.[id];
      if(!Number.isInteger(n)||n<1)continue;
      e.owned[id]=Math.min(n,section==='mods'?99:section==='pets'?4:1);
      if(raw.on?.[group]===id)e.on[group]=id;
    }
    for(const [key,n] of Object.entries(raw?.levels||{}))
      if(/^\d{1,3}$/.test(key)&&Number.isInteger(n)&&n>=2&&n<=5)e.levels[key]=n;
    for(const key of ['favorites','recent']){
      if(!Array.isArray(raw?.[key]))continue;
      const ids=raw[key].map(id=>id===0?0:PCArcade.skin(id)?.id).filter(Number.isInteger);
      e[key]=[...new Set(ids)].slice(0,key==='recent'?10:PCArcade.catalogue.length+1);
    }
    const q=raw?.pending;
    if(q&&/^[a-f0-9]{32}$/.test(q.id)&&[250,500,1000].includes(q.amount)&&typeof q.name==='string')
      e.pending={id:q.id,amount:q.amount,name:q.name,slot:q.slot===1?1:0};
    return e;
  }
  function toggle(e,item){
    if(e.on[item.group]===item.id)delete e.on[item.group];
    else e.on[item.group]=item.id;
  }
  function transact(slot,action,id){
    return PCArcade.update(profiles=>{
      const p=profiles[slot],e=p.extras??=empty(),item=items.get(id);
      let cost;
      if(action==='level'){
        return sections.get('levels').upgrade(p,Number(id));
      }
      if(!item||item.section==='mods'&&slot!==0)return false;
      const n=e.owned[id]||0;
      if(action==='use'){
        if(!n||item.section==='mods'||item.section==='emotes')return false;
        toggle(e,item);return true;
      }
      if(action==='consume'){
        if(!n||item.section!=='mods')return false;
        e.owned[id]--;return true;
      }
      if(action==='grow'&&item.section==='pets'&&n>0&&n<4)cost=sections.get('pets').price(n);
      else if(action==='buy'&&(!n||item.section==='mods'&&n<99))cost=item.cost;
      if(!cost||p.balance<cost)return false;
      p.balance-=cost;e.owned[id]=n+1;
      if(!['mods','emotes'].includes(item.section))e.on[item.group]=id;
      return true;
    });
  }
  // Whitelist equipment on both sides. A wire look never includes the wallet.
  function pack(p,home=false){
    const e=p.extras;
    if(!e)return '';
    const ids=Object.values(e.on).filter(id=>home||items.get(id)?.section!=='home');
    return [e.levels[p.equipped]||1,e.owned[e.on.pet]||0,...ids].join('.');
  }
  function unpack(s){
    const a=typeof s==='string'&&s.length<400?s.split('.'):[];
    const look={level:/^[1-5]$/.test(a[0])?Number(a[0]):1,stage:/^[1-4]$/.test(a[1])?Number(a[1]):1};
    for(let i=2;i<a.length;i++){
      const item=items.get(a[i]);
      if(item&&!['mods','emotes'].includes(item.section))look[item.group]=item.id;
    }
    return look;
  }
  const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
  function star(g,x,y,c,r=1){
    rect(g,x-r,y,r*2+1,1,c);rect(g,x,y-r,1,r*2+1,c);rect(g,x,y,1,1,'#fff');
  }
  function pixels(g,x,y,rows,pal){
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch])rect(g,x+i,y+j,1,1,pal[ch])}));
  }
  return {add,items,sections,empty,clean,transact,pack,unpack,rect,star,pixels};
})();
