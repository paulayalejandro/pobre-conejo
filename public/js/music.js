/* Pobre Conejo · música chiptune generada en vivo con WebAudio (sin archivos de audio).
   window.PCMusic, lo usa game.js:
     update(ctx, on, {scene:'menu'|'play'|'over', n, danger, seed, world, story})  cada fotograma
     setOn(ctx, on)        botón Música / tecla M (fundido)
     end(ctx, on, record)  remate al acabar (fanfarria si hay récord nuevo)
     cont(ctx, on)         remate al pagar para seguir
     storyEnd(ctx, on, victory)  rescate o victoria de Historia (botón Música)
     storyEffect(ctx, sfxOn, kind)  una acción de Historia (botón Efectos)
   Historia usa story='forest' o 'boss' en el mapa y la partida, y scene='over'
   durante los remates. Si se omite story o vale '' suena el Arcade.
   Pistas: menú «Madriguera» y cuatro actos que cambian con las zanahorias
   (0 «Pradera nerviosa» o «Brincos», alternas por partida · 20 «Tormenta» ·
   50 «Frenesí» · 90 «Última zanahoria», que sube de tono en cada vuelta).
   Cada mundo nuevo tiene su música, con su propio kit de batería, timbres y ambiente:
   Fábrica «Cadena de montaje» → 30 «Turno de noche» (metal, vapor), Nieve «Copos» →
   30 «Ventisca» (cascabeles, campanitas, viento), Luna «Mar de la Tranquilidad» →
   30 «Lluvia de meteoritos» (sintes con deslizamiento, eco largo, sónar). Desde 80
   zanahorias la segunda canción sube de tono en cada vuelta. En el menú de Arcade y en
   la sala suena la primera canción del mundo elegido.
   Dentro de cada acto las capas entran por intensidad (bajo y batería → arpegio
   y caja → melodía → colchón, contramelodía y platillos). Los cambios de acto
   esperan al final de una frase de 4 compases y llevan redoble. Con un conejo
   caído la música se apaga tras un filtro y aparece un latido.
   Melodías: un compás por '|', 8 corcheas por compás: nota (a4, c#5, bb4),
   '.' silencio, '-' alarga la nota anterior, 'e5_g5' dos semicorcheas. */
