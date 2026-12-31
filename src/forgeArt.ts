import { paint, surface } from "./art";

// All coordinates are native pixels. The feet of runners and the masonry
// of towers meet the ground on row 41 of the 48-pixel tile.
const ink = "#100f23",
  night = "#28203b",
  slate = "#4d4866",
  steel = "#9ba9c2",
  frost = "#deedfa",
  milk = "#fff9d8",
  amber = "#fa9b30",
  gold = "#ffce57",
  bronze = "#ac552d",
  umber = "#652f32",
  wine = "#861c42",
  red = "#de3846",
  rose = "#ff8272",
  pine = "#114055",
  green = "#118d83",
  mint = "#46f8cf";

function tools(frame: number) {
  const c = surface(48, 48),
    b = paint(c);
  const f = frame & 7,
    t = (f * Math.PI) / 4;
  const sin = (phase = 0, amount = 1) =>
    Math.round(Math.sin(t + phase) * amount);
  function oval(x: number, y: number, w: number, h: number, color: string) {
    for (let row = -h; row <= h; row++) {
      const span = Math.round(w * Math.sqrt(1 - (row / (h + 0.25)) ** 2));
      b(x - span, y + row, 2 * span + 1, 1, color);
    }
  }
  function gem(x: number, y: number, r: number, dark: string, lit: string) {
    oval(x, y, r + 1, r + 1, ink);
    oval(x, y, r, r, dark);
    oval(x - 1, y - 1, r - 1, r - 1, lit);
    b(x - r + 1, y - r + 1, r > 2 ? 2 : 1, 1, milk);
  }
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    r: number,
    color: string,
  ) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let j = 0; j <= n; j++) {
      const a = x + Math.round(((u - x) * j) / n),
        d = y + Math.round(((v - y) * j) / n);
      b(a - r, d - r, 2 * r + 1, 2 * r + 1, color);
    }
  }
  function bar(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    shine: string,
  ) {
    b(x - 1, y - 1, w + 2, h + 2, ink);
    b(x, y, w, h, color);
    b(x, y, w - 1, 1, shine);
    b(x + w - 2, y + 1, 2, h - 1, "#27122e66");
    b(x, y + h - 1, w, 1, "#18092b77");
  }
  function star(x: number, y: number, s: number, color: string) {
    b(x - s, y, 2 * s + 1, 1, color);
    b(x, y - s, 1, 2 * s + 1, color);
    if (s >= 3) b(x - 1, y - 1, 3, 3, color);
    b(x, y, 1, 1, "#ffffff");
  }
  function fuse(x: number, y: number) {
    for (const r of [1, 0]) {
      const color = r ? ink : gold;
      line(x, y, x - 2, y - 5, r, color);
      line(x - 2, y - 5, x - 6, y - 4, r, color);
    }
    const a = x - 6,
      d = y - 4;
    oval(a, d, 2, 2, red);
    star(a, d, 2 + (f % 3), f % 2 ? milk : amber);
    for (let j = 0; j < 3; j++) {
      const angle = t + j * 2.1;
      b(a + Math.cos(angle) * 5, d + Math.sin(angle) * 4, 1, 1, gold);
    }
  }
  return { c, b, f, t, sin, oval, gem, line, bar, star, fuse };
}

type Brush = ReturnType<typeof tools>;

function foundation({ b, bar }: Brush, level: number) {
  bar(6, 37, 36, 4, slate, steel);
  for (let j = 0; j < 4; j++)
    b(8 + j * 9, 38, 6, 2, j % 2 ? "#716987" : "#574f75");
  bar(9, 34, 30, 3, level > 1 ? bronze : night, level > 1 ? gold : steel);
  for (let j = 0; j < level; j++) {
    const x = 24 + 6 * j - 3 * (level - 1);
    b(x - 2, 37, 5, 4, ink);
    b(x - 1, 38, 3, 2, level === 3 ? mint : gold);
  }
}

