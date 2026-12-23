const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../public/js/music.js'), 'utf8');
function music() {
  const window = {};
  vm.runInNewContext(source, { window });
  return window.PCMusic;
}

// Registramos la partitura que llega a la API pública de WebAudio. Los tests
// no leen las tablas ni el estado privado del secuenciador.
function recorder() {
  const notes = [], fades = [], waves = [];
  function param() {
    const values = [];
    function point(v, t) {
      assert.ok(Number.isFinite(v) && Number.isFinite(t) && t >= 0);
      values.push(v);
    }
    return {
      values, setValueAtTime: point, linearRampToValueAtTime: point,
      exponentialRampToValueAtTime(v, t) { assert.ok(v > 0); point(v, t); },
      cancelScheduledValues() {},
      setTargetAtTime(v, t, tau) { fades.push([v, t, tau]); }
    };
  }
  const node = () => ({ connect() {} });
  function instrument(type) {
    return {
      ...node(), type, frequency: param(), detune: param(),
      setPeriodicWave(w) { this.type = w; },
      start(t) { this.startTime = t; notes.push(this); },
      stop(t) { assert.ok(t > this.startTime); this.endTime = t; }
    };
  }
  return {
    notes, fades, waves, currentTime: 0, state: 'running', sampleRate: 44100,
    destination: node(),
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), Q: param(), frequency: param() }),
    createDelay: () => ({ ...node(), delayTime: param() }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), ratio: param(), knee: param(), attack: param(), release: param() }),
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createOscillator: () => instrument('sine'),
    createBufferSource: () => instrument('ruido'),
    createPeriodicWave(re, im) { waves.push([re, im]); return 'onda' + waves.length; }
  };
}

for (const [story, title, bpm, firstNotes] of [
  ['forest', 'De copa en copa', 116, [74, 81, 78, 76]],
  ['boss', 'El peso del cargo', 144, [62, 69, 65, 64]]
]) {
  test('Historia · «' + title + '» completa 32 compases y vuelve a entrar a tiempo', () => {
    const ctx = recorder(), player = music();
    const length = 32 * 4 * 60 / bpm;
    for (let frame = 0; frame < (length + 1) * 60; frame++) {
      ctx.currentTime = frame / 60;
      // Ni el salto del mapa al nivel ni las zanahorias deben reiniciar la frase.
      player.update(ctx, true, { scene: frame < 60 ? 'menu' : 'play', n: frame, story });
    }
    // La llamada de cuatro notas aparece en las mismas corcheas, con algo
    // de retraso en los contratiempos del Bosque y respuesta del casco.
    const melody = [0, 2, 3, 6].map(beat => {
      const onset = .08 + beat * 30 / bpm;
      const note = ctx.notes.find(n => n.type.startsWith('onda') && Math.abs(n.startTime - onset) < .03);
      return Math.round(69 + 12 * Math.log2(note.frequency.values[0] / 440));
    });
    assert.deepEqual(melody, firstNotes);
    for (let bar = 0; bar <= 32; bar++) {
      assert.ok(ctx.notes.some(n => Math.abs(n.startTime - (.08 + bar * length / 32)) < 1e-6), 'compás ' + bar);
    }
    assert.ok(ctx.notes.every(n => Number.isFinite(n.endTime)));
    assert.ok(ctx.waves.length <= 5, 'se reutilizan los timbres');
  });
}

test('Historia · un rescate y una victoria tienen remates distintos y se pueden saltar', () => {
  const player = music();
  function end(victory) {
    const ctx = recorder();
    player.storyEnd(ctx, true, victory);
    const last = Math.max(...ctx.notes.map(n => n.endTime)), count = ctx.notes.length;
    ctx.currentTime = .25;
    player.update(ctx, true, { scene: 'over', story: 'forest' });
    assert.equal(ctx.notes.length, count);
    player.update(ctx, true, { scene: 'menu', story: 'forest' });
    assert.ok(ctx.fades.some(([v, t]) => v === 0 && t === .25));
    assert.ok(ctx.notes.length > count);
    return last;
  }
  const rescue = end(false), victory = end(true);
  assert.ok(rescue > 1 && victory > rescue + .5);
});

test('Historia · efectos independientes de Música, con 35 gestos distintos y sin duplicados al cooperar', () => {
  const player = music(), ctx = recorder();
  const cues = ('jump double spring land dig turn emerge push post carrot seed hit bubble save box crush plate key door ' +
    'crack log splash beetle mole bird guard fish drill boss rock wave stun phase voice page').split(' ');
  player.update(ctx, false, { scene: 'play', story: 'boss' });
  player.storyEnd(ctx, false, true);
  player.storyEffect(ctx, false, 'jump');
  player.storyEffect(ctx, true, 'toString');
  assert.equal(ctx.notes.length, 0);
  const seen = new Set();
  for (const kind of cues) {
    ctx.currentTime++;
    player.storyEffect(ctx, true, kind);
    const once = ctx.notes.length;
    assert.ok(once, kind);
    player.storyEffect(ctx, true, kind);
    assert.equal(ctx.notes.length, once, kind);
    const shape = ctx.notes.map(n => [n.type, n.frequency.values, Math.round((n.endTime - ctx.currentTime) * 1000)]);
    seen.add(JSON.stringify(shape));
    ctx.notes.length = 0;
  }
  assert.equal(seen.size, cues.length);
  ctx.currentTime += .1;
  player.storyEffect(ctx, true, 'page');
  assert.ok(ctx.notes.length > 0);
});

test('Historia · no arranca sonido sin contexto activo y se puede regresar al menú del Arcade', () => {
  const player = music(), ctx = recorder();
  ctx.state = 'suspended';
  for (const ac of [null, ctx]) {
    player.storyEffect(ac, true, 'seed');
    player.storyEnd(ac, true, false);
    player.update(ac, true, { scene: 'play', story: 'forest' });
  }
  assert.equal(ctx.notes.length, 0);
  ctx.state = 'running';
  player.update(ctx, true, { scene: 'play', story: 'boss' });
  player.setOn(ctx, false);
  assert.ok(ctx.fades.some(([v]) => v === 0));
  const n = ctx.notes.length;
  ctx.currentTime = 3;
  player.update(ctx, false, { scene: 'menu' });
  assert.equal(ctx.notes.length, n);
  player.update(ctx, true, { scene: 'menu' });
  assert.ok(ctx.notes.length > n);
  assert.ok(ctx.notes.slice(n).every(note => note.startTime >= 3));
});