(() => {
'use strict';
const VOL = .34;
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function midi(t) {
  const m = /^([a-g])(#|b)?(\d)$/.exec(t);
  if (!m) throw new Error('Nota no válida: ' + t);
  return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function mel(str) {
  const bars = str.trim().split('|').map(b => b.trim().split(/\s+/));
  const out = bars.map(() => Array(16).fill(null));
  let last = null;
  bars.forEach((b, bi) => {
    if (b.length !== 8) throw new Error('Compás con ' + b.length + ' corcheas: ' + b.join(' '));
    b.forEach((t, k) => {
      if (t === '-') { if (last) last.len += 2; return; }
      if (t === '.') { last = null; return; }
      const two = t.split('_');
      if (two.length === 2) {
        out[bi][k * 2] = { m: midi(two[0]), len: 1 };
        out[bi][k * 2 + 1] = last = { m: midi(two[1]), len: 1 };
      } else out[bi][k * 2] = last = { m: midi(t), len: 2 };
    });
  });
  return out;
}
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], sus4: [0, 5, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
function chords(str) {
  return str.trim().split(/\s+/).map(c => {
    const m = /^([A-G])(#|b)?(m7|maj7|m|dim|sus4|7)?$/.exec(c);
    if (!m) throw new Error('Acorde no válido: ' + c);
    const pc = (PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
    const v0 = 55 + (pc - 7 + 12) % 12; // fundamental entre G3 y F#4
    return { b: 40 + (pc - 4 + 12) % 12, v: QUAL[m[3] || ''].map(x => v0 + x) };
  });
}
const part = (ch, m) => {
  const p = { ch: chords(ch), mel: mel(m) };
  if (p.ch.length !== p.mel.length) throw new Error('Acordes y melodía de distinta longitud');
  return p;
};

/* ---------- canciones ---------- */
const BASS = {
  walk: i => i % 4 ? null : [0, 7, 12, 7][i >> 2],
  bounce: i => i % 2 ? null : [0, 0, 12, 0, 0, 12, 7, 12][i >> 1],
  drive: i => i % 2 ? null : [0, 0, 0, 12, 0, 0, 7, 12][i >> 1],
  gallop: i => [0, null, 12, 7][i % 4],
  pump: i => i % 2 ? null : [0, 0, 12, 0, 0, 0, 10, 12][i >> 1],
  float: i => i % 8 ? null : [0, 7][i >> 3],
  octs: i => i % 2 ? null : (i >> 1) % 2 ? 12 : 0,
  epic: i => i % 2 ? null : [0, 12, 0, 12, 0, 12, 7, 10][i >> 1],
};
const ARP = { up: [0, 1, 2, 1], climb: [0, 1, 2, 3, 4, 3, 2, 1], wide: [0, 2, 4, 2, 1, 3, 5, 3], machine: [0, 0, 1, 0, 2, 0, 1, 0] };
const SONGS = {
  menu: {
    bpm: 108, up: 0, tr: 0, bass: 'walk', arp: 'up', ar: 2, lead: .25, cnt: false,
    k: 'x.......x.......', k2: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.', sv: .12,
    form: 'A', parts: {
      A: part('C Am F G C Em F G', `
        e5 . g5 e5 c6 - b5 a5 | g5 - e5 - c5 - - . | f5 . a5 f5 c6 - a5 g5 | g5 - - - d5 e5 f5 d5 |
        e5 . g5 e5 c6 - d6 e6 | b5 - g5 - e5 - g5 . | a5 g5 f5 a5 g5 f5 e5 d5 | d5 - b4 - g4 . . .`),
    },
  },
  a1: { // «Pradera nerviosa», La menor
    bpm: 142, up: 10, tr: 0, bass: 'bounce', arp: 'up', ar: 1, lead: .25, cnt: true,
    k: 'x.......x.......', k2: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Am F C G Am F G E', `
        a4 . c5 . e5 - d5 c5 | c5 . a4 . f4 - a4 . | g4 . c5 . e5 - g5 e5 | d5 - b4 - g4 - - . |
        a4 . c5 . e5 - a5 g5 | f5 - e5 - c5 - a4 . | b4 . d5 . g5 - f5 d5 | e5 - g#4 - b4 - e5 .`),
      B: part('F G Am Am F G E E', `
        c5 - a4 - c5 - f5 - | d5 - b4 - d5 - g5 - | e5 - - - a5 - g5 e5 | c5 - d5 - e5 - - . |
        f5 - e5 - c5 - a4 - | b4 - c5 - d5 - g5 - | g#5 - - - e5 - - - | b4 - d5 - g#4 - e4 .`),
    },
  },
  a1b: { // «Brincos», Mi menor
    bpm: 138, up: 12, tr: 0, bass: 'bounce', arp: 'climb', ar: 1, lead: .5, cnt: true,
    k: 'x.....x...x.....', k2: 'x.....x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Em C G D Em C D B', `
        b4 . e5 . g5 - f#5 e5 | g5 - e5 - c5 - . . | d5 . g5 . b5 - a5 g5 | f#5 - - - a5 - f#5 d5 |
        e5 . g5 . b5 - e6 d6 | c6 - b5 - g5 - e5 - | f#5 . a5 . d6 - c6 a5 | b5 - - - d#5 - f#5 .`),
      B: part('Am Em C D Am Em B B', `
        c5 - e5 - a5 - g5 - | g5 - - - e5 - b4 - | c5 - e5 - g5 - c6 - | a5 - - - f#5 - d5 - |
        e5 - a5 - c6 - b5 - | b5 - g5 - e5 - g5 - | f#5 - a5 - b5 - d#6 - | - - - - b5 - . .`),
    },
  },
  a2: { // «Tormenta», Re menor
    bpm: 156, up: 10, tr: 0, bass: 'drive', arp: 'climb', ar: 1, lead: .25, cnt: true,
    k: 'x...x...x...x...', k2: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AB', parts: {
      A: part('Dm Bb C Am Dm Bb Gm A', `
        d5 - f5 - a5 - - g5 | f5 - d5 - bb4 - - . | c5 - e5 - g5 - a5 g5 | e5 - - - c5 - a4 . |
        d5 - f5 - a5 - d6 - | c6 - bb5 - a5 - f5 - | g5 - bb5 - d6 - c6 bb5 | a5 - - - c#5 - e5 .`),
      B: part('Gm A Dm Dm Bb C A A', `
        bb4 - d5 - g5 - - . | a4 - c#5 - e5 - - . | f5 - e5 - d5 - a5 - | - - - - f5 e5 d5 . |
        d5 - f5 - bb5 - a5 - | g5 - e5 - c5 - e5 - | c#5 - e5 - a5 - - - | g5 - f5 - e5 - c#5 .`),
    },
  },
  a3: { // «Frenesí», escrita en Mi menor y tocada en Fa menor
    bpm: 168, up: 12, tr: 1, bass: 'gallop', arp: 'wide', ar: 1, lead: .125, cnt: true,
    k: 'x..x..x...x..x..', k2: 'x..x..x.x.x..x.x', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx',
    form: 'AB', parts: {
      A: part('Em C D B Em Am B B', `
        e5 - - - g5 - b5 - | c6 - b5 - g5 - e5 - | f#5 - a5 - d6 - c6 - | b5 - - - d#5 - f#5 - |
        g5 - - - e5 - b4 - | c5 - e5 - a5 - c6 - | b5 - a5 - g5 - f#5 - | d#5 - - - b4 - . .`),
      B: part('C D Bm Em C D B B', `
        e5_g5 c6 - - b5 - . . | a5 - f#5 - d5 - - . | d5_f#5 b5 - - a5 - . . | g5 - e5 - b4 - - . |
        c5_e5 g5 - c6 - b5 - . | d6 - - - a5 - f#5 - | d#6 - - - b5 - f#5 - | a5 - g5 - f#5 - d#5 .`),
    },
  },
  a4: { // «Última zanahoria», La menor y sube de tono en cada vuelta
    bpm: 180, up: 10, tr: 0, mod: [0, 2, 4], bass: 'epic', arp: 'wide', ar: 1, lead: .25, cnt: true,
    k: 'x...x...x...x.x.', k2: 'x.x.x...x.x.x.x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx',
    form: 'A', parts: {
      A: part('Am F C G Dm F E E', `
        a5 - - - e5 - a5 - | c6 - - - a5 - f5 - | g5 - - - e5 - c6 - | b5 - - - d6 - b5 - |
        a5 - - - f5 - d6 - | c6 - a5 - f5 - c6 - | b5 - - - g#5 - e5 - | g#5 - b5 - e6 - d6 .`),
    },
  },
};
/* Canciones de los mundos nuevos. Campos extra: kit (batería), bw/bv (onda y volumen del bajo),
   aw/av (arpegio), lv (volumen de la melodía), vib, glide (desliza entre notas), send (eco),
   fb (realimentación del eco), bell (campanita una octava arriba), pad/pw/pv (colchón desde el
   nivel 1), amb (ambiente: steam, wind, space). */
Object.assign(SONGS, {
  fab1: { // «Cadena de montaje», Mi menor: riff mecánico, notas repetidas
    bpm: 132, up: 10, tr: 0, bass: 'pump', bw: .5, bv: .17, arp: 'machine', ar: 1, lead: .125, vib: false, send: .25, cnt: true, kit: 'metal', amb: 'steam',
    k: 'x.......x.......', k2: 'x.x.....x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Em Em C D Em Em C B', `
        e5 . e5 . g5 . e5 . | b5 . a5 . g5 . f#5 . | e5 . e5 . g5 . c6 . | b5 - a5 - f#5 - d5 . |
        e5 . e5 . g5 . b5 . | e6 . d6 . b5 . g5 . | a5 . g5 . e5 . c5 . | d#5 - f#5 - b5 - . .`),
      B: part('Am Am Em Em C D B B', `
        a4 a4 c5 a4 e5 - d5 c5 | b4 - a4 - e4 - . . | g4 g4 b4 g4 e5 - f#5 g5 | f#5 - e5 - b4 - . . |
        c5 c5 e5 c5 g5 - a5 g5 | f#5 - d5 - a5 - f#5 - | d#5 - f#5 - b5 - a5 - | g5 - f#5 - d#5 - b4 .`),
    },
  },
  fab2: { // «Turno de noche», Sol menor: más rápida, martillo y vapor
    bpm: 150, up: 10, tr: 0, bass: 'pump', bw: .5, bv: .17, arp: 'machine', ar: 1, lead: .25, vib: false, send: .3, cnt: true, kit: 'metal', amb: 'steam',
    k: 'x...x...x...x...', k2: 'x...x...x...x.xx', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx',
    form: 'AB', parts: {
      A: part('Gm Gm Eb F Gm Gm Eb D', `
        g4 . bb4 . d5 . g5 . | f5 . d5 . bb4 . a4 . | g4 . bb4 . eb5 . g5 . | f5 - eb5 - d5 - c5 . |
        d5 . g5 . bb5 . d6 . | c6 . bb5 . a5 . g5 . | bb5 . g5 . eb5 . g5 . | f#5 - - - a5 - d5 .`),
      B: part('Cm D Gm Gm Eb F D D', `
        eb5 - g5 - c6 - bb5 - | a5 - f#5 - d5 - . . | g5 - bb5 - d6 - c6 bb5 | a5 - g5 - d5 - . . |
        eb5 - g5 - bb5 - c6 - | d6 - c6 - a5 - f5 - | f#5 - a5 - d6 - c6 - | a5 - f#5 - d5 - . .`),
    },
  },
  nie1: { // «Copos», Mi menor: caja de música con campanitas y cascabeles
    bpm: 116, up: 10, tr: 0, bass: 'walk', arp: 'up', ar: 2, aw: 'triangle', av: .035, lead: 'triangle', lv: .09, bell: true, send: .55, cnt: false,
    kit: 'bells', amb: 'wind', pad: true, pw: 'triangle', pv: .018, sv: .25,
    k: 'x.......x.......', k2: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AABA', parts: {
      A: part('Em C G D Em C D B', `
        b5 - g5 - e5 - g5 - | c6 - - - g5 - e5 - | d6 - b5 - g5 - b5 - | a5 - - - f#5 - d5 - |
        e5 - g5 - b5 - e6 - | e6 - d6 - c6 - b5 - | a5 - f#5 - d5 - f#5 - | b5 - - - - - . .`),
      B: part('Am D G C Am B Em Em', `
        c6 - b5 - a5 - e5 - | f#5 - a5 - d6 - c6 - | b5 - - - g5 - d5 - | e5 - g5 - c6 - - - |
        a5 - c6 - e6 - d6 - | d#6 - - - b5 - f#5 - | g5 - f#5 - e5 - b4 - | e5 - - - - - . .`),
    },
  },
  nie2: { // «Ventisca», Si menor: rachas de viento y cascabeles a toda prisa
    bpm: 146, up: 10, tr: 0, bass: 'drive', arp: 'climb', ar: 1, aw: .25, lead: 'triangle', lv: .09, bell: true, send: .5, cnt: true, kit: 'bells', amb: 'wind',
    k: 'x...x...x...x...', k2: 'x...x...x...x.x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx',
    form: 'AB', parts: {
      A: part('Bm G D A Bm G A F#', `
        f#5 - - - b5 - a5 f#5 | g5 - - - d5 - b4 - | a5 - - - d6 - c#6 a5 | e5 - - - c#5 - a4 - |
        b4 - d5 - f#5 - b5 - | d6 - c#6 - b5 - g5 - | a5 - c#6 - e6 - d6 c#6 | a#5 - - - f#5 - c#5 .`),
      B: part('Em F# Bm Bm G A F# F#', `
        e5 - g5 - b5 - - . | a#5 - c#6 - f#5 - - . | d6 - c#6 - b5 - f#5 - | - - - - d5 c#5 b4 . |
        b4 - d5 - g5 - b5 - | c#6 - - - a5 - e5 - | f#5 - a#5 - c#6 - f#6 - | e6 - c#6 - a#5 - f#5 .`),
    },
  },
  lun1: { // «Mar de la Tranquilidad», escrita en La menor y tocada en Fa# menor: flota, batería a medio tiempo
    bpm: 108, up: 8, tr: -3, bass: 'float', bw: 'sine', bv: .24, arp: 'wide', ar: 2, aw: 'sine', av: .03, lead: 'sine', lv: .08, glide: true, send: .7, fb: .5, cnt: false,
    kit: 'space', amb: 'space', pad: true, pw: 'triangle', pv: .013,
    k: 'x.........x.....', k2: 'x.........x...x.', s: '........x.......', h: '..x...x...x...x.',
    form: 'AB', parts: {
      A: part('Am7 Fmaj7 Dm7 Esus4 Am7 Fmaj7 G E', `
        e5 - - - - - a5 - | g5 - - - e5 - c5 - | f5 - - - a5 - c6 - | b5 - - - - - . . |
        c6 - - - b5 - a5 - | g5 - - - - - e5 - | d5 - g5 - b5 - d6 - | g#5 - - - - - . .`),
      B: part('Dm7 G Cmaj7 Fmaj7 Dm7 E Am7 Am7', `
        a5 - - - f5 - d5 - | b5 - - - d6 - b5 - | e6 - - - - - b5 - | a5 - - - - - . . |
        f5 - a5 - c6 - f6 - | e6 - - - d6 - b5 - | c6 - - - a5 - e5 - | - - - - - - . .`),
    },
  },
  lun2: { // «Lluvia de meteoritos», escrita en La menor y tocada en Do menor: arpegios de ordenador
    bpm: 136, up: 10, tr: 3, bass: 'octs', bw: 'sine', bv: .24, arp: 'climb', ar: 1, lead: .25, lv: .06, glide: true, send: .6, fb: .48, cnt: true,
    kit: 'space', amb: 'space', pad: true, pv: .011,
    k: 'x...x...x...x...', k2: 'x...x...x..xx...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
    form: 'AB', parts: {
      A: part('Am F G Em Am F E E', `
        a5 - e5 - a5 - c6 - | a5 - f5 - c6 - - - | b5 - g5 - d6 - b5 - | g5 - - - e5 - - - |
        a5 - c6 - e6 - c6 - | f6 - e6 - c6 - a5 - | g#5 - b5 - e6 - d6 - | b5 - g#5 - e5 - . .`),
      B: part('Dm Am F G Dm E Am Am', `
        d6 - - - a5 - f5 - | e6 - - - c6 - a5 - | f5 - a5 - c6 - f6 - | d6 - - - b5 - g5 - |
        f5 - a5 - d6 - f6 - | e6 - - - g#5 - b5 - | a5 - - - e5 - c6 - | a5 - - - - - . .`),
    },
  },
});
SONGS.fab3 = { ...SONGS.fab2, bpm: 162, up: 6, mod: [0, 1, 3] };
SONGS.nie3 = { ...SONGS.nie2, bpm: 156, up: 6, mod: [0, 2, 3] };
SONGS.lun3 = { ...SONGS.lun2, bpm: 146, up: 6, mod: [0, 2, 5] };