// Dormer, little face in the doorway, rolling steam, then a row of shingles.
function lodge(a: Brush, level: number) {
  const { b, oval, sin, f, bar, star } = a;
  foundation(a, level);
  for (let k = 0; k < 3; k++) {
    const step = (f + 3 * k) % 8;
    oval(
      34 + sin(step * 0.2, 2) + Math.floor(step * 0.5),
      8 - step,
      step > 4 ? 2 : 1,
      1,
      step > 5 ? "#f3defb55" : "#ffefdfaa",
    );
  }
  bar(32, 10, 6, 14, umber, amber);
  bar(31, 8, 8, 3, bronze, gold);
  for (let x = 0; x < 3; x++) b(32 + (x % 2) * 2, 12 + 3 * x, 4, 2, "#cc6b4a");
  bar(9, 20, 30, 16, bronze, gold);
  b(10, 23, 27, 11, "#e89259");
  for (let row = 0; row < 4; row++) b(9, 22 + row * 4, 30, 1, "#a14a35");
  for (const x of [9, 36]) bar(x, 21, 3, 15, umber, amber);
  for (const x of [13, 31]) {
    bar(x, 26, 4, 6, amber, milk);
    b(x + 1, 27, 2, 4, sin() ? gold : milk);
    b(x, 28, 4, 1, bronze);
  }
  oval(24, 29, 7, 7, ink);
  b(17, 29, 15, 8, ink);
  oval(24, 30, 6, 6, umber);
  b(18, 28, 13, 9, night);
  // Granny peeks out and retreats.
  const h = [0, 1, 1, 2, 2, 1, 0, 0][f];
  oval(23, 30 - h, 2, 2, steel);
  oval(24, 33 - h, 5, 4, frost);
  b(21, 32 - h, 7, 4, "#f5a167");
  b(20, 32 - h, 9, 2, ink);
  b(21, 32 - h, 2, 1, milk);
  b(26, 32 - h, 2, 1, milk);
  b(20, 35 - h, 9, 2 + h, red);
  b(24, 35 - h, 2, 2 + h, milk);
  bar(17, 37, 15, 3, slate, steel);
  for (let j = 0; j < 15; j++) {
    const w = 2 + Math.floor(j * 1.24);
    const x = 24 - w;
    b(x - 2, 7 + j, 2 * w + 5, 3, ink);
    b(x, 8 + j, 2 * w + 1, 2, j % 4 === 3 ? wine : red);
    b(x, 8 + j, w, 1, j % 4 === 0 ? rose : "#fd4b43");
    if (j % 4 !== 3)
      for (let tile = x + 3 + ((j >> 2) % 2) * 2; tile < 24 + w; tile += 6)
        b(tile, 8 + j, 1, 1, wine);
    b(x, 8 + j, 2, 1, gold);
  }
  bar(5, 22, 39, 2, umber, level > 1 ? gold : rose);
  // A heart in the gable.
  oval(24, 16, 5, 5, ink);
  b(21, 14, 7, 3, rose);
  b(24, 14, 1, 1, ink);
  b(22, 17, 5, 1, rose);
  b(23, 18, 3, 1, red);
  b(24, 19, 1, 1, red);
  b(22, 14, 1, 1, milk);
  if (level > 1)
    for (const x of [6, 42]) {
      b(x, 24, 1, 4, ink);
      bar(x - 2, 27, 5, 6, amber, gold);
      b(x - 1, 28, 3, 3, milk);
      if (sin() > 0) star(x, 29, 3, gold);
    }
  if (level === 3) {
    bar(19, 6, 11, 3, amber, milk);
    for (const x of [20, 24, 28])
      bar(x - 1, x === 24 ? 2 : 4, 3, 4, gold, milk);
    star(25, 5, 2 + sin(), milk);
  }
}

