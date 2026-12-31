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
  c.drawImage(defender(0, false), 294, 147, 88, 120);
  for (let i = 0; i < 300; i++)
    box(rnd() * 576, 208 + rnd() * 116, 1, rnd() * 2, "#ff793caa");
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
  return c.canvas;
}

export type Mood =
  "calm" | "focused" | "fury" | "hurt" | "critical" | "charged";
// Attack keyframes are in sprite pixels, relative to the same origin as the
// face and robe. Keep the grip locked while the secondary motion cycles.
const attacks = {
  slash: [
    { lean: -2, dip: 2, drag: 4, grip: [34, 17], off: [7, 33] },
    { lean: 3, dip: 0, drag: -5, grip: [40, 24], off: [5, 25] },
    { lean: 1, dip: 2, drag: 3, grip: [35, 34], off: [9, 29] },
  ],
  cast: [
    { lean: -2, dip: 1, drag: 2, grip: [34, 30], off: [6, 24] },
    { lean: 2, dip: -1, drag: -4, grip: [39, 20], off: [5, 31] },
    { lean: 0, dip: 1, drag: 2, grip: [37, 27], off: [8, 33] },
  ],
} as const;
const crystalHeight = 16;
export function weaponAnchor(pose: "cast" | "slash", phase: 0 | 1 | 2) {
  const [x, y] = attacks[pose][phase].grip;
  // The sprite origin is 16 pixels down in the 44 x 60 sheet. It renders
  // at double scale from (-44, -76) before the facing transform.
  return {
    x: 2 * x - 44,
    y: 2 * (y - (pose === "cast" ? crystalHeight : 0)) - 44,
  };
}

