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
  for (let j = 0; j < 54; j++) {
    const y = 214 + j * 0.4 + Math.sin(j * 0.13) * 4;
    box(335 - j, y, 1, 34 - j * 0.55 + Math.sin(j * 0.35) * 3, "#811d3d");
    box(335 - j, y, 1, 5, "#e7423a");
  }
  c.imageSmoothingEnabled = false;
  c.drawImage(defender(0, false), 294, 179, 88, 88);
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
  // Mossy masonry, fern clusters and small patches of luminous flowers.
  for (let i = 0; i < 490; i++) {
    const x = rnd() * 850,
      y = rnd() * 850;
    if (Math.hypot(x - 425, y - 425) < 60) continue;
    const stone = i % 6 === 0;
    for (let j = 0; j < 9; j++) {
      const a = x + 16 * rnd(),
        d = y + 9 * rnd(),
        h = 2 + rnd() * 4;
      b(a - 2, d, 6, 2, "#112635");
      if (stone) {
        b(a, d - h, 5, h, "#283b46");
        b(a, d - h, 4, 1, "#536069");
        b(a + 4, d - h + 1, 1, h, "#172937");
      } else {
        b(a, d - h, 2, h, "#204742");
        b(a - 1, d - h, 2, 2, "#39705a");
        b(a + 2, d - h + 1, 1, 2, "#528465");
        if (j % 3 === 0 && i % 4 === 0)
          b(a, d - h - 1, 2, 2, i % 8 ? "#bb8752" : "#69a89b");
      }
    }
  }
  for (let i = 0; i < 190; i++) {
    const x = rnd() * 850,
      y = rnd() * 850;
    if (Math.min(x, y, 850 - x, 850 - y) > 55) continue;
    for (let j = 0; j < 23; j++) {
      const w = 1 + (j % 8) + j * 0.25;
      b(x - w, y + j, 2 * w, 3, "#0b202d");
      b(x - w, y + j, 1.45 * w, 2, "#17403d");
      b(x - w, y + j, 3, 1, "#326154");
    }
  }
  const shade = c.createRadialGradient(425, 425, 245, 425, 425, 460);
  shade.addColorStop(0, "#0b102000");
  shade.addColorStop(1, "#070b22cc");
  c.fillStyle = shade;
  c.fillRect(0, 0, 850, 850);
  return c.canvas;
}

const ink = "#100f23",
  light = "#fff7ce",
  brass = "#eeb25b",
  steel = "#92a6bf",
  slate = "#47536d",
  mint = "#27e5bf";