/* Último reparto. La llamada de cuatro notas del cartero (re, la, fa♯, mi)
   cambia de manos en la reexposición. Bajo tierra, la tercera baja medio
   tono y es el casco quien contesta a contratiempo. Un ciclo de 32 compases
   por tema, con el mismo reloj y lector de partituras del Arcade. */
SONGS.forest = { // «De copa en copa», Re mayor
  bpm: 116, up: 0, form: 'ABCD', parts: {
    A: part('D Gmaj7 Em7 A7 Bm7 Gmaj7 E7 A7', `
      d5 . a5 f#5 - . e5 - | b4_d5 e5 - d5 . b4 - . | g4 . b4 e5 - g5 f#5 e5 | c#5 - . a4 c#5_e5 g5 - . |
      d5 . a5 f#5 - b5 - a5 | g5 - f#5_e5 d5 . b4 - . | e5 - . b4 g#4 b4 d5 - | c#5 - - . a4 . b4 c#5`),
    B: part('Bm7 F#m7 Gmaj7 D Em7 Bm7 E7 A7', `
      b4 - - . . d5 c#5 b4 | a4 - - . . c#5 e5 - | . b4 d5 - . g5 f#5 e5 | f#5 - - - . a4 d5 . |
      e5 . b4 g4 - . b4_d5 e5 | f#5 . d5 b4 - . d5_f#5 a5 | g#5 - e5 - b4 - d5 - | c#5 e5 g5 - . . a4 .`),
    C: part('D A Gmaj7 A7 Bm7 F#m7 Gm A7', `
      d5 . a5 f#5 - e5_f#5 e5 d5 | c#5 - . e5 - . a5 - | b5 . a5 g5 - d5 e5 - | g5 - f#5_e5 c#5 - . a4 . |
      d5 . f#5 a5 - f#5 d5 - | . c#5 e5 f#5 - a5 - . | bb5 - a5 g5 - d5 . e5 | c#5 - e5 g5 - . . a5`),
    D: part('Gmaj7 A7 F#m7 B7 Em7 A7 D A7', `
      b5 - - a5 g5 - . d5 | . e5 g5 - c#5 - . a4 | a5 - - g5 f#5 - . c#5 | . d#5 f#5 - b4 - - . |
      g4_b4 d5 - e5 - . b4 . | a4_c#5 e5 - g5 - . c#5 . | d5 . a5 f#5 - e5 d5 - | . . a4 b4 c#5 . e5 .`),
  },
};
SONGS.boss = { // «El peso del cargo», Re menor
  bpm: 144, up: 0, form: 'ABCD', parts: {
    A: part('Dm Dm Bb A7 Dm C Gm A7', `
      d4 . a4 f4 - . e4 . | d4 . . d4_f4 . a4 . c5 | bb4 . f5 d5 - . c5 . | a4 - . g4 . e4 c#4 . |
      d4 . a4 f4 - . d5 . | c5 - g4 . e4 . g4_c5 . | bb4 . d5 g5 - f5 e5 d5 | c#5 - . a4 . a4_bb4 a4 .`),
    B: part('Bb C Dm Dm Bb C E7 A7', `
      f5 - - d5 . bb4 d5 . | g5 - - e5 . c5 e5 . | a5 - f5 . d5 - a4 . | . d5_f5 . a5 - g5 f5 e5 |
      d5 - - bb4 . f4 bb4 . | e5 - - c5 . g4 c5 . | b4 . g#4 b4 . d5 e5 - | . e5 . c#5 . a4 . c#4`),
    C: part('Gm Dm Bb F Gm Dm E7 A7', `
      . . d5 . bb4 - a4 g4 | . . a4 . f4 - e4 d4 | . . f4 . d5 - c5 bb4 | a4 - - - . . . . |
      g4 . bb4 d5 . g5 - . | f5 . e5 d5 . a4 - . | g#4 b4 d5 . b4 d5 e5 . | g5 . e5 . c#5 . a4 .`),
    D: part('Dm Bb C A7 Dm Gm Bb A7', `
      d5 . a5 f5 - . e5 . | d5 . . f4_bb4 . d5 . f5 | e5 . g5 e5 - . c5 . | c#5 - . a4 . e5 . g5 |
      f5 e5 d5 . a4 . d5 . | bb4 a4 g4 . d4 . g4 . | f4_bb4 d5 . f5 . d5 bb4 . | a4 . e5 . c#5 . . .`),
  },
};

