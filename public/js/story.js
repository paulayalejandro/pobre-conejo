/* Forest campaign. The arcade passes in shared controls, movement and pixel art. */
const PCStory = ({ cx, W, H, BK, heroArt, CAR, ARROW, ANCH, LINK, mkB, drawB, drawSaw, blit,
  ballSpr, pixmap, down, moveB, animateB, hits, clamp, fmtT, esc, store, show, hud,
  bankAdd, gravity, burst, clearEffects, stepEffects, drawEffects, sfx, setScene, menu }) => {
  const { levels, tileSize: tile, load } = PCLevels;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const progressKey = 'pc-story-forest';
  const emptyProgress = () => ({ completed: [], seeds: [], intro: false });
  let progress;
  try {
    const saved = JSON.parse(store.get(progressKey, '{}'));
    const validIds = ids => levels.filter(level => Array.isArray(ids) && ids.includes(level.id)).map(level => level.id);
    progress = { completed: validIds(saved.completed), seeds: validIds(saved.seeds), intro: saved.intro === true };
  } catch {
    progress = emptyProgress();
  }

  let scene = null;
  let run = null;
  let page = 0;
  let hudText = '';
  const intro = [
    'El conejo se quedó dormido vigilando la cesta de semillas doradas. Soñaba que vigilaba la cesta.',
    'El Barón Topo salió de un túnel, robó la cesta y encerró a los conejitos en burbujas.',
    'Al despertar, el conejo encontró huellas hacia el bosque. «Primero los conejitos. Luego hablamos de mi turno de vigilancia».'
  ];
  const hints = [
    [[4, 'Muévete con ← → o A / D'], [19, 'Salta con ↑, W o espacio'], [37, 'Pulsa otra vez en el aire']],
    [[15, 'Los muelles te lanzan muy alto'], [33, 'Espera a que llegue la plataforma']],
    [[27, 'Pisa el interruptor para abrir la puerta'], [56, 'Deja la caja sobre la placa y salta por encima']],
    [[38, 'Usa el muelle para cruzar'], [59, 'Cascarroca · pisa los pulsadores 1, 2 y 3']]
  ];
  const mole = pixmap([
    '......yyyyyy......', '....yyyyyyyyyy....', '...yyhyyyyyhhhh...', '..yyyyyyyyyyyyyy..',
    '..hhhhhhhhhhhhhh..', '..bbbbbbbbbbbbbb..', '.bbbkkbbbbkkbbbbb.', '.bbbbbppppbbbbbbb.',
    '.bbbbppppppbbbbbb.', 'bbbbbppnnppbbbbbbb', 'bdbbbppppppbbbbddb',
    '.ddbbbbbbbbbbbddd.', '..dddddddddddddd..', '...dd........dd...'
  ], { y: '#f5bc4f', h: '#a76928', b: '#835367', d: '#593c56', p: '#e0a591', n: '#56344c', k: '#241a2c' });
  const baron = pixmap([
    '...y..y..y....', '...yyyyyyy....', '....ggggg.....', '..bbbbbbbbbb..',
    '..bbkkbbkkbb..', '.bbbbppppbbbb.', '.bbbppnnppbbb.', '..bbbbbbbbbb..',
    '..rrrrrrrrrr..', '.rrrrrryrrrrr.', '.rrddddddddrr.', '...dd....dd...'
  ], { y: '#f6c451', g: '#b48036', b: '#714e69', k: '#241a2c', p: '#dfa28c',
    n: '#56344c', r: '#8a3558', d: '#593c56' });
  const fern = pixmap(['..g..g...', '.gg..gg..', 'g.g..g.g.', '...gg....', '....g....'],
    { g: '#247a54' });
  const fungus = pixmap(['..rr...', '.rrhr..', 'rrrrrr.', '...p...', '..pp...'],
    { r: '#ad5d5e', h: '#edb4a1', p: '#e5c4a4' });
  const seed = pixmap(['...l.', '..lyl', '.lyy.', '.yd..', 'yd...'], { l: '#fff2a5', y: '#ffcb3d', d: '#cf8827' });
  const button = (action, text, { hot = false, disabled = false } = {}) =>
    `<button data-a="story-${action}"${hot ? ' class="hot"' : ''}${disabled ? ' disabled' : ''}>${esc(text)}</button>`;
  const unlocked = index => index === 0 || progress.completed.includes(levels[index - 1].id);
  const save = () => store.set(progressKey, JSON.stringify(progress));
  const remember = (field, id) => {
    if (!progress[field].includes(id)) {
      progress[field].push(id);
      save();
    }
  };

  function screen(next) {
    scene = next;
    setScene(scene, run?.carrots ?? 0);
    show(next === 'play' ? null : 'story');
    hudText = '';
  }

  function start(index, retry = false) {
    const level = levels[index];
    const { width, height, tiles } = load(level);
    const get = symbol => tiles[symbol] ?? [];
    const top = point => ({ x: point.x + tile / 2, y: point.y + tile });
    const [spawn] = get('S').map(top);
    const rabbit = Object.assign(mkB(0), spawn, { act: 1, inv: 0, airJump: true, held: down('all', 'j') });
    const plates = [...get('q').map(p => ({ ...top(p), latch: true })), ...get('p').map(top)]
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const gates = get('D').sort((a, b) => a.x - b.x || a.y - b.y).map((p, i) =>
      ({ x: p.x, y: 0, w: tile, h: p.y + tile, plate: plates[i] }));
    const boss = get('T').map(p => ({
      ...top(p), health: 3, active: false, time: 0, slab: null, xHome: p.x + tile / 2,
      buttons: ['1', '2', '3'].map(symbol => top(get(symbol)[0]))
    }))[0];
    const ground = get('#');
    const groundPositions = new Set(ground.map(p => p.y * width + p.x));
    run = {
      level, index, width, height, rabbit, boss, gates, plates, time: 0, carrots: 0, found: false,
      collected: retry ? run.collected : new Set(), coins: get('c').map(top),
      x: 0, y: clamp(spawn.y - H * .68, 0, Math.max(0, height - H)),
      ground: ground.map(p => ({ ...p, w: tile, h: tile, grass: !groundPositions.has((p.y - tile) * width + p.x) })),
      ledges: get('=').map(p => ({ ...p, w: tile, h: 5 })),
      movers: get('~').map(p => ({ x: p.x, home: p.x, y: p.y, w: 30, h: 5, dx: 0 })),
      springs: get('J').map(top),
      spikes: get('^').map(p => ({ x: p.x + 1, y: p.y + 7, w: 14, h: 9 })),
      hazards: ['v', 'O', 'o', '@'].flatMap(symbol => get(symbol).map(p => ({ ...top(p), symbol }))),
      boxes: get('B').map(p => ({ x: p.x + 1, y: p.y + 2, w: 14, h: 14, vy: 0 })),
      exit: top(get('E')[0]),
      bubble: Object.assign(mkB(1), top(get('R')[0]), { act: 1, mode: 2 }),
      seed: top(get('*')[0]),
      bossGate: get('K').map(p => ({ x: p.x, y: 0, w: tile, h: p.y + tile }))[0]
    };
    clearEffects();
    screen('play');
  }

  function action(name) {
    if (name === 'open') screen(progress.intro ? 'map' : 'intro');
    if (name === 'intro') { page = 0; screen('intro'); }
    if (name === 'page' && scene === 'intro') {
      if (++page < intro.length) show('story');
      else action('skip');
    }
    if (name === 'skip' && scene === 'intro') {
      progress.intro = true;
      save();
      screen('map');
    }
    if (name === 'map') screen('map');
    if (name === 'menu') {
      scene = run = null;
      clearEffects();
      menu();
    }
    if (name === 'results' && scene === 'rescue') screen('results');
    const index = levels.findIndex(level => name === level.id);
    if (index >= 0 && unlocked(index)) start(index);
  }

  function key(event) {
    if (scene === 'intro' && event.code === 'Escape') {
      event.preventDefault();
      action('skip');
    } else if (scene === 'play' && event.code === 'Escape') {
      event.preventDefault();
      action('map');
    }
  }

  function overlay() {
    if (scene === 'intro') return `<h2>El Barón Topo y los conejitos perdidos</h2>
      <canvas id="story-vignette" width="136" height="70" aria-hidden="true"></canvas><p>${esc(intro[page])}</p><div class="story-actions">
      ${button('page', page === intro.length - 1 ? 'Al bosque' : 'Siguiente viñeta', { hot: true })}
      ${button('skip', 'Saltar intro') }</div><p class="small">Esc para saltar</p>`;
    if (scene === 'map') return `<h2>Mundo 1 · Bosque</h2><div class="story-map">
      ${levels.map((level, index) => {
        const badges = [progress.completed.includes(level.id) ? 'Rescatado' : '', progress.seeds.includes(level.id) ? 'Semilla' : ''].filter(Boolean);
        return button(level.id, `${level.id} · ${level.title}${badges.length ? ' · ' + badges.join(' · ') : ''}`,
          { disabled: !unlocked(index) });
      }).join('')}</div><div class="story-actions">${button('intro', 'Ver historia')}${button('menu', 'Menú')}</div>`;
    if (scene === 'rescue') return `<h2>¡${esc(run.level.rabbit)} a salvo!</h2>
      <p><b>${esc(run.level.rabbit)}</b> · ${esc(run.level.line)}</p>
      <p><b>Conejo</b> · ${esc(run.level.reply)}</p>${button('results', 'Continuar', { hot: true })}`;
    const next = levels[run.index + 1];
    return `<h2>${next ? 'Nivel completado' : '¡Bosque completado!'}</h2>
      <p>${fmtT(run.time)} · ${run.carrots} zanahorias · ${run.found ? 'Semilla encontrada' : 'Semilla sin encontrar'}</p>
      ${next ? '' : '<p><b>Miga</b> · El Barón llevó la cesta a la Fábrica. ¡Las chimeneas echan humo dorado!</p><p><b>Conejo</b> · Y yo que pensé que olía a tostadas.</p>'}
      <div class="story-actions">${next ? button(next.id, 'Siguiente nivel', { hot: true }) : ''}${button('map', 'Mapa del bosque')}</div>`;
  }

  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const body = b => ({ x: b.x - 3.5, y: b.y - 10, w: 7, h: 10 });
  const near = (b, p, radius = 11) => Math.hypot(b.x - p.x, b.y - p.y) < radius;

  function moveBox(box, dx, dy, solids) {
    box.x += dx;
    box.y += dy;
    const contacts = solids.filter(p => overlaps(box, p));
    for (const p of contacts) {
      if (dx) box.x = dx > 0 ? Math.min(box.x, p.x - box.w) : Math.max(box.x, p.x + p.w);
      if (dy) box.y = dy > 0 ? Math.min(box.y, p.y - box.h) : Math.max(box.y, p.y + p.h);
    }
    return contacts.length > 0;
  }

  function stepRabbit(dt, solids) {
    const b = run.rabbit;
    if (b.on) b.airJump = true;
    const drop = moveB(b, dt, true);
    if (drop && b.on && b.platform) {
      b.drop = .2;
      b.on = false;
    }
    b.drop -= dt;
    const dx = b.vx * dt + (b.on ? b.platform?.dx ?? 0 : 0);
    b.x = clamp(b.x + dx, 4, run.width - 4);
    for (const box of run.boxes) {
      if (dx && overlaps(body(b), box)) {
        const shift = dx > 0 ? b.x + 3.5 - box.x : b.x - 3.5 - box.x - box.w;
        moveBox(box, shift, 0, [...solids, ...run.boxes.filter(other => other !== box)]);
      }
    }
    const walls = [...solids, ...run.boxes];
    for (const wall of walls.filter(p => overlaps(body(b), p))) {
      if (dx) b.x = dx > 0 ? Math.min(b.x, wall.x - 3.5) : Math.max(b.x, wall.x + wall.w + 3.5);
    }
    b.vy = Math.min(b.vy + gravity * dt, 420);
    const prev = b.y;
    b.y += b.vy * dt;
    b.on = false;
    b.platform = null;
    if (b.vy >= 0) {
      const floors = b.drop > 0 ? walls : [...walls, ...run.ledges, ...run.movers];
      let floor;
      for (const p of floors) {
        if (b.x + 3.5 > p.x && b.x - 3.5 < p.x + p.w && prev <= p.y + .01 && b.y >= p.y
          && (!floor || p.y < floor.y)) floor = p;
      }
      if (floor) {
        b.y = floor.y;
        b.vy = 0;
        b.on = true;
        b.spring = false;
        if (!walls.includes(floor)) b.platform = floor;
        if (run.springs.some(p => near(b, p, 8))) {
          b.vy = -585;
          b.spring = b.airJump = true;
          b.on = false;
          b.co = 0;
          sfx('jump');
        }
      }
    } else {
      for (const p of walls.filter(p => overlaps(body(b), p) && prev - 10 >= p.y + p.h)) {
        b.y = Math.max(b.y, p.y + p.h + 10);
        b.vy = 0;
      }
      if (b.y < 10) { b.y = 10; b.vy = 0; }
    }
    animateB(b, dt);
  }

  function hazardPose(h) {
    const t = run.time;
    const { x, y, symbol } = h;
    if (symbol === 'v') {
      const age = (t + x / 100) % 3.8;
      return { x, y: y - 144 + 40 * age ** 2, kind: age < .5 ? 'warning' : 'arrow', visible: age < 1.94 };
    }
    if (symbol === 'O') return { x: x + 23 * Math.sin(t * 2.2), y: y - 9, radius: 11, rot: t * 5 };
    if (symbol === 'o') return { x: x + 20 * Math.sin(t * 2.1), y: y - 9 - 39 * Math.abs(Math.sin(t * 2.6)), radius: 5 };
    return { x: x + 36 * Math.sin(t * 2.1), y: y - 20 + 36 * Math.cos(t * 2.1), radius: 12, ax: x, ay: y - 20 };
  }

  function bossPose(boss) {
    if (boss.slab) return { x: boss.slab.x, y: boss.y - 16 };
    const t = boss.time % 6;
    if (t >= 3 && t < 4.65) return { x: boss.xHome + 76 * (t - 3) / 1.65 - 38, y: boss.y + 13, dug: true };
    const x = t >= 4.65 ? boss.xHome + 38 * Math.max(0, 1 - (t - 4.65) / .95) : boss.xHome;
    return { x, y: boss.y - 16 };
  }

  function bossRocks(boss) {
    if (boss.slab) return [];
    const t = boss.time % 6;
    return [-1, 1].flatMap(dir => [0, .55].flatMap(delay => {
      const age = t - .8 - delay;
      if (age < 0 || age > 1.8) return [];
      const y = boss.y - 22 - age * 130 + age ** 2 * 134;
      return y > boss.y ? [] : [{ x: boss.xHome + dir * (12 + age * 125), y, radius: 5 }];
    }));
  }

  function circleHit(p) {
    return hits(run.rabbit, { k: 2 }, { c: [[p.x, p.y, p.radius]] });
  }

  function stepBoss(dt) {
    const boss = run.boss;
    const b = run.rabbit;
    if (!boss?.health || (!boss.active && b.x < boss.buttons[0].x - 100)) return false;
    boss.active = true;
    boss.time += dt;
    if (boss.slab) {
      const slab = boss.slab;
      slab.age += dt;
      if (slab.age >= .9) {
        burst(slab.x, boss.y - 24, '#f5bc4f', 14);
        sfx('hit');
        boss.health--;
        boss.slab = null;
        boss.time = 0;
        return circleHit({ x: slab.x, y: boss.y - 9, radius: 19 });
      }
      return false;
    }
    const pose = bossPose(boss);
    const button = boss.buttons[3 - boss.health];
    if (near(b, button, 9) && !pose.dug) {
      boss.slab = { x: pose.x, age: 0 };
      sfx('warn');
      return false;
    }
    return (!pose.dug && circleHit({ ...pose, radius: 19 })) || bossRocks(boss).some(circleHit);
  }

  function rescue() {
    remember('completed', run.level.id);
    burst(run.bubble.x, run.bubble.y - 6, '#bff3ff', 16);
    sfx('rev');
    screen('rescue');
  }

  function step(dt) {
    stepEffects(dt);
    if (scene !== 'play') return;
    const b = run.rabbit;
    run.time += dt;
    for (const p of run.movers) {
      const next = p.home + 34 * Math.sin(run.time * 1.65);
      p.dx = next - p.x;
      p.x = next;
    }
    for (const plate of run.plates) {
      plate.active = plate.latch
        ? plate.active || near(b, plate, 8)
        : run.boxes.some(box => Math.abs(box.x + box.w / 2 - plate.x) < 10 && Math.abs(box.y + box.h - plate.y) < 1);
    }
    const solids = [...run.ground, ...run.gates.filter(g => !g.plate.active)];
    if (run.boss?.health) solids.push(run.bossGate);
    for (const box of run.boxes) {
      box.vy = Math.min(box.vy + gravity * dt, 350);
      if (moveBox(box, 0, box.vy * dt, solids)) box.vy = 0;
    }
    stepRabbit(dt, solids);
    const hit = run.spikes.some(p => overlaps(body(b), p)) || run.hazards.some(h => {
      const p = hazardPose(h);
      if (p.kind === 'warning' || p.visible === false) return false;
      if (p.kind === 'arrow') return overlaps(body(b), { x: p.x - 1, y: p.y - 12, w: 2, h: 12 });
      return circleHit(p);
    }) || stepBoss(dt);
    if (hit || b.y > run.height + 24) {
      sfx('hit');
      start(run.index, true);
      return;
    }
    for (const [index, coin] of run.coins.entries()) {
      if (!coin.taken && near(b, coin, 12)) {
        coin.taken = true;
        run.carrots++;
        if (!run.collected.has(index)) {
          run.collected.add(index);
          bankAdd(1);
        }
        burst(coin.x, coin.y - 7, '#f28c28', 8);
        sfx('car');
      }
    }
    if (!run.found && near(b, run.seed)) {
      run.found = true;
      remember('seeds', run.level.id);
      burst(run.seed.x, run.seed.y - 7, '#ffd23f', 14);
      sfx('gold');
    }
    if (!run.boss?.health && near(b, run.bubble, 18)) rescue();
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 7);
    run.x += (clamp(b.x - W * .42, 0, Math.max(0, run.width - W)) - run.x) * follow;
    run.y += (clamp(b.y - H * .68, 0, Math.max(0, run.height - H)) - run.y) * follow;
    run.bubble.an = run.time;
    setScene(scene, run.carrots);
  }

  function rect(color, x, y, w, h) {
    cx.fillStyle = color;
    cx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function label(text, x, y) {
    cx.fillStyle = '#192c25';
    cx.font = 'bold 8px monospace';
    cx.fillText(text, x + 1, y + 1);
    cx.fillStyle = '#fff4bd';
    cx.fillText(text, x, y);
  }

  function drawBoss(boss) {
    for (const [index, p] of boss.buttons.entries()) {
      rect(index < 3 - boss.health ? '#5d8a57' : '#f7be52', p.x - 8, p.y - 3, 16, 3);
      label(String(index + 1), p.x - 3, p.y - 7);
    }
    if (!boss.health) return;
    const pose = bossPose(boss);
    if (pose.dug) {
      rect('#d19b54', pose.x - 13, boss.y - 3, 26, 3);
      for (let i = 0; i < 4; i++) rect('#805038', pose.x - 12 + i * 7, boss.y - 5 - i % 2, 4, 3);
    } else {
      cx.drawImage(mole, Math.round(pose.x - mole.width), Math.round(pose.y - mole.height), mole.width * 2, mole.height * 2);
    }
    for (const rock of bossRocks(boss)) blit(ballSpr(5, 0), rock.x, rock.y);
    if (boss.slab) {
      const { x, age } = boss.slab;
      label('▼', x - 3, boss.y - 62);
      const y = boss.y - 100 + 72 * clamp((age - .45) / .45, 0, 1);
      rect('#62391f', x - 17, y, 34, 10);
      rect('#c88444', x - 15, y + 1, 30, 5);
    }
    label('CASCARROCA · ' + boss.health, pose.x - 32, boss.y - 41);
  }

  function drawIntro() {
    const panel = document.querySelector('#story-vignette');
    if (!panel || panel.dataset.drawn) return;
    panel.dataset.drawn = 'true';
    const g = panel.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(BK, 92, 63, 136, 70, 0, 0, 136, 70);
    const art = page === 1 ? baron : heroArt;
    g.drawImage(art, 35, 29, art.width * 2, art.height * 2);
    if (page === 1) {
      g.strokeStyle = '#e8fbff';
      g.beginPath();
      g.arc(100, 46, 14, 0, Math.PI * 2);
      g.stroke();
      g.drawImage(heroArt, 92, 37);
    }
    if (page === 0) {
      g.fillStyle = '#935135';
      g.fillRect(85, 49, 22, 12);
      g.drawImage(seed, 90, 43);
      g.drawImage(seed, 97, 44);
      g.fillStyle = '#fff';
      g.font = 'bold 10px monospace';
      g.fillText('Z z', 51, 29);
    }
    if (page === 2) {
      g.fillStyle = '#735035';
      for (let i = 0; i < 5; i++) g.fillRect(72 + i * 9, 60 - i * 2, 5, 3);
    }
  }

  function draw() {
    cx.imageSmoothingEnabled = false;
    const showRun = scene === 'play' || scene === 'rescue' || scene === 'results';
    const parallax = showRun ? Math.round(run.x / 3) : 0;
    const start = Math.floor(parallax / W);
    for (let i = start; i <= start + 1; i++) {
      cx.save();
      const flipped = i % 2 !== 0;
      cx.translate(i * W - parallax + (flipped ? W : 0), 0);
      if (flipped) cx.scale(-1, 1);
      cx.drawImage(BK, 0, 0);
      cx.restore();
    }
    if (scene === 'intro') drawIntro();
    if (!showRun) return;
    cx.save();
    cx.translate(-Math.round(run.x), -Math.round(run.y));
    const visible = p => p.x + (p.w ?? 0) >= run.x - 30 && p.x <= run.x + W + 30;
    for (const p of run.ground.filter(visible)) {
      rect('#9a5c2c', p.x, p.y, tile, tile);
      rect('#b9773f', p.x + 2, p.y + 7, 10, 4);
      if (p.grass) {
        rect('#285b39', p.x, p.y, tile, 5);
        rect('#72d271', p.x, p.y, tile, 2);
        const column = p.x / tile;
        if (column % 7 === 0) blit(fern, p.x + 4, p.y - 4);
        if (column % 13 === 1) blit(fungus, p.x + 10, p.y - 4);
      }
    }
    for (const p of [...run.ledges, ...run.movers].filter(visible)) {
      rect('#192c25', p.x, p.y, p.w, 6);
      rect(p.dx === undefined ? '#63c66c' : '#5bd7df', p.x, p.y, p.w, 3);
    }
    for (const p of run.spikes.filter(visible)) {
      for (let i = 0; i < 3; i++) for (let y = 0; y < 8; y++) {
        const half = Math.floor(y / 3);
        rect('#ece1e3', p.x + 2 + i * 5 - half, p.y + y, half * 2 + 1, 1);
      }
    }
    for (const p of run.springs.filter(visible)) {
      rect('#20616c', p.x - 6, p.y - 4, 12, 4);
      rect('#65f2df', p.x - 8, p.y - 7, 16, 3);
    }
    for (const p of run.plates.filter(visible)) rect(p.active ? '#8ffc8d' : '#ffc352', p.x - 8, p.y - 3, 16, 3);
    const gates = [...run.gates.filter(g => !g.plate.active)];
    if (run.boss?.health) gates.push(run.bossGate);
    for (const p of gates.filter(visible)) {
      rect('#4b313b', p.x, p.y, p.w, p.h);
      for (let x = 1; x < p.w; x += 5) rect('#a37565', p.x + x, p.y, 2, p.h);
    }
    for (const p of run.boxes.filter(visible)) {
      rect('#633924', p.x, p.y, p.w, p.h);
      rect('#bb7c45', p.x + 2, p.y + 2, 10, 10);
      for (let n = 2; n < 12; n++) rect('#80513d', p.x + n, p.y + n, 2, 1);
    }
    for (const h of run.hazards.filter(visible)) {
      const p = hazardPose(h);
      if (p.visible === false) continue;
      if (p.kind === 'warning') label('▼', p.x - 2, h.y - 60);
      else if (p.kind === 'arrow') cx.drawImage(ARROW, Math.round(p.x) - 2, Math.round(p.y) - 15);
      else if (p.rot !== undefined) drawSaw(p);
      else {
        if (p.ax !== undefined) {
          for (let i = 1; i < 6; i++) blit(LINK, p.ax + (p.x - p.ax) * i / 6, p.ay + (p.y - p.ay) * i / 6);
          blit(ANCH, p.ax, p.ay);
        }
        blit(ballSpr(p.radius, p.radius === 5 ? 4 : 0), p.x, p.y);
      }
    }
    for (const p of run.coins.filter(visible)) if (!p.taken) blit(CAR, p.x, p.y - 7);
    if (!run.found) blit(seed, run.seed.x, run.seed.y - 6);
    if (run.boss) drawBoss(run.boss);
    for (const [column, text] of hints[run.index] ?? []) {
      if (visible({ x: column * tile, w: 220 })) label(text, column * tile, run.exit.y - 74);
    }
    rect('#60391f', run.exit.x + 17, run.exit.y - 26, 2, 26);
    rect('#f6c251', run.exit.x + 19, run.exit.y - 26, 11, 8);
    if (scene === 'play') drawB(run.bubble);
    drawB(run.rabbit);
    drawEffects();
    cx.restore();
  }

  function drawHud(bank) {
    const text = scene === 'play'
      ? `${run.level.id} · ${fmtT(run.time)} · ${run.carrots} zanahorias`
      : 'Modo historia';
    const status = text + ' · Banco: ' + bank;
    if (hudText === status) return;
    hudText = status;
    let info = hud.querySelector('.story-status');
    if (!info) {
      hud.innerHTML = '<span class="story-status"></span><button type="button" class="mute story-back">Mapa</button>';
      hud.querySelector('.story-back').addEventListener('click', () => action('map'));
      info = hud.querySelector('.story-status');
    }
    info.textContent = status;
    hud.querySelector('.story-back').hidden = scene !== 'play';
  }

  return { action, key, overlay, step, draw, drawHud, get active() { return scene !== null; },
    get run() { return run; } };
};