const dyes = ["#f84e65", "#ff883d", "#d34564", "#b196e7", "#b2dc59", "#ff513c"];
export function sprite(i: number, f = 0, level = 1, running = true) {
  if (i === 6) return defender(f, running);
  const c = surface(26, 26),
    b = paint(c),
    t = (f * Math.PI) / 4,
    lift = Math.round(Math.sin(t)),
    color = i < 6 ? weapons[i].color : dyes[i - 7];
  function plate(
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
    shine = light,
  ) {
    b(x - 1, y - 1, w + 2, h + 2, ink);
    b(x, y, w, h, col);
    b(x, y, w - 1, 1, shine);
    b(x + w - 2, y + 1, 2, h - 1, "#22163466");
    b(x, y + h - 1, w, 1, "#20132c77");
  }
  b(5, 21, 16, 2, "#060c1aa0");
  b(8, 23, 10, 1, "#060c1a70");
  if (i < 6) {
    plate(5, 18, 16, 4, slate, steel);
    plate(7, 12, 12, 7, slate, steel);
    for (let j = 0; j < 3; j++) b(9 + j * 3, 14, 2, 4, j < level ? color : ink);
    for (const x of [5, 18]) {
      plate(x, 15 - level, 3, 6 + level, level === 3 ? brass : steel);
      if (level > 1) plate(x, 12 - level, 3, 3, color);
    }
    plate(5, 11, 16, 3, brass);
    if (i === 0) {
      for (let j = -7; j <= 7; j++) {
        const y = 5 + Math.floor((j * j) / 10);
        b(j + 12, y - 1, 3, 4, ink);
        b(j + 13, y, 1, 2, color);
        b(j + 13, 10, 1, 1, light);
      }
      plate(12, 3, 3, 9, brass);
      b(13, 1, 1, 8, light);
      b(11, 3, 5, 1, light);
    } else if (i === 1) {
      plate(8, 6, 10, 6, slate, steel);
      plate(6, 4, 14, 5, steel);
      b(7, 5, 12, 2, ink);
      b(9, 6, 8, 1, color);
      b(10 + lift, 2, 2, 2, brass);
      b(15, 1 - lift, 1, 1, light);
    } else if (i === 2) {
      b(11, 5, 4, 7, color);
      for (let j = 0; j < 3; j++)
        plate(7 + j, 10 - j * 3, 12 - 2 * j, 2, slate, color);
      plate(11, 1 + lift, 4, 4, color);
    } else if (i === 3) {
      for (const x of [7, 14]) {
        plate(x, 5, 5, 7, steel);
        b(x, 5, 5, 3, color);
        b(x + 1, 3, 3, 2, color);
        b(x + 2, 2, 1, 4, light);
        b(x + 1, 10, 3, 1, ink);
      }
    } else {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4 + t / 4,
          r = i === 4 ? 6 : 7,
          x = 12 + r * Math.cos(a),
          y = 6 + 5 * Math.sin(a);
        b(x - 1, y - 1, 4, 4, ink);
        b(x, y, 2, 2, color);
      }
      for (let j = -4; j <= 4; j++) {
        const w = 4 - Math.abs(j);
        b(12 - w, 6 + j, 2 * w + 2, 1, color);
        b(13 - w, 6 + j, w + 1, 1, i === 4 ? light : ink);
      }
    }
    return c.canvas;
  }
  const step = running ? Math.round(2 * Math.sin(t)) : 0;
  for (const side of [-1, 1]) {
    const x = side === 1 ? 14 : 8;
    plate(x, 18 + side * step, 4, 4, slate, steel);
  }
  c.translate(0, running ? -Math.abs(step) : Math.min(0, lift));
  const big = i === 9 || i === 12;
  if (i === 7 || i === 8 || i === 11) {
    for (const side of [-1, 1])
      for (let j = 0; j < 9; j++) {
        const y = 11 - j * (i === 8 ? 0.95 : 0.35) + Math.sin(t) * j * 0.45;
        b(12 + side * (5 + j), y, 2, 7 - j * 0.46, ink);
        b(12 + side * (5 + j), y + 1, 2, 4 - j * 0.38, color);
      }
  }
  plate(8, 11, 10, 8, color);
  b(11, 15, 4, 2, brass);
  if (big || i === 10) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? 2 : 18;
      plate(x, 10, 6, 6, color);
      plate(x + 1, 15 + step * side, 4, 5, slate, color);
    }
  }
  plate(big ? 6 : 7, 6, big ? 14 : 12, 9, color);
  if (i === 10 || i === 12) {
    plate(7, 4, 12, 5, slate, steel);
    b(12, 3, 2, 8, brass);
  }
  if (i === 11) {
    b(10, 3, 6, 2, color);
    b(12, 1, 2, 6, light);
  }
  if (i !== 8 && i !== 11)
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const x = 12 + side * (4 + j);
        b(x - 1, 7 - j, 4, 4, ink);
        b(x, 7 - j, 2, 2, i === 12 ? brass : color);
      }
  b(8, 9, 10, 4, ink);
  b(9, 10, 3, 2, light);
  b(14, 10, 3, 2, light);
  b(10, 13, 1, 2, light);
  b(15, 13, 1, 2, light);
  if (i === 10) plate(13, 13, 7, 7, slate, steel);
  if (i === 8) b(11, 5, 4, 3, brass);
  return c.canvas;
}

export function citadel(f: number) {
  const c = surface(68, 74),
    b = paint(c),
    t = (f * Math.PI) / 4;
  b(4, 59, 60, 6, "#091127aa");
  for (const x of [34, 13, 55]) {
    const y = x === 34 ? 20 : 37;
    b(x - 10, y, 20, 63 - y, ink);
    for (let j = y; j < 59; j += 4)
      for (let k = -8; k < 8; k += 4) {
        b(x + k, j, 4, 4, k < 0 ? "#7d90ac" : "#4e5979");
        b(x + k, j, 3, 1, k < 0 ? "#a9bfcd" : "#6a7995");
        b(x + k, j + 3, 4, 1, "#323955");
      }
    for (let j = 0; j < 12; j++) {
      b(x - j, y - 12 + j, 2 * j + 1, 2, ink);
      b(x - j + 1, y - 11 + j, j, 1, j % 3 ? "#298b8e" : "#63c8bc");
      b(x + 1, y - 11 + j, j, 1, "#23506b");
    }
    b(x - 10, y, 21, 2, brass);
    if (x !== 34) {
      b(x, y - 20, 1, 11, brass);
      for (let j = 0; j < 11; j++) {
        const a = y - 20 + Math.sin(t - j * 0.5);
        b(x + j, a, 1, 6 - j * 0.3, "#e04e36");
        b(x + j, a, 1, 1, "#ffab4a");
      }
    }
    for (const dx of [-4, 3]) {
      b(x + dx - 1, y + 4, 4, 9, ink);
      b(x + dx, y + 5, 2, 6, mint);
    }
    b(x - 10, 57, 20, 4, slate);
    b(x - 10, 57, 20, 1, steel);
  }
  b(23, 44, 22, 17, slate);
  b(25, 44, 18, 2, brass);
  b(28, 46, 12, 15, ink);
  b(30, 44, 8, 15, ink);
  for (let i = 0; i < 4; i++) b(29 + i * 3, 47, 1, 10, "#775847");
  for (let j = -6; j <= 6; j++) {
    const w = Math.floor((6 - Math.abs(j)) * 0.8);
    b(33 - w, 9 + j + Math.sin(t) * 2, w * 2 + 2, 1, mint);
    b(33 - w, 9 + j + Math.sin(t) * 2, w + 1, 1, light);
  }
  return c.canvas;
}

