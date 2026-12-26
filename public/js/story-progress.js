/* Solo se escribe la versión nueva. Los logros antiguos sirven como pase. */
function PCStoryProgress(store, levels) {
  const key = 'pc-story-reparto-v2';
  function read(k) {
    try {
      return JSON.parse(store.get(k, '{}')) || {};
    } catch {
      return {};
    }
  }
  const old = read('pc-story-forest'),
    saved = read(key);
  const completed = [],
    seeds = [],
    best = {};
  if (saved.version === 2)
    for (const { id } of levels) {
      if (Array.isArray(saved.completed) && saved.completed.includes(id)) {
        completed.push(id);
        const t = saved.best?.[id];
        if (Number.isSafeInteger(t) && t > 0 && t < 2147483648) best[id] = t;
      }
      if (Array.isArray(saved.seeds) && saved.seeds.includes(id)) seeds.push(id);
    }
  const legacy = Array.isArray(old.completed) && levels.slice(0, 7).every((l) => old.completed.includes(l.id));
  const progress = {
    version: 2,
    intro: old.intro === true || saved.intro === true,
    legacy,
    completed,
    seeds,
    best,
  };
  function save() {
    store.set(key, JSON.stringify(progress));
  }
  function unlocked(i) {
    return (
      !!levels[i] &&
      (legacy ||
        !i ||
        (levels[i].secret
          ? levels.every((l) => l.secret || seeds.includes(l.id))
          : completed.includes(levels[i - 1].id)))
    );
  }
  function record(s) {
    const id = s.level.id;
    let dirty = false;
    if (s.found && !seeds.includes(id)) {
      seeds.push(id);
      dirty = true;
    }
    if (s.done) {
      if (!completed.includes(id)) {
        completed.push(id);
        dirty = true;
      }
      if (!best[id] || best[id] > s.elapsed) {
        best[id] = s.elapsed;
        dirty = true;
      }
    }
    if (dirty) save();
  }
  return { progress, save, unlocked, record };
}
if (typeof module !== 'undefined') module.exports = PCStoryProgress;
