import { weapons } from "./data";
import { tools, lodge } from "./forgeArt";

type Brush = ReturnType<typeof tools>;
const ink = "#100e23",
  dark = "#27213d",
  iron = "#51476b",
  steel = "#94a5c9",
  ice = "#d6f3ff",
  white = "#fffbea",
  bronze = "#98402f",
  copper = "#ef8039",
  gold = "#ffd462",
  teal = "#218ca9",
  ruby = "#d62a4c";

// Facets meet at the offset ridge. Use the same cut for the frozen spires
// and the much larger floating prism.
function crystal(
  { b }: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  shades: string[],
) {
  for (let row = -h; row <= h; row++) {
    const half = Math.round(w * (1 - Math.abs(row) / h));
    const ridge = x - Math.round(half * 0.35);
    b(x - half - 1, y + row, half * 2 + 3, 1, ink);
    b(x - half, y + row, half * 2 + 1, 1, shades[row < 0 ? 1 : 2]);
    b(x - half, y + row, ridge - x + half + 1, 1, shades[row < 0 ? 0 : 1]);
    if (row < 0) b(ridge, y + row, 1, 1, white);
  }
}

function saw(
  { gem, line, oval, bar, t }: Brush,
  x: number,
  y: number,
  r: number,
) {
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + t / 2;
    const u = x + Math.cos(a) * (r - 3),
      v = y + Math.sin(a) * (r - 3);
    const tx = x + Math.cos(a + 0.21) * r,
      ty = y + Math.sin(a + 0.21) * r;
    line(u, v, tx, ty, 2, ink);
    line(u, v, tx, ty, 1, i % 3 ? steel : white);
  }
  oval(x, y, r - 3, r - 3, ink);
  oval(x, y, r - 4, r - 4, ice);
  oval(x, y, r - 5, r - 5, steel);
  oval(x, y, r - 7, r - 7, iron);
  oval(x, y, r - 8, r - 8, dark);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + t / 2;
    const tx = x + Math.cos(a) * (r - 6),
      ty = y + Math.sin(a) * (r - 6);
    line(x, y, tx, ty, 1, steel);
    line(x, y, tx, ty, 0, ice);
  }
  gem(x, y, 4, bronze, copper);
  bar(x - 1, y - 1, 3, 3, gold, white);
}
export function wheel(frame: number) {
  const a = tools(frame);
  saw(a, 24, 24, 20);
  return a.c.canvas;
}

