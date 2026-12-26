/* Último reparto. La vista solo consume la simulación local o la muestra validada. */
const PCStory = (api) => {
  const {
    cx,
    down,
    show,
    hud,
    esc,
    store,
    bankRead,
    bankAdd,
    bankSync,
    bankMerge,
    bankCredit,
    setScene,
    menu,
    wearing,
    effect,
    ending,
  } = api;
  const { levels } = PCStoryLevels,
    sim = PCStorySim,
    net = PCStoryNet,
    text = PCStoryDialogue;
  const { progress, record, save, unlocked } = PCStoryProgress(store, levels);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const guest = () => room?.role === 'g',
    host = () => room?.role === 'h';
  const divine = (i) => (room ? (i === (guest() ? 1 : 0) ? wearing(0) : room.creatorSkin) : wearing(i));
  const view = PCStoryRender(api, divine);
  const button = (name, label, { hot = false, disabled = false } = {}) =>
    '<button data-a="story-' +
    name +
    '"' +
    (hot ? ' class="hot"' : '') +
    (disabled ? ' disabled' : '') +
    '>' +
    esc(label) +
    '</button>';
  const time = (frames) => Math.floor(frames / 3600) + ':' + ((frames / 60) % 60).toFixed(2).padStart(5, '0');
  let scene = null,
    run = null,
    mode = 'solo',
    page = 0,
    letters = 0,
    dt = 0,
    acc = 0,
    mapStop = null,
    hudText = '';
  let online = null,
    room = null,
    connected = false,
    opening = null,
    onlineError = '',
    attempt = 0;
  let profiles = [],
    buffer = [0, 0],
    bonus = false;
  function screen(next, i = 0) {
    scene = next;
    page = i;
    letters = 0;
    hudText = '';
    setScene(next, run?.carrots || 0, mode === 'local');
    show(next === 'play' ? null : 'story');
  }
  function start(index) {
    profiles = PCArcade.read();
    acc = 0;
    buffer = [0, 0];
    attempt++;
    if (online) {
      online.input = online.tap = 0;
    }
    run = sim.create(levels[index], mode === 'solo' ? 1 : 2);
    run.index = index;
    bonus = false;
    for (const b of run.players) b.skin = b.i && room ? online.skin : profiles[b.i]?.equipped || 0;
    screen(run.boss ? 'boss' : 'play');
  }
  function lines() {
    if (scene === 'intro') return [...text.intro, ...text.opening];
    if (scene === 'boss') return text.boss;
    if (scene === 'bonus') return text.bonus;
    if (scene === 'rescue')
      return [
        ...(run.boss ? text.defeat : []),
        ...text.rescues[run.level.id],
        ...(run.boss ? text.closing : []),
        ...(bonus ? text.bonus : []),
      ];
    return [];
  }
  function action(name) {
    if (name === 'open' || name === 'intro') {
      screen(name === 'open' && progress.intro ? 'modes' : 'intro');
      return;
    }
    if (name === 'menu' || name === 'modes') {
      leave();
      run = null;
      mode = 'solo';
      mapStop = null;
      if (name === 'menu') {
        scene = null;
        setScene('menu', 0, false);
        menu();
      } else screen('modes');
      return;
    }
    if (name === 'solo' || name === 'local') {
      mode = name;
      screen('map');
      return;
    }
    if (name === 'online') {
      onlineError = '';
      screen('online');
      return;
    }
    if (name === 'create' || name === 'join') {
      openRoom(name);
      return;
    }
    if (guest()) return;
    if (name === 'bonus' && progress.seeds.length === levels.length) {
      screen('bonus');
      return;
    }
    if (name === 'page' || name === 'skip' || name === 'results') {
      const list = lines();
      if (!list.length) return;
      if (name === 'page') {
        if (letters < list[page][1].length) {
          letters = 100;
          return;
        }
        if (page + 1 < list.length) {
          effect('page');
          screen(scene, page + 1);
          return;
        }
      }
      if (scene === 'intro') {
        progress.intro = true;
        save();
        screen('modes');
      } else if (scene === 'bonus') screen('map');
      else screen(scene === 'boss' ? 'play' : 'results');
      return;
    }
    if (name === 'pause' && scene === 'play') {
      screen('pause');
      return;
    }
    if (name === 'resume' && scene === 'pause') {
      screen('play');
      return;
    }
    if (name === 'restore' && run && !run.done) {
      sim.restore(run);
      run.deaths++;
      run.events.length = 0;
      acc = 0;
      screen('play');
      return;
    }
    if (name === 'map') {
      mapStop = run?.level.id;
      run = null;
      screen('map');
      return;
    }
    const index = levels.findIndex((l) => l.id === name);
    if (index >= 0 && unlocked(index) && (!room || connected)) start(index);
  }
  function key(e) {
    if (!scene || e.repeat) return;
    if (scene === 'online' && e.code === 'Enter' && e.target.id === 'story-code') {
      e.preventDefault();
      action('join');
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      if (guest()) action('modes');
      else if (lines().length) action('skip');
      else if (scene === 'play' || scene === 'results') action('map');
      else if (scene === 'pause') action('resume');
      else if (scene !== 'modes') action('modes');
    } else if (scene === 'play' && e.code === 'KeyR') action('restore');
    else if (scene === 'play' && e.code === 'KeyP') action('pause');
    else if (lines().length && ['Space', 'Enter'].includes(e.code) && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      action('page');
    }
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
      profiles = PCArcade.read();
      online = {
        wallet: bankRead(),
        merged: false,
        skin: creating ? 0 : profiles[0].equipped,
        press: [0, 0, 0, 0],
        input: 0,
        tap: 0,
      };
      room = PCStoryRoom(named, creating ? 'h' : 'g', code);
      screen(creating ? 'map' : 'waiting');
    } catch {
      if (opening !== request) return;
      opening = null;
      onlineError = 'No se pudo entrar en la sala. ' + PCNet.retryHint();
      screen('online');
    }
  }

  function input(set) {
    return +down(set, 'l') | (down(set, 'r') << 1) | (down(set, 'j') << 2) | (down(set, 'd') << 3);
  }
  function receive(data) {
    if (!guest()) {
      if (!net.input(data)) return;
      if (!online.merged) {
        bankMerge(...data.wallet);
        online.merged = true;
      }
      online.skin = PCArcade.skin(data.skin)?.id || 0;
      if (run) run.players[1].skin = online.skin;
      for (let i = 0; i < 4; i++) {
        if (run && scene === 'play' && data.attempt === attempt && data.press[i] > online.press[i])
          online.tap |= 1 << i;
        online.press[i] = data.press[i];
      }
      online.input = run && data.attempt === attempt ? data.mask : 0;
      return;
    }
    if (!net.header(data, levels.length) || data.attempt < attempt) return;
    const { index, scene: next, page: i } = data;
    const level = levels[index];
    const max =
      next === 'boss' && level?.boss
        ? text.boss.length
        : next === 'rescue'
          ? text.rescues[level.id].length +
            (level.boss ? text.defeat.length + text.closing.length : 0) +
            (data.bonus ? text.bonus.length : 0)
          : 1;
    if (i >= max || (next === 'boss' && !level.boss)) return;
    const fresh = attempt !== data.attempt || run?.level !== level;
    const sample = level ? (fresh ? sim.create(level, 2) : run) : null;
    if (sample) {
      const prior = sample.done,
        coins = sample.carrots,
        found = sample.found,
        hits = sample.boss?.hits;
      if (!net.apply(sample, data.world)) return;
      sample.index = index;
      sample.players[0].skin = PCArcade.skin(data.skin)?.id || 0;
      sample.players[1].skin = online.skin;
      if (!prior && sample.done) ending(!!sample.boss);
      if (sample.carrots > coins) effect('carrot');
      if (!found && sample.found) effect('seed');
      if (hits !== sample.boss?.hits) effect('boss');
      // La carta procede del guion del anfitrión. Cada uno conserva sus logros.
      bonus = data.bonus;
      record(sample);
    }
    run = sample;
    attempt = data.attempt;
    if (data.merged && (!online.merged || bankRead()[0] !== data.bank)) {
      bankSync(data.bank);
      online.merged = true;
    }
    const localScene = next === 'map' ? 'waiting' : next;
    if (scene !== localScene || i !== page || fresh) screen(localScene, i);
  }
  function send(now) {
    if (!room) return;
    if (guest()) {
      const mask = scene === 'play' ? input('all') : 0;
      for (let i = 0; i < 4; i++) if (mask & ~online.input & (1 << i)) online.press[i]++;
      online.input = mask;
      room.send(now, () => ({
        v: 2,
        attempt,
        skin: online.skin,
        mask,
        press: online.press,
        wallet: online.wallet,
      }));
    } else
      room.send(now, () => ({
        v: 2,
        attempt,
        index: run?.index ?? -1,
        scene,
        page,
        skin: profiles[0]?.equipped || 0,
        bank: bankRead()[0],
        merged: online.merged,
        bonus: scene === 'rescue' && bonus,
        world: run ? net.pack(run) : null,
      }));
  }
  function tick() {
    sim.step(run, buffer);
    view.effects(run);
    for (const e of run.events) {
      if (e.kind === 'carrot') host() ? bankCredit() : bankAdd(1);
      if (e.kind === 'seed' && progress.seeds.length === 8 && !progress.seeds.includes(run.level.id)) bonus = true;
      if (e.kind === 'seed' || e.kind === 'rescue') record(run);
      if (e.kind === 'drill' || run.players.some((b) => Math.abs(b.x - e.x) < 185 && Math.abs(b.y - e.y) < 132)) {
        effect(e.kind);
        if (['key', 'guard', 'plate'].includes(e.kind)) effect('door');
      }
    }
    if (run.done) {
      ending(!!run.boss);
      screen('rescue');
    }
  }
  function step(delta, now) {
    dt = delta;
    if (room) {
      const d = room.receive(now);
      if (d) receive(d);
      const ready = room.ready(now) && online.merged;
      if (connected !== ready) {
        connected = ready;
        if (['waiting', 'map', 'results'].includes(scene)) screen(scene);
      }
    }
    if (scene === 'play' && !guest() && (!room || connected)) {
      const a = input(mode === 'local' ? 'story1' : 'all'),
        b = host() ? online.input : mode === 'local' ? input('story2') : 0;
      buffer[0] |= a;
      buffer[1] |= b | (online?.tap || 0);
      if (online) online.tap = 0;
      acc += delta * 60;
      const consumed = acc >= 1 - 1e-7;
      while (acc >= 1 - 1e-7 && scene === 'play') {
        acc--;
        tick();
        buffer[0] = a;
        buffer[1] = b;
      }
      if (consumed) buffer[0] = buffer[1] = 0;
    }
    send(now);
  }
  const mapPoints = PCStoryRoute.stops(levels.length);
  const completed = (level) => progress.completed.includes(level.id);

  function mapOverlay() {
    const next = levels.find((level, index) => unlocked(index) && !completed(level));
    const current = levels.find((level) => level.id === mapStop) ?? next;
    const { width, height } = PCStoryRoute;
    return `<section class="story-map" aria-labelledby="story-world">
      <canvas class="story-map-art" width="${width}" height="${height}" aria-hidden="true"></canvas>
      <header class="story-map-header">
        <h2 id="story-world"><span>Mundo 1</span> Bosque</h2>
        ${
          host()
            ? `<p role="status">Sala <b>${esc(room.code)}</b> · ${connected ? 'Compañero conectado' : 'Esperando al compañero'}</p>`
            : `<p>${progress.completed.length}/${levels.length} rescates · ${progress.seeds.length}/9 semillas${mode === 'local' ? ' · WASD y flechas' : ''}</p>`
        }
      </header>
      <ol class="story-map-route" aria-label="Sendero de niveles">
        ${levels
          .map((level, index) => {
            const { x, y } = mapPoints[index];
            const locked = !unlocked(index);
            const done = completed(level);
            const here = level === current;
            const seedFound = progress.seeds.includes(level.id);
            const status = locked ? 'Bloqueado' : done ? 'Rescatado' : 'Disponible';
            const name = `${progress.best[level.id] ? time(progress.best[level.id]) + ' · ' : ''}${level.id} · ${level.title} · ${status}${seedFound ? ' · Semilla encontrada' : ''}`;
            return `<li class="story-map-stop" style="--map-x:${(100 * x) / width}%;--map-y:${(100 * y) / height}%">
            <button type="button" class="story-map-node ${locked ? 'locked' : done ? 'completed' : ''}"
              data-a="story-${esc(level.id)}" aria-label="${esc(name)}" title="${esc(name)}"
              ${here ? 'aria-current="step"' : ''}${locked || (host() && !connected) ? ' disabled' : ''}>
              ${esc(level.id.slice(2))}
              ${done ? '<span aria-hidden="true" class="story-map-state">✓</span>' : ''}
              ${locked ? '<span aria-hidden="true" class="story-map-state story-map-lock"></span>' : ''}
              ${seedFound ? '<span aria-hidden="true" class="story-map-seed"></span>' : ''}
            </button>
            <span class="story-map-caption" aria-hidden="true">${esc(level.title)}</span>
          </li>`;
          })
          .join('')}
      </ol>
      <footer class="story-map-footer">
        <p>${current ? `<strong>${esc(current.title)}</strong> ${progress.best[current.id] ? time(progress.best[current.id]) : ''}` : 'Bosque completado'}</p>
        ${progress.seeds.length === 9 && !room ? button('bonus', 'Carta') : ''}
        ${button('modes', host() ? 'Salir de la sala' : 'Cambiar modo')}
        ${button('menu', 'Menú')}
      </footer>
    </section>`;
  }

  function drawMap() {
    const canvas = document.querySelector('.story-map-art');
    if (!canvas || canvas.dataset.drawn) return;
    PCStoryRoute.paint(
      canvas,
      mapPoints.map((point, index) => ({ ...point, open: unlocked(index), done: completed(levels[index]) })),
    );
    canvas.dataset.drawn = 'true';
  }

  function overlay() {
    const list = lines();
    if (list.length) {
      const [name, line] = list[page] || list.at(-1);
      return (
        '<section class="letter"><canvas width="48" height="48" class="stamp"></canvas><div><h2>' +
        esc(name) +
        '</h2><p aria-label="' +
        esc(line) +
        '" class="speech"></p></div><div class="letter-controls">' +
        (guest()
          ? button('modes', 'Salir')
          : button('page', page + 1 === list.length ? 'Continuar' : 'Seguir', { hot: true }) +
            button(scene === 'rescue' ? 'results' : 'skip', 'Saltar')) +
        '</div></section>'
      );
    }
    if (scene === 'modes')
      return `<h2>Último reparto</h2><p>Salta dos veces · Baja para excavar · Salta para salir</p><div class="btns">
      ${button('solo', 'Un jugador', { hot: true })}
      ${button('local', 'Dos en este ordenador')}
      ${button('online', 'Cooperativo online')}
      </div><div class="story-actions">${button('intro', 'Ver historia')}${button('menu', 'Menú')}</div>`;
    if (scene === 'online')
      return `<h2>Historia online</h2>
      <div class="btns">${button('create', 'Crear sala', { hot: true })}</div>
      <label for="story-code">Código de sala</label><div class="row">
      <input id="story-code" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters">
      ${button('join', 'Unirse')}</div>
      <p class="small" role="status">${esc(onlineError)}</p>${button('modes', 'Volver')}`;
    if (scene === 'connecting' || scene === 'waiting')
      return `<h2>Historia online</h2>
      <p role="status">${
        scene === 'connecting'
          ? 'Conectando…'
          : connected
            ? 'El anfitrión está eligiendo nivel…'
            : 'Esperando al anfitrión de la sala ' + esc(room.code) + '…'
      }</p>
      ${button('modes', 'Salir')}`;

    if (scene === 'map') return mapOverlay();
    if (scene === 'pause')
      return (
        '<h2>' +
        esc(run.level.title) +
        '</h2><p>Salta dos veces. Baja sobre la tierra ocre para cavar. Usa el salto para salir.</p><div class="btns">' +
        (guest()
          ? button('modes', 'Salir de la sala')
          : button('resume', 'Continuar', { hot: true }) +
            button('restore', 'Volver al buzón') +
            button(run.level.id, 'Reiniciar nivel') +
            button('map', 'Mapa')) +
        '</div>'
      );
    const next = levels[run.index + 1],
      id = run.level.id;
    return (
      '<h2>' +
      esc(run.level.rabbit) +
      ' a salvo</h2><p>' +
      esc(run.level.title) +
      ' · ' +
      time(run.elapsed) +
      '<br>Mejor marca · ' +
      time(progress.best[id]) +
      '</p><p>' +
      run.carrots +
      ' zanahorias · ' +
      (run.found ? 'Semilla encontrada' : 'Semilla pendiente') +
      '</p><div class="btns">' +
      (guest()
        ? button('modes', 'Salir de la sala')
        : (next && unlocked(run.index + 1)
            ? button(next.id, 'Siguiente nivel', { hot: true, disabled: !!room && !connected })
            : '') +
          button(id, 'Repetir') +
          button('map', 'Mapa del Bosque')) +
      '</div>'
    );
  }
  function draw() {
    if (run) view.draw(run, dt);
    else PCStoryScenery.backdrop(cx, '1-1', 0, 0, 0, true);
    if (scene === 'map') drawMap();
    const list = lines();
    if (!list.length) return;
    const [name, line] = list[page] || list.at(-1);
    const p = document.querySelector('.speech'),
      canvas = document.querySelector('.stamp');
    if (!p || !canvas) return;
    const before = Math.floor(letters);
    letters = reduced.matches ? line.length : letters + dt * 34;
    const end = Math.floor(letters);
    if (before !== end || !p.textContent) p.textContent = line.slice(0, end);
    const speaking = end < line.length;
    if (speaking && before !== end && end % 5 === 1) effect('voice');
    const frame = reduced.matches ? 0 : speaking ? Math.floor(end / 3) % 2 : Math.floor(letters) % 105 < 5 ? 2 : 0;
    if (canvas.dataset.frame !== String(frame)) {
      PCStoryPortraits.paint(canvas, name, frame);
      canvas.dataset.frame = frame;
    }
  }
  function drawHud(bank) {
    const playing = scene === 'play';
    const label = playing
      ? run.level.id +
        ' · ' +
        time(run.elapsed) +
        ' · ' +
        run.carrots +
        ' 🥕' +
        (run.found ? ' ◆' : '') +
        (room && !connected ? ' · Esperando conexión…' : '')
      : 'Último reparto · Banco ' + bank;
    if (label === hudText) return;
    if (!hudText || !hud.querySelector('.story-status')) {
      hud.innerHTML =
        '<span class="story-status"></span>' +
        (playing ? '<button class="mute story-back">' + (guest() ? 'Salir' : 'Pausa') + '</button>' : '');
      hud.querySelector('button')?.addEventListener('click', () => action(guest() ? 'modes' : 'pause'));
    }
    hudText = label;
    hud.querySelector('.story-status').textContent = label;
  }
  return {
    action,
    key,
    step,
    draw,
    drawHud,
    overlay,
    closeOnline() {
      if (room || opening) action('modes');
    },
    get active() {
      return !!scene;
    },
    get inLevel() {
      return !!run;
    },
    get run() {
      return run;
    },
    get score() {
      return run?.boss ? 'boss' : 'forest';
    },
  };
};