export function defender(
  frame: number,
  running: boolean,
  mood: Mood = "calm",
  pose: "idle" | "cast" | "slash" = "idle",
  phase: 0 | 1 | 2 = 0,
  robe?: string,
) {
  const c = surface(44, 60),
    b = paint(c),
    cycle = (frame * Math.PI) / 4;
  const strike = pose === "idle" ? undefined : attacks[pose][phase];
  const lean = strike?.lean ?? 0,
    drag = strike?.drag ?? 0;
  c.translate(0, 16);
  const stride = running ? Math.round(2 * Math.sin(cycle)) : 0;
  const bounce = running
    ? -Math.abs(stride)
    : Math.min(0, Math.round(Math.sin(cycle)));
  const skin = "#c8784b",
    warm = "#e99a60",
    shadow = "#90432f",
    wine = "#78213a",
    red = "#bd3934",
    silk = "#f4633e",
    violet = robe ? "color-mix(in srgb," + robe + " 63%, #301b5a)" : "#7144ba",
    indigo = robe ? "color-mix(in srgb," + robe + " 28%, #15082e)" : "#352565",
    trim = robe ?? "#bd9aff",
    hair = "#211c29",
    rim = "#0d0c19";
  function patch(x: number, y: number, w: number, h: number, col: string) {
    b(x - 1, y - 1, w + 2, h + 2, rim);
    b(x, y, w, h, col);
  }
  b(8, 39, 26, 2, "#060b19aa");
  b(12, 41, 18, 1, "#060b1966");
  for (const side of [-1, 1]) {
    const x = side < 0 ? 12 : 23,
      y = 36 + side * stride;
    patch(x, y, 8, 4, "#442136");
    b(x, y, 8, 1, brass);
    b(x + 4, y + 1, 4, 1, "#bd6446");
  }
  c.translate(0, strike?.dip ?? bounce);
  // The cape opens behind the robe and ripples from the collar down.
  for (let j = 0; j < (drag < 0 ? 16 : 18); j++) {
    const wave = Math.sin(cycle - j * 0.4);
    const tail = 9 - Math.round(j * 0.45 + wave * 1.5);
    const x = strike
        ? Math.max(0, tail + lean + Math.round((drag * j) / 10))
        : tail,
      y = 21 + j;
    b(x, y, 34 - x, 1, wine);
    b(x, y, Math.max(2, 13 - x), 1, red);
    b(x, y, 2, 1, silk);
    if (j > 15) b(x, y, 11, 1, brass);
  }
  // Lean from the shoulders while keeping the hem over both boots.
  for (let j = 0; j < 16; j++) {
    const shift = Math.round(lean * (1 - j / 15));
    c.translate(shift, 0);
    const x = 11 - Math.floor(j * 0.22),
      y = 21 + j;
    b(x - 1, y, 44 - 2 * x, 1, rim);
    b(x, y, 42 - 2 * x, 1, indigo);
    b(x + 2, y, 5, 1, violet);
    b(36 - x, y, 3, 1, violet);
    b(x + 1, y, 1, 1, trim);
    b(40 - x, y, 1, 1, brass);
    if (j === 14) b(x, y, 42 - 2 * x, 1, brass);
    c.translate(-shift, 0);
  }
  function staff(x: number, tip: number, float = 0) {
    patch(x - 1, tip + 4, 2, 17, "#9d5335");
    b(x - 1, tip + 4, 1, 16, brass);
    patch(x - 3, tip + 5, 6, 2, brass);
    b(x - 3, tip + 5, 5, 1, light);
    for (let j = -4; j <= 4; j++) {
      const w = Math.round((4 - Math.abs(j)) * 0.75);
      const y = tip + j + float;
      b(x - w - 2, y, 4 + 2 * w, 1, rim);
      b(x - w - 1, y, 2 + 2 * w, 1, mint);
      b(x - w - 1, y, 1 + w, 1, light);
    }
  }
  if (!strike) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? 5 : 30;
      const y = side < 0 ? 28 + stride : 27 - stride;
      patch(x, 21, 7, Math.max(4, y - 18), violet);
      b(x, 21, 7, 2, brass);
      b(x + 1, 23, 5, 2, trim);
      patch(x - 1, y, 9, 3, indigo);
      b(x - 1, y, 9, 1, brass);
      b(x + 1, y + 1, 5, 2, mint);
      patch(x + 2, y + 4, 4, 3, skin);
      b(x + 2, y + 4, 4, 1, warm);
    }
    const hand = 28 - stride;
    staff(37, hand - 13, Math.round(Math.cos(cycle)));
    b(35, hand + 3, 3, 2, warm);
  } else c.translate(lean, 0);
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
      t * (Math.sin(cycle - t * 3) * (running ? 3 : 2) - (running ? 6 : 1));
    const center = 21 + Math.round(sway + drag * t * t),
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
  // The face is shared by the battlefield sprite and the live status portrait.
  const angry = mood === "fury" || mood === "charged";
  if (mood !== "calm") {
    for (const x of [11, 23]) {
      const left = x === 11;
      for (let j = 0; j < 8; j++) {
        const tilt = Math.floor((left ? j : 7 - j) / 3);
        b(x + j + 1, 11 + tilt, 1, 2, rim);
        if (angry)
          b(x + j + 1, 14 + tilt, 1, 2, mood === "charged" ? mint : "#ff983c");
      }
      if (mood === "hurt" || mood === "critical") {
        b(x + 1, 14, 8, 3, "#ab5742");
        b(x + 2, 16, 6, 1, rim);
        if (mood === "critical") b(x + 4, 15, 3, 2, "#ffe5af");
      }
    }
    if (angry || mood === "hurt") {
      b(18, 21, 9, 4, rim);
      b(19, 21, 7, 1, light);
      b(20, 24, 5, 1, "#ff7854");
    }
    if (mood === "critical" || mood === "hurt") {
      b(13, 20, 2, 2, "#ce4736");
      b(14, 22, 1, 2, "#ce4736");
      b(29, 12, 1, 3, "#95edff");
    }
  }
  // Crooked, star-embroidered hat with a jewelled band.
  for (let j = 0; j < 21; j++) {
    const y = j - 13,
      w = 2 + Math.floor(j * 0.53);
    const x =
      21 - Math.round((1 - j / 20) ** 2 * (13 + Math.sin(cycle) * 2 - drag));
    b(x - w - 1, y, 2 * w + 2, 1, rim);
    b(x - w, y, w * 2, 1, indigo);
    b(x - w, y, w, 1, violet);
    b(x - w, y, 2, 1, trim);
    if (j > 15) b(x - w, y, 2 * w, 1, j === 16 || j === 20 ? brass : wine);
  }
  for (const [x, y] of [
    [16, -5],
    [24, -1],
    [19, 1],
  ]) {
    b(x - 1, y, 3, 1, brass);
    b(x, y - 1, 1, 3, light);
  }
  for (let j = -18; j <= 18; j++) {
    const y = 7 - Math.floor((j / 10) ** 2);
    b(21 + j, y, 1, 5, rim);
    b(21 + j, y, 1, 1, brass);
    b(21 + j, y + 1, 1, 2, violet);
  }
  for (let j = -3; j <= 3; j++) {
    const w = 3 - Math.abs(j);
    b(22 - w, 5 + j, 2 * w + 2, 1, brass);
    b(23 - w, 5 + j, 2 * w, 1, mint);
  }
  b(22, 4, 1, 2, light);
  if (strike) {
    c.translate(-lean, -strike.dip);
    // Pivot the sleeves from the shoulders to the gauntlets. The long
    // cuffs turn with the arm and the hands cover the staff shaft.
    for (const side of [-1, 1]) {
      const [x, y] = side === 1 ? strike.grip : strike.off;
      const sx = (side === 1 ? 33 : 9) + lean,
        sy = 24 + strike.dip;
      const dx = x - sx,
        dy = y - sy;
      const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (const line of [true, false]) {
        for (let i = 0; i <= steps; i++) {
          const px = sx + Math.round((i * dx) / steps),
            py = sy + Math.round((i * dy) / steps);
          if (line) b(px - 4, py - 4, 8, 8, rim);
          else b(px - 3, py - 3, 6, 6, violet);
        }
      }
      b(sx - 3, sy - 3, 6, 1, brass);
      b(sx - 3, sy - 2, 5, 1, trim);
      const cx = x - Math.round((3 * dx) / steps),
        cy = y - Math.round((3 * dy) / steps);
      if (Math.abs(dx) > Math.abs(dy)) {
        patch(cx - 2, cy - 4, 4, 8, indigo);
        b(cx, cy - 4, 1, 8, brass);
        b(cx - 1, cy - 2, 2, 4, mint);
      } else {
        patch(cx - 4, cy - 2, 8, 4, indigo);
        b(cx - 4, cy, 8, 1, brass);
        b(cx - 2, cy - 1, 4, 2, mint);
      }
      if (side === 1 && pose === "cast") staff(x, y - crystalHeight);
      patch(x - 2, y - 2, 4, 4, skin);
      b(x - 2, y - 2, 4, 1, warm);
      b(x - 2, y + 1, 4, 1, shadow);
    }
  }
  return c.canvas;
}
