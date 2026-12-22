/* Arcade cosmetics and local profiles. Keep saved and network IDs stable when retiring designs. */
window.PCArcade = (() => {
  const COST = 100;
  const KEY = 'pc-arcade-profiles';
  // Each family has its own costume and ten named, individually decorated variants.
  const families = [
    ['Espacio', '#dce7f3', '#7587a9', '#77ebff', true, [
      'Piloto lunar','Cometa azul','Cartógrafo de Marte','Capitán Saturno','Vigía de Orión',
      'Mecánica orbital','Buscador de meteoritos','Explorador de Europa','Tripulante Sol','Cazador de eclipses']],
    ['Nieve', '#edfaff', '#83b9d1', '#a7eaff', true, [
      'Guía de la ventisca','Copo de medianoche','Patinador polar','Yeti de bolsillo','Pastor de renos',
      'Guardia del glaciar','Esquiador alpino','Muñeco de nieve','Exploradora ártica','Viajero de la aurora']],
    ['Bosque', '#d6ae77', '#92603c', '#9cda6e', false, [
      'Guardabosques','Bellota errante','Sombrero de seta','Hojarasca','Cuidador de luciérnagas',
      'Jardinero del musgo','Hada de helecho','Recolectora de moras','Dríada del roble','Mensajero de primavera']],
    ['Océano', '#80ddde', '#428eac', '#8ef8ed', true, [
      'Buzo de coral','Capitana Marea','Corsario de perlas','Náufrago de algodón','Medusa luminosa',
      'Guía del arrecife','Faro ambulante','Caballito de mar','Surfero de espuma','Guardián abisal']],
    ['Volcán', '#ffbc8f', '#b75546', '#ff8b45', true, [
      'Herrero de lava','Fénix de ceniza','Ascua saltarina','Dragón de escoria','Herrera de obsidiana',
      'Cartógrafo del cráter','Rescatista de magma','Duende de azufre','Minera de rubíes','Sol de medianoche']],
    ['Repostería', '#ffdfc8', '#be7d76', '#ff94cc', false, [
      'Maestra del merengue','Trufa de cacao','Galleta crujiente','Chef de fresa','Donut con confeti',
      'Panadero de canela','Menta glaseada','Pastel de arándanos','Caramelo salado','Bizcocho de limón']],
    ['Inventos', '#d0d5df', '#687187', '#bcdfff', false, [
      'Autómata de cuerda','Radar de bolsillo','Reparador de vías','Chatarrera brillante','Robot jardinero',
      'Probador de propulsores','Operador de grúa','Telégrafo ambulante','Circuito curioso','Ingeniera de relojes']],
    ['Fantasía', '#d5b9ef', '#8867b7', '#dd93ff', true, [
      'Hechicera de estrellas','Aprendiz de runas','Paladín del trébol','Duende de cristal','Oráculo del valle',
      'Guardián del grimorio','Hada del crepúsculo','Bardo del viento','Invocadora de faroles','Alquimista carmesí']],
    ['Música', '#ffe4ad', '#be8059', '#f8ae73', false, [
      'Director de orquesta','Tambor de desfile','Conejo del jazz','Estrella del sintetizador','Cantante de tango',
      'Bajista del garaje','Violinista nocturna','DJ de la madriguera','Saxofón dorado','Pianista de festival']],
    ['Deportes', '#ead0ba', '#9d7062', '#f5e380', false, [
      'Capitana de pista','Saltador de vallas','Portera relámpago','Entrenador de recreo','Campeón de patineta',
      'Velocista de montaña','Bateadora del parque','Ciclista del bosque','Boxeador de espuma','Árbitra del campeonato']]
  ];
  const emblems = [
    ['.#.','###','.#.'], ['##.','###','.##'], ['#.#','.##','.#.'],
    ['#.#','###','###'], ['#..','###','..#'], ['###','#.#','###'],
    ['.#.','##.','.##'], ['##.','.#.','.##'], ['..#','.##','###'], ['.#.','#.#','.#.']
  ];
  const accents = ['#fff0aa','#b0e6ff','#ff9e89','#ceaaff','#ffd163','#8cf1a3','#ffaad3','#85ebea','#ffbb77','#f7f6ff'];
  // One random draw among visually near-identical outfits, shared by every installation.
  // Never reuse a retired ID. Old clients and existing collections resolve to the survivor.
  const retired = new Map([
    [5,1],[7,1],[9,3],[11,19],[13,19],[17,19],[23,29],[25,21],[27,29],[39,33],
    [41,47],[43,47],[49,47],[55,51],[57,53],[59,53],[61,67],[63,67],[65,67],[69,67],
    [71,77],[73,77],[75,77],[79,77],[85,81],[87,81],[89,83],[95,91]
  ]);
  const catalogue = families.flatMap(([family, fur, shade, trim, trail, names], outfit) =>
    names.map((name, mark) => ({
      id: outfit * 10 + mark + 1, name, family, fur, shade, trim, outfit, mark,
      accent: accents[(mark + outfit * 3) % accents.length], trail: trail && mark % 3 !== 2
    }))
  ).filter(item => !retired.has(item.id)).concat(PCWorldSkins.list,PCIslandSkins.list,PCTenIslands.list);
  const byId = new Map(catalogue.map(item => [item.id,item]));
  const skin = id => byId.get(retired.get(id) ?? id) || null;

  // Outfits use separate silhouettes and accessories on top of the animated bunny frames.
  function dress(canvas, design, frame=0) {
    if (design.tenIslands) return PCTenIslands.sprite(canvas,design,frame);
    if (design.island) return PCIslandSkins.sprite(design,frame,0);
    if (design.world) return PCWorldSkins.dress(canvas,design,frame);
    const g = canvas.getContext('2d');
    const ink = '#20192c';
    const { trim, accent, outfit, mark } = design;
    const rect = (color,x,y,w,h) => {
      g.fillStyle = color;
      g.fillRect(x,y,w,h);
    };
    switch (outfit) {
      case 0: // helmet, visor and oxygen pack
        rect(ink,4,5,12,8); rect(trim,5,6,10,6); rect('#29425d',8,7,7,4); rect(accent,12,7,2,1);
        rect(ink,1,10,4,5); rect(trim,2,11,2,3);
        break;
      case 1: // pointed wool cap and scarf
        rect(ink,5,1,8,7); rect(trim,6,2,6,5); rect(accent,8,0,3,2);
        rect(ink,4,10,8,3); rect(accent,5,10,7,2); rect(trim,3,11,2,4);
        break;
      case 2: // leaf hood and satchel
        rect(ink,3,4,10,5); rect(trim,4,5,8,3); rect(accent,6,2,2,3);
        rect(ink,4,10,5,5); rect('#996047',5,11,3,3);
        break;
      case 3: // goggles, snorkel and fins
        rect(ink,8,6,8,5); rect(trim,9,7,6,3); rect('#2f6786',11,7,4,2);
        rect(accent,6,3,2,7); rect(ink,5,2,3,2); rect(trim,1,14,5,2);
        break;
      case 4: // horns and ember armor
        rect(ink,5,2,3,5); rect(ink,12,1,3,6); rect(trim,6,3,2,3); rect(accent,12,2,2,4);
        rect(ink,2,10,8,5); rect(trim,3,11,6,3); rect(accent,1,11,2,2);
        break;
      case 5: // toque, cherry and apron
        rect(ink,4,1,10,6); rect('#fff5ec',5,2,8,4); rect(accent,8,0,2,2);
        rect(ink,6,11,6,5); rect(trim,7,12,4,3);
        break;
      case 6: // antenna, steel plates and jaw hinge
        rect(ink,7,2,3,6); rect(accent,7,1,3,2); rect(ink,5,6,11,6);
        rect(trim,6,7,9,4); rect('#536681',10,8,4,2); rect(ink,3,12,7,3); rect(trim,4,12,5,2);
        break;
      case 7: // pointed hat and cape
        rect(ink,7,0,4,7); rect(trim,8,1,2,5); rect(ink,3,5,13,3); rect(trim,4,5,11,2);
        rect(ink,1,10,7,6); rect('#553784',2,10,5,5); rect(accent,6,10,2,2);
        break;
      case 8: // headphones and stage jacket
        rect(ink,5,3,9,2); rect(trim,5,4,2,6); rect(ink,4,6,4,5); rect(accent,5,7,2,3);
        rect(ink,4,11,7,4); rect(trim,5,11,5,3);
        break;
      case 9: // visor, running vest and shoes
        rect(ink,5,4,10,4); rect(trim,6,5,9,2); rect(accent,12,6,4,2);
        rect(ink,4,10,8,5); rect(trim,5,11,6,3); rect(accent,5,15,3,1); rect(accent,10,15,3,1);
        break;
    }
    // Distinct accessories within each outfit family.
    switch (mark) {
      case 0: rect(ink,0,9,3,6); rect(accent,1,10,2,4); break; // backpack
      case 1: rect(ink,6,0,6,3); rect(accent,7,0,1,2); rect(accent,10,0,1,2); break; // crown
      case 2: rect(ink,2,12,3,4); rect(accent,3,13,1,3); rect(trim,1,14,2,1); break; // utility pouch
      case 3: rect(ink,8,7,8,3); rect(accent,9,7,2,2); rect(accent,13,7,2,2); break; // goggles
      case 4: rect(ink,1,8,4,4); rect(accent,2,8,2,3); rect(trim,1,10,1,3); break; // bow
      case 5: rect(ink,0,4,3,7); rect(accent,1,5,1,4); rect(trim,0,9,3,2); break; // side pennant
      case 6: rect(ink,1,10,4,5); rect(trim,2,10,3,4); rect(accent,0,12,2,2); break; // shoulder wing
      case 7: rect(ink,12,2,3,4); rect(accent,13,1,1,4); rect(trim,14,2,1,2); break; // feather
      case 8: rect(ink,0,11,3,4); rect(trim,1,12,2,2); rect(accent,0,15,2,1); break; // tail charm
      case 9: rect(ink,11,5,5,3); rect(accent,12,6,4,1); rect('#fff',15,5,1,1); break; // visor lamp
    }
    // A different patch on every variant within a family.
    rect(ink,3,9,5,5);
    emblems[mark].forEach((row,y) => [...row].forEach((pixel,x) => {
      if (pixel === '#') rect(accent,4+x,10+y,1,1);
    }));
    return canvas;
  }

  let memory;
  let storageAvailable = true;
  function read() {
    let saved;
    if (storageAvailable) {
      try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
    }
    return [0,1].map(slot => {
      const current = (saved || memory)?.[slot];
      // Normalise on read. The next locked update persists both the IDs and refund together.
      const savedIds = new Set(Array.isArray(current?.owned) ? current.owned.filter(skin) : []);
      const owned = [...new Set([...savedIds].map(id => skin(id).id))];
      const refund = (savedIds.size - owned.length) * COST;
      const previous = Number.isSafeInteger(current?.balance) ? Math.max(0,current.balance) : 0;
      const balance = Math.min(Number.MAX_SAFE_INTEGER, previous + refund);
      const equipped = skin(current?.equipped)?.id;
      return { ...(current?.extras?{extras:PCShop.clean(current.extras)}:{}), balance, owned, equipped: owned.includes(equipped) ? equipped : 0 };
    });
  }
  function update(change) {
    const write = () => {
      const profiles = read();
      const before = profiles.map(p => p.equipped);
      const result = change(profiles);
      // Remember the previous outfit even on the first change after an upgrade.
      profiles.forEach((p,i) => {
        if(p.equipped===before[i])return;
        const extras=p.extras??=PCShop.empty();
        extras.recent=[...new Set([p.equipped,before[i],...(extras.recent||[])])].slice(0,10);
      });
      memory = profiles;
      if (storageAvailable) {
        try { localStorage.setItem(KEY,JSON.stringify(profiles)); }
        catch { storageAvailable = false; }
      }
      return result;
    };
    // Two tabs from the same origin share the profiles.
    if (!navigator.locks) return Promise.resolve(write());
    let acquired = false;
    return navigator.locks.request(KEY, () => {
      acquired = true;
      return write();
    }).catch(error => {
      if (acquired) throw error;
      return write();
    });
  }
  const credit = amounts => update(profiles => amounts.forEach((amount, slot) => {
    profiles[slot].balance = Math.min(Number.MAX_SAFE_INTEGER, profiles[slot].balance + amount);
  }));
  function buy(slot) {
    return update(profiles => {
      const profile = profiles[slot];
      const locked = catalogue.filter(item => !profile.owned.includes(item.id));
      if (profile.balance < COST || !locked.length) return null;
      const item = locked[Math.floor(Math.random() * locked.length)];
      profile.balance -= COST;
      profile.owned.push(item.id);
      profile.equipped = item.id;
      return item;
    });
  }
  // Pay from a wallet (continues). Resolves true when there was enough.
  const spend = (slot, amount) => update(profiles => {
    const profile = profiles[slot];
    if (!(amount > 0) || profile.balance < amount) return false;
    profile.balance -= amount;
    return true;
  });
  const equip = (slot,id) => update(profiles => {
    const profile = profiles[slot];
    if (id === 0 || profile.owned.includes(id)) profile.equipped = id;
  });
  const toggleFavorite = (slot,id) => update(profiles => {
    const p=profiles[slot];
    if(id!==0&&!p.owned.includes(id))return;
    const extras=p.extras??=PCShop.empty(),list=extras.favorites||[];
    extras.favorites=list.includes(id)?list.filter(n=>n!==id):[id,...list];
  });
  return { COST, catalogue, skin, dress, read, update, credit, buy, spend, equip, toggleFavorite };
})();
