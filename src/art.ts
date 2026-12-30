import { weapons } from "./data";
export function surface(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
export function paint(c: CanvasRenderingContext2D) {
  return (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  };
}
export function title() {
  const c = surface(576, 324),
    box = paint(c);
  let seed = 37;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = c.createLinearGradient(0, 0, 0, 260);
  ["#15132f", "#39265a", "#a44b70", "#ff8252", "#ffc066", "#8d4264"].forEach(
    (s, i) => sky.addColorStop(i / 5, s),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 576, 324);
  for (let i = 0; i < 420; i++)
    box(rnd() * 576, rnd() * 113, 1, 1, "#ffd8ad88");
  const glow = c.createRadialGradient(419, 126, 30, 419, 126, 166);
  glow.addColorStop(0, "#ffd779");
  glow.addColorStop(1, "#ff642500");
  c.fillStyle = glow;
  c.fillRect(0, 0, 576, 285);
  for (let y = -63; y <= 63; y++) {
    const w = Math.round(Math.sqrt(63 ** 2 - y * y));
    box(419 - w, 126 + y, w * 2, 1, y < 19 ? "#fff3b2" : "#ffdf88");
  }
  for (let i = 0; i < 62; i++) {
    const x = rnd() * 620 - 35,
      y = rnd() * 145,
      w = rnd() * 62;
    if (Math.abs(x - 419) < 58) continue;
    for (let j = 0; j < 13; j++)
      box(
        x + rnd() * w,
        y - rnd() * 10,
        w * rnd(),
        1 + rnd() * 4,
        y < 72 ? "#42235866" : "#b84e6066",
      );
    box(x, y, w * 1.5, 1, "#ffbd7e88");
  }
  function pine(x: number, y: number, h: number, s: string) {
    box(x - 1, y - h, 2, h, s);
    for (let j = 2; j < h * 0.84; j += 2) {
      const w = j * (0.11 + rnd() * 0.15);
      box(x - w, y - h + j, 2 * w, 2, s);
    }
  }
  for (let layer = 0; layer < 5; layer++) {
    const s = ["#b75a66", "#893e5c", "#572c52", "#301f43", "#18162f"][layer];
    let drift = 0;
    for (let x = 0; x < 576; x++) {
      drift = drift * 0.93 + rnd() * 4 - 2;
      const y =
        162 +
        layer * 26 +
        Math.sin(x * 0.033 + layer * 4) * 13 +
        Math.sin(x * 0.079) * 5 +
        drift -
        Math.abs(x - 356) * 0.16;
      box(x, y, 1, 325 - y, s);
      if (layer >= 2 && rnd() < 0.32)
        pine(x, y + 4, 5 + rnd() * layer ** 2 * 2, s);
    }
  }
  const ink = "#21152f";
  for (let x = 330; x < 531; x++) {
    const y =
      176 + Math.abs(x - 426) * 0.89 + rnd() * 8 + Math.sin(x * 0.4) * 4;
    box(x, y, 1, 324 - y, ink);
    box(x, y, 1, rnd() * 44, "#49203e");
  }
  function spire(x: number, y: number, w: number) {
    box(x - w, y, w * 2, 205 - y, "#381b38");
    box(x, y, w, 205 - y, ink);
    box(x - w, y, 2, 204 - y, "#783049");
    for (let j = 0; j < w * 3; j++) {
      const a = Math.floor(j * 0.43);
      box(x - a, y - w * 3 + j, a * 2 + 1, 1, ink);
      box(x - a, y - w * 3 + j, 1, 1, "#803348");
    }
    box(x, y - w * 3 - 8, 1, 10, ink);
    for (let j = 0; j < 18; j++)
      box(
        x - j,
        y - w * 3 - 7 + Math.sin(j * 0.4) * 2,
        1,
        5 - j * 0.21,
        "#a92840",
      );
    for (let j = y + 5; j < 181; j += 13)
      for (let a = -1; a <= 1; a++)
        if (rnd() < 0.72) box(x + a * 4 - 1, j, 2, 5, "#ffad55");
    box(x - w - 2, y, w * 2 + 4, 3, ink);
  }
  spire(396, 134, 7);
  spire(435, 114, 8);
  spire(416, 100, 13);
  spire(456, 148, 6);
  box(381, 155, 78, 41, ink);
  for (let j = 0; j < 80; j += 6) box(381 + j, 151, 4, 6, ink);
  spire(382, 146, 8);
  spire(449, 139, 10);
  spire(408, 143, 7);
  for (let j = 0; j < 20; j++)
    box(427 - j * 0.36, 163 + j, 2 + j * 0.72, 1, "#ff9345");
  for (let j = 0; j < 19; j++) {
    const x = 325 + rnd() * 192,
      y = 44 + rnd() * 98;
    if (Math.abs(x - 415) < 33) continue;
    box(x, y, 3, 1, ink);
    box(x + 3, y + 1, 2, 1, ink);
    box(x + 5, y - 1, 2, 2, ink);
  }
  for (let x = 0; x < 576; x++) {
    const y =
      258 +
      Math.min(42, Math.abs(x - 338) * 0.65) +
      rnd() * 5 +
      Math.sin(x * 0.14) * 3;
    box(x, y, 1, 80, "#0c0e20");
    box(x, y, 1, 2 + rnd() * 4, "#572440");
    if (x > 490 && rnd() < 0.16) pine(x, y, 50 + rnd() * 124, "#0c0e20");
  }
  // Traveller on the near ridge
  box(328, 227, 8, 34, ink);
  box(343, 228, 7, 34, ink);
  box(327, 211, 22, 33, "#131126");
  for (let j = 0; j < 54; j++) {
    const y = 214 + j * 0.4 + Math.sin(j * 0.13) * 4;
    box(335 - j, y, 1, 34 - j * 0.55 + Math.sin(j * 0.35) * 3, "#811d3d");
    box(335 - j, y, 1, 5, "#e7423a");
  }
  box(331, 195, 16, 17, ink);
  box(334, 192, 11, 4, ink);
  box(346, 198, 3, 11, "#71304a");
  box(341, 202, 8, 2, "#ffcc6d");
  box(328, 211, 22, 5, "#fa5534");
  for (let j = 0; j < 39; j++) {
    box(349 + j * 0.62, 229 - j, 4, 1, "#e58255");
    box(349 + j * 0.62, 229 - j, 2, 1, "#fff1bd");
  }
  for (let j = 0; j < 17; j++) box(345 + j, 216 + j * 0.65, 2, 3, "#ffb54b");
  for (let i = 0; i < 300; i++)
    box(rnd() * 576, 208 + rnd() * 116, 1, rnd() * 2, "#ff793caa");
  return c.canvas;
}
export function terrain() {
  const c = surface(850, 850),
    b = paint(c);
  b(0, 0, 850, 850, "#1e3339");
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++)
    b(
      rnd() * 850,
      rnd() * 850,
      4 + rnd() * 13,
      3 + rnd() * 9,
      rnd() < 0.5 ? "#14283a33" : "#40605227",
    );
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 850,
      y = rnd() * 850;
    b(x, y, 3, 1, "#122633");
    b(x, y - 2, 1, 2, "#436052");
    b(x + 2, y - 1, 1, 1, "#344e49");
    if (i % 39 === 0) b(x, y, 1, 1, "#ffd073");
  }
  for (let i = -40; i <= 40; i++)
    for (let j = -40; j <= 40; j++) {
      const r = Math.hypot(i, j);
      if (
        (r < 6 ||
          Math.abs(r - 12) < 0.8 ||
          Math.abs(r - 25) < 0.65 ||
          Math.abs(i - j) < 2 ||
          Math.abs(i + j) < 2) &&
        rnd() < 0.79
      ) {
        const x = 420 + i * 10,
          y = 420 + j * 10;
        b(x, y, 10, 10, "#142435");
        b(x, y, 9, 8, rnd() < 0.5 ? "#344150" : "#303d49");
        b(x, y, 9, 1, "#425362");
      }
    }
  return c.canvas;
}
const patterns = [
  [
    "..y.....y..",
    "..yyy.yyy..",
    "..ywwwwwy..",
    "...kkkkk...",
    "..ywwwwwy..",
    "..y.....y..",
  ],
  [
    "....yww...",
    "...yy.....",
    "..kkkkkk..",
    ".kwwyyyyk.",
    "kyyyyyyyyk",
    "kyyyyyyyyk",
    ".kkkkkkkk.",
  ],
  [
    "....w....",
    "...ywy...",
    "..ywwwy..",
    "...ywy...",
    "..kkkkk..",
    ".yyyyyyy.",
    "...www...",
    ".yyyyyyy.",
  ],
  [
    "....w....",
    "...ywy...",
    "..yywyy..",
    "..ywwwy..",
    "..ywwwy..",
    ".yyyyyyy.",
    "yy.kkk.yy",
    "...ywy...",
  ],
  [
    "....y....",
    ".y..w..y.",
    "..ywwwy..",
    "yywwwwwyy",
    "..ywwwy..",
    ".y..w..y.",
    "....y....",
  ],
  [
    "..yyyyy..",
    ".yw...wy.",
    "yy.....yy",
    "y..ywy..y",
    "yy.....yy",
    ".yw...wy.",
    "..yyyyy..",
  ],
  [
    "...yyyy..",
    "..ywwwyy.",
    "..ykkkkk.",
    "..ykykyk.",
    ".yyyyyyy.",
    "yy.www.yw",
    "y.ywwwy.w",
    "..kk.kk..",
  ],
  ["y.....y", ".yyyyy.", "yykwkyy", "y.yyy.y", ".y...y."],
  ["y......y", "yy....yy", ".yyyyyy.", "..ywwy..", "...yy...", "...yy..."],
  [
    "yy.....yy",
    "yyyyyyyyy",
    "yykwwwkyy",
    "yyyyyyyyy",
    ".yy...yy.",
    "yyy...yyy",
  ],
  [
    "..wwwww..",
    ".wyyyyyw.",
    "yykkkkkyy",
    "yyywwwyyy",
    ".yyyyyyy.",
    "..yy.yy..",
  ],
  ["...y...", "..yyy..", ".yywyy.", "yywwwyy", "..ywy..", ".yy.yy.", "y.....y"],
  [
    "y...w...y",
    "yy.ywy.yy",
    "yyyyyyyyy",
    "yykkkkkyy",
    "yyywwwyyy",
    "kyyyyyyyk",
    "yy.yyy.yy",
    "yy.....yy",
  ],
];
export function sprite(i: number) {
  const c = surface(20, 20),
    b = paint(c),
    color =
      weapons[i]?.color ??
      ["#f65a63", "#ff9b4b", "#ca456d", "#b8a2ca", "#9ace54", "#ff424f"][i - 7];
  if (i < 6) {
    b(3, 11, 14, 8, "#121424");
    b(4, 12, 12, 5, "#607084");
    b(5, 14, 10, 2, color);
  }
  const rows = patterns[i];
  for (const outline of [true, false])
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        const a = x + Math.floor((20 - row.length) / 2),
          d = y + (i < 6 ? 4 : 6);
        if (outline) b(a - 1, d - 1, 3, 3, "#0c0e20");
        else
          b(
            a,
            d,
            1,
            1,
            ch === "w"
              ? "#fff4d1"
              : ch === "k"
                ? "#201b33"
                : i === 6 && y > 3
                  ? "#27e5bf"
                  : color,
          );
      }),
    );
  return c.canvas;
}