// A 44px portrait with a separate stride, armour, casting hand and head.
function defender(frame: number, running: boolean) {
  const c = surface(44, 44),
    b = paint(c),
    phase = (frame * Math.PI) / 4;
  const stride = running ? Math.round(2 * Math.sin(phase)) : 0;
  const bounce = running
    ? -Math.abs(stride)
    : Math.min(0, Math.round(Math.sin(phase)));
  const skin = "#c8784b",
    warm = "#e99a60",
    shadow = "#90432f",
    wine = "#78213a",
    red = "#bd3934",
    silk = "#f4633e",
    silver = "#dbf4ff",
    blue = "#32456a",
    mid = "#6789b0",
    hair = "#211c29",
    rim = "#0d0c19";
  function patch(x: number, y: number, w: number, h: number, col: string) {
    b(x - 1, y - 1, w + 2, h + 2, rim);
    b(x, y, w, h, col);
  }
  b(8, 39, 26, 2, "#060b19aa");
  b(12, 41, 18, 1, "#060b1966");
  for (const side of [-1, 1]) {
    const x = side < 0 ? 13 : 23,
      y = 36 + side * stride;
    patch(x, 31, 6, y - 29, blue);
    b(x + 1, 32, 3, y - 31, mid);
    patch(x - 1, y, 8, 4, blue);
    b(x - 1, y, 8, 1, brass);
    b(x, y + 1, 5, 2, steel);
    b(x, y + 1, 3, 1, silver);
  }
  c.translate(0, bounce);
  // Crimson mantle behind the overlapping breastplate and hip guards.
  for (let j = 0; j < 14; j++) {
    const y = 22 + j * 0.55 + Math.sin(phase - j * 0.45) * 1.6;
    b(14 - j, y, 1, 13 - j * 0.5, wine);
    b(14 - j, y, 1, 6 - j * 0.23, red);
    b(14 - j, y + 11 - j * 0.5, 1, 1, silk);
  }
  patch(10, 21, 22, 14, blue);
  for (const side of [-1, 1]) {
    const left = side < 0;
    for (let j = 0; j < 10; j++) {
      const x = left ? 11 + j : 30 - j,
        y = 23 + Math.floor(j * 0.5);
      b(x, y, 1, 9, mid);
      b(x, y, 1, 2, silver);
      b(x, y + 5, 1, 1, blue);
      b(x, y + 6, 1, 1, steel);
      b(x, y + 8, 1, 1, brass);
    }
    const hip = left ? 10 : 25;
    patch(hip, 32, 7, 4, blue);
    b(hip, 32, 7, 1, silver);
    b(hip, 33, 5, 2, mid);
    b(hip, 35, 7, 1, brass);
    const x = left ? 5 : 30,
      y = left ? 29 + stride : 27 - stride;
    patch(x, 23, 6, y - 20, blue);
    patch(x, y, 6, 5, mid);
    b(x, y, 6, 1, brass);
    b(x + 1, y + 1, 4, 1, silver);
    b(x, y + 3, 6, 1, blue);
    // Flared pauldrons with gilt rims and inset emeralds.
    const edge = left ? 2 : 28;
    for (let j = 0; j < 8; j++) {
      const inset = [3, 2, 1, 0, 0, 0, 1, 2][j];
      const w = 12 - inset * 2;
      b(edge + inset - 1, 19 + j, w + 2, 1, rim);
      b(
        edge + inset,
        19 + j,
        w,
        1,
        [brass, light, silver, steel, mid, blue, brass, rim][j],
      );
    }
    b(edge + 2, 22, 2, 2, silver);
    patch(edge + 4, 22, 4, 4, brass);
    b(edge + 5, 22, 2, 5, mint);
    b(edge + 4, 23, 4, 2, mint);
    b(edge + 5, 23, 1, 1, light);
  }
  const hand = 27 - stride;
  patch(35, hand - 7, 2, 14, "#a96432");
  b(35, hand - 6, 1, 12, brass);
  patch(33, hand - 7, 6, 2, brass);
  b(33, hand - 7, 5, 1, light);
  for (let j = -4; j <= 4; j++) {
    const w = Math.round((4 - Math.abs(j)) * 0.75);
    const y = hand - 12 + j + Math.round(Math.cos(phase));
    b(34 - w, y, 4 + 2 * w, 1, rim);
    b(35 - w, y, 2 + 2 * w, 1, mint);
    b(35 - w, y, 1 + w, 1, light);
  }
  b(34, hand + 1, 3, 3, steel);
  b(35, hand + 2, 2, 1, blue);
  // Rounded scalp, temples and ears.
  const widths = [
    5, 8, 9, 10, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10, 9, 8,
  ];
  widths.forEach((w, j) => {
    const y = 4 + j,
      x = 21 - w;
    if (!j) b(x - 1, y - 1, w * 2 + 2, 1, rim);
    b(x - 1, y, w * 2 + 2, 1, rim);
    b(x, y, w * 2, 1, shadow);
    b(x + 2, y, w * 2 - 3, 1, skin);
    if (j < 11) b(x + 4, y, 2 * w - 6, 1, warm);
  });
  b(16, 5, 7, 1, "#ffd294");
  b(14, 6, 4, 1, "#ffc186");
  patch(8, 15, 3, 5, skin);
  b(9, 16, 2, 2, shadow);
  b(13, 11, 6, 1, hair);
  b(25, 11, 5, 1, hair);
  // Anchor the jaw. Longer locks follow the gait with a delayed wave.
  const beard = [
    11, 11, 11, 11, 11, 10, 10, 10, 9, 9, 8, 8, 7, 7, 6, 5, 4, 3, 2, 1,
  ];
  beard.forEach((w, j) => {
    const t = Math.max(0, j - 4) / 15;
    const sway =
      t * (Math.sin(phase - t * 3) * (running ? 3 : 2) - (running ? 6 : 1));
    const center = 21 + Math.round(sway),
      x = center - w,
      y = 18 + j;
    b(x - 1, y, 2 * w + 2, 1, rim);
    b(x, y, 2 * w, 1, hair);
    for (const side of [-1, 1]) {
      const edge = side < 0 ? x : x + 2 * w - 1;
      b(edge, y, 1, 1, side < 0 ? "#676579" : "#484559");
      if (w > 3) {
        const strand =
          edge - side * Math.round(w * 0.32 + Math.sin(j * 0.6) * 0.8);
        b(strand, y, 1, 1, j % 7 < 4 ? "#858191" : "#524d61");
        b(strand - side, y, 1, 1, "#343144");
      }
    }
    if (j > 5 && w > 2) {
      b(center + Math.sin(j * 0.65), y, 1, 1, "#504759");
      b(center - 2, y, 1, 1, rim);
    }
    if (j < 4) b(14 + j, y, 16 - 2 * j, 1, skin);
  });
  b(17, 20, 11, 2, rim);
  b(16, 21, 3, 2, rim);
  b(26, 21, 3, 2, rim);
  b(20, 22, 5, 1, "#dd7757");
  b(21, 23, 3, 1, "#994638");
  b(21, 17, 3, 3, shadow);
  b(21, 17, 2, 2, warm);
  // Heavy black frames, clear lenses, and a travelling reflection.
  b(9, 13, 25, 2, rim);
  for (const x of [11, 23]) {
    b(x, 14, 10, 4, rim);
    b(x + 1, 17, 8, 2, rim);
    b(x + 2, 19, 6, 1, rim);
    b(x + 1, 14, 8, 3, "#a86d58");
    b(x + 2, 17, 6, 1, "#da956c");
    b(x + 2, 15, 6, 2, "#ffe7bb");
    b(x + 5, 14, 2, 3, rim);
    b(x + 1, 14, 2, 1, "#a2d4df");
    if (frame === 2) b(x + 2, 15, 1, 1, light);
  }
  return c.canvas;
}