function hive(a: Brush, level: number) {
  const { b, c, oval, sin, t, f, bar, gem } = a;
  foundation(a, level);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(24, 0);
    c.scale(s, 1);
    for (let j = 0; j < 10; j++) {
      const v = 27 - j + Math.floor(j * j * 0.053);
      b(9 + j, v, 4, 8 - j * 0.6, ink);
      b(10 + j, v + 1, 2, 5 - j * 0.4, green);
      b(10 + j, v + 1, 2, 1, mint);
    }
    if (level > 1) {
      for (let j = 0; j < 4; j++)
        oval(
          16 + Math.round(Math.sin(j * 1.57) * 3),
          30 + Math.round(Math.cos(j * 1.57) * 3),
          2,
          2,
          milk,
        );
      gem(16, 30, 2, bronze, amber);
    }
    c.restore();
  }
  for (let i = 0; i < 5; i++) {
    const w = [6, 10, 13, 14, 12][i],
      y = 10 + i * 5;
    oval(24, y, w + 1, 5, ink);
    oval(24, y, w, 4, bronze);
    oval(23, y - 1, w - 1, 3, amber);
    oval(21, y - 2, w - 4, 1, gold);
    b(25 - w, y - 1, 4, 1, milk);
    b(22 + w, y, 1, 2, "#f87029");
  }
  for (const [x, y] of [
    [13, 24],
    [33, 29],
    [27, 16],
  ]) {
    const d = 3 + sin(x, 2);
    b(x, y, 2, d, amber);
    b(x, y, 1, d, gold);
    oval(x, y + d, 1, 1, gold);
  }
  oval(24, 28, 6, 6, bronze);
  oval(24, 28, 5, 5, ink);
  b(19, 28, 11, 6, ink);
  b(21, 28 + sin(), 2, 2, milk);
  b(26, 28 + sin(), 2, 2, milk);
  bar(18, 34, 13, 2, amber, milk);
  if (level === 3) {
    for (let i = 0; i < 3; i++) {
      bar(17 + 6 * i, i === 1 ? 2 : 4, 3, 6, gold, milk);
    }
    bar(16, 8, 17, 3, amber, milk);
    gem(24, 8, 2, green, mint);
  }
  for (let k = 0; k < 2; k++) {
    const x = 24 + Math.round(19 * Math.cos(t + Math.PI * k)),
      y = 15 + sin(Math.PI * k, 7);
    oval(x, y, 3, 2, ink);
    b(x - 2, y - 1, 2, 3, amber);
    b(x + 1, y - 1, 1, 3, gold);
    b(x - 2, y - 3 - (f % 2), 2, 2 + (f % 2), frost);
    b(x + 1, y - 3, 2, 2, frost);
  }
}

function bell(a: Brush, level: number) {
  const { b, bar, oval, gem, sin, star } = a;
  foundation(a, level);
  for (const x of [8, 36]) {
    bar(x, 10, 5, 24, umber, bronze);
    b(x + 1, 12, 1, 20, bronze);
    for (const y of [12, 30]) bar(x - 1, y, 7, 3, amber, gold);
    if (level > 1) gem(x + 2, 21, 3, green, mint);
  }
  bar(5, 8, 39, 4, level === 3 ? bronze : slate, level === 3 ? gold : steel);
  for (const x of [4, 39]) bar(x, 6, 6, 6, pine, mint);
  const dx = sin(0, 3),
    clapper = 24 + sin(1.4, 5);
  bar(22, 12, 5, 6, bronze, amber);
  oval(clapper, 31, 3, 3, ink);
  oval(clapper, 31, 2, 2, amber);
  b(clapper - 1, 31, 2, 1, milk);
  // Swing by offsetting each row around the suspension point.
  for (let i = 0; i < 14; i++) {
    const w = [3, 5, 6, 7, 7, 7, 7, 7, 8, 8, 9, 10, 11, 11][i],
      y = 15 + i,
      x = 24 + Math.round((dx * i) / 13);
    b(x - w - 1, y - 1, 2 * w + 3, 3, ink);
    b(x - w, y, 2 * w + 1, 1, bronze);
    b(x - w + 1, y, 2 * w - 2, 1, i === 9 ? bronze : amber);
    b(x - w + 2, y, w, 1, gold);
    b(x - w + 3, y, 2, 1, milk);
    if (i === 3 || i === 11) b(x - w, y, 2 * w + 1, 1, gold);
  }
  bar(13 + dx, 28, 23, 3, bronze, gold);
  b(15 + dx, 28, 6, 1, milk);
  gem(24, 8, 3, wine, rose);
  if (level === 3) {
    for (let i = 0; i < 4; i++)
      bar(21 - 3 * i, 2 + i * 2, 7 + 6 * i, 2, pine, mint);
    gem(24, 6, 3, bronze, gold);
  }
  for (const x of [4, 44]) {
    if (Math.abs(dx) >= 2) star(x, 16 + sin(), 2, gold);
    if (level === 3) star(x, 25 - sin(), 2, mint);
  }
}