const ACTS = [[90, 'a4'], [50, 'a3'], [20, 'a2']];
const WORLD_ACTS = {
  fabrica: [[80, 'fab3'], [30, 'fab2'], [0, 'fab1']],
  nieve: [[80, 'nie3'], [30, 'nie2'], [0, 'nie1']],
  luna: [[80, 'lun3'], [30, 'lun2'], [0, 'lun1']],
};
function actOf(n, seed, world) {
  for (const [f, s] of WORLD_ACTS[world] || ACTS) if (n >= f) return s;
  return seed % 2 ? 'a1b' : 'a1';
}
const FROM = { a4: 90, a3: 50, a2: 20, fab3: 80, fab2: 30, nie3: 80, nie2: 30, lun3: 80, lun2: 30 };
const actFrom = s => FROM[s] || 0;
function levelOf(song, n, menu) {
  if (song === 'menu') return 3;
  if (menu) return 2; // vista previa del mundo en el menú de Arcade
  if (!actFrom(song)) return n < 2 ? 0 : n < 6 ? 1 : n < 12 ? 2 : 3;
  const d = n - actFrom(song);
  return d < 4 ? 1 : d < 10 ? 2 : 3;
}

/* ---------- sonido ---------- */
const M = { ac: null, in: null, on: true, run: false, scene: '', cur: '', want: '', bar: 0, step: 0, pi: 0, loop: 0, next: 0, sp: .1, lvl: 0, dg: false, big: false, pw: {} };
// Solo se renueva la entrada al entrar o salir de Historia, al cambiar al
// jefe o al saltar un remate. Las notas ya programadas salen por fundido.
function musicInput(score) {
  const ac = M.ac;
  if (M.in) {
    if (M.score === score) return;
    M.in.gain.setTargetAtTime(0, ac.currentTime, .02);
    M.dsend.gain.setTargetAtTime(0, ac.currentTime, .02);
  }
  M.score = score; M.run = false;
  M.in = ac.createGain(); M.in.connect(M.master);
  M.dsend = ac.createGain(); M.dsend.connect(M.dl);
  // La flauta y la marimba dejan más huecos que el pulso del menú. Entre
  // ambos hay unos 3,5 dB de diferencia, de los que recuperamos 1,6 dB.
  if (score === 'forest' || score === 'rescue') M.in.gain.value = M.dsend.gain.value = 1.2;
  M.padf = ac.createBiquadFilter(); M.padf.type = 'lowpass'; M.padf.frequency.value = 1300; M.padf.connect(M.in);
}
function bus(ac, score) {
  try {
    if (M.ac === ac && M.in) { musicInput(score); return true; }
    M.ac = ac; M.in = null; M.pw = {}; M.sp = .1; M.fbv = .33; M.dg = false;
    M.master = ac.createGain(); M.master.gain.value = M.on ? VOL : 0;
    M.lp = ac.createBiquadFilter(); M.lp.type = 'lowpass'; M.lp.frequency.value = 20000; M.lp.Q.value = 1;
    M.comp = ac.createDynamicsCompressor(); M.comp.threshold.value = -16; M.comp.ratio.value = 3; M.comp.attack.value = .004; M.comp.release.value = .2;
    M.master.connect(M.lp); M.lp.connect(M.comp); M.comp.connect(ac.destination);
    // eco (corchea con puntillo) para la melodía
    M.dl = ac.createDelay(1); M.dl.delayTime.value = .3;
    M.dlf = ac.createBiquadFilter(); M.dlf.type = 'lowpass'; M.dlf.frequency.value = 2400;
    M.fb = ac.createGain(); M.fb.gain.value = .33; M.wet = ac.createGain(); M.wet.gain.value = .22;
    M.dl.connect(M.dlf); M.dlf.connect(M.fb); M.fb.connect(M.dl); M.dlf.connect(M.wet); M.wet.connect(M.master);
    musicInput(score);
    const n = ac.createBuffer(1, Math.floor(ac.sampleRate * 1.2), ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    M.noise = n;
    // cascabel precalculado (tres golpecitos de ruido agudo): una sola fuente por golpe, sin filtro
    const jb = ac.createBuffer(1, Math.floor(ac.sampleRate * .08), ac.sampleRate), jd = jb.getChannelData(0);
    let p1 = 0, p2 = 0;
    for (let i = 0; i < jd.length; i++) {
      const tt = i / ac.sampleRate; let e = 0;
      for (let k = 0; k < 3; k++) { const u = tt - k * .018; if (u >= 0 && u < .03) e += (1 - k * .2) * Math.exp(-u * 90); }
      const x = Math.random() * 2 - 1, h1 = x - p1; p1 = x; const h2 = h1 - p2; p2 = h1; jd[i] = h2 * .3 * e;
    }
    M.jingle = jb;
    return true;
  } catch { M.in = null; return false; }
}
function pulse(d) {
  if (M.pw[d]) return M.pw[d];
  const N = 40, re = new Float32Array(N), im = new Float32Array(N);
  for (let k = 1; k < N; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * d);
  return (M.pw[d] = M.ac.createPeriodicWave(re, im));
}
// Amplitudes de los armónicos. El contrabajo conserva cuerpo en altavoces
// pequeños y el cornetín de Cascarroca deja aire por arriba para los avisos.
const PARTIALS = {
  flute: [0, 1, .23, .11, .03, .04],
  horn: [0, 1, .56, .39, .18, .16, .08, .04],
  bass: [0, 1, .47, .28, .12, .06],
};
function instrument(name) {
  const a = PARTIALS[name];
  return M.pw[name] || (M.pw[name] = M.ac.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)));
}
// o: w (onda o ancho de pulso), v volumen, a ataque, r caída, sus nivel sostenido, vib vibrato, send eco, det desafinado, dst destino
function voice(t, m, dur, o) {
  const ac = M.ac, os = ac.createOscillator(), g = ac.createGain(), f = mf(m);
  if (typeof o.w === 'number') os.setPeriodicWave(pulse(o.w));
  else if (PARTIALS[o.w]) os.setPeriodicWave(instrument(o.w));
  else os.type = o.w;
  if (o.from && o.from !== m) { os.frequency.setValueAtTime(mf(o.from), t); os.frequency.exponentialRampToValueAtTime(f, t + .07); }
  else os.frequency.setValueAtTime(f, t);
  if (o.det) os.detune.setValueAtTime(o.det, t);
  const a = o.a || .005, r = o.r || .06, v = o.v, sus = o.sus == null ? .6 : o.sus, end = t + dur + r;
  if (o.vib && dur > .2) {
    const l = ac.createOscillator(), lg = ac.createGain();
    const depth = typeof o.vib === 'number' ? o.vib : .013;
    l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + .12); lg.gain.linearRampToValueAtTime(f * depth, t + Math.min(dur, .45));
    l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(end + .02);
  }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(.0006, v * sus), t + Math.max(a + .01, dur * .7));
  g.gain.exponentialRampToValueAtTime(.0004, end);
  os.connect(g); g.connect(o.dst || M.in);
  if (o.send) { const s = ac.createGain(); s.gain.value = o.send; g.connect(s); s.connect(M.dsend); }
  os.start(t); os.stop(end + .02);
}
function drop(t, f0, f1, dur, v, type = 'sine') {
  const ac = M.ac, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(M.in); o.start(t); o.stop(t + dur + .02);
}
function noise(t, dur, v, type, freq, q = .7) {
  const ac = M.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = M.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(M.in); s.start(t, Math.random() * .1); s.stop(t + dur + .02);
}
const kick = (t, v = .6) => drop(t, 155, 42, .16, v);
const snare = (t, v = .3) => { noise(t, .15, v, 'bandpass', 1900, .9); drop(t, 200, 120, .08, v * .6, 'triangle'); };
const hat = (t, v = .06, open) => noise(t, open ? .18 : .035, v, 'highpass', 7500);
const crash = (t, v = .15) => noise(t, 1.2, v, 'highpass', 4200);
const tom = (t, f, v = .35) => drop(t, f, f * .55, .16, v);
const clank = (t, v) => { drop(t, 1650, 1600, .12, v, 'square'); drop(t, 2470, 2400, .09, v * .7, 'triangle'); };
const jingle = (t, v) => { const s = M.ac.createBufferSource(), g = M.ac.createGain(); s.buffer = M.jingle; g.gain.value = v; s.connect(g); g.connect(M.in); s.start(t); };
const zap = (t, v) => { drop(t, 1800, 180, .14, v * .35, 'square'); noise(t, .1, v * .4, 'bandpass', 2500, 2); };
function sweep(t, dur, v, f0, f1) { // ráfaga de viento: ruido con filtro que sube y baja
  const ac = M.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = M.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * .5); f.frequency.exponentialRampToValueAtTime(f0, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(M.in); s.start(t); s.stop(t + dur + .05);
}
// kits de batería: bombo, caja y charles
const KITS = {
  std: { k: kick, s: snare, h: hat },
  metal: { k: (t, v) => drop(t, 190, 48, .11, v), s: (t, v) => { noise(t, .08, v * .9, 'bandpass', 3200, 6); clank(t, v * .45); }, h: (t, v) => noise(t, .02, v * 1.1, 'highpass', 9500) },
  bells: { k: (t, v) => drop(t, 120, 45, .18, v * .75), s: (t, v) => noise(t, .22, v * .6, 'bandpass', 1300, .6), h: (t, v) => jingle(t, v) },
  space: { k: (t, v) => drop(t, 95, 34, .32, v), s: zap, h: (t, v) => drop(t, 5200, 4800, .03, v * .5) },
};