// All towers share a 48px tile and a common contact row. Each upgrade
// changes the masonry, crest or moving parts as well as the rank lights.
export function towerSprite(k: number, frame: number, l: number) {
  const a = tools(frame);
  const { c, b, t, f, sin, line, bar, oval, star, gem } = a;
  const tint = weapons[k].color;
  const trim = l >= 3 ? gold : steel,
    shade = l >= 3 ? bronze : iron;
  const y = 15 + sin();
  if (k === 7) lodge(a, l);
  else {
    // Bevelled granite, stepped piers, lit windows and a moving power gauge.
    bar(6, 37, 36, 4, dark, steel);
    bar(9, 33, 30, 5, iron, steel);
    bar(11, 23, 26, 12, iron, steel);
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 4; j++)
        b(
          11 + 6 * j + (row % 2) * 2,
          25 + row * 3,
          5,
          2,
          j % 2 ? dark : "#393254",
        );
    for (const side of [-1, 1]) {
      const x = 24 + side * 13;
      bar(x - 3, 25, 6, 12, shade, trim);
      bar(x - 4, 33, 8, 4, iron, trim);
      b(x - 1, 26, 2, 6, ink);
      b(x - 1, 27, 2, 2 + (f % 4), tint);
      if (l >= 2) {
        bar(x - 3, 19, 6, 7, shade, trim);
        gem(x, 23, 2, dark, tint);
      }
    }
    bar(8, 21, 32, 4, shade, trim);
    bar(16, 24, 16, 10, dark, shade);
    for (let i = 0; i < 3; i++) {
      const x = 19 + i * 4;
      b(x, 26, 3, 7, ink);
      b(x, 28 + sin(i), 2, 4 - sin(i), tint);
      b(x, 27 + sin(i), 2, 1, white);
    }
    if (k === 0) {
      // Gilded ballista, flexing limbs and sliding quarrel.
      const pull = Math.round((1 + sin()) * 2);
      for (const s of [-1, 1]) {
        const end = 24 + s * 17;
        line(end, 18, 24, 18 + pull, 0, ice);
        for (let i = 0; i < 17; i++) {
          const h = Math.round(8 + (i * i) / 26);
          b(23 + i * s, h - 1, 3, 6, ink);
          b(24 + i * s, h, 1, 4, bronze);
          b(24 + i * s, h, 1, 2, gold);
        }
        gem(end, 19, 3, bronze, copper);
        if (l >= 2) bar(23 + s * 7, 6 + pull, 3, 13, bronze, gold);
      }
      bar(21, 8, 7, 16, bronze, gold);
      bar(23, 4 + pull, 3, 15, steel, white);
      for (let i = 0; i < 5; i++)
        b(24 - i, 2 + pull + i, 1 + i * 2, 1, i === 4 ? copper : white);
      gem(24, 22, 3, bronze, gold);
    } else if (k === 1) {
      for (let i = 0; i < 5; i++) {
        const p = (f + i * 3) % 8;
        b(13 + i * 5 + sin(i, 2), 10 - p, 2, 2, p > 5 ? ruby : gold);
      }
      for (const s of [-1, 1]) gem(24 + s * 12, 19, 5, bronze, copper);
      bar(14, 10, 21, 12, dark, steel);
      for (let j = 0; j < 3; j++) bar(16 + j * 6, 13, 3, 8, bronze, copper);
      oval(24, 11, 14, 7, ink);
      oval(24, 10, 13, 6, steel);
      oval(24, 11, 11, 5, iron);
      oval(24, 11, 9, 4, ink);
      oval(24, 12, 7, 2 + sin(), ruby);
      oval(24, 13, 5, 1, gold);
      star(26 + sin(1, 3), 10, 2 + sin(), white);
    } else if (k === 2) {
      for (const s of [-1, 1]) {
        const x = 24 + s * 14;
        bar(x - 1, 11, 3, 11, iron, steel);
        gem(x, 11, 3, teal, ice);
        const v = 13 + sin(s, 3);
        line(x, 11, 24 + s * 8, v, 1, "#5743dd");
        line(24 + s * 8, v, 24, 6, 1, "#5743dd");
        line(x, 11, 24 + s * 8, v, 0, white);
        line(24 + s * 8, v, 24, 6, 0, white);
      }
      bar(21, 5, 7, 18, teal, ice);
      for (let i = 0; i < 3; i++)
        bar(
          16 + i,
          19 - i * 4,
          17 - i * 2,
          3,
          iron,
          (i + f) % 3 ? tint : white,
        );
      gem(24, 6, 5, "#513bd7", tint);
      star(24, 6, 3 + sin(), white);
    } else if (k === 3) {
      for (const s of [-1, 1, 0]) {
        const x = 24 + s * 10,
          h = 3 + Math.abs(s) * 5 + sin(s);
        for (let j = 0; j < 6; j++) b(x - j, h + j, 2 * j + 1, 2, ink);
        bar(x - 4, h + 6, 9, 13, steel, white);
        for (let j = 0; j < 5; j++) b(x - j, h + j + 1, 2 * j + 1, 1, ruby);
        b(x - 2, h + 3, 2, 2, white);
        b(x - 3, h + 7, 3, 8, ice);
        bar(x - 4, h + 10, 9, 3, ruby, tint);
        gem(x, 22, 3, ink, f % 4 === 0 ? white : ruby);
      }
      bar(8, 23, 32, 3, dark, steel);
    } else if (k === 4) {
      for (const s of [-1, 1]) {
        crystal(a, 24 + s * 11, 17 + sin(s, 2), 5, 9, [ice, tint, teal]);
        star(24 + s * 15, 9 + sin(s, 3), 2, white);
      }
      crystal(a, 24, y - 1, 8, 13, [ice, "#37d6fa", "#3364dc"]);
      star(22, y - 5, 3 + sin(), white);
      for (let j = 0; j < 4; j++)
        b(
          24 + 16 * Math.cos(t + j * 1.57),
          18 + 4 * Math.sin(t + j * 1.57),
          2,
          2,
          white,
        );
    } else if (k === 5) {
      for (const s of [-1, 1]) {
        line(24 + s * 9, 22, 24 + s * 16, 10, 2, ink);
        line(24 + s * 9, 22, 24 + s * 16, 10, 1, gold);
      }
      gem(24, y, 11, "#762ddd", tint);
      oval(24, y, 8, 8, ink);
      for (let j = 0; j < 44; j++) {
        const angle = (j * Math.PI) / 22;
        const x = 16 * Math.cos(angle);
        if (j < 22 || Math.abs(x) > 9)
          b(
            23 + x,
            y + 4 * Math.sin(angle) - x * 0.3,
            3,
            2,
            (j + f * 2) % 11 < 4 ? white : tint,
          );
      }
      star(
        24 + 16 * Math.cos(t),
        y + 6 * Math.sin(t) - 4 * Math.cos(t),
        3,
        gold,
      );
    } else if (k === 8) {
      for (const s of [-1, 1]) {
        const x = 24 + s * 14;
        bar(x - 2, 9, 5, 15, iron, steel);
        bar(x - 3, 8, 7, 4, bronze, gold);
        b(x - 1, 12, 2, 6, tint);
        const p = (f + (s === 1 ? 4 : 0)) % 8;
        oval(x + sin(s, 2), 7 - p, 1 + (p % 2), 1 + (p % 2), tint);
      }
      oval(24, 15, 12, 13, ink);
      oval(24, 15, 11, 12, "#22756e");
      oval(24, 15, 9, 11, "#79d54b");
      oval(24, 13, 8, 8, tint);
      gem(24 + sin(0, 2), 13, 6, "#581991", "#cb7eff");
      oval(25 + sin(0, 2), 13, 2, 4, ink);
      b(22 + sin(0, 2), 9, 3, 3, white);
      b(16, 8, 2, 5, white);
      bar(10, 21, 28, 4, bronze, gold);
      for (let j = 0; j < 4; j++) {
        const h = 3 + sin(j, 2);
        b(13 + j * 7, 21, 4, h, tint);
        oval(15 + j * 7, 21 + h, 1, 2, "#73e24e");
      }
    } else if (k === 9) {
      for (let i = 0; i < 8; i++) {
        const a = t / 2 + (i * Math.PI) / 4;
        line(
          24 + 9 * Math.cos(a),
          14 + 9 * Math.sin(a),
          24 + 14 * Math.cos(a),
          14 + 14 * Math.sin(a),
          1,
          i % 2 ? gold : copper,
        );
      }
      gem(24, 14, 10, ruby, copper);
      gem(24, 14, 7, gold, white);
      star(24, 14, 4 + sin(), gold);
      for (const s of [-1, 1]) {
        line(24 + s * 6, 24, 24 + s * 15, 15, 2, bronze);
        line(24 + s * 6, 23, 24 + s * 15, 14, 1, gold);
        gem(24 + s * 15, 14, 3, ruby, copper);
      }
    } else if (k === 17) {
      saw(a, 24, 14, 13);
      for (const x of [8, 34]) bar(x, 17, 6, 9, bronze, gold);
    } else if (k === 18) {
      const colors = ["#ff85da", "#f75ac5", "#8629b1"];
      crystal(a, 24, y - 1, 10, 12, colors);
      for (const s of [-1, 1]) {
        crystal(a, 24 + s * 13, 17 + sin(s, 2), 4, 7, [
          white,
          s > 0 ? "#63fffb" : gold,
          tint,
        ]);
        line(24 + s * 14, 23, 24 + s * 7, 23, 1, gold);
        line(24 + s * 9, 22, 24 + s * 6, 18, 1, gold);
      }
      star(23, y - 3, 3 + sin(), white);
    }
  }
  if (l >= 4) {
    for (const s of [-1, 1]) {
      const x = 24 + s * 18;
      for (let i = 0; i < 3; i++) {
        const u = x + s * i;
        bar(u - 1, 25 - i * 3, 3, 11 - i * 2, bronze, gold);
      }
      gem(x, 28, 3, dark, tint);
      if (l === 5) {
        crystal(a, x, 10 + sin(s, 2), 3, 6, [white, tint, bronze]);
        star(x, 17, 2, gold);
      }
    }
  }
  for (let j = 0; j < l; j++) {
    const x = 24 + (j - (l - 1) / 2) * 5;
    b(x - 2, 37, 5, 4, ink);
    b(x - 1, 38, 3, 2, l === 5 ? gold : tint);
  }
  return c.canvas;
}
