/* Última recogida. El sobre sigue el camino hasta la cantera.
   El ramal de Sin remite nace en el reloj de Correos. */
const PCStoryRoute = (() => {
  'use strict';
  const width = 320, height = 180;
  const route = [[27, 123], [67, 95], [112, 61], [133, 124], [173, 91],
    [220, 126], [264, 107], [266, 57], [218, 56]];
  const stops = () => route.map(([x, y]) => ({x, y}));

  const ink = '#241a36', ivory = '#fff6cf', amber = '#ffd36e', red = '#ee5250';
  const shade = '#164353';
  const round = Math.round;
  function box(g, c, x, y, w = 1, h = 1) {
    g.fillStyle = c;
    g.fillRect(round(x), round(y), round(w), round(h));
  }

  function oval(g, c, x, y, rx, ry) {
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.floor(rx * Math.sqrt(1 - (j / (ry + .25)) ** 2));
      box(g, c, x - dx, y + j, 2 * dx + 1);
    }
  }

  function line(g, c, x, y, a, b, size = 1) {
    const n = Math.max(1, Math.abs(a - x), Math.abs(b - y));
    for (let j = 0; j <= n; j++) box(g, c, x + (a - x) * j / n, y + (b - y) * j / n, size, size);
  }

  function sprite(g, x, y, rows, colors) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = colors[row[i]];
        if (c) box(g, c, x + i, y + j);
      }
    });
  }

  // Los bordes de las terrazas y el cauce se trazan por filas de izquierda a derecha.
  function bank(g, c, rows) {
    for (let j = 1; j < rows.length; j++) {
      const [y, l, r] = rows[j - 1], [last, a, b] = rows[j];
      for (let i = y; i < last; i++) {
        const t = (i - y) / (last - y);
        const x = round(l + (a - l) * t);
        box(g, c, x, i, round(r + (b - r) * t) - x);
      }
    }
  }

  function ground(g, pick) {
    box(g, shade, 0, 0, width, height);
    // Pradera y colinas. A partir del río se enfría la luz sobre la cantera.
    for (const [x, y, w, h, c] of [
      [75, 96, 123, 80, '#276459'], [137, 85, 95, 78, '#276459'],
      [269, 95, 92, 75, '#384267'], [222, 107, 86, 54, '#285573'],
      [0, 107, 131, 47, '#438962'], [113, 90, 110, 63, '#459363'],
      [140, 108, 72, 48, '#3f8863'], [67, 106, 92, 47, '#64ad58'],
      [98, 71, 44, 37, '#67ac59'], [11, 117, 56, 23, '#8fc655'],
      [129, 128, 45, 14, '#6eb759'], [161, 85, 40, 20, '#67b85d'],
      [259, 104, 76, 48, '#407875'], [219, 126, 40, 18, '#529474'],
      [285, 100, 43, 48, '#71537a'], [290, 76, 44, 54, '#554266'],
      [275, 97, 40, 30, '#92647a'], [274, 64, 32, 24, '#92647a']
    ]) oval(g, c, x, y, w, h);

    // Manchas planas de hierba y brotes dispersos. La semilla de la pradera es fija entre visitas.
    for (let j = 0; j < 475; j++) {
      const x = pick(width), y = pick(100) + 43;
      const warm = x < 185;
      const c = warm ? '#358865' : x > 260 ? '#5d476a' : '#2c6775';
      const light = warm ? '#bde965' : x > 260 ? '#d68a84' : '#83c781';
      if (j % 7 === 0) {
        box(g, c, x, y, 4);
        box(g, c, x + 1, y - 1, 2);
        box(g, light, x, y - 2);
        box(g, light, x + 2, y - 3, 1, 2);
      } else {
        const tint = pick(3) ? c : light;
        box(g, tint, x, y, pick(4) + 1);
        if (!pick(4)) box(g, tint, x + 4, y - 2, 2);
      }
    }
  }

  function river(g, pick) {
    const course = [[0, 188, 219], [29, 194, 215], [43, 202, 228], [50, 201, 239],
      [60, 195, 241], [69, 195, 238], [80, 203, 226], [87, 202, 220],
      [98, 193, 210], [108, 191, 207], [118, 187, 198], [124, 180, 193],
      [131, 175, 194], [139, 173, 202], [151, 176, 210], [180, 152, 187]];
    for (const [r, dy, c] of [[5, 0, '#2b645e'], [4, -2, '#98c568'], [3, 0, '#7b544e'],
      [2, 1, '#483756'], [1, 1, '#203e69'], [0, 2, '#66e0d1'], [-1, 2, '#389dc3'],
      [-3, 2, '#2b79bd']]) bank(g, c, course.map(([y, l, b]) => [y + dy, l - r, b + r]));
    for (let j = 1; j < course.length; j++) {
      const [y, l, r] = course[j - 1], [last, a, b] = course[j];
      for (let i = y; i < last; i += 2) {
        const t = (i - y) / (last - y), x = round(l + (a - l) * t);
        const w = Math.max(2, round(r + (b - r) * t) - x - 5);
        box(g, pick(4) ? '#4ac3dc' : '#b5ffdb', x + pick(w) + 1, i + 2, 2 + pick(3));
        if (!pick(2)) box(g, '#22539d', x + round(w / 2), i + 3, 2 + pick(3));
      }
    }

    // Un pequeño salto de agua tras la isla del correo perdido.
    box(g, '#20365c', 198, 14, 21, 33);
    box(g, '#5ddedc', 199, 14, 18, 30);
    for (let i = 0; i < 10; i++) {
      box(g, i % 2 ? '#b8ffdf' : '#4b98c4', 199 + 2 * i, 26 + pick(8), 1, 12);
      oval(g, '#b8ffdf', 198 + i * 2, 46 + pick(2), 3, 2);
    }
    for (const [rx, ry, dy, c] of [[16, 16, 5, '#254474'], [16, 15, 4, '#67486d'],
      [16, 14, 3, '#bb7382'], [17, 15, 0, '#2b796e'], [16, 14, 0, '#90da89'],
      [15, 13, 1, '#4d9473']]) oval(g, c, 218, 56 + dy, rx, ry);
  }

  // La mancha clara de cada copa recibe la última luz del oeste.
  const pine = [
    '......k......', '.....kyk.....', '.....khlk....', '....kyhlk....',
    '....khlldk...', '...kyhlldk...', '..kyhhllldk..', '...kldlddk...',
    '...khhlldk...', '..kyhhllldk..', '.kyhhllllddk.', 'kylhllddlldk.',
    '.kdllddkkdk..', '..kkddkttk...', '....kkkttk...', '......kkk....'
  ];
  const oak = [
    '.....kkkkk.....', '...kkyyyhlkk...', '..kyyhhhlhhlk..', '..khhhllhhllkk.',
    '.kyhlllhhllldk.', 'kyyhhllhlhllldk', 'khhhlldlllllddk', 'khlllhlllldlddk',
    'klldlllldddlddk', '.klddlddlldddk.', '..kkdddldddkk..', '...kkktdtkk....',
    '.....kttdk.....', '.....kytdk.....', '.....kkkkk.....'
  ];
  const leaves = [
    {k: '#184552', d: '#16625a', l: '#2a945b', h: '#69ba4e', y: '#b0dd59', t: '#894a3f'},
    {k: '#164458', d: '#1e6066', l: '#208576', h: '#3eb771', y: '#92d76a', t: '#824a48'},
    {k: '#253655', d: '#204867', l: '#246571', h: '#338b7b', y: '#69c786', t: '#735055'},
    {k: '#2e2a53', d: '#453963', l: '#535c87', h: '#4e87a1', y: '#67c3aa', t: '#774e62'}
  ];

  function painting(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'));
    return canvas;
  }

  function forest(g, pick) {
    const trees = leaves.map(p => [oak, pine].map(rows =>
      painting(rows[0].length, rows.length, ctx => sprite(ctx, 0, 0, rows, p))));
    function tree(x, y, kind, palette) {
      const art = trees[palette][kind];
      oval(g, leaves[palette].k, x + 1, y - 1, 7, 2);
      g.drawImage(art, x - Math.floor(art.width / 2), y - art.height);
    }
    // Bordes tupidos. Las zonas de paso y los hitos dejan huecos a mano.
    for (let row = 0; row < 4; row++) {
      for (let x = -6; x < width + 6; x += 9 + pick(6)) {
        const y = 9 + 10 * row + pick(6);
        if (x > 190 && x < 222) continue;
        tree(x, y, pick(2), x > 235 ? 3 : (row < 2 ? 2 : pick(3)));
      }
    }
    for (const [x, y, p] of [
      [5, 53, 2], [19, 51, 1], [34, 50, 0], [45, 54, 2], [84, 50, 1], [97, 49, 0],
      [7, 62, 1], [28, 62, 2], [44, 64, 1], [91, 60, 2], [149, 54, 2], [189, 52, 1],
      [7, 72, 0], [16, 68, 0], [40, 74, 0], [52, 76, 2], [78, 71, 0], [251, 43, 3],
      [-1, 87, 2], [8, 92, 1], [51, 90, 1], [3, 104, 0], [10, 112, 0],
      [242, 56, 3], [246, 67, 2], [239, 79, 3], [230, 87, 2], [223, 91, 1],
      [243, 93, 2], [230, 98, 1], [214, 98, 2], [146, 81, 2], [158, 87, 0],
      [86, 108, 1], [74, 116, 0], [62, 115, 2], [83, 123, 1],
      [312, 103, 3], [315, 116, 2], [313, 122, 3], [301, 131, 2]
    ]) tree(x, y, pick(2), p);
    for (let row = 0; row < 5; row++) {
      for (let x = -7; x < width + 5; x += 9 + pick(7)) {
        const y = 151 + 10 * row - round(4 * Math.sin(x / 8)) + pick(5);
        if (x > 160 && x < 210) continue;
        let p = x > 235 ? 2 + pick(2) : pick(2);
        if (row > 1) p = 2;
        tree(x, y, pick(2), p);
      }
    }
  }

  function windowPane(g, x, y) {
    box(g, ink, x - 1, y - 1, 6, 7);
    box(g, '#ee9b43', x, y, 4, 5);
    box(g, ivory, x, y, 3, 3);
    box(g, '#97444b', x, y + 2, 4);
    box(g, '#97444b', x + 1, y, 1, 5);
    box(g, amber, x - 1, y + 5, 6);
  }

  function lamp(g, x, y) {
    sprite(g, x - 2, y, [
      '..k..', '.kak.', 'kkkkk', 'krark', 'kawak', 'kawak', 'krark', '.kkk.'
    ], {k: ink, r: red, a: amber, w: ivory});
  }

  function roof(g, x, y, r, warm) {
    const [rim, light, tile, low] = warm ?
      ['#ffcc7c', '#fc8454', '#d5524b', '#873956'] :
      ['#9df4b4', '#4cc5a1', '#35828d', '#474979'];
    for (let i = 0; i <= r; i++) {
      const row = y - r + i;
      box(g, ink, x - i - 1, row - 1, 3 + 2 * i, 3);
    }
    for (let i = 0; i <= r; i++) {
      const row = y - r + i;
      box(g, i % 3 ? tile : low, x - i, row, 1 + 2 * i);
      box(g, light, x - i, row, i);
      if (i % 3 === 1) box(g, tile, x - i + 1, row, i - 1);
      box(g, rim, x - i, row, 2);
      box(g, low, x + i, row);
    }
    box(g, ink, x - r - 1, y + 1, 2 * r + 3, 2);
    box(g, low, x - r, y + 1, 2 * r + 1);
  }

  function cottage(g, x, y, warm) {
    oval(g, '#2b705a', x, y, 12, 3);
    box(g, ink, x - 7, y - 11, 15, 12);
    box(g, '#f4af64', x - 6, y - 10, 13, 9);
    box(g, '#aa5551', x + 3, y - 9, 4, 8);
    box(g, ink, x - 5, y - 17, 4, 7);
    box(g, '#bd6750', x - 4, y - 16, 2, 4);
    roof(g, x, y - 10, 8, warm);
    windowPane(g, x - 5, y - 7);
    box(g, ink, x + 1, y - 6, 5, 6);
    box(g, '#894349', x + 2, y - 5, 3, 5);
    box(g, amber, x + 3, y - 4);
    box(g, '#ffee9a', x + 1, y, 5);
  }

  function village(g) {
    // Seto, chimeneas y camino de casa al cruce de Remigia.
    line(g, '#d89250', 24, 93, 30, 106, 6);
    line(g, '#ffe08e', 24, 93, 30, 106, 4);
    for (const [x, y] of [[11, 64], [27, 56], [16, 69], [15, 61], [31, 59]]) {
      oval(g, '#a7dbad', x, y, 3, 2);
    }
    cottage(g, 33, 82, false);
    cottage(g, 17, 88, true);
    cottage(g, 29, 96, true);
    for (let x = 7; x < 42; x += 5) {
      if (x >= 25 && x <= 32) continue;
      box(g, '#5c3946', x, 99, 5, 3);
      box(g, '#d8884d', x + 2, 99, 3);
      box(g, '#5c3946', x - 1, 96, 3, 7);
      box(g, '#d8884d', x, 97, 1, 5);
      box(g, amber, x, 96, 2);
    }
  }

  function crown(g, x, y, r, pick) {
    const pieces = [[0, -r, r], [-r, -2, r], [r, -2, r], [0, 0, r + 2]];
    for (const [dx, dy, size] of pieces) oval(g, shade, x + dx, y + dy, size + 1, size + 2);
    for (const [dx, dy, size] of pieces) {
      const a = x + dx, b = y + dy;
      oval(g, '#227958', a, b, size, size + 1);
      oval(g, '#3ba052', a - 1, b - 2, size - 1, size - 1);
      oval(g, '#85c548', a - 1, b - 3, size - 1, size - 2);
      for (let i = 0; i < 6; i++) {
        const u = a + pick(size * 2 - 3) - size + 1, v = b - 2 + pick(size - 1);
        box(g, i % 2 ? '#359253' : '#29845a', u, v, 2 + i % 3, 1 + i % 2);
      }
      for (const [u, v] of [[-2, -size], [0, 1 - size], [-size + 1, 3 - size]]) {
        box(g, '#d4ec62', a + u, b + v, 3);
      }
    }
  }

  function greatOak(g, pick) {
    oval(g, '#296a59', 62, 76, 20, 5);
    bank(g, ink, [[36, 46, 75], [59, 52, 73], [70, 50, 74], [76, 44, 80], [78, 44, 80]]);
    bank(g, '#8e4946', [[36, 48, 73], [57, 54, 72], [70, 52, 72], [76, 46, 78]]);
    for (const [x, y, a, b, w] of [[54, 60, 39, 50, 6], [69, 57, 84, 48, 6],
      [51, 72, 43, 76, 3], [56, 70, 51, 78, 3], [68, 70, 73, 78, 3], [72, 71, 79, 74, 3]]) {
      line(g, ink, x - 1, y - 1, a - 1, b - 1, w + 2);
      line(g, '#8e4946', x, y, a, b, w);
      line(g, '#d87a45', x, y, a, b);
    }
    line(g, '#562e43', 70, 56, 70, 71, 2);
    line(g, '#d67c42', 54, 58, 52, 72, 2);
    line(g, '#bc5b3e', 54, 62, 54, 74);
    for (const [x, y, r] of [[39, 49, 6], [82, 45, 6], [65, 36, 8],
      [48, 38, 7], [74, 48, 7], [53, 49, 6], [61, 43, 6]]) crown(g, x, y, r, pick);
    // El buzón colgante y los peldaños rodean la entrada al tronco hueco.
    line(g, ink, 82, 54, 82, 61);
    lamp(g, 82, 60);
    oval(g, ink, 62, 65, 6, 7);
    box(g, ink, 56, 64, 13, 13);
    oval(g, '#d67c42', 62, 65, 5, 6);
    box(g, '#d67c42', 57, 64, 11, 11);
    oval(g, '#572d40', 62, 65, 4, 5);
    box(g, '#572d40', 58, 64, 9, 10);
    box(g, '#297774', 59, 64, 7, 10);
    box(g, '#165561', 62, 64, 1, 10);
    windowPane(g, 60, 62);
    box(g, amber, 64, 70);
    roof(g, 62, 58, 8, true);
    for (let i = 0; i < 3; i++) {
      box(g, ink, 56 - i, 75 + i * 2, 13 + 2 * i, 2);
      box(g, '#f4af64', 57 - i, 75 + i * 2, 11 + 2 * i);
    }
    line(g, '#543348', 41, 58, 41, 69);
    line(g, '#543348', 45, 60, 45, 71);
    for (let i = 0; i < 5; i++) line(g, '#e99e52', 41, 61 + i * 2, 45, 62 + i * 2);
  }

  function burrow(g) {
    oval(g, '#215d50', 137, 59, 13, 4);
    for (const [rx, ry, c] of [[12, 12, ink], [11, 11, '#9d4e4c'],
      [9, 10, '#d07843'], [7, 8, '#5b3147'], [5, 6, ink]]) {
      oval(g, c, 137, 55, rx, ry);
      box(g, c, 137 - rx, 55, 2 * rx + 1, 6);
    }
    box(g, '#f3a955', 137, 55, 1, 2);
    box(g, '#f3a955', 140, 55, 1, 2);
    box(g, '#21715d', 128, 45, 19, 3);
    box(g, '#6ccc63', 129, 44, 16, 3);
    box(g, '#cdee6a', 132, 43, 12, 2);
    for (const [x, y] of [[129, 48], [135, 44], [147, 56]]) {
      sprite(g, x - 4, y - 9, [
        '...kkk...', '..krrrk..', '.krrwwrk.', 'krwrrrqrk', 'krrqqqqqk',
        '.kkkkkkk.', '...kwtk..', '...kwtk..', '..kwwtk..', '..kkkkk..'
      ], {k: ink, w: ivory, r: '#fb6355', q: '#bd335a', t: '#fcb470'});
    }
  }

  function dock(g) {
    oval(g, '#2d7860', 108, 113, 19, 4);
    box(g, ink, 91, 109, 34, 6);
    box(g, '#a8594a', 92, 110, 32, 4);
    box(g, '#f8ae60', 92, 110, 32);
    for (const x of [93, 103, 113, 121]) box(g, '#5b3447', x, 111, 2, 4);
    // Grúa de manivela, con la última caja aún en el aire.
    line(g, ink, 106, 95, 117, 84, 5);
    line(g, '#b66d40', 107, 96, 118, 85, 3);
    box(g, ink, 103, 79, 6, 31);
    box(g, '#8e4946', 104, 80, 4, 29);
    box(g, '#ef9d4d', 104, 80, 1, 28);
    box(g, ink, 98, 81, 26, 5);
    box(g, '#b66d40', 99, 82, 24, 3);
    box(g, '#ffbe5e', 99, 82, 24);
    oval(g, ink, 105, 83, 3, 3);
    oval(g, amber, 105, 83, 1, 1);
    line(g, ink, 120, 84, 120, 91);
    line(g, ink, 120, 90, 116, 94);
    line(g, ink, 120, 90, 124, 94);
    for (const [x, y] of [[91, 100], [101, 100], [95, 90], [115, 94]]) {
      box(g, ink, x, y, 10, 10);
      box(g, '#a65b3b', x + 1, y + 1, 8, 8);
      box(g, '#f9bf66', x + 1, y + 1, 8);
      box(g, '#dc874b', x + 1, y + 2, 1, 7);
      line(g, '#f1a94a', x + 1, y + 7, x + 7, y + 1, 2);
      box(g, ivory, x + 5, y + 6, 3, 2);
    }
  }

  function postOffice(g) {
    oval(g, '#266656', 174, 76, 20, 4);
    // Dos alas de tejas turquesa y una torre de reloj con campana.
    for (const x of [162, 187]) {
      box(g, ink, x - 7, 62, 15, 14);
      box(g, '#cb6447', x - 6, 63, 13, 11);
      box(g, '#8a414c', x - 4, 66, 12, 8);
      roof(g, x, 63, 8, false);
      for (const d of [-5, 1]) windowPane(g, x + d, 67);
    }
    const x = 174;
    box(g, ink, x - 9, 40, 19, 38);
    box(g, '#944045', x - 8, 41, 17, 35);
    box(g, '#e78a48', x - 7, 41, 13, 35);
    box(g, '#bd5941', x + 3, 41, 4, 35);
    for (const y of [59, 74]) {
      box(g, ink, x - 10, y, 21, 3);
      box(g, '#eb9a49', x - 9, y, 19);
    }
    roof(g, x, 47, 11, true);
    for (const [r, c] of [[9, ink], [8, '#b16146'], [7, amber], [6, '#712e48'], [5, ivory]]) {
      oval(g, c, x, 52, r, r);
    }
    line(g, ink, x, 52, x, 48);
    line(g, ink, x, 52, x + 3, 54);
    box(g, ink, x - 1, 51, 2, 2);
    box(g, red, x, 52);
    oval(g, ink, x, 67, 5, 5);
    box(g, ink, x - 5, 67, 11, 9);
    box(g, '#2b7480', x - 4, 67, 9, 8);
    box(g, '#21415a', x, 67, 1, 8);
    box(g, amber, x - 2, 71);
    box(g, amber, x + 2, 71);
    letter(g, x, 65, true);
    for (const dx of [-8, 8]) lamp(g, x + dx, 63);
  }

  function bridge(g) {
    // Maderos y barandas. El puente grande está en la ruta y el corto es una pasarela.
    box(g, '#244265', 189, 101, 22, 16);
    for (let i = 0; i < 8; i++) {
      const x = 188 + 3 * i, y = 100 + Math.floor(Math.abs(3.5 - i));
      box(g, ink, x, y - 2, 4, 15);
      box(g, '#bb653d', x + 1, y - 1, 2, 13);
      box(g, '#f4b65d', x + 1, y + 1, 1, 9);
      box(g, '#ffdc86', x + 1, y + 2, 2, 2);
    }
    for (const y of [101, 112]) {
      box(g, ink, 187, y - 1, 25, 4);
      box(g, '#cb6f46', 188, y, 23, 2);
      box(g, '#ffc35d', 188, y, 23);
      for (const x of [188, 210]) {
        box(g, ink, x - 2, y - 4, 5, 9);
        box(g, '#a35b45', x - 1, y - 3, 3, 7);
        box(g, amber, x - 1, y - 3, 3, 2);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = 193 + 3 * i, y = 78 - i * 4;
      line(g, '#25435c', x - 2, y, x + 3, y + 3, 3);
      line(g, '#ce9057', x - 2, y, x + 3, y + 3, 2);
    }
  }

  function boat(g) {
    // La barca con las sacas se ha quedado atascada en el recodo.
    sprite(g, 177, 127, [
      '.........k........', '......kk.k........', '.....kttkk....k...',
      '.....kwtkk...ktk..', '....ktttkk..ktttk.', 'k...kwwtkk..ktttk.',
      'kkkkkkkkkkkkkkkkkk', '.kbbaaaaaaabbbbbk.', '..krbrbrbrbrbrrk..',
      '...kkkkkkkkkkkk...', '.ww...wwwww...ww..'
    ], {k: ink, t: '#c37b40', w: ivory, a: amber, r: '#8b4044', b: '#e2793e'});
    for (const [x, y] of [[175, 125], [194, 143], [201, 140], [184, 141]]) {
      oval(g, '#295d74', x, y, 3, 2);
      oval(g, '#78cd74', x, y - 1, 3, 1);
      box(g, '#2680a3', x - 1, y - 2, 1);
    }
    for (const x of [170, 172, 175]) {
      line(g, '#24635a', x, 138, x - 1, 130 + x % 4);
      box(g, ink, x - 2, 127 + x % 4, 3, 5);
      box(g, '#dc7346', x - 1, 127 + x % 4, 1, 4);
    }
  }

  function mine(g) {
    // Desfiladero y raíles que doblan hacia la puerta bajo el casco.
    for (const [x, y, r] of [[288, 41, 7], [316, 45, 11], [283, 62, 5], [316, 68, 9]]) {
      for (let i = -r; i <= r; i++) {
        const h = 2 * r - round(Math.abs(i) * 1.6);
        box(g, ink, x + i, y - h - 1, 1, h + 2);
        box(g, i < -r / 2 ? '#c59098' : i < 0 ? '#94668a' : '#654774', x + i, y - h, 1, h);
      }
    }
    oval(g, '#533755', 298, 77, 20, 6);
    for (const [rx, ry, c] of [[19, 24, ink], [18, 23, '#af7383'], [17, 22, '#784f70'],
      [13, 19, '#352443'], [11, 15, '#1e1632']]) {
      oval(g, c, 299, 68, rx, ry);
      box(g, c, 299 - rx, 65, 2 * rx + 1, 11);
    }
    oval(g, '#70445f', 299, 83, 21, 9);
    oval(g, '#92647a', 296, 84, 15, 7);
    box(g, '#352443', 290, 76, 18, 3);
    for (let i = 0; i < 5; i++) {
      box(g, '#4b2d49', 290 - i * 2, 75 + i * 3, 18, 3);
      box(g, '#de8053', 291 - i * 2, 75 + i * 3, 16);
    }
    for (const x of [293, 302]) {
      line(g, ink, x, 73, x - 10, 89, 3);
      line(g, '#ccb9ba', x + 1, 73, x - 9, 89);
    }
    for (const [x, y] of [[280, 88], [288, 91], [280, 82], [287, 82], [304, 84], [310, 81], [279, 72], [315, 74]]) {
      oval(g, '#473553', x, y, 4, 3);
      oval(g, '#815471', x, y - 1, 3, 2);
      box(g, '#cb8787', x - 2, y - 2, 3);
    }
    for (const x of [284, 308]) {
      box(g, ink, x, 54, 6, 24);
      box(g, '#a55945', x + 1, 55, 4, 22);
      box(g, '#dc8846', x + 1, 55, 1, 21);
      box(g, '#4b324c', x + 1, 73, 4, 2);
      lamp(g, x + 2, 61);
    }
    for (const [x, dx] of [[289, 5], [308, -5]]) {
      line(g, '#a55945', x, 65, x + dx, 59, 2);
      line(g, red, x + dx, 67, x + 8 * Math.sign(dx), 68, 2);
      box(g, amber, x + 7 * Math.sign(dx), 68);
    }
    // El faro de Cascarroca ilumina el dintel.
    for (const [r, c] of [[15, ink], [14, '#d96832'], [13, '#ffb43b']]) {
      oval(g, c, 299, 51, r, r - 2);
    }
    box(g, '#643151', 282, 54, 35, 6);
    box(g, ink, 282, 57, 35, 4);
    box(g, '#ff9837', 283, 58, 33, 2);
    box(g, amber, 283, 58, 32);
    line(g, ivory, 288, 45, 294, 41, 2);
    line(g, '#ffe47d', 287, 48, 287, 52, 2);
    box(g, '#e56930', 291, 50, 2, 4);
    box(g, '#e56930', 306, 50, 2, 4);
    line(g, '#d3552e', 309, 45, 312, 52, 2);
    for (const [r, c] of [[6, ink], [5, '#81768d'], [4, '#24334f'], [3, '#4ee0de']]) oval(g, c, 299, 51, r, r);
    box(g, ivory, 297, 49, 3, 3);
    box(g, '#2488b6', 299, 53, 2);
    letter(g, 311, 43, true);
  }

  function quarry(g) {
    // La excavadora de orugas ha dejado unos pocos tocones a su paso.
    for (const [x, y] of [[255, 128], [269, 135], [279, 127], [290, 131]]) {
      oval(g, '#4d4261', x, y, 6, 2);
      box(g, ink, x - 4, y - 6, 9, 7);
      box(g, '#ac5f48', x - 3, y - 5, 7, 5);
      box(g, '#6d3c4c', x + 1, y - 4, 2, 4);
      oval(g, ink, x, y - 6, 4, 2);
      oval(g, '#eda963', x, y - 6, 3, 1);
      box(g, '#a8594a', x - 1, y - 6, 2);
    }
    oval(g, '#4d3956', 296, 118, 18, 3);
    box(g, ink, 286, 111, 21, 7);
    for (const x of [286, 292, 298, 305]) {
      oval(g, ink, x, 114, 4, 4);
      oval(g, '#766382', x, 114, 3, 3);
      oval(g, ink, x, 114, 2, 2);
      box(g, amber, x, 113, 1, 2);
    }
    box(g, ink, 291, 94, 13, 15);
    box(g, '#ff9837', 292, 95, 11, 13);
    box(g, ink, 293, 96, 7, 7);
    box(g, '#56d5e0', 294, 97, 5, 5);
    line(g, ivory, 294, 100, 297, 97);
    box(g, ink, 305, 98, 3, 9);
    box(g, ink, 286, 104, 24, 8);
    box(g, '#ec7940', 287, 105, 22, 6);
    box(g, amber, 287, 105, 22);
    for (const x of [294, 298, 302, 306]) line(g, ink, x, 107, x - 2, 109, 2);
    for (let i = 0; i < 4; i++) {
      box(g, ink, 280 + 3 * i, 107 - i, 4, 5 + 2 * i);
      box(g, '#8c7c97', 280 + 3 * i, 108 - i, 3, 3 + 2 * i);
      box(g, '#ffe1a3', 280 + 3 * i, 108 - i, 3, 2);
    }
    for (const [x, y] of [[306, 95], [310, 90], [314, 86]]) oval(g, '#b0809c', x, y, 3, 2);
  }

  function flowers(g) {
    for (const [x, y] of [[6, 124], [55, 121], [44, 133], [65, 135], [90, 129],
      [88, 93], [111, 130], [103, 134], [145, 62], [156, 128], [165, 111],
      [184, 96], [233, 137], [241, 101], [94, 47]]) {
      const petals = (x + y) % 3 ? ivory : '#ffa6ae';
      box(g, '#266255', x - 1, y + 1, 3, 2);
      box(g, '#a3e45d', x + 1, y + 1, 2);
      box(g, petals, x - 1, y, 3);
      box(g, petals, x, y - 1, 1, 3);
      box(g, '#f5953f', x, y);
      box(g, petals, x + 4, y + 2, 2);
      box(g, '#266255', x + 5, y + 3);
    }
  }

  function postBox(g, open) {
    const x = 56, y = 124;
    oval(g, '#287660', x, y + 9, 8, 2);
    sprite(g, x - 5, y - 5, [
      '..kkkkkkkk.', '.kbbblllblk', 'kbdddbbbbbk', 'kdddddkkkkk',
      'kdwwwdbbbbk', 'kdrwrdbbbbk', 'kdddddrrrrk', 'kkkkkkkkkkk',
      '.....ktk...', '.....ktk...', '.....ktk...', '.....ktk...',
      '.....ktk...', '....kkkkk..'
    ], {k: ink, d: '#322848', b: '#335c87', l: '#62ddcc', r: red, w: ivory, t: '#c87642'});
    const y0 = open ? y - 10 : y - 4;
    box(g, ink, x + 2, y0, 3, 1 + y - y0);
    box(g, ink, x + 2, y0, 6, 5);
    box(g, open ? '#92fbc1' : red, x + 3, y0 + 1, 4, 3);
    box(g, amber, x + 3, y0 + 4, 1, y - y0 - 4);
  }

  function garden(g) {
    // Zanahorias del huerto de la madriguera y un par de cartas por entregar.
    for (const x of [70, 77, 84]) {
      sprite(g, x, 127 + x % 3, [
        '..ll..', 'g.l.gg', '.gggg.', '..dd..', '.doood', 'ddoodd',
        '.dddd.'
      ], {l: '#ceef5c', g: '#328456', d: '#704344', o: '#fd873c'});
    }
    for (const [x, y] of [[11, 132], [93, 120], [161, 119], [235, 110]]) {
      line(g, '#446953', x - 1, y + 1, x + 3, y + 1);
      box(g, '#efd397', x, y - 1, 5, 2);
      box(g, '#ce6550', x + 2, y);
    }
  }

  function paperBird(g, open) {
    sprite(g, 210, 72, [
      '.a......aaaa...', 'aa.....awhwaa..', '.a....awhwhaaa.',
      '.a...awhwhha...', '.aa.ahhhhha....', 'aawaawwwwwawwaa',
      '.ahhhhhhhhhha..', '...ahhhhhha....', '..bbbaaaaabbb..'
    ], open ? {a: '#f69240', w: ivory, h: amber, b: '#69e4d7'} :
      {a: '#393556', w: '#f6dfda', h: '#b28fa5', b: '#66c4e3'});
    if (open) {
      for (const [x, y] of [[202, 53], [235, 62], [223, 39], [229, 75]]) {
        box(g, amber, x - 2, y, 5);
        box(g, amber, x, y - 2, 1, 5);
        box(g, ivory, x, y);
      }
    }
  }

  // Cada envío va de una parada a la siguiente, salvo el desvío de la estafeta.
  const paths = [
    [0, 1, 44, 127, 45, 93], [1, 2, 98, 101, 82, 59],
    [2, 3, 140, 62, 143, 96], [3, 4, 161, 132, 142, 91],
    [4, 5, 188, 113, 210, 95], [5, 6, 242, 130, 239, 105],
    [6, 7, 247, 91, 250, 76], [4, 8, 201, 89, 193, 62]
  ];

  function trail(points, path, t) {
    const [a, b, x, y, u, v] = path;
    const curve = (i, j, k, l) => round(i * (1 - t) ** 3 + 3 * j * t * (1 - t) ** 2 +
      3 * k * (1 - t) * t * t + l * t ** 3);
    return [curve(points[a].x, x, u, points[b].x), curve(points[a].y, y, v, points[b].y)];
  }

  function roads(g, points) {
    for (const path of paths) {
      if (path[1] === 8) continue;
      const samples = Array.from({length: 81}, (_, i) => trail(points, path, i / 80));
      const trace = samples.filter(([x, y], i) => !i || samples[i - 1][0] !== x || samples[i - 1][1] !== y);
      for (const [r, dy, c] of [[5, 1, '#5f5347'], [5, 0, '#9d624b'], [4, 0, '#e1a452'], [3, -1, '#fbd782']]) {
        for (const [x, y] of trace) box(g, c, x - r, y - r + dy + 1, 2 * r + 1, 2 * r - 1);
      }
      for (let i = 5; i < 76; i += 7) {
        const [x, y] = samples[i];
        box(g, i % 2 ? '#e5ae5d' : '#fff1aa', x - (i % 3), y + (i % 5 - 2), 2);
      }
    }
  }

  function letter(g, x, y, show) {
    sprite(g, x - 4, y - 3, [
      '#########', '#cwwwwwc#', '#wcwwwcw#', '#wwcrcww#',
      '#wcwrwcw#', '#cwwwwwc#', '#########'
    ], {'#': ink, w: show ? ivory : '#b6bada', c: show ? '#cd8860' : '#68658c', r: show ? red : '#524567'});
  }

  function deliver(g, points) {
    for (const path of paths) {
      const stop = points[path[1]];
      if (path[1] === 8) {
        for (let i = 2; i < 10; i++) {
          const [x, y] = trail(points, path, i / 12);
          oval(g, ink, x, y, 2, 2);
          oval(g, stop.open ? amber : '#b28ca1', x, y, 1, 1);
        }
      }
      const [x, y] = trail(points, path, .5);
      letter(g, x, y, stop.open);
    }
  }

  function landscape(g) {
    let seed = 924;
    const pick = n => Math.floor(n * (seed = seed * 16807 % 2147483647) / 2147483647);
    ground(g, pick);
    river(g, pick);
    forest(g, pick);
    roads(g, stops());
    village(g);
    greatOak(g, pick);
    burrow(g);
    dock(g);
    postOffice(g);
    bridge(g);
    boat(g);
    mine(g);
    quarry(g);
    flowers(g);
    garden(g);
  }

  let base;
  function paint(canvas, points) {
    if (!base) base = painting(width, height, landscape);
    const g = canvas.getContext('2d');
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(base, 0, 0);
    postBox(g, points[0].done);
    paperBird(g, points[8].open);
    deliver(g, points);
    g.restore();
  }

  return {width, height, stops, paint};
})();
