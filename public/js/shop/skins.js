/* Armario de Arcade. El filtro y la página solo viven mientras la tienda está abierta.
   Las estrellas y el historial pertenecen a cada cartera local. */
function PCSkinBrowser({ ov, slot, preview, wearing, paint, esc, equip, toast }) {
  let size = 10;
  const classic = { id: 0, name: 'Conejo clásico', family: 'Clásico' };
  const items = [classic, ...PCArcade.catalogue];
  const get = (id) => (id === 0 ? classic : PCArcade.skin(id));
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  const names = new Map(items.map((d) => [d.id, normalize(d.name + ' ' + d.family)]));
  const groups = new Map(items.filter((d) => d.world).map((d) => [d.world, d.family]));
  const families = [...new Set(items.filter((d) => !d.world).map((d) => d.family))].sort((a, b) =>
    a.localeCompare(b, 'es')
  );
  const icon = (path) =>
    `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const star = icon('M12 2.5 15 9l7 .8-5.2 4.9 1.4 7L12 18l-6.2 3.7 1.4-7L2 9.8 9 9Z');
  const lens = icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6');
  const lock = icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2');
  const tabs = [
    ['mine', 'Mis skins', icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')],
    ['stars', 'Favoritas', star],
    ['recent', 'Recientes', icon('M3 10a9 9 0 1 1 1 7M3 4v6h6M12 7v5l3 2')],
    ['all', 'Catálogo', icon('M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-5-2-9 0zM12 6v14')]
  ];
  const $ = (sel) => ov.querySelector(sel);
  const fresh = () => ({ scope: 'mine', query: '', group: '', order: 'default', page: 0 });
  let views = [fresh(), fresh()],
    profile,
    owned,
    stars,
    results,
    at = 0;
  const state = () => views[slot()];
  const owns = (id) => owned.has(id);
  const active = (id) => !wearing() && profile.equipped === id;
  function refresh(p) {
    profile = p;
    owned = new Set([0, ...p.owned]);
    stars = new Set((p.extras?.favorites || []).filter(owns));
  }
  function filter() {
    const s = state(),
      words = normalize(s.query).split(/\s+/);
    const recent = [...new Set([profile.equipped, ...(profile.extras?.recent || [])])];
    const ids =
      s.scope === 'stars'
        ? [...stars]
        : s.scope === 'recent'
          ? recent.filter(owns)
          : [0, ...profile.owned.slice().reverse()];
    const source = s.scope === 'all' ? items : ids.map(get);
    results = source.filter((d) => {
      if (!words.every((w) => names.get(d.id).includes(w))) return false;
      if (s.group === 'new') return d.tenIslands;
      if (s.group === 'worlds') return d.world;
      if (s.group === 'locked') return !owns(d.id);
      if (s.group.startsWith('family-')) return !d.world && d.family === s.group.slice(7);
      return !s.group || s.group === d.world;
    });
    if (s.order === 'az') results.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (s.order === 'family')
      results.sort((a, b) => a.family.localeCompare(b.family, 'es') || a.name.localeCompare(b.name, 'es'));
    s.page = Math.min(s.page, Math.max(0, Math.ceil(results.length / size) - 1));
  }
  function card(d) {
    const id = d.id,
      use = active(id),
      mine = owns(id),
      fav = stars.has(id);
    const view = state().scope === 'all';
    return `<article class="skin-card${use ? ' chosen' : ''}">
      <button class="skin-pick" ${view ? 'data-view="' + id + '"' : 'data-a="equip-' + id + '" aria-pressed="' + use + '"'}
        aria-label="${view ? 'Ver' : use ? 'En uso' : 'Equipar'} ${esc(d.name)}">
        <img src="${preview(id)}" alt=""><span>${esc(d.name)}</span><small>${use ? 'En uso' : esc(d.family)}</small>
      </button>
      ${mine ? `<button class="skin-star" data-star="${id}" aria-label="${fav ? 'Quitar de favoritas' : 'Añadir a favoritas'} · ${esc(d.name)}" aria-pressed="${fav}">${star}</button>` : `<span class="skin-lock" aria-label="Por desbloquear">${lock}</span>`}
    </article>`;
  }
  function grid() {
    const s = state(),
      count = results.length,
      start = s.page * size,
      pages = Math.ceil(count / size);
    const msg =
      s.group || s.query
        ? 'No hay skins con esos filtros.'
        : s.scope === 'stars'
          ? 'Pulsa la estrella de una skin para guardarla aquí.'
          : 'Todavía no hay skins aquí.';
    const explore = s.scope !== 'all' && (s.query || s.group);
    return `<div class="skin-grid">${results
      .slice(start, start + size)
      .map(card)
      .join('')}</div>
      ${!count ? `<div class="skin-empty">${msg} ${explore ? '<button data-explore>Buscar en el catálogo</button>' : ''} <button data-clear>${s.group || s.query ? 'Quitar filtros' : 'Ver mis skins'}</button></div>` : ''}
      <div class="skin-pages"><span role="status">${count ? start + 1 + '–' + Math.min(start + size, count) + ' de ' + count : 'Sin resultados'}</span>
      ${
        pages > 1
          ? `<button data-step="-1" aria-label="Página anterior" ${s.page ? '' : 'disabled'}>‹</button>
       <b>${s.page + 1} / ${pages}</b><button data-step="1" aria-label="Página siguiente" ${s.page + 1 < pages ? '' : 'disabled'}>›</button>`
          : ''
      }</div>`;
  }
  function render(p) {
    const width = ov.clientWidth;
    size = width <= 510 ? 6 : width <= 725 ? 8 : 10;
    refresh(p);
    filter();
    const s = state();
    const option = (value, label) =>
      `<option value="${esc(value)}" ${s.group === value ? 'selected' : ''}>${esc(label)}</option>`;
    return `<section class="skin-browser" aria-label="Armario de skins">
      <div class="skin-scopes">${tabs.map(([id, title, svg]) => `<button data-scope="${id}" aria-pressed="${id === s.scope}">${svg}${title}</button>`).join('')}</div>
      <div class="skin-tools">
        <div>${lens}<input type="search" id="skin-search" aria-label="Buscar skin" autocomplete="off" placeholder="Nombre o mundo" maxlength="60" value="${esc(s.query)}"></div>
        <select id="skin-group" aria-label="Mundo o colección">
          ${option('', 'Mundos y series')}${s.scope === 'all' ? option('locked', 'Por desbloquear') : ''}
          ${option('new', 'Las diez islas · 50')}${option('worlds', 'Skins de los mundos')}
          <optgroup label="Mundos">${[...groups].map(([id, f]) => option(id, f)).join('')}</optgroup>
          <optgroup label="Otras colecciones">${families.map((f) => option('family-' + f, f)).join('')}</optgroup>
        </select>
        <select id="skin-order" aria-label="Ordenar skins">${[
          [
            'default',
            s.scope === 'recent' ? 'Último uso' : s.scope === 'mine' ? 'Más nuevas' : 'Orden original'
          ],
          ['az', 'Nombre A–Z'],
          ['family', 'Por familia']
        ]
          .map(([id, label]) => `<option value="${id}" ${id === s.order ? 'selected' : ''}>${label}</option>`)
          .join('')}</select>
      </div>
      <div class="skin-results">${grid()}</div>
      <dialog class="skin-dialog" aria-labelledby="look-name">
        <div class="skin-close"><span id="look-position"></span><button aria-label="Cerrar vista previa" data-close>✕</button></div>
        <div class="look-stage">
          <button data-move="-1" aria-label="Skin anterior">‹</button>
          <canvas id="look-scene" width="184" height="84" aria-hidden="true"></canvas>
          <button data-move="1" aria-label="Skin siguiente">›</button>
        </div>
        <div class="look-caption" aria-live="polite"><strong id="look-name"></strong><span id="look-status"></span></div>
        <div id="look-detail"></div><button class="hot" data-use>Equipar</button>
      </dialog>
    </section>`;
  }
  function update(reset = true) {
    if (reset) state().page = 0;
    filter();
    $('.skin-results').innerHTML = grid();
  }
  function select(index) {
    at = (index + results.length) % results.length;
    const d = results[at],
      dialog = $('.skin-dialog');
    $('#look-position').textContent = at + 1 + ' / ' + results.length + ' · ' + d.family;
    $('#look-name').textContent = d.name;
    $('#look-status').textContent = active(d.id)
      ? 'En uso'
      : owns(d.id)
        ? 'En tu colección'
        : 'Por desbloquear';
    $('#look-detail').textContent = d.description || '';
    $('[data-use]').hidden = !owns(d.id) || active(d.id);
    for (const b of dialog.querySelectorAll('[data-move]')) b.disabled = results.length === 1;
    if (!dialog.open) dialog.showModal();
    paint(d, performance.now() / 1000);
  }
  ov.addEventListener('keydown', (e) => {
    if (!e.target.closest('.skin-dialog') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(at + (e.key === 'ArrowRight' ? 1 : -1));
  });
  ov.addEventListener('input', (e) => {
    if (e.target.id !== 'skin-search') return;
    state().query = e.target.value;
    update();
  });
  ov.addEventListener('change', (e) => {
    if (!['skin-group', 'skin-order'].includes(e.target.id)) return;
    state()[e.target.id === 'skin-group' ? 'group' : 'order'] = e.target.value;
    update();
  });
  ov.addEventListener('click', async (e) => {
    const btn = e.target.closest('.skin-browser button');
    if (!btn || btn.disabled) return;
    const d = btn.dataset,
      s = state(),
      i = slot();
    if (d.scope || d.explore != null || d.clear != null) {
      const scope = d.explore != null ? 'all' : d.scope || (s.query || s.group ? s.scope : 'mine');
      views[i] = { ...fresh(), scope };
      if (d.scope || d.explore != null) {
        views[i].query = s.query;
        views[i].group = s.group === 'locked' ? '' : s.group;
      }
      $('.skin-browser').outerHTML = render(PCArcade.read()[i]);
      $('[data-scope="' + scope + '"]').focus({ preventScroll: true });
    } else if (d.star != null) {
      btn.disabled = true;
      try {
        await PCArcade.toggleFavorite(i, Number(d.star));
      } catch {
        toast('No se pudo guardar la favorita.');
        return;
      } finally {
        btn.disabled = false;
      }
      if (!btn.isConnected || slot() !== i) return;
      refresh(PCArcade.read()[i]);
      update(false);
      ($('[data-star="' + d.star + '"]') || $('[data-scope="stars"]')).focus({ preventScroll: true });
    } else if (d.step) {
      s.page += Number(d.step);
      update(false);
      $('.skin-results').scrollIntoView({ block: 'nearest' });
      ($('[data-step="' + d.step + '"]:enabled') || $('.skin-pages button:enabled'))?.focus({
        preventScroll: true
      });
    } else if (d.view != null) select(results.findIndex((item) => item.id === Number(d.view)));
    else if (d.move) select(at + Number(d.move));
    else if (d.close != null) $('.skin-dialog').close();
    else if (d.use != null) {
      const id = results[at].id;
      $('.skin-dialog').close();
      equip(id);
    }
  });
  return {
    render,
    reset() {
      views = [fresh(), fresh()];
    },
    paint(time) {
      if ($('.skin-dialog[open]')) paint(results[at], time);
    }
  };
}