/* ---------- arreglo del Bosque ---------- */
function mallet(t, m, dur, v) {
  voice(t, m, dur, { w: 'sine', v, a: .003, sus: .24, r: .13, send: .46 });
  voice(t, m + 23.8, .055, { w: 'sine', v: v * .17, a: .002, sus: .09, r: .025 });
}
function chordPair(t, ch, dur, v, w) {
  // Tercera y séptima (o quinta) en posición cerrada, sin tapar la llamada.
  for (const m of [ch.v[1], ch.v.at(-1)]) {
    voice(t, m > 66 ? m - 12 : m, dur, { w, v, a: .008, sus: .48, r: .08 });
  }
}
function strings(t, ch, dur, v, w) {
  // Entrada escalonada y una pequeña desviación entre cuerdas.
  ch.v.forEach((m, k) => voice(t + .027 * k, m > 66 ? m - 12 : m, dur,
    { w, v, a: .11, det: k % 2 ? 5 : -5, sus: .74, r: .23, dst: M.padf }));
}
const ROOTS = {
  walk:  [0, null, null, 7, 12, null, 7, null],
  skip:  [0, null, 7, 12, null, 7, null, 12],
  stalk: [0, null, null, null, 7, null, null, null],
  march: [0, 12, null, 0, 7, null, 0, 12],
  chase: [0, 0, 12, 0, null, 7, 12, 7],
};
function bassNote(t, ch, line, dur, v) {
  if (M.step % 2) return;
  const offset = line[M.step / 2];
  if (offset == null) return;
  const m = ch.b >= 48 ? ch.b - 12 : ch.b;
  voice(t, m + offset, dur, { w: 'bass', v, sus: .62, r: .04 });
}
function forestStep(t, ch, nt) {
  const { step: i, pi, bar, sp, loop } = M;
  const clearing = pi === 1 && bar < 4, coda = pi === 3 && bar === 7;
  const reply = (bar + (pi === 2 ? 1 : 0) + loop) % 2;
  if (i % 4 >= 2) t += .19 * sp; // corcheas algo desiguales
  if (nt) {
    if (reply) mallet(t, nt.m, sp * nt.len, .144);
    else voice(t, nt.m, sp * nt.len * .91, { w: 'flute', a: .013, v: .116, vib: .005, send: .48, sus: .77 });
    if (pi === 3 && nt.len >= 4) voice(t, nt.m - 12, sp * nt.len * .78, { w: .5, v: .025 });
  }
  if (coda && i >= 8) { if (i === 10 || i === 14) tom(t, i === 10 ? 245 : 175, .21); return; }
  if (i === 0) strings(t, ch, sp * (coda ? 7 : 14.5), pi >= 2 ? .032 : .025, 'flute');
  bassNote(t, ch, clearing ? ROOTS.stalk : bar % 2 ? ROOTS.skip : ROOTS.walk, sp * (clearing ? 6 : 2.15), .176);
  if (clearing) {
    if (i === 7 || i === 14) mallet(t, ch.v[i === 7 ? 1 : 2], .16, .066);
    return;
  }
  if (i === 2 || i === 10 || (pi >= 2 && i === 13)) chordPair(t, ch, sp * 1.38, .042, 'triangle');
  if (i === 0 || i === (bar % 2 ? 10 : 8)) drop(t, 151, 59, .18, .34);
  if (i === 4 || i === 12) {
    drop(t, 530, 354, .067, .105, 'triangle');
    noise(t, .095, .13, 'bandpass', 1850, 1);
  }
  if (i % 4 === 2 || (pi >= 2 && i % 8 === 5)) noise(t, .09, i === 14 ? .085 : .065, 'highpass', 5400);
  if (bar % 4 === 3 && i === 15) drop(t, 850, 610, .052, .083);
}
function helmet(t, v) {
  drop(t, 620, 524, .17, v, 'triangle');
  drop(t, 1590, 1490, .1, .52 * v);
  noise(t, .11, v, 'bandpass', 3200, 2);
}
function bossStep(t, ch, nt) {
  const { step: i, pi, bar, sp } = M;
  const hush = pi === 2 && bar < 4, chase = pi === 3 || (pi === 1 && bar >= 4);
  if (nt) {
    const dur = nt.len * sp * (hush || pi === 1 ? .91 : .76);
    voice(t, nt.m, dur, { w: hush ? 'flute' : 'horn', v: .151, a: .008, sus: .72, vib: .006, send: .32 });
    if (chase || pi === 1) voice(t, nt.m - 12, dur, { w: .25, v: .045, sus: .75 });
  }
  if (bar === 7 && i >= 10) {
    if (i % 2 === 0 || (i === 15 && pi !== 3)) tom(t, 240 - 24 * (i - 10), .32);
    return;
  }
  if (i === 0) strings(t, ch, sp * (bar === 7 ? 9 : 14), hush ? .023 : .029, hush ? 'triangle' : .5);
  bassNote(t, ch, hush ? ROOTS.stalk : chase ? ROOTS.chase : ROOTS.march, sp * (hush ? 6 : 1.55), .222);
  if (hush) {
    if (i === 0 || i === 12) tom(t, i ? 163 : 114, .34);
    if (i === 6) helmet(t, .067);
    return;
  }
  // Pasos en 3 + 3 + 2. El casco responde fuera de pulso.
  if (i === 0 || i === 6 || i === 12) drop(t, 180, 49, .19, .53);
  if (i === 4 || i === 12) {
    snare(t, .28);
    noise(t + .019, .125, .13, 'bandpass', 3300, 1);
  }
  if (i === 10 || (i === 2 && bar % 2 === 0) || (i === 14 && bar % 2)) {
    helmet(t, .132);
    chordPair(t, ch, sp * 1.2, .055, 'horn');
  }
  if (i % 4 === 0 || (chase && i % 2 === 0)) hat(t, .062, i === 14);
  if (i === 0 && !bar) crash(t, .086);
}

