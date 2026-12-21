/* Forest campaign. The arcade passes in shared controls, movement and pixel art. */
const PCStory = ({ cx, W, H, BK, heroArt, CAR, ARROW, ANCH, LINK, mkB, drawB, wearing, drawSaw, blit,
  ballSpr, pixmap, down, moveB, animateB, hits, clamp, fmtT, esc, store, show, hud,
  bankAdd, bankRead, bankMerge, bankCredit, bankSync, gravity, burst, clearEffects, stepEffects, drawEffects, sfx, setScene, menu }) => {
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
  let mapStop = null;
  let mode = 'solo';
  let room = null;
  let opening = null;
  let connected = false;
  let onlineError = '';
  let attempt = 0;
  let online = null;
  const idle = { l: false, r: false, j: false, d: false };
  const host = () => room?.role === 'h';
  const guest = () => room?.role === 'g';
  const readInput = () => ({ l: down('all', 'l'), r: down('all', 'r'), j: down('all', 'j'), d: down('all', 'd') });
  const intro = [
    'El conejo se quedó dormido vigilando la cesta de semillas doradas. Soñaba que vigilaba la cesta.',
    'El Barón Topo salió de un túnel, robó la cesta y encerró a los conejitos en burbujas.',
    'Al despertar, el conejo encontró huellas hacia el bosque. «Primero los conejitos. Luego hablamos de mi turno de vigilancia».'
  ];
  const hints = [
    [[4, 'Muévete con ← → o A / D'], [19, 'Salta con ↑ o W'], [37, 'Pulsa otra vez en el aire']],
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
    setScene(scene, run?.carrots ?? 0, mode === 'local');
    show(next === 'play' ? null : 'story');
    hudText = '';
  }

  function start(index, retry = false) {
    const level = levels[index];
    const { width, height, tiles } = load(level);
    const get = symbol => tiles[symbol] ?? [];
    const top = point => ({ x: point.x + tile / 2, y: point.y + tile });
    const [spawn] = get('S').map(top);
    const players = Array.from({ length: mode === 'solo' ? 1 : 2 }, (_, i) => {
      const set = mode === 'local' ? (i === 0 ? 'story1' : 'story2') : 'all';
      return Object.assign(mkB(i), spawn, {
        x: spawn.x + i * 12, act: 1, inv: 0, airJump: true, set,
        held: host() && i === 1 ? online.input.j : down(set, 'j')
      });
    });
    if (host()) { attempt++; online.input = idle; online.tap = false; online.useTap = false; }
    const plates = [
      ...get('q').map(p => ({ ...top(p), latch: true })),
      ...get('p').map(top),
      ...get('P').map(p => ({ ...top(p), memory: true }))
    ]
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const gates = get('D').sort((a, b) => a.x - b.x || a.y - b.y).map((p, i) =>
      ({ x: p.x, y: 0, w: tile, h: p.y + tile, plate: plates[i] }));
    const puzzle = level.puzzle && {
      ...level.puzzle, mask: 0, wrongUntil: 0, fullMask: (1 << level.puzzle.order.length) - 1,
      pieces: [...level.puzzle.order].map(symbol => ({ ...top(get(symbol)[0]), name: level.puzzle.names[symbol] })),
      signs: get('?').map((p, i) => ({ ...top(p), text: level.puzzle.clues[i] })),
      gate: get('G').map(p => ({ x: p.x, y: 0, w: tile, h: p.y + tile }))[0]
    };
    const boss = get('T').map(p => ({
      ...top(p), health: 3, active: false, time: 0, slab: null, xHome: p.x + tile / 2,
      buttons: ['1', '2', '3'].map(symbol => top(get(symbol)[0]))
    }))[0];
    const ground = get('#');
    const groundPositions = new Set(ground.map(p => p.y * width + p.x));
    run = {
      level, index, width, height, players, rabbit: players[0], boss, gates, plates, puzzle, time: 0, carrots: 0, found: false,
      collected: retry ? run.collected : new Set(), coins: get('c').map(top),
      x: clamp(spawn.x - W * .42, 0, Math.max(0, width - W)), y: clamp(spawn.y - H * .68, 0, Math.max(0, height - H)),
      ground: ground.map(p => ({
        ...p, w: tile, h: tile,
        grass: !groundPositions.has((p.y - tile) * width + p.x),
        leftEdge: p.x === 0 || !groundPositions.has(p.y * width + p.x - tile),
        rightEdge: p.x + tile === width || !groundPositions.has(p.y * width + p.x + tile)
      })),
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
    if (name === 'open') {
      page = 0;
      mapStop = null;
      screen(progress.intro ? 'modes' : 'intro');
    }
    if (name === 'modes') { leave(); screen('modes'); }
    if (name === 'solo' || name === 'local') { mode = name; mapStop = null; screen('map'); }
    if (name === 'online') { onlineError = ''; screen('online'); }
    if (name === 'create' || name === 'join') openRoom(name);
    if (name === 'intro') { page = 0; screen('intro'); }
    if (name === 'page' && scene === 'intro') {
      if (++page < intro.length) show('story');
      else action('skip');
    }
    if (name === 'skip' && scene === 'intro') {
      progress.intro = true;
      save();
      screen('modes');
    }
    if (name === 'map' && !guest()) {
      mapStop = scene === 'play' ? run.level.id : null;
      screen('map');
    }
    if (name === 'menu') {
      leave();
      scene = run = null;
      clearEffects();
      menu();
    }
    if (name === 'results' && scene === 'rescue') screen('results');
    const index = levels.findIndex(level => name === level.id);
    if (index >= 0 && unlocked(index) && (!room || host() && connected)) start(index);
  }

  function leave() {
    opening = null;
    room?.leave();
    room = null;
    online = null;
    connected = false;
  }

  async function openRoom(action) {
    if (scene !== 'online') return;
    const creating = action === 'create';
    const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const code = creating
      ? Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')
      : document.querySelector('#story-code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
      onlineError = 'El código son cuatro letras.';
      screen('online');
      return;
    }
    const request = {};
    opening = request;
    screen('connecting');
    try {
      const transport = await PCNet.getRoom();
      if (opening !== request) return;
      if (!transport) {
        opening = null;
        onlineError = PCNet.unavailableMessage();
        screen('online');
        return;
      }
      const named = await transport.join('pobre-historia-' + code.toLowerCase());
      if (opening !== request) {
        await named.leave();
        return;
      }
      opening = null;
      mode = 'online';
      mapStop = null;
      run = null;
      attempt = 0;
      online = { wallet: bankRead(), merged: false, input: idle, jump: 0, jumpHeld: false, uses: 0, useHeld: false,
        completed: new Set(), seeds: new Set() };
      room = PCStoryRoom(named, creating ? 'h' : 'g', code);
      screen(creating ? 'map' : 'waiting');
    } catch {
      if (opening !== request) return;
      opening = null;
      onlineError = 'No se pudo entrar en la sala. ' + PCNet.retryHint();
      screen('online');
    }
  }

  const bounded = (value, min, max) => Number.isFinite(value) ? clamp(value, min, max) : min;
  const round = value => Math.round(value * 10) / 10;
  const money = value => Number.isSafeInteger(value) && Math.abs(value) <= 1e9;
  const levelIndices = values => levels.flatMap((_, i) => Array.isArray(values) && values.includes(i) ? [i] : []);

  function packWorld() {
    const data = {
      bank: bankRead()[0], merged: online.merged, completed: [...online.completed], seeds: [...online.seeds]
    };
    if (scene === 'map') return data;
    const { boss, puzzle } = run;
    return {
      ...data,
      phase: scene, attempt, level: run.index, time: run.time, found: run.found,
      b: run.players.map(b => [round(b.x), round(b.y), b.f, b.st, Math.floor(b.an * 12) % 2]),
      coins: run.coins.flatMap((c, i) => c.taken ? [i] : []),
      plates: run.plates.map(p => !!p.active),
      boxes: run.boxes.map(b => [round(b.x), round(b.y)]),
      puzzle: puzzle && [puzzle.mask, puzzle.wrongUntil],
      boss: boss && [boss.health, boss.time, boss.slab && [round(boss.slab.x), boss.slab.age]]
    };
  }

  function applyWorld(data) {
    if (data.merged === true && money(data.bank) && data.bank >= 0) {
      if (!online.merged || data.bank !== bankRead()[0]) bankSync(data.bank);
      online.merged = true;
    }
    for (const i of levelIndices(data.completed)) remember('completed', levels[i].id);
    for (const i of levelIndices(data.seeds)) remember('seeds', levels[i].id);
    if (!data.phase) {
      if (scene !== 'waiting') screen('waiting');
      return;
    }
    if (!['play', 'rescue', 'results'].includes(data.phase) || !levels[data.level]
      || !Number.isSafeInteger(data.attempt) || data.attempt < attempt) return;
    const newRun = !run || attempt !== data.attempt || run.index !== data.level;
    if (newRun) {
      if (scene === 'play' && run?.index === data.level) sfx('hit');
      start(data.level);
      attempt = data.attempt;
    }
    const sampleDt = bounded(data.time, 0, 86400) - run.time;
    if (Array.isArray(data.b)) for (const [i, b] of run.players.entries()) {
      const p = data.b[i];
      if (!Array.isArray(p)) continue;
      const oldX = b.x, oldY = b.y;
      b.x = bounded(p[0], 4, run.width - 4);
      b.y = bounded(p[1], 0, run.height + 24);
      // Keep host positions authoritative. Use only consecutive samples for drawing.
      const continuous = !newRun && sampleDt > .005 && sampleDt < .12
        && Math.abs(b.x - oldX) < 20 && Math.abs(b.y - oldY) < 48;
      // Preserve the last projected position through a jittery arrival, then
      // settle small errors over a few paints. Never change the host state.
      const moving = continuous && b.drawAge != null && connected && data.phase === 'play';
      b.easeX = moving && (b.x-oldX)*b.drawVx > 0 ? clamp(oldX + (b.drawVx || 0)*b.drawAge + b.easeX - b.x, -4, 4) : 0;
      b.easeY = moving && (b.y-oldY)*b.drawVy > 0 ? clamp(oldY + (b.drawVy || 0)*b.drawAge + b.easeY - b.y, -6, 6) : 0;
      b.drawVx = continuous ? clamp((b.x - oldX) / sampleDt, -180, 180) : 0;
      b.drawVy = continuous ? clamp((b.y - oldY) / sampleDt, -380, 500) : 0;
      b.drawAge = 0;
      b.f = p[2] === -1 ? -1 : 1;
      b.st = p[3] === 1 || p[3] === 2 ? p[3] : 0;
      b.an = p[4] === 1 ? .1 : 0;
    }
    if (newRun) {
      run.x = clamp(run.players[1].x - W * .42, 0, Math.max(0, run.width - W));
      run.y = clamp(run.players[1].y - H * .68, 0, Math.max(0, run.height - H));
    }
    run.time = bounded(data.time, 0, 86400);
    movePlatforms();
    const oldCarrots = run.carrots;
    run.carrots = 0;
    for (const [i, c] of run.coins.entries()) {
      c.taken = Array.isArray(data.coins) && data.coins.includes(i);
      if (c.taken) run.carrots++;
    }
    if (run.carrots > oldCarrots && !newRun) sfx('car');
    if (!run.found && data.found === true && !newRun) sfx('gold');
    run.found = data.found === true;
    for (const [i, p] of run.plates.entries()) p.active = data.plates?.[i] === true;
    if (Array.isArray(data.boxes)) for (const [i, box] of run.boxes.entries()) {
      const p = data.boxes[i];
      if (!Array.isArray(p)) continue;
      box.x = bounded(p[0], -tile, run.width);
      box.y = bounded(p[1], 0, run.height + tile);
    }
    if (run.puzzle && Array.isArray(data.puzzle)) {
      const [mask, wrongUntil] = data.puzzle;
      run.puzzle.mask = Math.floor(bounded(mask, 0, run.puzzle.fullMask));
      run.puzzle.wrongUntil = bounded(wrongUntil, 0, run.time + 3);
    }
    if (run.boss && Array.isArray(data.boss)) {
      const [health, time, slab] = data.boss;
      run.boss.health = Math.floor(bounded(health, 0, 3));
      run.boss.time = bounded(time, 0, 86400);
      run.boss.slab = Array.isArray(slab)
        ? { x: bounded(slab[0], 0, run.width), age: bounded(slab[1], 0, .9) } : null;
    }
    if (data.phase !== 'play' && scene === 'play') {
      burst(run.bubble.x, run.bubble.y - 6, '#bff3ff', 16);
      sfx('rev');
      screen('rescue');
    }
  }

  function syncRoom(now) {
    const data = room.receive(now);
    const ready = room.ready(now);
    if (connected !== ready) {
      connected = ready;
      if (['map', 'waiting', 'results'].includes(scene)) show('story');
    }
    if (data && typeof data === 'object') {
      if (guest()) applyWorld(data);
      else {
        const { wallet, input, jump, uses } = data;
        if (!online.merged && Array.isArray(wallet) && money(wallet[0]) && wallet[0] >= 0 && money(wallet[1])) {
          bankMerge(wallet[0], wallet[1]);
          online.merged = true;
        }
        // Ignore controls from a previous level or before a shared restart.
        if (scene === 'play' && run && data.attempt === attempt && input && typeof input === 'object') {
          online.input = { l: input.l === true, r: input.r === true, j: input.j === true, d: input.d === true };
          if (Number.isSafeInteger(jump) && jump > online.jump) {
            run.players[1].held = false;
            online.tap = true;
            online.jump = jump;
          }
          if (Number.isSafeInteger(uses) && uses > online.uses) {
            online.useTap = true;
            online.uses = uses;
          }
        } else {
          online.input = idle;
          online.tap = false;
          online.useTap = false;
          if (Number.isSafeInteger(jump)) online.jump = Math.max(online.jump, jump);
          if (Number.isSafeInteger(uses)) online.uses = Math.max(online.uses, uses);
        }
      }
    }
    if (guest()) {
      const input = scene === 'play' ? readInput() : idle;
      if (input.j && !online.jumpHeld) online.jump++;
      online.jumpHeld = input.j;
      const using = input.d && run?.puzzle?.kind === 'sequence';
      if (using && !online.useHeld) online.uses++;
      online.useHeld = using;
      room.send(now, { attempt, input, jump: online.jump, uses: online.uses, wallet: online.merged ? null : online.wallet });
    }
  }

  function key(event) {
    if (scene === 'online' && event.code === 'Enter' && event.target.id === 'story-code') {
      event.preventDefault();
      action('join');
    } else if (scene === 'intro' && event.code === 'Escape') {
      event.preventDefault();
      action('skip');
    } else if (scene === 'play' && event.code === 'Escape') {
      event.preventDefault();
      action(guest() ? 'modes' : 'map');
    }
  }

  const mapPoints = PCStoryMap.stops(levels.length);
  const completed = level => progress.completed.includes(level.id);

  function mapOverlay() {
    const next = levels.find((level, index) => unlocked(index) && !completed(level));
    const current = levels.find(level => level.id === mapStop) ?? next;
    const { width, height } = PCStoryMap;
    return `<section class="story-map" aria-labelledby="story-world">
      <canvas class="story-map-art" width="${width}" height="${height}" aria-hidden="true"></canvas>
      <header class="story-map-header">
        <h2 id="story-world"><span>Mundo 1</span> Bosque</h2>
        ${host() ? `<p role="status">Sala <b>${esc(room.code)}</b> · ${connected ? 'Compañero conectado' : 'Esperando al compañero'}</p>`
          : `<p>${progress.completed.length}/${levels.length} rescates${mode === 'local' ? ' · WASD y flechas' : ''}</p>`}
      </header>
      <ol class="story-map-route" aria-label="Sendero de niveles">
        ${levels.map((level, index) => {
          const { x, y } = mapPoints[index];
          const locked = !unlocked(index);
          const done = completed(level);
          const here = level === current;
          const seedFound = progress.seeds.includes(level.id);
          const status = locked ? 'Bloqueado' : done ? 'Rescatado' : 'Disponible';
          const name = `${level.id} · ${level.title} · ${status}${seedFound ? ' · Semilla encontrada' : ''}`;
          return `<li class="story-map-stop" style="--map-x:${100 * x / width}%;--map-y:${100 * y / height}%">
            <button type="button" class="story-map-node ${locked ? 'locked' : done ? 'completed' : ''}"
              data-a="story-${esc(level.id)}" aria-label="${esc(name)}" title="${esc(name)}"
              ${here ? 'aria-current="step"' : ''}${locked || host() && !connected ? ' disabled' : ''}>
              ${esc(level.id)}
              ${done ? '<span aria-hidden="true" class="story-map-state">✓</span>' : ''}
              ${locked ? '<span aria-hidden="true" class="story-map-state story-map-lock"></span>' : ''}
              ${seedFound ? '<span aria-hidden="true" class="story-map-seed"></span>' : ''}
            </button>
            <span class="story-map-caption" aria-hidden="true">${esc(level.title)}</span>
          </li>`;
        }).join('')}
      </ol>
      <footer class="story-map-footer">
        <p>${current ? `Nivel actual · <strong>${esc(current.id)}</strong>` : 'Bosque completado'}</p>
        ${button('modes', host() ? 'Salir de la sala' : 'Cambiar modo')}
        ${button('menu', 'Menú')}
      </footer>
    </section>`;
  }

  function drawMap() {
    const canvas = document.querySelector('.story-map-art');
    if (!canvas || canvas.dataset.drawn) return;
    PCStoryMap.paint(canvas, mapPoints.map((point, index) => ({ ...point, open: unlocked(index) })));
    canvas.dataset.drawn = 'true';
  }

  function overlay() {
    if (scene === 'intro') return `<h2>El Barón Topo y los conejitos perdidos</h2>
      <canvas id="story-vignette" width="136" height="70" aria-hidden="true"></canvas><p>${esc(intro[page])}</p><div class="story-actions">
      ${button('page', page === intro.length - 1 ? 'Al bosque' : 'Siguiente viñeta', { hot: true })}
      ${button('skip', 'Saltar intro') }</div><p class="small">Esc para saltar</p>`;
    if (scene === 'modes') return `<h2>Modo historia</h2><div class="btns">
      ${button('solo', 'Un jugador', { hot: true })}
      ${button('local', 'Dos en este ordenador')}
      ${button('online', 'Cooperativo online')}
      </div><div class="story-actions">${button('intro', 'Ver historia')}${button('menu', 'Menú')}</div>`;
    if (scene === 'online') return `<h2>Historia online</h2>
      <div class="btns">${button('create', 'Crear sala', { hot: true })}</div>
      <label for="story-code">Código de sala</label><div class="row">
      <input id="story-code" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters">
      ${button('join', 'Unirse')}</div>
      <p class="small" role="status">${esc(onlineError)}</p>${button('modes', 'Volver')}`;
    if (scene === 'connecting' || scene === 'waiting') return `<h2>Historia online</h2>
      <p role="status">${scene === 'connecting' ? 'Conectando…' : connected
        ? 'El anfitrión está eligiendo nivel…' : 'Esperando al anfitrión de la sala ' + esc(room.code) + '…'}</p>
      ${button('modes', 'Salir')}`;
    if (scene === 'map') return mapOverlay();
    if (scene === 'rescue') return `<h2>¡${esc(run.level.rabbit)} a salvo!</h2>
      <p><b>${esc(run.level.rabbit)}</b> · ${esc(run.level.line)}</p>
      <p><b>Conejo</b> · ${esc(run.level.reply)}</p>${button('results', 'Continuar', { hot: true })}`;
    const next = levels[run.index + 1];
    return `<h2>${next ? 'Nivel completado' : '¡Bosque completado!'}</h2>
      <p>${fmtT(run.time)} · ${run.carrots} zanahorias · ${run.found ? 'Semilla encontrada' : 'Semilla sin encontrar'}</p>
      ${next ? '' : '<p>La señal del observatorio se pierde entre las chimeneas de la Fábrica. Allí sigue la aventura.</p>'}
      <div class="story-actions">${next && !guest() ? button(next.id, 'Siguiente nivel', { hot: true, disabled: host() && !connected }) : ''}
      ${guest() ? button('modes', 'Salir de la sala') : button('map', 'Mapa del bosque')}</div>`;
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

  function stepRabbit(b, dt, solids, partner) {
    if (b.on) b.airJump = true;
    const input = host() && b.i === 1 ? online.input : null;
    const drop = moveB(b, dt, true, input && online.tap ? { ...input, j: true } : input);
    if (input) online.tap = false;
    if (drop && b.on && b.platform) {
      b.drop = .2;
      b.on = false;
    }
    b.drop -= dt;
    const dx = b.vx * dt + (b.on ? b.platform?.dx ?? 0 : 0);
    const separation = W - 80;
    const minX = partner ? Math.max(4, partner.x - separation) : 4;
    const maxX = partner ? Math.min(run.width - 4, partner.x + separation) : run.width - 4;
    b.x = clamp(b.x + dx, minX, maxX);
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

  function circleHit(b, p) {
    return hits(b, { k: 2 }, { c: [[p.x, p.y, p.radius]] });
  }

  function teamHit(p) {
    return run.players.some(b => circleHit(b, p));
  }

  function teamNear(p, radius) {
    return run.players.some(b => near(b, p, radius));
  }

  function stepBoss(dt) {
    const boss = run.boss;
    if (!boss?.health || (!boss.active && run.players.every(b => b.x < boss.buttons[0].x - 100))) return false;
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
        return teamHit({ x: slab.x, y: boss.y - 9, radius: 19 });
      }
      return false;
    }
    const pose = bossPose(boss);
    const button = boss.buttons[3 - boss.health];
    if (teamNear(button, 9) && !pose.dug) {
      boss.slab = { x: pose.x, age: 0 };
      sfx('warn');
      return false;
    }
    return (!pose.dug && teamHit({ ...pose, radius: 19 })) || bossRocks(boss).some(teamHit);
  }

  function rescue() {
    remember('completed', run.level.id);
    if (host()) online.completed.add(run.index);
    burst(run.bubble.x, run.bubble.y - 6, '#bff3ff', 16);
    sfx('rev');
    screen('rescue');
  }

  function step(dt, now) {
    stepEffects(dt);
    if (guest() && scene === 'play') {
      const decay = Math.exp(-dt * 36);
      for (const b of run.players) {
        b.drawAge = Math.min(.05, (b.drawAge || 0) + dt);
        b.easeX = (b.easeX || 0) * decay;
        b.easeY = (b.easeY || 0) * decay;
      }
    }
    if (room) syncRoom(now);
    if (scene !== 'play') {
      if (host()) room.send(now, packWorld);
      return;
    }
    // Read inputs and send the network snapshot once. Subdivide only the physics.
    if (!room || host() && connected) {
      const steps = Math.max(1, Math.ceil(dt * 60 - .01));
      const levelRun = run;
      for (let i = 0; i < steps && scene === 'play' && run === levelRun; i++) simulate(dt / steps);
    }
    // Publish the just-simulated positions, without waiting another frame.
    if (host()) room.send(now, packWorld);
    followPlayers(dt);
    setScene(scene, run.carrots, mode === 'local');
  }

  const puzzleSolved = p => p.mask === p.fullMask;
  const pieceActive = (p, index) => !!(p.mask & (1 << index));

  function stepPuzzle(p) {
    if (puzzleSolved(p)) return;
    if (p.kind === 'collect') {
      for (const [i, piece] of p.pieces.entries()) {
        if (pieceActive(p, i) || !teamNear(piece, 12)) continue;
        p.mask |= 1 << i;
        burst(piece.x, piece.y - 7, '#cfe89e', 8);
        sfx('car');
      }
    } else {
      for (const b of run.players) {
        const remote = host() && b.i === 1;
        const held = remote ? online.input.d : down(b.set, 'd');
        const pressed = remote ? online.useTap : held && !b.puzzleHeld;
        if (remote) online.useTap = false;
        b.puzzleHeld = held;
        if (!pressed || puzzleSolved(p)) continue;
        const index = p.pieces.findIndex(piece => near(b, piece, 13));
        if (index < 0 || pieceActive(p, index)) continue;
        const expected = p.pieces.findIndex((_, i) => !pieceActive(p, i));
        if (index === expected) {
          p.mask |= 1 << index;
          p.wrongUntil = 0;
          sfx('rev');
        } else {
          p.mask = 0;
          p.wrongUntil = run.time + 2.4;
          sfx('warn');
        }
      }
    }
    if (puzzleSolved(p)) sfx('gold');
  }

  function simulate(dt) {
    run.time += dt;
    movePlatforms();
    for (const plate of run.plates) {
      if (plate.memory && plate.active) continue;
      plate.active = plate.latch
        ? plate.active || teamNear(plate, 8)
        : run.boxes.some(box => Math.abs(box.x + box.w / 2 - plate.x) < 10 && Math.abs(box.y + box.h - plate.y) < 1);
    }
    const solids = [...run.ground, ...run.gates.filter(g => !g.plate.active)];
    if (run.boss?.health) solids.push(run.bossGate);
    if (run.puzzle && !puzzleSolved(run.puzzle)) solids.push(run.puzzle.gate);
    for (const box of run.boxes) {
      box.vy = Math.min(box.vy + gravity * dt, 350);
      if (moveBox(box, 0, box.vy * dt, solids)) box.vy = 0;
    }
    for (const b of run.players) stepRabbit(b, dt, solids, mode === 'local' ? run.players[1 - b.i] : null);
    const hit = run.players.some(b => b.y > run.height + 24 || run.spikes.some(p => overlaps(body(b), p)))
      || run.hazards.some(h => {
      const p = hazardPose(h);
      if (p.kind === 'warning' || p.visible === false) return false;
      if (p.kind === 'arrow') return run.players.some(b => overlaps(body(b), { x: p.x - 1, y: p.y - 12, w: 2, h: 12 }));
      return teamHit(p);
    }) || stepBoss(dt);
    if (hit) {
      sfx('hit');
      start(run.index, true);
      return;
    }
    for (const [index, coin] of run.coins.entries()) {
      if (!coin.taken && teamNear(coin, 12)) {
        coin.taken = true;
        run.carrots++;
        if (!run.collected.has(index)) {
          run.collected.add(index);
          if (host()) bankCredit();
          else bankAdd(1);
        }
        burst(coin.x, coin.y - 7, '#f28c28', 8);
        sfx('car');
      }
    }
    if (!run.found && teamNear(run.seed)) {
      run.found = true;
      remember('seeds', run.level.id);
      if (host()) online.seeds.add(run.index);
      burst(run.seed.x, run.seed.y - 7, '#ffd23f', 14);
      sfx('gold');
    }
    if (run.puzzle) stepPuzzle(run.puzzle);
    const atExit = b => near(b, run.bubble, run.players.length === 2 ? 28 : 18);
    if (!run.boss?.health && (!run.puzzle || puzzleSolved(run.puzzle)) && run.players.every(atExit)) rescue();
  }

  function movePlatforms() {
    for (const p of run.movers) {
      const next = p.home + 34 * Math.sin(run.time * 1.65);
      p.dx = next - p.x;
      p.x = next;
    }
  }

  // Use one visual position for both the camera and the sprite.
  function displayPlayer(b) {
    if (!guest() || !connected || scene !== 'play' || b.drawAge == null) return b;
    return { ...b,
      x: clamp(b.x + (b.drawVx || 0)*b.drawAge + b.easeX, 4, run.width - 4),
      y: clamp(b.y + (b.drawVy || 0)*b.drawAge + b.easeY, 0, run.height + 24)
    };
  }

  function followPlayers(dt) {
    let { x, y } = displayPlayer(run.players[guest() ? 1 : 0]);
    if (mode === 'local') {
      x = (x + run.players[1].x) / 2;
      y = (y + run.players[1].y) / 2;
    }
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 7);
    run.x += (clamp(x - W * (mode === 'local' ? .5 : .42), 0, Math.max(0, run.width - W)) - run.x) * follow;
    run.y += (clamp(y - H * (mode === 'local' ? .5 : .68), 0, Math.max(0, run.height - H)) - run.y) * follow;
    run.bubble.an = run.time;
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

  function drawPlate(p, active) {
    rect('#223632', p.x - 8, p.y - 3, 16, 3);
    rect(active ? '#a7e38b' : '#f6ba62', p.x - 6, p.y - (active ? 2 : 4), 12, 2);
    rect('#f1e4ba', p.x - 4, p.y - (active ? 2 : 4), 5, 1);
  }

  function drawGate(p, closed) {
    const bottom = p.y + p.h;
    rect('#252f35', p.x - 2, p.y, 3, p.h);
    rect('#5d5753', p.x + p.w - 1, p.y, 3, p.h);
    if (!closed) return;
    rect('#342d37', p.x + 1, p.y, p.w - 2, p.h);
    for (let x = 2; x < p.w - 1; x += 4) {
      rect('#91796b', p.x + x, p.y, 2, p.h);
      rect('#c8a287', p.x + x, p.y, 1, p.h - 4);
    }
    for (let y = bottom - 9; y > p.y; y -= 18) {
      rect('#68525b', p.x, y, p.w, 3);
      rect('#d8aa75', p.x + 2, y + 1, 2, 1);
      rect('#d8aa75', p.x + p.w - 4, y + 1, 2, 1);
    }
  }

  function drawRescuePoint(p) {
    const x = p.x;
    const y = p.y;
    for (const side of [-1, 1]) {
      const px = x + side * 19;
      rect('#37413a', px - 3, y - 25, 7, 25);
      rect('#879177', px - 2, y - 24, 4, 23);
      rect('#b9bc8e', px - 3, y - 27, 7, 3);
      rect('#f4bf62', px - 1, y - 31, 3, 4);
      rect('#ffe6a1', px, y - 32, 1, 3);
    }
    rect('#56443c', x - 16, y, 32, 3);
    rect('#bb9a6d', x - 13, y, 26, 1);
  }

  function drawBoss(boss) {
    for (const [index, p] of boss.buttons.entries()) {
      drawPlate(p, index < 3 - boss.health);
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
      rect('#a54e44', x - 18, boss.y - 2, 36, 2);
      label('▼', x - 3, boss.y - 62);
      const y = boss.y - 100 + 72 * clamp((age - .45) / .45, 0, 1);
      rect('#50363a', x - 17, y, 34, 10);
      rect('#b97e51', x - 15, y + 1, 30, 7);
      rect('#e4aa68', x - 15, y + 1, 30, 2);
      rect('#805640', x - 11, y + 6, 21, 1);
    }
    rect('#262430', pose.x - 27, boss.y - 51, 54, 17);
    label('CASCARROCA', pose.x - 24, boss.y - 43);
    for (let i = 0; i < 3; i++) {
      const x = pose.x - 23 + i * 16;
      rect(i < boss.health ? '#efa35b' : '#5e4654', x, boss.y - 40, 13, 3);
      if (i < boss.health) rect('#ffdc82', x, boss.y - 40, 13, 1);
    }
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

  function drawPuzzle(p, visible) {
    if (visible(p.gate)) drawGate(p.gate, !puzzleSolved(p));
    for (const sign of p.signs.filter(visible)) {
      rect('#664337', sign.x - 1, sign.y - 12, 3, 12);
      rect('#433536', sign.x - 6, sign.y - 19, 13, 10);
      rect('#a97249', sign.x - 5, sign.y - 18, 11, 8);
      label('?', sign.x - 3, sign.y - 11);
    }
    for (const [i, piece] of p.pieces.entries()) {
      if (!visible(piece) || (p.kind === 'collect' && pieceActive(p, i))) continue;
      const x = piece.x;
      const y = piece.y;
      if (p.kind === 'collect') {
        rect('#2f4d43', x - 5, y - 15, 11, 12);
        rect('#b9df98', x - 4, y - 14, 9, 10);
        blit(seed, x, y - 9);
      } else {
        rect('#3a3b3e', x - 7, y - 15, 14, 15);
        rect('#b5b4a1', x - 6, y - 14, 12, 2);
        rect(pieceActive(p, i) ? '#bded91' : '#f2be69', x - 3, y - 10, 7, 5);
      }
      label(piece.name, x - Math.round(piece.name.length * 2.4), y - 21);
    }
  }

  function puzzleCue(p) {
    const localPlayers = mode === 'local' ? run.players : [run.players[guest() ? 1 : 0]];
    const nearby = (items, radius) => items.find(point => localPlayers.some(b => near(b, point, radius)));
    if (puzzleSolved(p)) return '¡Reja abierta! Volved a la burbuja, a la izquierda.';
    if (p.wrongUntil > run.time) return 'Ese paso está fuera de orden. La secuencia vuelve a empezar.';
    const sign = nearby(p.signs, 32);
    if (sign) return sign.text;
    const piece = p.kind === 'sequence' && nearby(p.pieces, 24);
    if (piece) {
      const downKey = mode === 'local' ? 'S (J1) o ↓ (J2)' : '↓ o S';
      return pieceActive(p, p.pieces.indexOf(piece)) ? piece.name + ' · activado'
        : piece.name + ' · pulsa ' + downKey + ' para activar';
    }
    return p.aim;
  }

  const inLevel = () => scene === 'play' || scene === 'rescue' || scene === 'results';
  function draw() {
    cx.imageSmoothingEnabled = false;
    const showRun = inLevel();
    if (showRun) PCForestArt.backdrop(cx, run.level.id, run.x, run.y, run.time, reduced.matches);
    else cx.drawImage(BK, 0, 0);
    if (scene === 'intro') drawIntro();
    if (scene === 'map') drawMap();
    if (!showRun) return;
    cx.save();
    cx.translate(-Math.round(run.x * 2) / 2, -Math.round(run.y * 2) / 2);
    const visible = p => p.x + (p.w ?? 0) >= run.x - 30 && p.x <= run.x + W + 30;
    PCForestArt.drawGround(cx, run);
    for (const p of [...run.ledges, ...run.movers].filter(visible)) {
      PCForestArt.platform(cx, run.level.id, p, reduced.matches ? 0 : run.time);
    }
    for (const p of run.spikes.filter(visible)) {
      rect('#573a41', p.x - 1, p.y + 7, p.w + 2, 2);
      for (let i = 0; i < 3; i++) for (let y = 0; y < 8; y++) {
        const half = Math.floor(y / 3);
        rect('#c0c6d3', p.x + 2 + i * 5 - half, p.y + y, half * 2 + 1, 1);
        rect('#fff3db', p.x + 2 + i * 5 - half, p.y + y, 1, 1);
      }
    }
    for (const p of run.springs.filter(visible)) {
      rect('#21383d', p.x - 7, p.y - 6, 14, 6);
      rect('#89b9c9', p.x - 4, p.y - 5, 8, 1);
      rect('#5396a4', p.x - 3, p.y - 3, 6, 1);
      rect('#69c9bd', p.x - 8, p.y - 8, 16, 3);
      rect('#dcf4d0', p.x - 7, p.y - 8, 14, 1);
    }
    for (const p of run.plates.filter(visible)) drawPlate(p, p.active);
    for (const p of run.gates.filter(visible)) drawGate(p, !p.plate.active);
    if (run.bossGate && visible(run.bossGate)) drawGate(run.bossGate, run.boss.health > 0);
    for (const p of run.boxes.filter(visible)) {
      rect('#472f32', p.x, p.y, p.w, p.h);
      rect('#ae7854', p.x + 1, p.y + 1, 12, 12);
      rect('#db9b68', p.x + 1, p.y + 1, 12, 1);
      rect('#82563f', p.x + 2, p.y + 11, 10, 2);
      for (let n = 2; n < 12; n++) rect('#80513d', p.x + n, p.y + n, 2, 1);
      for (const [dx, dy] of [[2, 2], [11, 2], [2, 11], [11, 11]]) {
        rect('#e9c79a', p.x + dx, p.y + dy, 1, 1);
      }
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
    const bob = reduced.matches ? 0 : Math.round(Math.sin(run.time * 4));
    for (const p of run.coins.filter(visible)) if (!p.taken) blit(CAR, p.x, p.y - 7 + bob);
    if (!run.found && visible(run.seed)) {
      blit(seed, run.seed.x, run.seed.y - 6);
      if (!reduced.matches && run.time % 2 < .42) {
        rect('#fff2ae', run.seed.x + 3, run.seed.y - 11, 3, 1);
        rect('#fff2ae', run.seed.x + 4, run.seed.y - 12, 1, 3);
      }
    }
    if (run.boss) drawBoss(run.boss);
    if (run.puzzle) drawPuzzle(run.puzzle, visible);
    for (const [column, text] of hints[run.index] ?? []) {
      if (visible({ x: column * tile, w: 220 })) label(text, column * tile, run.exit.y - 74);
    }
    if (visible(run.exit)) drawRescuePoint(run.exit);
    if (scene === 'play') drawB(run.bubble, false);
    for (const player of run.players) {
      const b = displayPlayer(player);
      if (b.st !== 2) {
        cx.globalAlpha = .35;
        rect('#202831', b.x - 6, b.y, 12, 2);
        cx.globalAlpha = 1;
      }
      const divine = room ? (b.i === (guest() ? 1 : 0) ? wearing(0) : room.creatorSkin) : wearing(b.i);
      drawB(b, divine, run.time, run.players);
      if (run.players.length === 2) label('J' + (b.i + 1), b.x - 5, b.y - (divine === 'eclipse' ? 33 : 20));
    }
    if (run.players.length === 2 && teamNear(run.bubble, 110) && !run.boss?.health
      && (!run.puzzle || puzzleSolved(run.puzzle)) && scene === 'play') {
      label('Reuníos junto a la burbuja', run.bubble.x - 120, run.bubble.y - 30);
    }
    drawEffects();
    cx.restore();
  }

  function drawHud(bank) {
    const text = scene === 'play'
      ? `${run.level.id} · ${fmtT(run.time)} · ${run.carrots} zanahorias`
      : 'Modo historia';
    const waiting = room && scene === 'play' && !connected ? ' · Esperando conexión…' : '';
    const puzzle = scene === 'play' && run.puzzle;
    const count = puzzle && puzzle.pieces.filter((_, i) => pieceActive(puzzle, i)).length;
    const status = text + ' · Banco: ' + bank + (puzzle ? ' · ' + count + '/' + puzzle.pieces.length : '') + waiting;
    const cue = puzzle ? puzzleCue(puzzle) : '';
    const display = status + '\n' + cue;
    if (hudText === display) return;
    hudText = display;
    let info = hud.querySelector('.story-status');
    if (!info) {
      hud.innerHTML = '<span class="story-status"></span><button type="button" class="mute story-back">Mapa</button><p class="story-clue" role="status" hidden></p>';
      hud.querySelector('.story-back').addEventListener('click', () => action(guest() ? 'modes' : 'map'));
      info = hud.querySelector('.story-status');
    }
    info.textContent = status;
    const back = hud.querySelector('.story-back');
    back.textContent = guest() ? 'Salir' : 'Mapa';
    back.hidden = scene !== 'play';
    const clue = hud.querySelector('.story-clue');
    if (clue.textContent !== cue) clue.textContent = cue;
    clue.hidden = !cue;
  }

  return {
    action, key, overlay, step, draw, drawHud,
    closeOnline() { if (room || opening) action('modes'); },
    get inLevel() { return inLevel(); },
    get active() { return scene !== null; },
    get run() { return run; }
  };
};
