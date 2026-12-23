/* Retratos de Último reparto. Cada gesto se dibuja una vez, a 48 × 48. */
const PCStoryPortraits = (() => {
  'use strict';
  const size = 48;
  const ink = '#20182e', ivory = '#fff6cc', scarlet = '#ec5455', pink = '#ff9fb8';
  const gold = '#ffc34f', copper = '#d96832', night = '#2f416f', sky = '#67accc';
  const round = Math.round;

  function brush(g, frame) {
    function box(c, x, y, w = 1, h = 1) {
      g.fillStyle = c;
      g.fillRect(round(x), round(y), round(w), round(h));
    }
    function oval(c, x, y, rx, ry) {
      for (let j = -ry; j <= ry; j++) {
        const dx = Math.floor((rx + .35) * Math.sqrt(1 - (j / (ry + .25)) ** 2));
        box(c, x - dx, y + j, 2 * dx + 1);
      }
    }
    function line(c, x, y, a, b, d = 1) {
      const n = Math.max(1, Math.abs(a - x), Math.abs(b - y));
      for (let i = 0; i <= n; i++) box(c, x + (a - x) * i / n, y + (b - y) * i / n, d, d);
    }
    function stamp(x, y, rows, colors) {
      const palette = {k: ink, w: ivory, y: gold, o: copper, r: scarlet, b: night, t: sky, ...colors};
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = palette[row[i]];
          if (c) box(c, x + i, y + j);
        }
      });
    }
    function crop(height) {
      g.save();
      g.beginPath();
      g.rect(0, 0, size, height);
      g.clip();
    }
    return {box, oval, line, stamp, crop, endCrop: () => g.restore(), talking: frame === 1, blink: frame === 2};
  }

  // Paleta del lugar del rescate. Tres bandas de cielo, silueta y luz.
  const places = {
    'Conejo': ['#29768b', '#44acac', '#8dd8b1', '#326775', '#ffed91'],
    'Remigia': ['#277086', '#4b98a5', '#eda376', '#334d70', '#ffe29b'],
    'Barón Topo': ['#473465', '#733c72', '#cd6574', '#442f57', '#ffda80'],
    'Cascarroca': ['#623858', '#983e54', '#ee774b', '#57334b', '#ffb759'],
    'Nuez': ['#418490', '#76b4a2', '#f7be7e', '#336675', '#fff0b0'],
    'Pipa': ['#216360', '#499768', '#9dcd65', '#284e59', '#ffdf86'],
    'Brote': ['#33305c', '#455280', '#45a09f', '#253255', '#8cfedc'],
    'Miga': ['#784674', '#be6271', '#ffa262', '#603c61', '#ffde8a'],
    'Baya': ['#473561', '#884582', '#e88d7e', '#3c3160', '#ffd877'],
    'Gota': ['#334d8d', '#429cc2', '#65e6ca', '#295381', '#f1ffce'],
    'Tilo': ['#67376c', '#ba5d7c', '#ea8f6e', '#492e58', '#ffbb72'],
    'Lino': ['#4f2e54', '#963e56', '#e29158', '#3a2648', '#ffc376'],
    'Sello': ['#212445', '#47408d', '#926091', '#282653', '#7ffacb']
  };

  function background(p, name) {
    const {box, line, oval} = p;
    const [high, mid, low, shade, light] = places[name];
    box(high, 0, 0, size, size);
    box(mid, 0, 12, size, 36);
    box(low, 0, 24, size, 24);
    for (let x = 0; x < 48; x += 4) {
      box(mid, x, 11, 2);
      box(low, x, 23, 2);
    }
    if (['Brote', 'Lino', 'Cascarroca', 'Barón Topo'].includes(name)) {
      for (const x of [3, 42]) {
        box(shade, x, 0, 3, 48);
        box(shade, x - 1, 0, 1, 12);
      }
      line(shade, 0, 4, 12, 0, 3);
      line(shade, 47, 16, 32, 0, 2);
      for (const [x, y] of [[5, 17], [40, 4]]) {
        box(shade, x - 2, y - 10, 5, 17);
        box(light, x - 1, y + 1, 3, 4);
        box(ivory, x, y + 1, 1, 3);
      }
    } else {
      if (name === 'Sello') {
        line('#377ab0', 0, 22, 38, 0, 4);
        line('#45b9bc', 0, 24, 39, 2, 2);
        line('#489ca9', 34, 6, 48, 9);
        for (const [x, y] of [[4, 5], [40, 12], [36, 7], [8, 24], [5, 20], [42, 4]]) {
          box(light, x, y);
          if (y % 2) {
            box(light, x - 1, y, 3);
            box(light, x, y - 1, 1, 3);
            box(ivory, x, y);
          }
        }
      } else {
        oval(light, 39, 10, 5, 5);
        box(mid, 35, 13, 11);
        box(low, 32, 16, 12);
        box(mid, 1, 9, 8);
        box(low, 0, 20, 17);
        box(low, 3, 18, 8, 2);
      }
      for (const [x, y] of [[0, 19], [6, 27], [9, 20], [39, 28], [47, 17]]) {
        for (let i = 0; i < 6; i++) box(shade, x - i, y + 2 * i, i * 2 + 1, 20);
      }
      box(shade, 0, 34, 48, 14);
    }
  }

  const rabbits = {
    // Manto, sombra, parche, inclinación de las orejas.
    'Conejo': ['#ffffff', '#c6cbe2', '#ffffff', -2, 1],
    'Nuez': ['#f5ba74', '#ba704c', '#fff1c7', -6, 4],
    'Pipa': ['#ffda88', '#d4854c', '#fff4d5', -5, 2],
    'Brote': ['#88e0b3', '#3ca791', '#ebffcd', -4, 4],
    'Miga': ['#ed9054', '#b75049', '#ffe7b0', -8, 0],
    'Baya': ['#ebace0', '#a16ab2', '#fff0de', -2, 5],
    'Gota': ['#8ad6f1', '#4986b2', '#e9fcff', -3, 1],
    'Tilo': ['#b2b1c9', '#71648e', '#fff1dc', -5, 0],
    'Lino': ['#fbc887', '#c06e49', '#fff4df', -3, 4],
    'Sello': ['#ffd4c3', '#dd8e94', '#fff6de', -3, 6]
  };

  function ear(p, x, y, lean, fur, tip) {
    const {box} = p;
    const [base, shadow] = fur;
    // Puntas redondeadas. El interior rosa queda a la vista al hablar.
    const bottom = 22;
    for (let j = bottom; j >= y; j--) {
      const z = j - y;
      const cx = x + round(lean * (bottom - j) / (bottom - y));
      const r = z < 1 ? 2 : z < 2 ? 3 : z < 4 ? 4 : 5;
      box(ink, cx - r, j, 2 * r + 1);
      if (z < 1) continue;
      const c = z < 6 && tip ? tip : base;
      box(c, cx - r + 2, j, 2 * r - 3);
      if (z > 2) box(shadow, cx - r + 1, j, 2);
      if (z > 3 && j < 19) {
        const w = z < 6 ? 1 : 2;
        box('#df6f91', cx - w + 1, j, w * 2);
        box(pink, cx - w + 1, j + 1, w * 2);
      }
    }
  }

  // Lados de la cara de arriba abajo. El hocico se proyecta hacia la derecha.
  const cheeks = [
    [16, 30], [13, 33], [11, 35], [10, 36], [9, 37], [8, 38],
    [7, 39], [7, 39], [6, 40], [6, 40], [6, 40], [6, 40],
    [6, 40], [6, 41], [5, 42], [5, 42], [5, 42], [5, 42],
    [5, 42], [6, 41], [7, 40], [8, 39], [10, 37], [12, 35],
    [15, 32]
  ];
  function head(p, name, fur) {
    const {box, oval} = p;
    const [base, shadow, patch] = fur;
    for (const [i, [l, r]] of cheeks.entries()) {
      const y = 16 + i;
      box(ink, l, y, r - l + 1);
      if (!i || i > 23) continue;
      box(shadow, l + 2, y, r - l - 3);
      if (i > 21) continue;
      const a = i < 6 ? 2 : i < 16 ? 4 : i - 11;
      box(base, l + a, y, r - l - a - 1);
    }
    box(base, 13, 14, 6, 5);
    box(base, 25, 14, 6, 5);
    if (name !== 'Conejo') {
      oval(patch, 28, 34, 11, 4);
      oval(patch, 20, 35, 7, 3);
    }
    if (name === 'Brote') {
      oval('#955a46', 12, 24, 3, 3);
      box('#955a46', 11, 27, 2);
    } else if (name === 'Sello' || name === 'Pipa') {
      oval(patch, 29, 28, 6, 9);
      oval(patch, 19, 30, 7, 7);
    } else if (name === 'Miga') {
      oval(patch, 32, 29, 7, 7);
      oval('#c85e47', 18, 27, 6, 7);
    } else if (name === 'Gota') {
      box('#4986b2', 10, 22, 5, 2);
      box('#4986b2', 9, 25, 4, 2);
    }
    for (const x of [11, 36]) {
      box('#ff8c91', x, 32, 4, 2);
      box('#ffc09e', x + 1, 32, 2);
    }
  }

  function eye(p, name, x, y, far) {
    const {box, line, oval} = p;
    const w = far ? 3 : 4;
    if (p.blink) {
      box(ink, x, y + 3, w + 1, 2);
      box(ink, x - 1, y + 2);
      box(ink, x + w + 1, y + 2);
    } else if (name === 'Nuez') {
      box(ink, x - 1, y + 2, w + 3, 2);
      box(ink, x, y + 4, w, 2);
      box('#f5ba74', x - 1, y + 1, w + 3);
      box(ivory, x + 2, y + 4);
    } else if (name === 'Sello') {
      oval(ink, x + 1, y + 2, 3, 4);
      box(ivory, x + 1, y, 1, 4);
      box(ivory, x, y + 1, 3);
      box('#b4c0ff', x + 1, y + 5, 2);
    } else {
      box(ink, x, y, w, 6);
      box(ink, x + 1, y - 1, w - 2, 8);
      box('#ffffff', x + 1, y, 2, 2);
      box('#64507c', x + 1, y + 5, w - 2);
    }
    if (['Brote', 'Tilo', 'Conejo'].includes(name)) {
      const dy = name === 'Conejo' && far ? -1 : 2;
      line(ink, x - 1, y - 4 + (far ? 0 : dy), x + w - 1, y - 4 + (far ? dy : 0));
    } else if (['Pipa', 'Miga'].includes(name)) {
      line(ink, x - 1, y - (far ? 2 : 4), x + w - 1, y - (far ? 4 : 2), 2);
    } else if (name === 'Baya') {
      line(ink, x - (far ? -4 : 2), y - 1, x + (far ? 2 : 0), y + 1, 2);
    }
  }

  function mouth(p, x, y, mood) {
    const {box, oval} = p;
    if (p.talking) {
      const r = mood === 'small' ? 2 : 4;
      oval(ink, x, y, r, 2);
      box(ink, x - r, y - 2, r * 2 + 1);
      box('#ee667e', x - 1, y + 1, 3);
      if (r > 2) box(ivory, x - 2, y - 2, 3, 2);
    } else if (mood === 'smile') {
      box(ink, x - 2, y, 5);
      box(ink, x - 3, y - 1);
      box(ink, x + 3, y - 1);
    } else if (mood === 'frown') {
      box(ink, x - 2, y - 1, 5);
      box(ink, x - 3, y);
      box(ink, x + 3, y);
    } else if (mood === 'small') {
      box(ink, x - 1, y - 1, 3, 2);
    } else {
      box(ink, x - 2, y - 1, 5);
      box(ink, x + 3, y - 2);
    }
  }

  function rabbit(p, name) {
    const {box, oval, talking} = p;
    const fur = rabbits[name];
    const [base, shadow, , left, right] = fur;
    const tip = name === 'Gota' ? night : name === 'Miga' ? ivory : null;
    ear(p, 29, 2, right - Number(talking), fur, tip);
    ear(p, 16, 3, left + Number(talking), fur, tip);
    oval(ink, 21, 49, 15, 14);
    oval(shadow, 21, 49, 13, 13);
    oval(base, 24, 47, 10, 8);
    head(p, name, fur);
    eye(p, name, 18, 25, false);
    eye(p, name, 33, 25, true);
    box('#ec5e7d', 26, 31, 5, 2);
    box('#b44c76', 27, 33, 3);
    box('#ffc3c8', 27, 31, 2);
    const mood = ['Nuez', 'Tilo', 'Conejo'].includes(name) ? 'small' :
      ['Pipa', 'Brote'].includes(name) ? 'frown' :
      ['Gota', 'Sello', 'Baya'].includes(name) ? 'smile' : 'smirk';
    mouth(p, 28, 36, mood);
    wardrobe(p, name);
  }

  function letter(p, x, y) {
    p.stamp(x, y, [
      'kkkkkkkkkkkkk', 'kwowwwwwwwowk', 'kwwowwwwwowwk', 'kwwwowwwowwwk',
      'kwwwwrrrwwwwk', 'kwwworrrrowwk', 'kwwowrrrwowwk', 'kwowwwwwwwowk',
      'kkkkkkkkkkkkk'
    ]);
  }

  function collar(p, dark, light) {
    const {box, line} = p;
    box(ink, 8, 41, 28, 4);
    box(dark, 10, 41, 24, 3);
    box(light, 13, 41, 18);
    line(ink, 17, 43, 9, 47, 5);
    line(dark, 18, 43, 10, 47, 3);
    line(light, 17, 43, 11, 46);
  }

  function wardrobe(p, name) {
    const {box, oval, line, stamp} = p;
    if (name === 'Nuez') {
      // Gorro de dormir a rayas, con pompón.
      stamp(1, 3, [
        '......kkkkkkk..........', '.....kbtttwwbk.........',
        '....kbbtttwwtbk........', '....kbttttwwtttkk......', '....kbttbbwwtttttkk....',
        '...ktwwtbbwwttttwwbkk..', '...ktwwtbbwwttttwwbbk..', '..kbtwwtbbwwttttwwbbbk.',
        '..kbtwtbbbwwttttwwtbbk.', '..kbtwtbbbwwttttwwtbbbk', '.kbbtbkkkkkkkkkkkkkkkkk',
        '.kbbkkwwwwwwwwwwwwwwwwk', '.kkk.kttttttttttttttttk', '.....kkkkkkkkkkkkkkkkkk'
      ], {t: '#ad88e9', b: '#6252ac'});
      oval(ink, 3, 17, 3, 3);
      oval(ivory, 3, 17, 2, 2);
      collar(p, '#6252ac', '#d2abff');
    } else if (name === 'Pipa') {
      // Casco de obra con banda reflectante.
      stamp(8, 8, [
        '.........kkkkkkkkkkkk.........', '.......kkoyyyyyyyyyyokk.......',
        '.....kkoyyyyyyyyyyyyyyokk.....', '....koyyyyyyyyyyyyyyyyyyok....',
        '...koyyyyyyyyyyyyyyyyyyyyok...', '..koyyyyyyyyyyyyyyyyyyyyyyok..',
        '.koyyyyyyyyyyyyyyyyyyyyyyyyok.', '.koyyyyyyyyyyyyyyyyyyyyyyyyok.'
      ]);
      box(copper, 21, 10, 6, 8);
      box(ivory, 23, 10, 2, 8);
      box(ivory, 15, 13, 4, 2);
      box(ink, 7, 16, 35, 5);
      box(copper, 8, 17, 32, 3);
      box(gold, 8, 17, 32, 2);
      box(ivory, 20, 17, 18);
      for (const x of [11, 26]) {
        box(copper, x, 41, 7, 7);
        box(ivory, x + 2, 41, 2, 7);
      }
    } else if (name === 'Brote') {
      stamp(14, 4, [
        '.........kkkkkk..', '..kkkkk.kglllllk.', '.klllllkglwllgk..',
        '.kgllwggllgggk...', '..kggllggkkkk....', '...kkkkglk.......',
        '.......kglk......', '.......kglk......', '.......kglk......',
        '.......kglk......', '.......kglk......', '.....kkkkkkkk....', '...kkoohhhhohkk..', '..khhhhooohhhhok.',
        '...kkkhhkkkhhkk..'
      ], {l: '#acf151', g: '#469c42', h: '#784235', o: '#bb683b'});
      box('#955a46', 16, 20, 2, 2);
      box('#955a46', 31, 22, 2);
      collar(p, '#af4c43', '#ffb36b');
    } else if (name === 'Miga') {
      // La caja con las dos flechas ya está lista para la mudanza.
      box(ink, 9, 16, 29, 5);
      box('#a13b53', 10, 17, 27, 3);
      box('#ff7366', 11, 17, 25);
      stamp(1, 12, [
        '..kkk....kkk...', '..krrkk.krrk...', '...krrrkkrrk...',
        '....krrkrrk....', '.....kkrrrk....', '...kkrrkrrrk...',
        '.kkrrrk.kkk....', 'krrrkk.........', 'kkkk...........'
      ]);
      stamp(22, 38, [
        'kkkkkkkkkkkkkkkkkkkkkk', 'kyyyyyyyyyywwwyyyyyyyk', 'kyyyykyyyyywwwyyykyyyk',
        'kyyykkkyyyywwwyykkkyyk', 'kyykkkkkyyyyyyykkkkkyk', 'kyyyykyyyyyyyyyyykyyyk',
        'kyyyykyyyyyyyyyyykyyyk', 'koyyykyyyyyyyyyyykyyok', 'koyyyyyyyyyyyyyyyyyyok',
        'kooooooooooooooooooook'
      ], {y: '#d49551', o: '#90553c'});
    } else if (name === 'Baya') {
      stamp(6, 9, [
        '...kkk........kkk.', '..krrrkk....kkrrrk', '..krrwrrkkkkrrwrrk',
        '..krrwwkrrrkrwwrrk', '..krrrokrrrkorrrrk', '..kooookrrrkoooook',
        '..koookkkkkkkooook', '...kkk.......kkkk.'
      ], {r: '#d84679', o: '#962c64'});
      line(ink, 10, 39, 20, 44, 2);
      line(ink, 35, 40, 25, 45, 2);
      stamp(18, 40, [
        '..kkkkk..kkkkkkkk', '.kywwwykkkyyykyyk', 'kyykkkykyyyyyyyyk',
        'kyyk.kyywwwwwwyyk', 'kyykkkykyyyyyyyyk', '.kyyyyokkkoykkoak',
        '..kkkkk..kkkk.kkk'
      ], {a: copper});
    } else if (name === 'Gota') {
      stamp(9, 7, [
        '.......kkkkkkkkkkkkkk......', '....kkkwwwwwwwwwwwwwwkkk...',
        '..kkwwwwwwwwwwwwwwwwwwwwkk.', '..kwwwwwwwwwwbbbwwwwwwwwwk.',
        '..kttwwwwwwwwbybwwwwwwwttk.', '...kttwwwwwbbbybbbwwwwttk..',
        '...kttwwwwwwbbybbwwwwwttk..', '....ktttwwwbbyyybbwwtttk...',
        '....ktttttwwbbbbbwwttttk...', '....kkkkkkkkkkkkkkkkkkk....',
        '....kbbbbbbbbbbbbbbbbbbkk..', '.....kkkkbbbbbbbbbbbbbbbbkk',
        '.........kkkkkkkkkkkkkkkkkk'
      ]);
      collar(p, night, ivory);
    } else if (name === 'Tilo') {
      // Gafas y visera de contable.
      stamp(7, 12, [
        '...kkkkkkkkkkkkkkkkkkkkkkkkk....', '..kggggggggggggggggggggggggk....',
        '..klllllllllllllllllllllllgk....', '...kgggggggggggggggggggggggkk...',
        '....kkkklllllllllllllllllllllk..', '........kkggggggggggggggggggggk.',
        '..........kkkkkkkkkkkkkkkkkkkkk.'
      ], {g: '#186765', l: '#4bd6a0'});
      box(ink, 6, 27, 9, 2);
      box(ink, 24, 27, 6, 2);
      for (const x of [13, 29]) {
        stamp(x, 21, [
          '..kkkkkkkk..', '.kww......k.', 'kw.........k', 'kw.........k',
          'k..........k', 'k..........k', 'k..........k', 'k..........k',
          'k..........k', '.k........k.', '..kkkkkkkk..'
        ]);
      }
      box(ivory, 14, 41, 15, 7);
      box(ink, 19, 41, 6, 3);
      box(night, 20, 44, 4, 4);
      box(sky, 20, 45, 4);
    } else if (name === 'Lino') {
      // Dos alfileres cruzados en una oreja y la cinta de medir.
      for (const [x, c] of [[6, scarlet], [18, '#65e6ca']]) {
        const end = x === 6 ? 17 : 7;
        line(ink, x, 7, end, 17, 3);
        line(ivory, x + 1, 8, end + 1, 18);
        oval(ink, x + 1, 7, 3, 3);
        oval(c, x + 1, 7, 2, 2);
        box(ivory, x, 6, 2);
      }
      collar(p, gold, ivory);
      for (let x = 12; x < 34; x += 2) box(ink, x, 42, 1, x % 4 ? 1 : 2);
    } else if (name === 'Sello') {
      stamp(6, 7, [
        '.kk.kk.kk.kk.', 'kwwwwwwwwwwwk', 'kwrrrrrrrrrwk', '.wrwwrrrwwrw.',
        'kwrwwrrrwwrwk', 'kwrrwwwwwrrwk', '.wrrwwwwwrrw.', 'kwrrrwwwrrrwk',
        'kwrrrrrrrrrwk', 'kwwwwwwwwwwwk', '.kk.kk.kk.kk.'
      ]);
      letter(p, 8, 39);
      letter(p, 21, 39);
    }
  }


  // Remigia lleva la correspondencia en una saca sobre la concha.
  function remigia(p) {
    const {box, oval, line, stamp, blink} = p;
    const green = '#89ddae', dark = '#35978a';
    oval(ink, 14, 29, 15, 16);
    oval('#8a463b', 14, 29, 14, 15);
    oval('#ef9e4e', 15, 28, 13, 13);
    oval('#ffda80', 14, 28, 11, 12);
    oval('#bd6337', 14, 28, 9, 10);
    oval('#ef9e4e', 14, 29, 7, 9);
    oval('#ffda80', 14, 28, 6, 6);
    oval('#bd6337', 14, 28, 5, 5);
    oval('#ef9e4e', 15, 29, 4, 4);
    oval('#bd6337', 15, 28, 2, 2);
    box('#ef9e4e', 13, 29, 3, 3);
    box(ivory, 10, 17, 7);
    box(ivory, 8, 18, 3, 2);
    oval(ink, 20, 45, 24, 7);
    oval(dark, 20, 45, 23, 6);
    oval(green, 23, 43, 19, 5);
    for (const x of [25, 39]) {
      box(ink, x - 5, 14, 11, 22);
      box(green, x - 3, 14, 7, 22);
      oval(ink, x, 20, 7, 9);
      oval(green, x, 20, 6, 7);
      if (!blink) {
        oval(ivory, x, 20, 5, 6);
        box(ink, x, 18, 4, 6);
        box(ivory, x, 18, 2, 2);
      } else {
        line(ink, x - 3, 21, x + 3, 21, 2);
      }
    }
    oval(ink, 32, 36, 13, 8);
    oval(green, 32, 36, 11, 8);
    box(green, 22, 29, 7, 7);
    box(green, 36, 29, 7, 7);
    oval(ivory, 34, 37, 8, 5);
    mouth(p, 34, 37, 'smile');
    for (const x of [24, 41]) box(pink, x, 32, 3, 2);
    // Gorra de reparto con una insignia dorada.
    p.crop(12);
    oval(ink, 31, 10, 13, 8);
    oval(night, 31, 10, 12, 7);
    oval(sky, 31, 7, 10, 4);
    box(night, 20, 7, 23, 5);
    p.endCrop();
    box(ink, 17, 11, 29, 5);
    box(sky, 18, 12, 27, 2);
    box('#9edbda', 30, 12, 12);
    stamp(29, 5, ['.yyyyyyy.', 'yywwwwwyy', '.yywwwyy.', '..yyyyy..', '...yyy...']);
    line(ink, 3, 24, 15, 39, 3);
    line('#925044', 4, 25, 16, 40);
    letter(p, 6, 32);
    box(ink, 3, 37, 20, 10);
    box('#8a463b', 5, 38, 16, 8);
    box('#c06e42', 5, 38, 16, 4);
    box(ink, 5, 42, 16);
    box(ink, 10, 40, 6, 5);
    box(gold, 11, 41, 4, 3);
    box(ivory, 11, 41, 4);
  }

  function cascarroca(p) {
    const {box, oval, line, blink, talking} = p;
    oval(ink, 23, 42, 22, 24);
    oval('#393051', 23, 42, 20, 23);
    oval(ink, 23, 26, 21, 17);
    oval('#393051', 23, 26, 19, 16);
    oval(ink, 26, 33, 17, 9);
    oval('#88758a', 26, 33, 16, 8);
    for (const x of [13, 30]) {
      if (blink) {
        box(ink, x - 1, 23, 11, 4);
        box('#d7a982', x, 24, 9, 2);
      } else {
        box(ink, x - 1, 18, 11, 11);
        box(ivory, x, 21, 9, 7);
        box(ink, x + 4, 22, 4, 6);
        box('#fff', x + 4, 22, 2, 2);
        line(ink, x - 1, x > 20 ? 20 : 17, x + 8, x > 20 ? 17 : 20, 2);
      }
    }
    oval(ink, 27, 35, 9, talking ? 5 : 3);
    for (const x of [23, 28]) box(ivory, x, 34, 4, 3);
    if (talking) box('#df577a', 25, 38, 5);
    oval(ink, 27, 30, 6, 4);
    oval('#ef8978', 27, 30, 5, 3);
    box(ivory, 24, 28, 4, 2);
    box('#ce445a', 28, 32, 3);
    // Casco de obra bajo el peso de una sola carta.
    p.crop(14);
    oval(ink, 22, 13, 18, 10);
    oval(copper, 22, 13, 16, 9);
    oval(gold, 22, 12, 15, 8);
    box(copper, 18, 4, 5, 10);
    box('#fff3a7', 19, 4, 2, 10);
    p.endCrop();
    box(ink, 2, 13, 43, 5);
    box(copper, 4, 14, 39, 3);
    box(gold, 4, 14, 39);
    box('#fff3a7', 23, 14, 17);
    oval(ink, 33, 10, 7, 7);
    oval('#87748b', 33, 10, 5, 5);
    oval(night, 33, 10, 4, 4);
    oval('#a2ffdd', 33, 10, 3, 3);
    box('#fff', 31, 8, 3, 3);
    box(ink, 10, 7, 3, 6);
    letter(p, 3, 2);
    box(ink, 4, 44, 38, 4);
    box('#8a463b', 5, 45, 36, 3);
    box(ink, 20, 43, 10, 5);
    box(gold, 21, 44, 8, 4);
    box('#8a463b', 23, 46, 4, 2);
  }

  function baron(p) {
    const {box, oval, line, stamp, blink, talking} = p;
    const fur = '#714e69', shadow = '#593c56', muzzle = '#dfa28c';
    oval(ink, 22, 45, 22, 10);
    oval('#8a3558', 22, 45, 20, 9);
    oval(ink, 22, 26, 20, 17);
    oval(shadow, 22, 26, 18, 15);
    oval(fur, 24, 25, 16, 15);
    oval(ink, 27, 33, 16, 8);
    oval(muzzle, 27, 33, 15, 7);
    for (const x of [15, 31]) {
      if (blink) box(ink, x, 24, 7, 2);
      else {
        box(ink, x, 21, 6, 6);
        box(ivory, x + 1, 21, 2, 2);
        box('#937093', x + 1, 26, 3);
      }
      line(ink, x - 1, x > 20 ? 18 : 16, x + 6, x > 20 ? 16 : 18, 2);
    }
    oval(ink, 27, 29, 6, 4);
    oval('#56344c', 27, 29, 4, 3);
    box('#f69494', 24, 27, 4, 2);
    // Bigote de gala, inclinado al hablar.
    const tip = talking ? -2 : 0;
    for (const side of [-1, 1]) {
      line(ink, 26, 32, 26 + side * 11, 32, 3);
      line(ink, 26 + side * 11, 32, 26 + side * 15, 30 + tip, 3);
      box(ink, 27 + side * 14, 29 + tip, 2, 3);
    }
    if (talking) {
      oval(ink, 27, 36, 4, 2);
      box('#df577a', 26, 37, 3);
    }
    else box(ink, 25, 36, 5);
    stamp(9, 1, [
      '.kkk........kkk........kkk.', 'kyyyk......kyyyk......kyyyk',
      'kywyk......kywyk......kywyk', 'kyyyk......kyyyk......kyyyk',
      '.kyykk....kkyyykk....kkyyk.', '.koywkk..kkywwyykk..kkwyok.',
      '..kyywkkkkyywwyyykkkkyyyk..', '..koyyyyyyyyyyyyyyyyyyyok..',
      '..koyyyyyyyyrrryyyyyyyyok..', '..koyyyyyyyrrwrryyyyyyyok..',
      '...kooyyyyyyrrryyyyyyook...', '...kkoooooooooooooooookk...',
      '....kkkkkkkkkkkkkkkkkkk....'
    ]);
    line(ink, 3, 36, 22, 46, 3);
    line(ink, 24, 45, 42, 37, 3);
    line('#d84b58', 3, 36, 22, 46, 2);
    line('#d84b58', 24, 45, 42, 37, 2);
    oval(ink, 24, 45, 5, 4);
    oval(gold, 24, 45, 4, 3);
    box(ivory, 22, 43, 3, 2);
  }


  const frames = new Map();
  function paint(canvas, name, frame = 0) {
    if (!Object.hasOwn(places, name)) name = 'Conejo';
    if (frame !== 1 && frame !== 2) frame = 0;
    const key = name + frame;
    if (!frames.has(key)) {
      const face = document.createElement('canvas');
      face.width = face.height = size;
      const p = brush(face.getContext('2d'), frame);
      background(p, name);
      if (Object.hasOwn(rabbits, name)) rabbit(p, name);
      else if (name === 'Remigia') remigia(p);
      else if (name === 'Cascarroca') cascarroca(p);
      else baron(p);
      frames.set(key, face);
    }
    const g = canvas.getContext('2d');
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(frames.get(key), 0, 0);
    g.restore();
  }

  return {paint};
})();