/* ---------- secuenciador ---------- */
function stepAt(t) {
  const S = SONGS[M.cur], P = S.parts[S.form[M.pi]], bar = M.bar, i = M.step, ch = P.ch[bar], lv = M.lvl, sp = M.sp;
  if (M.cur === 'forest') return forestStep(t, ch, P.mel[bar][i]);
  if (M.cur === 'boss') return bossStep(t, ch, P.mel[bar][i]);
  const tr = S.tr + (S.mod ? S.mod[M.loop % S.mod.length] : 0);
  const fill = bar % 4 === 3 && i >= 12 && M.want !== M.cur && M.scene === 'play', K = KITS[S.kit] || KITS.std;
  if (i === 0 && M.big) { crash(t, .17); K.k(t, .7); M.big = false; }
  else if (i === 0 && bar === 0 && lv >= 3 && M.cur !== 'menu') crash(t, .11);
  // batería
  if (fill) { K.s(t, .16 + .05 * (i - 12)); tom(t, [220, 180, 150, 120][i - 12]); }
  else {
    if (S.k[i] === 'x' || (lv >= 3 && S.k2[i] === 'x')) K.k(t, M.cur === 'menu' ? .4 : .6);
    if (lv >= 1 && S.s[i] === 'x') K.s(t, S.sv || .3);
    if (S.h[i] === 'x' || (lv >= 3 && M.cur !== 'menu') || M.dg) K.h(t, i % 4 === 0 ? .075 : .045, i === 14 && lv >= 2);
  }
  // ambiente de cada mundo
  if (S.amb === 'steam') { if (lv >= 2 && bar % 2 === 1 && i === 10) noise(t, .5, .07, 'bandpass', 650, .7); if (lv >= 1 && i === 6) clank(t, .09); }
  if (S.amb === 'wind') {
    if (lv >= 1 && bar % 4 === 0 && i === 0) sweep(t, sp * 64, .06, 280, 1500);
    if (lv >= 1 && i % 4 === 2 && Math.random() < .3) voice(t, ch.v[(Math.random() * 3) | 0] + tr + 24, sp * 6, { w: 'sine', v: .022, sus: .15, send: .6, r: .3 });
  }
  if (S.amb === 'space' && bar % 2 === 0 && i === 6) voice(t, ch.v[0] + tr + 24, .25, { w: 'sine', v: .035, sus: .1, send: .9 });
  // latido y sirena cuando hay un conejo caído
  if (M.dg) { if (i === 3 || i === 11) kick(t, .38); if (i % 4 === 2) voice(t, ch.v[0] + tr + 24, sp * 1.2, { w: .125, v: .025, sus: .3 }); }
  // bajo
  const bo = BASS[S.bass](i);
  if (bo != null) voice(t, ch.b + tr + bo, sp * (S.bass === 'walk' ? 3.4 : S.bass === 'float' ? 7.5 : 1.7), { w: S.bw || 'triangle', v: S.bv || .3, sus: .85, r: .03 });
  // arpegio
  if (lv >= 1 && i % S.ar === 0) {
    const k = ARP[S.arp][(i / S.ar) % ARP[S.arp].length], L = ch.v.length;
    voice(t, ch.v[k % L] + 12 * Math.floor(k / L) + tr + 12, sp * S.ar * .8, { w: S.aw || .125, v: S.av || .03, sus: .35 });
  }
  // melodía (con eco y vibrato) y contramelodía una octava abajo
  const nt = P.mel[bar][i];
  if (lv >= 2 && nt) {
    voice(t, nt.m + tr, sp * nt.len * .95, { w: S.lead, v: S.lv || .065, vib: S.vib !== false, send: S.send ?? .45, sus: .7, from: S.glide ? M.prev : 0 });
    if (S.bell) voice(t, nt.m + tr + 12, sp * nt.len * .6, { w: 'sine', v: .025, sus: .3, send: .4 });
    M.prev = nt.m + tr;
    if (lv >= 3 && S.cnt) voice(t, nt.m + tr - 12, sp * nt.len * .9, { w: .5, v: .028, sus: .6 });
  }
  // colchón de acordes
  if ((lv >= 3 || (S.pad && lv >= 1)) && i === 0) for (const m of ch.v.slice(0, 3)) for (const det of [-9, 9])
    voice(t, m + tr, sp * 15.5, { w: S.pw || 'sawtooth', v: S.pv || .013, a: .25, sus: .8, r: .2, det, dst: M.padf });
}
function advance() {
  const S = SONGS[M.cur];
  if (++M.step < 16) return;
  M.step = 0;
  if (++M.bar >= 8) { M.bar = 0; if (++M.pi >= S.form.length) { M.pi = 0; M.loop++; } }
  if (M.bar % 4 === 0 && M.want !== M.cur) { M.cur = M.want; M.bar = 0; M.pi = 0; M.loop = 0; M.big = true; }
}
function setDanger(dg) {
  if (dg === M.dg || !M.lp) return;
  M.dg = dg; M.lp.frequency.setTargetAtTime(dg ? 900 : 20000, M.ac.currentTime, dg ? .08 : .3);
}
function update(ac, on, st) {
  if (M.on !== on) setOn(ac, on);
  if (!ac || ac.state !== 'running' || !on || st.scene === 'over') { M.run = false; return; }
  const story = st.story === 'forest' || st.story === 'boss' ? st.story : '';
  if (!bus(ac, story)) return;
  const scene = story || st.scene, play = scene === 'play';
  const wa = WORLD_ACTS[st.world];
  M.want = story || (play ? actOf(st.n | 0, st.seed | 0, st.world) : wa ? wa[wa.length - 1][1] : 'menu');
  setDanger(play && !!st.danger);
  const now = ac.currentTime;
  if (!M.run || M.scene !== scene || M.next < now - .25 || (!play && M.want !== M.cur)) {
    M.run = true; M.scene = scene; M.cur = M.want; M.bar = M.step = M.pi = M.loop = 0; M.next = now + .08; M.big = play;
  }
  const S = SONGS[M.cur];
  M.lvl = levelOf(M.cur, st.n | 0, !play);
  const fb = S.fb || .33; if (M.fbv !== fb) { M.fbv = fb; M.fb.gain.setTargetAtTime(fb, now, .2); }
  const sp = 60 / (S.bpm + Math.min(S.up, Math.max(0, (st.n | 0) - actFrom(M.cur)) * .5)) / 4;
  if (Math.abs(sp - M.sp) > .0005) { M.sp = sp; M.dl.delayTime.setTargetAtTime(sp * 3, now, .1); }
  while (M.next < now + .15) { stepAt(M.next); M.next += M.sp; advance(); }
}
function setOn(ac, on) {
  M.on = on;
  if (M.in && M.ac === ac) M.master.gain.setTargetAtTime(on ? VOL : 0, ac.currentTime, .05);
}
function ready(ac, on, score = '') {
  M.run = false;
  if (M.on !== on) setOn(ac, on);
  if (!on || !ac || !bus(ac, score)) return false;
  setDanger(false); M.lp.frequency.cancelScheduledValues(ac.currentTime); M.lp.frequency.setValueAtTime(20000, ac.currentTime);
  return true;
}
function end(ac, on, record) {
  if (!ready(ac, on)) return;
  const t = ac.currentTime + .05, L = { w: .25, vib: true, send: .4, sus: .75 };
  if (record) { // fanfarria en Do mayor
    [[72, 0, .1], [76, .1, .1], [79, .2, .1], [84, .3, .5], [79, .85, .12], [84, 1, .9]].forEach(([m, d, l]) => voice(t + d, m, l, { ...L, v: .07 }));
    [[48, 0, .8], [43, .85, .12], [48, 1, 1]].forEach(([m, d, l]) => voice(t + d, m, l, { w: 'triangle', v: .3, sus: .8 }));
    for (const m of [60, 64, 67]) voice(t + 1, m, 1, { w: 'sawtooth', v: .015, a: .05, sus: .8, r: .3, dst: M.padf });
    kick(t + 1, .7); crash(t + 1, .16);
  } else { // caída triste en La menor, cada vez más lenta
    [[76, 0, .14], [72, .15, .14], [69, .32, .16], [64, .52, .2], [57, .8, .9]].forEach(([m, d, l]) => voice(t + d, m, l, { ...L, v: .06 }));
    voice(t + .8, 45, .9, { w: 'triangle', v: .3, sus: .7 });
    for (const m of [57, 60, 64]) voice(t + .8, m, .9, { w: 'sawtooth', v: .012, a: .1, sus: .7, r: .4, dst: M.padf });
    tom(t + .8, 110, .3);
  }
}
function cont(ac, on) {
  if (!ready(ac, on)) return;
  const t = ac.currentTime + .03;
  [69, 72, 76, 81, 84].forEach((m, k) => voice(t + k * .06, m, k === 4 ? .3 : .06, { w: .25, v: .06, send: .4, vib: k === 4 }));
  crash(t + .24, .12);
}
function storyEnd(ac, on, victory) {
  if (!ac || ac.state !== 'running' || !ready(ac, on, victory ? 'victory' : 'rescue')) return;
  const start = ac.currentTime + .045;
  if (victory) {
    // El último golpe de casco convierte la llamada en menor en un acorde mayor.
    [62, 69, 65, 64].forEach((m, k) => {
      voice(start + .15 * k, m, .133, { w: 'horn', v: .135, send: .22 });
      tom(start + .15 * k, 164 + k * 28, .3);
    });
    helmet(start + .53, .14);
    crash(start + .6, .13);
  }
  const t = start + (victory ? .6 : 0), hold = victory ? 1 : .53;
  [74, 81, 78, 76, 74].forEach((m, k) => {
    const when = t + [0, .13, .25, .48, .62][k], dur = k === 4 ? hold : k === 2 ? .18 : .11;
    mallet(when, m, dur, .126);
    if (victory || k === 4) voice(when, m - 12, dur, { w: 'flute', v: .085, vib: .006 });
  });
  [50, 45, 38].forEach((m, k) => voice(t + [0, .38, .62][k], m, k === 2 ? hold : .22, { w: 'bass', v: .195 }));
  [54, 57, 62, 66, 71].forEach((m, k) => voice(t + .62 + k * .032, m, hold, { w: 'triangle', v: .049, sus: .43, r: .28 }));
  if (victory) {
    kick(t + .62, .46);
    [78, 81, 86].forEach((m, k) => mallet(t + .82 + k * .085, m, .48, .08));
  }
}