function granny(a: Brush, bomber: boolean) {
  const { c, b, oval, sin, bar, line, fuse, gem } = a;
  const cloth = bomber ? wine : pine,
    lit = bomber ? red : green;
  const stride = sin(0, 7);
  for (const s of [-1, 1]) {
    const x = 21 + s * stride,
      y = 38 - Math.max(0, s * sin(1.57, 5));
    line(22, 30, x, y, 2, ink);
    bar(x - 2, y, 7, 3, night, slate);
  }
  c.translate(0, -Math.abs(sin(0, 3)));
  oval(21, 28, 10, 8, ink);
  oval(21, 28, 8, 7, cloth);
  bar(10, 31, 22, 4, lit, bomber ? rose : mint);
  bar(22, 24, 8, 8, frost, milk);
  oval(15, 10, 6, 6, ink);
  oval(15, 10, 5, 5, steel);
  oval(14, 9, 4, 3, frost);
  oval(23, 17, 12, 10, ink);
  oval(23, 17, 11, 9, steel);
  oval(22, 15, 10, 7, frost);
  oval(26, 18, 8, 7, "#d9724b");
  oval(27, 17, 7, 5, "#ffb777");
  b(26, 20, 4, 1, wine);
  b(33, 17, 3, 3, rose);
  for (const x of [24, 32]) {
    oval(x, 16, 4, 3, ink);
    b(x - 2, 15, 5, 2, milk);
    b(x, 15, 2, 3, night);
  }
  gem(16, 20, 2, bronze, gold);
  line(16, 25, 10, 29 + sin(1, 3), 2, lit);
  if (bomber) {
    oval(9, 31, 7, 7, ink);
    oval(9, 31, 5, 5, wine);
    bar(3, 26, 12, 3, red, rose);
    gem(9, 30, 2, bronze, gold);
    fuse(8, 24);
  } else {
    const x = 37 + sin(0, 3),
      y = 16 + sin(0, 10);
    line(29, 29, x, y, 2, ink);
    line(29, 29, x, y, 1, bronze);
    line(34, 25, x, y, 3, ink);
    line(34, 25, x, y, 2, amber);
    line(33, 24, x - 1, y, 0, milk);
  }
  oval(30, 28, 3, 3, ink);
  oval(30, 28, 2, 2, "#ffba88");
}
function sheep(a: Brush) {
  const { b, oval, line, sin, fuse, gem } = a;
  for (let i = 0; i < 4; i++) {
    const x = 12 + i * 5,
      y = 38 + sin(i * 2, 3);
    line(x, 29, x + sin(i * 2, 5), y, 2, ink);
  }
  for (let i = 0; i < 2; i++) {
    for (const [x, y] of [
      [8, 23],
      [13, 17],
      [23, 16],
      [29, 21],
      [25, 28],
      [16, 28],
      [11, 27],
    ]) {
      oval(x, y + sin(), 8 - i, 8 - i, i ? steel : ink);
      if (i) oval(x, y - 2 + sin(), 7, 6, milk);
    }
  }
  oval(33, 22, 10, 10, ink);
  oval(36, 25, 9, 6, night);
  b(35, 18, 5, 5, milk);
  b(38, 19, 2, 4, ink);
  b(42, 24, 2, 2, rose);
  gem(29, 21, 6, bronze, gold);
  oval(30, 22, 3, 3, umber);
  b(30, 21, 2, 3, amber);
  b(18, 12, 7, 4, night);
  fuse(21, 12);
}
function relic(a: Brush, k: number) {
  const { c, b, bar, gem, star, line, oval, sin, t, f, fuse } = a;
  if (k === 12) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = 24 + s * (14 + j * 2),
          y = 25 - j * 3 + sin(0, j);
        line(24 + s * 9, 28 + j, x, y, 2, slate);
        line(24 + s * 9, 27 + j, x, y - 1, 1, milk);
      }
    }
    gem(24, 27, 12, bronze, gold);
    bar(12, 25, 25, 4, amber, milk);
    bar(22, 4, 5, 20, gold, milk);
    bar(17, 8, 15, 4, gold, milk);
    gem(24, 27, 4, pine, mint);
    star(18, 20, 3 + sin(), milk);
  } else if (k === 13) {
    bar(9, 26, 9, 13, pine, green);
    bar(19, 26, 8, 7, night, steel);
    bar(3, 14, 34, 16, pine, mint);
    bar(8, 18, 23, 7, green, "#adff63");
    for (let j = 0; j < 4; j++) bar(10 + 5 * j, 15, 2, 14, slate, steel);
    bar(32, 12, 8, 20, green, mint);
    bar(39, 15, 5, 14, pine, mint);
    bar(44, 18, 2, 8, "#8fff52", milk);
    for (let i = 0; i < 3; i++)
      line(19 + i * 6, 14, 12 + i * 6, 7 + sin(i, 2), 2, green);
    gem(14, 22, 7, green, "#94ff38");
    star(14, 22, 2 + sin(), milk);
  } else if (k === 14) {
    for (const [r, color] of [
      [4, ink],
      [3, green],
      [2, mint],
      [1, frost],
    ] as const)
      line(14, 34, 39, 9, r, color);
    line(40, 8, 44, 4, 1, milk);
    line(14, 34, 6, 42, 2, night);
    line(9, 25, 23, 39, 3, ink);
    line(9, 25, 23, 39, 2, amber);
    gem(16, 32, 4, green, mint);
    gem(6, 42, 3, bronze, gold);
    star(26 + f * 2, 20 - f * 2, 3, milk);
  } else if (k === 15) {
    for (let i = 0; i < 35; i++) {
      const w =
        i < 6 ? 6 + i * 2 : Math.floor(17 * Math.sqrt(1 - ((i - 6) / 29) ** 2));
      b(24 - w, 6 + i, 2 * w + 1, 3, ink);
      b(25 - w, 6 + i, 2 * w - 1, 1, gold);
      if (i > 3 && w > 3) {
        b(28 - w, 6 + i, 2 * w - 7, 1, "#452775");
        b(28 - w, 6 + i, w - 3, 1, "#8053bd");
      }
    }
    gem(24, 22, 8, night, "#bf91ff");
    star(24, 21, 5 + sin(0, 2), milk);
  } else if (k === 16) {
    for (let j = 0; j < 18; j++) {
      const y = 26 + sin(j * 0.24, 4);
      oval(6 + j, y, 1 + Math.floor(j / 4), 2 + Math.floor(j / 5), wine);
      b(5 + j, y - 2, 2, 3, red);
    }
    oval(23, 28, 10, 9, ink);
    oval(23, 28, 9, 8, red);
    oval(27, 30, 5, 6, gold);
    for (let j = 0; j < 14; j++) {
      const y = 26 - Math.floor(j * (0.72 + sin(0, 1) * 0.35));
      b(19 - j, y - 4, 2, 7 + (j % 5), wine);
      b(19 - j, y - 4, 2, 4, rose);
    }
    line(29, 16, 23, 7, 2, gold);
    oval(32, 20, 10, 10, ink);
    oval(32, 20, 9, 9, red);
    bar(33, 21, 12, 6, red, rose);
    b(33, 16, 6, 5, milk);
    b(36, 17, 2, 4, ink);
    b(40, 27, 2, 2, milk);
    star(5, 24 + sin(0, 4), 4, amber);
  } else if (k === 18) {
    for (const s of [-1, 1]) oval(23 + s * 6, 15 + sin(0, 4), 7, 8, frost);
    oval(23, 26, 16, 10, ink);
    oval(23, 26, 14, 8, gold);
    for (const x of [13, 21]) b(x, 19, 4, 14, ink);
    b(30, 22, 4, 5, ink);
    b(30, 22, 2, 2, milk);
  } else if (k === 20) {
    oval(24, 20, 10, 8, ink);
    oval(24, 20, 7, 5, slate);
    bar(9, 21, 30, 17, wine, rose);
    bar(10, 23, 28, 6, red, rose);
    gem(24, 29, 4, bronze, gold);
    fuse(29, 16);
  } else if (k === 22) {
    // Rune anvil
    bar(13, 34, 23, 6, slate, steel);
    bar(17, 23, 15, 11, night, slate);
    for (let i = 0; i < 9; i++) {
      b(3 + i * 2, 16 + i, 38 - i * 2, 2, slate);
      b(5 + i * 2, 16 + i, 24 - i * 2, 1, steel);
    }
    bar(3, 13, 39, 4, steel, milk);
    gem(24, 24, 5, bronze, amber);
    star(21, 8, 4 + sin(), gold);
    star(33, 5, 2, milk);
  } else {
    const lit = k === 21 ? amber : "#a6ff39";
    gem(24, 24, 13 + sin(), k === 21 ? red : green, lit);
    star(23, 22, 6, milk);
    for (let j = 0; j < 6; j++)
      star(
        Math.round(24 + 19 * Math.cos(t + j)),
        Math.round(24 + 19 * Math.sin(t + j)),
        2,
        lit,
      );
  }
}
export function forgeSprite(k: number, frame: number, level = 1) {
  const a = tools(frame);
  if (k === 7) lodge(a, level);
  else if (k === 8) hive(a, level);
  else if (k === 9) bell(a, level);
  else if (k === 10) sheep(a);
  else if (k === 11 || k === 17) granny(a, k === 11);
  else relic(a, k);
  return a.c.canvas;
}

