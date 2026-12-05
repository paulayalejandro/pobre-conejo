/* Original scenery for the arcade clearing, painted at the collision grid's resolution. */
const PCArcadeArt = ({ W, H, AL, AR, GY, platforms, mk, disc }) => {
  const back = mk(W, H);
  const front = mk(W, H);
  const b = back.getContext('2d');
  const f = front.getContext('2d');
  const fill = (g, color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  let seed = 924;
  const rand = limit => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed / 2147483647 * limit);
  };

  function canopy(g, x, y, r, colors) {
    disc(g, x, y + 1, r + 1, colors[0]);
    disc(g, x, y, r, colors[1]);
    disc(g, x - Math.round(r / 4), y - Math.round(r / 3), Math.max(2, r - 3), colors[2]);
    for (let i = 0; i < 4; i++) {
      fill(g, colors[1], x - rand(r) + rand(r), y + rand(3) - rand(4), 2, 1);
    }
  }

  const sky = ['#659fbd', '#73b0cb', '#84c0d7', '#9bd1de', '#b3dfdb', '#cce9d7'];
  sky.forEach((color, i) => fill(b, color, 0, i * 22, W, 22));
  fill(b, '#cce9d7', 0, 132, W, H - 132);
  disc(b, 191, 55, 22, '#b7dedd');
  disc(b, 191, 55, 16, '#ecf1c7');
  for (const [x, y, w] of [[48, 41, 47], [108, 61, 40], [215, 43, 61], [24, 76, 35], [247, 84, 37]]) {
    fill(b, '#abd2d8', x + 1, y + 1, w, 3);
    fill(b, '#d4ebe4', x, y, w, 2);
    fill(b, '#dcefe4', x + 7, y - 3, w - 13, 3);
    fill(b, '#e8f4e3', x + 13, y - 5, w - 24, 2);
  }

  const peaks = [[-18, 98, 68], [45, 80, 65], [105, 98, 55], [163, 91, 48], [225, 75, 43], [284, 97, 52], [328, 84, 45]];
  for (const [x, y, spread] of peaks) {
    for (let row = y; row < GY; row++) {
      const reach = Math.min(spread, Math.floor((row - y) * 1.24));
      fill(b, '#829cc3', x - reach, row, reach * 2 + 1, 1);
      fill(b, '#708eb7', x + Math.floor(reach * .26), row, reach - Math.floor(reach * .26) + 1, 1);
      if (row < y + 8 + Math.floor(reach / 7)) fill(b, '#c7dee1', x - reach, row, reach * 2 + 1, 1);
    }
  }

  for (const [base, color, light] of [[125, '#5e9f9e', '#79afb0'], [138, '#478b81', '#5a9c8b']]) {
    b.fillStyle = color;
    b.fillRect(0, base, W, GY - base);
    for (let x = -6; x < W + 6; x += 7 + rand(9)) {
      const h = 7 + rand(15);
      const w = 3 + rand(6);
      for (let y = 0; y < h; y++) {
        const half = Math.floor(y / h * w);
        fill(b, color, x - half, base - h + y, half * 2 + 1, 1);
        if (half > 2) fill(b, light, x - half + 1, base - h + y, 1, 1);
      }
    }
  }

  // Rounded plants sit low behind the front turf so silhouettes read cleanly.
  for (let x = 25; x < AR; x += 13 + rand(9)) {
    const y = GY - 5 - rand(4);
    canopy(b, x, y, 6 + rand(5), ['#377969', '#499576', '#69b28a']);
  }
  fill(b, '#4e9b7a', AL, GY - 4, AR - AL, 4);

  function sideTrunk(x, mirror) {
    f.save();
    f.translate(x, 0);
    if (mirror) f.scale(-1, 1);
    fill(f, '#342632', 0, 0, AL + 1, GY);
    fill(f, '#794635', 0, 0, AL - 1, GY);
    fill(f, '#ab6642', 4, 0, AL - 10, GY);
    fill(f, '#ca8554', 9, 0, 4, GY);
    for (let i = 0; i < 19; i++) {
      const bx = 2 + rand(AL - 8);
      const y = 15 + rand(GY - 24);
      fill(f, i % 2 ? '#915236' : '#65392f', bx, y, 1, 4 + rand(12));
      fill(f, '#ba7447', bx + 1, y + 1, 1, 3);
    }
    for (let y = 0; y < 15; y++) {
      const w = Math.floor(y * y / 22);
      fill(f, '#342632', AL - 3, GY - 15 + y, w + 4, 1);
      fill(f, y % 3 ? '#965635' : '#b47043', AL - 3, GY - 14 + y, w + 2, 1);
    }
    f.restore();
  }
  sideTrunk(0, false);
  sideTrunk(W, true);

  for (let x = -10; x < W + 14; x += 12 + rand(4)) {
    const y = x < 42 || x > 278 ? 1 + rand(6) : -4 + rand(5);
    canopy(f, x, y, 9 + rand(5), ['#214a42', '#2e7051', '#43965b']);
  }
  for (const [x, y] of [[26, 13], [54, 7], [269, 9], [291, 15]]) {
    fill(f, '#32634b', x, y, 1, 8);
    fill(f, '#6bae64', x + 1, y + 4, 3, 2);
    fill(f, '#b9db73', x + 3, y + 4, 1, 1);
  }

  // The bright edge follows the exact top of each collision surface.
  fill(f, '#503031', 0, GY, W, H - GY);
  fill(f, '#965335', 0, GY + 2, W, 13);
  fill(f, '#773d33', 0, GY + 13, W, H - GY - 13);
  for (let i = 0; i < 160; i++) {
    const x = rand(W);
    const y = GY + 5 + rand(H - GY - 5);
    fill(f, ['#ab6a43', '#6c3931', '#c07c4b'][rand(3)], x, y, 2 + rand(5), 1);
  }

  for (const { x, y, w, g } of platforms) {
    const base = g ? 0 : x;
    const span = g ? W : w;
    fill(f, '#28443c', base, y, span, 8);
    fill(f, '#98553c', base + 1, y + 3, span - 2, 4);
    fill(f, '#487c3e', base, y + 1, span, 4);
    fill(f, '#9cc84b', base, y + 1, span, 2);
    fill(f, '#d6e976', base, y, span, 1);
    for (let i = 2; i < span - 1; i += 4) {
      const depth = 1 + rand(3);
      fill(f, '#487c3e', base + i, y + 4, 2, depth);
      fill(f, '#e2a264', base + i + 1, y + 6, 1, 1);
    }
  }

  for (const [x, y, color] of [[42, GY, '#f4c278'], [114, GY, '#eb8d9f'], [202, GY, '#f9d783'], [277, GY, '#e98e9f']]) {
    fill(f, '#446744', x, y - 4, 1, 4);
    fill(f, '#81a64d', x + 1, y - 2, 2, 1);
    fill(f, color, x - 1, y - 5, 3, 2);
  }

  function paintAir(g, time) {
    for (let i = 0; i < 9; i++) {
      const x = AL + 6 + Math.round((i * 43 + time * (2 + i % 2)) % (AR - AL - 12));
      const y = 32 + i * 12 + Math.round(3 * Math.sin(time + i));
      fill(g, i % 3 ? '#d9edc9' : '#e8f4d0', x, y, i % 3 ? 1 : 2, 1);
    }
  }

  return { back, front, paintAir };
};