/* ---------- efectos de Historia ---------- */
// Ruta propia hasta el altavoz. Funciona incluso si nunca se abrió el canal
// de música. El compresor recoge los picos cuando coinciden dos jugadores.
const FX = { ac: null };
function effectBus(ac) {
  if (FX.ac === ac) return true;
  try {
    const mix = ac.createDynamicsCompressor();
    mix.threshold.value = -13; mix.knee.value = 9; mix.ratio.value = 6;
    mix.attack.value = .002; mix.release.value = .1;
    const sand = ac.createBuffer(1, Math.ceil(ac.sampleRate * .6), ac.sampleRate);
    const data = sand.getChannelData(0);
    let seed = 913;
    for (let i = 0; i < data.length; i++) {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    const level = ac.createGain(); level.gain.value = .78;
    mix.connect(level); level.connect(ac.destination);
    Object.assign(FX, { ac, mix, sand, last: Object.create(null), syllable: 0 });
    return true;
  } catch { return false; }
}
// Un gesto de tono o de ruido filtrado. Duración en segundos, f0 y f1 en Hz.
function stroke(t, f0, f1, dur, v, w = 'sine', attack = .003) {
  const { ac, mix } = FX, g = ac.createGain(), end = t + dur;
  let source, pitch;
  if (w === 'dust') {
    source = ac.createBufferSource(); source.buffer = FX.sand;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = .83;
    source.connect(filter); filter.connect(g); pitch = filter.frequency;
  } else {
    source = ac.createOscillator(); source.type = w; source.connect(g); pitch = source.frequency;
  }
  pitch.setValueAtTime(f0, t); pitch.exponentialRampToValueAtTime(f1, t + dur * .68);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack);
  g.gain.exponentialRampToValueAtTime(v * .48, t + Math.max(attack + .002, dur * .42));
  g.gain.exponentialRampToValueAtTime(.0002, end);
  g.connect(mix); source.start(t); source.stop(end + .005);
}
function chime(t, m, dur, v) {
  const f = mf(m);
  stroke(t, f, f, dur, v);
  stroke(t, 2.98 * f, 2.98 * f, dur * .38, v * .21);
}
const CUES = {
  // Movimiento. La subida final se alarga con cada clase de impulso.
  jump(t) { stroke(t, 310, 598, .115, .072, 'triangle'); stroke(t, 155, 101, .049, .048); },
  double(t) { stroke(t, 622, 412, .051, .069); stroke(t + .037, 494, 904, .128, .075, 'triangle'); },
  spring(t) {
    stroke(t, 341, 108, .078, .083, 'triangle');
    stroke(t + .046, 166, 1120, .235, .084, 'triangle');
    stroke(t + .105, 350, 1480, .16, .033);
  },
  land(t) { stroke(t, 220, 91, .073, .058); stroke(t, 2150, 568, .079, .062, 'dust'); },
  dig(t) {
    stroke(t, 370, 94, .138, .093, 'triangle');
    stroke(t, 2300, 319, .172, .185, 'dust');
    stroke(t + .069, 1470, 346, .099, .13, 'dust');
  },
  turn(t) { stroke(t, 198, 288, .067, .055); stroke(t, 490, 1210, .082, .094, 'dust'); },
  emerge(t) {
    stroke(t, 265, 3280, .18, .171, 'dust', .037);
    stroke(t, 120, 690, .177, .088, 'triangle');
    stroke(t + .085, 416, 1060, .134, .052);
  },
  // Buzón, hallazgos y burbujas.
  post(t) { stroke(t, 350, 127, .092, .106, 'triangle'); chime(t + .049, 74, .203, .071); chime(t + .16, 81, .282, .064); },
  carrot(t) { stroke(t, 839, 910, .06, .063, 'triangle'); stroke(t + .042, 1188, 1319, .101, .064); },
  seed(t) { [74, 78, 81, 86, 90].forEach((m, k) => chime(t + .062 * k, m, .32, .055)); },
  hit(t) { stroke(t, 310, 58, .227, .09, 'sawtooth'); stroke(t, 3100, 420, .138, .17, 'dust'); },
  bubble(t) { stroke(t, 258, 744, .12, .078); stroke(t + .074, 822, 326, .179, .067); },
  save(t) { stroke(t, 394, 1370, .09, .084); chime(t + .075, 78, .23, .073); chime(t + .174, 86, .28, .064); },
  // Mecanismos y agua.
  push(t) { stroke(t, 480, 170, .181, .12, 'dust'); stroke(t, 142, 117, .149, .037, 'triangle'); },
  box(t) { stroke(t, 313, 223, .092, .081, 'triangle'); stroke(t + .035, 162, 85, .115, .105); },
  crush(t) { stroke(t, 257, 49, .245, .12, 'triangle'); stroke(t, 860, 197, .265, .22, 'dust'); stroke(t + .062, 675, 503, .082, .045); },
  plate(t) { stroke(t, 1237, 641, .059, .053); stroke(t + .061, 372, 385, .133, .076, 'triangle'); },
  key(t) { chime(t, 88, .143, .054); chime(t + .053, 81, .151, .048); chime(t + .108, 86, .243, .062); },
  door(t) { stroke(t, 131, 334, .225, .063, 'triangle'); stroke(t, 384, 1180, .259, .116, 'dust'); stroke(t + .165, 241, 106, .129, .105); },
  crack(t) { stroke(t, 2610, 1089, .068, .145, 'dust'); stroke(t + .044, 802, 290, .057, .065, 'triangle'); stroke(t + .069, 3520, 862, .077, .105, 'dust'); },
  log(t) { stroke(t, 260, 182, .152, .069, 'triangle'); stroke(t + .078, 173, 146, .161, .061, 'triangle'); },
  splash(t) { stroke(t, 550, 3770, .193, .193, 'dust'); stroke(t + .065, 3870, 655, .235, .14, 'dust'); stroke(t + .14, 495, 854, .08, .045); },
  // Cada amenaza tiene un registro y un ritmo propios.
  beetle(t) { stroke(t, 712, 480, .053, .049, 'triangle'); stroke(t + .062, 859, 625, .046, .044, 'triangle'); },
  mole(t) { stroke(t, 183, 268, .085, .072, 'triangle'); stroke(t + .067, 261, 143, .164, .072, 'triangle'); stroke(t + .093, 950, 525, .142, .093, 'dust'); },
  bird(t) { stroke(t, 942, 1560, .109, .057); stroke(t + .097, 1745, 808, .116, .063); },
  guard(t) { stroke(t, 243, 234, .103, .044, 'square'); stroke(t + .106, 184, 176, .152, .044, 'square'); },
  fish(t) { [349, 476, 754].forEach((f, k) => stroke(t + k * .084, f, f * 1.65, .089, .063)); },
  drill(t) {
    stroke(t, 75, 181, .382, .062, 'sawtooth', .038);
    for (let k = 0; k < 4; k++) stroke(t + k * .071, 1680, 480, .089, .114, 'dust');
  },
  boss(t) {
    stroke(t, 97, 129, .168, .083, 'triangle');
    stroke(t + .105, 166, 68, .348, .083, 'triangle');
    stroke(t + .105, 337, 139, .321, .046, 'sawtooth');
    stroke(t + .145, 1360, 330, .213, .128, 'dust');
  },
  rock(t) { stroke(t, 760, 130, .324, .079, 'triangle'); stroke(t, 3700, 610, .348, .142, 'dust', .045); },
  wave(t) { stroke(t, 283, 2590, .356, .124, 'dust', .05); [264, 199, 161].forEach((f, k) => stroke(t + k * .088, f, f / 2, .119, .088, 'triangle')); },
  stun(t) { [90, 81, 86, 78].forEach((m, k) => chime(t + .085 * k, m, .151, .054)); },
  phase(t) { stroke(t, 148, 151, .104, .064, 'sawtooth'); stroke(t + .127, 219, 224, .231, .061, 'sawtooth'); stroke(t + .127, 660, 622, .174, .058); },
  voice(t) {
    const f = [492, 554, 440, 523, 466, 392][FX.syllable++ % 6];
    stroke(t, f, f * .86, .058, .042, 'triangle');
  },
  page(t) { stroke(t, 1580, 3940, .085, .096, 'dust'); stroke(t + .043, 3550, 540, .105, .078, 'dust'); },
};
const GAPS = {
  carrot: .039, land: .073, dig: .12, turn: .065, push: .175, voice: .058, seed: .4, post: .26, save: .22,
  bird: .14, mole: .14, guard: .14, fish: .14, drill: .295, wave: .205, boss: .32, phase: .26, stun: .25,
};
function storyEffect(ac, on, kind) {
  if (!on || !ac || ac.state !== 'running' || typeof kind !== 'string' || !Object.hasOwn(CUES, kind) || !effectBus(ac)) return;
  const t = ac.currentTime;
  if (t - (FX.last[kind] ?? -1) < (GAPS[kind] || .08)) return;
  FX.last[kind] = t;
  CUES[kind](t);
}
window.PCMusic = { update, setOn, end, cont, storyEnd, storyEffect };
})();