export function foeSprite(k: number, frame: number) {
  const a = tools(frame),
    { b, c, bar, oval, gem, sin, line, star } = a;
  if (k === 6) {
    const s = sin(0, 3);
    oval(24, 29 + s, 19 - s, 12 - s, ink);
    oval(24, 29 + s, 18 - s, 11 - s, green);
    oval(23, 26 + s, 15 - s, 9 - s, "#89ed47");
    b(12, 26 + s, 6, 6, ink);
    b(28, 26 + s, 6, 6, ink);
    b(17, 33 + s, 10, 3, wine);
    b(12, 26 + s, 3, 2, milk);
    b(28, 26 + s, 3, 2, milk);
    b(16, 19 + s, 6, 3, milk);
    bar(15, 12 + s, 17, 5, amber, milk);
    for (let i = 0; i < 3; i++) bar(15 + 7 * i, 6 + s, 3, 6, gold, milk);
    gem(23, 14 + s, 2, wine, red);
  } else if (k === 7) {
    bar(6, 24, 36, 16, umber, amber);
    const y = 14 + sin(0, 5);
    b(7, y, 34, 35 - y, ink);
    for (let i = 0; i < 5; i++) {
      b(9 + i * 6, y + 5, 4, 6, milk);
      b(11 + i * 6, 31, 3, 4, milk);
    }
    bar(5, y - 6, 38, 13, bronze, amber);
    bar(5, y + 3, 38, 4, amber, gold);
    for (const x of [11, 30]) bar(x, y - 4, 5, 10, gold, milk);
    gem(23, y + 4, 6, night, red);
    b(22, y + 1, 2, 6, ink);
    bar(5, 35, 38, 4, bronze, gold);
  } else if (k === 8) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 17; j++) {
        const h = 20 - Math.floor(j * (0.3 + sin(0, 1) * 0.72));
        b(24 + s * (7 + j), h, 2, 12 - j * 0.5 + (j % 5), ink);
        b(24 + s * (7 + j), h + 2, 1, 8 - j * 0.37 + (j % 4), "#aa328b");
      }
      line(24 + s * 6, 20, 24 + s * 9, 11, 3, ink);
    }
    oval(24, 26, 10, 10, ink);
    oval(24, 25, 8, 7, wine);
    for (const x of [17, 26]) {
      b(x, 21, 5, 4, rose);
      b(x + 1, 22, 3, 2, milk);
      b(x + 2, 28, 2, 4, milk);
    }
  } else {
    const king = k === 10;
    for (const s of [-1, 1]) {
      line(24 + s * 8, 14, 24 + s * 19, 9, 3, ink);
      line(24 + s * 19, 9, 24 + s * 20, 2, 1, gold);
      oval(24 + s * 13, 26, 9, 9, ink);
      oval(24 + s * 13, 25, 8, 7, king ? "#7435be" : green);
      bar(18 + s * 8, 36 + s * sin(0, 2), 10, 5, night, slate);
      if (king) line(24 + s * 16, 26, 24 + s * 20, 39, 2, "#9b62dd");
    }
    oval(24, 26, 13, 14, ink);
    oval(24, 16, 13, 12, king ? "#572485" : pine);
    oval(24, 17, 11, 8, ink);
    if (king) {
      gem(24, 16, 7, wine, red);
      star(24, 16, 4 + sin(), gold);
      bar(15, 5, 19, 4, bronze, gold);
      for (let i = 0; i < 3; i++) bar(15 + 8 * i, 1, 3, 5, gold, milk);
      gem(24, 30, 6, "#8c42ef", "#e586ff");
      star(24, 30, 3, milk);
    } else {
      for (const x of [16, 26]) {
        b(x, 14, 6, 4, gold);
        b(x + 2, 14, 2, 4, ink);
        b(x + 1, 20, 3, 5, milk);
      }
      bar(12, 28, 24, 10, bronze, amber);
      oval(24, 28, 12, 4, milk);
      for (const s of [-1, 1]) {
        line(24 + s * 18, 24, 24 + s * 8, 23 + s * sin(0, 5), 1, amber);
        oval(24 + s * 8, 23 + s * sin(0, 5), 2, 2, rose);
      }
    }
  }
  return c.canvas;
}
