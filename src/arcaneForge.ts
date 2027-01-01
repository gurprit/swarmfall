// Adapted from the Dungeon Deck Arcane Forge study. All effects are sampled
// from local time and a visual seed, independent of the gameplay RNG.
import type { Point } from "./game";
type Element = keyof typeof palettes;
type Options = {
  density?: number;
  speed?: number;
  size?: number;
  gravity?: number;
  charge?: boolean;
  core?: boolean;
  trail?: boolean;
  burst?: boolean;
  aftermath?: boolean;
  glow?: number;
  reduced?: boolean;
};
type Cast = {
  from: Point;
  to: Point;
  t: number;
  tier?: number;
  element: Element;
  seed?: number;
  colors?: string[];
};
type Emitter = Partial<
  Record<
    | "amount"
    | "rate"
    | "lifetime"
    | "angle"
    | "spread"
    | "radius"
    | "speed"
    | "drag"
    | "gravity"
    | "acceleration"
    | "size"
    | "variation"
    | "opacity"
    | "spin",
    number
  >
> & { loop?: boolean; shape?: string; pattern?: string };
export const elements: Element[] = [
  "physical",
  "fire",
  "storm",
  "fire",
  "ice",
  "arcane",
  "arcane",
  "physical",
  "shadow",
  "divine",
  "fire",
  "arcane",
  "divine",
  "shadow",
  "ice",
  "shield",
  "fire",
  "physical",
  "arcane",
];
export const palettes = {
  fire: ["#fffdea", "#ffe36c", "#ff8128", "#e53729", "#652940"],
  ice: ["#fbffff", "#abfff7", "#56dffb", "#4584da", "#333e92"],
  storm: ["#ffffff", "#bbf8ff", "#78adff", "#7350f6", "#471fa6"],
  arcane: ["#fff7ff", "#ffc6ff", "#e86aff", "#8f42f1", "#482590"],
  divine: ["#fffffc", "#fff5bb", "#ffdc68", "#ed9b47", "#8c4c35"],
  physical: ["#fffefb", "#fff2cd", "#ffae76", "#ac634b", "#554054"],
  shadow: ["#e9ffbf", "#adff86", "#47db99", "#485e83", "#24153e"],
  shield: ["#f7ffff", "#bcfff9", "#44e5dd", "#2698bd", "#365b95"],
};
const tau = 2 * Math.PI;
const { sin, cos, round, floor } = Math;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function rand(seed: number) {
  let h = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function dot(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  c.fillStyle = color;
  c.fillRect(
    round(x - r / 2),
    round(y - r / 2),
    Math.max(1, round(r)),
    Math.max(1, round(r)),
  );
}
function star(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y - r), 1, round(2 * r + 1));
  c.fillRect(round(x - r * 0.7), round(y), round(1.4 * r + 1), 1);
  if (r > 3) dot(c, x + 0.5, y + 0.5, 3, color);
}
function disk(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  c.fillStyle = color;
  for (let i = -floor(r); i <= floor(r); i++) {
    const w = round(Math.sqrt(r * r - i * i));
    c.fillRect(round(x) - w, round(y) + i, w * 2 + 1, 1);
  }
}
function halo(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  opacity: number,
) {
  if (opacity <= 0 || r < 1) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= clamp(opacity);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function ring(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  start = 0,
  span = tau,
  ratio = 1,
  sides = 64,
) {
  c.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = start + (span * i) / sides;
    c.lineTo(round(x + r * cos(a)) + 0.5, round(y + r * sin(a) * ratio) + 0.5);
  }
  c.strokeStyle = color;
  c.stroke();
}
function shard(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  r: number,
  p: string[],
) {
  c.save();
  c.translate(round(x), round(y));
  c.rotate(a);
  for (const sign of [-1, 1]) {
    c.beginPath();
    c.moveTo(-r * 0.46, 0);
    c.lineTo(0, sign * r * 0.24);
    c.lineTo(r, 0);
    c.fillStyle = sign < 0 ? p[0] : p[2];
    c.fill();
  }
  c.restore();
}

// Analytic emitter. Durations and rates are in local timeline units.
// Sample on demand instead of retaining a pool per overlapping cast.
export function emit(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  p: string[],
  seed: number,
  opt: Options = {},
  config: Emitter = {},
) {
  const {
    amount = 30,
    rate = 0,
    lifetime = 1,
    loop = false,
    angle = 0,
    spread = tau,
    radius = 0,
    speed = 65,
    drag = 0.5,
    gravity = 0,
    acceleration = 0,
    size = 3,
    variation = 0.65,
    opacity = 1,
    spin = 0,
    shape = "spark",
    pattern = "burst",
  } = config;
  const n = Math.min(240, Math.round(amount * (opt.density ?? 1)));
  for (let i = 0; i < n; i++) {
    const k = seed + 13 * i;
    const life = lifetime * (0.5 + 0.5 * rand(k));
    const age = time - (rate ? i / rate : 0);
    if (age < 0 || (!loop && age >= life)) continue;
    const u = (age % life) / life;
    const a =
      angle + spread * ((pattern === "ring" ? i / n : rand(k + 1)) - 0.5);
    const d =
      radius * Math.sqrt(rand(k + 2)) +
      speed *
        (opt.speed ?? 1) *
        (0.35 + 0.65 * rand(k + 3)) *
        u *
        (1 - 0.5 * drag * u) +
      (acceleration * u * u) / 2;
    const px = x + cos(a) * d,
      py = y + sin(a) * d + ((gravity + (opt.gravity ?? 0)) * u * u) / 2;
    const r =
      size *
      (opt.size ?? 1) *
      (1 + variation * (rand(k + 4) * 2 - 1)) *
      (1 - u * 0.8);
    const color = p[floor(u * p.length)];
    c.globalAlpha = clamp((1 - u * u) * opacity);
    if (shape === "shard") shard(c, px, py, a + spin * u, r, p);
    else if (shape === "star") star(c, px, py, r, color);
    else if (shape === "cloud") disk(c, px, py, r, color);
    else dot(c, px, py, r, color);
  }
  c.globalAlpha = 1;
}

const bursts = {
  fire: { amount: 48, gravity: -100, speed: 72 },
  ice: {
    amount: 23,
    shape: "shard",
    spin: 4,
    gravity: 110,
    speed: 86,
    size: 8,
  },
  storm: { amount: 40, shape: "star", speed: 105, lifetime: 0.65 },
  arcane: { amount: 24, pattern: "ring", speed: 85, shape: "star", size: 5 },
  divine: {
    amount: 30,
    angle: -tau / 4,
    spread: 2,
    shape: "star",
    radius: 22,
    size: 6,
  },
  physical: { amount: 24, gravity: 80, shape: "shard", size: 5, speed: 91 },
  shadow: { amount: 12, shape: "cloud", opacity: 0.46, size: 8, gravity: -65 },
  shield: { amount: 12, pattern: "ring", radius: 14, speed: 36, shape: "star" },
};
function bolt(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  X: number,
  Y: number,
  seed: number,
  p: string[],
  fork = true,
) {
  c.beginPath();
  c.moveTo(x, y);
  const count = fork ? 21 : 7;
  for (let i = 1; i < count; i++) {
    const px = x + ((X - x) * i) / count + (rand(seed + i) - 0.5) * 9;
    const py =
      y + ((Y - y) * i) / count + (rand(seed - i) - 0.5) * (fork ? 25 : 10);
    c.lineTo(px, py);
    if (fork && i % 5 === 0) {
      c.lineTo(px + 10, py - 14);
      c.lineTo(px + 8, py - 21);
      c.lineTo(px + 21, py - 31);
      c.moveTo(px, py);
    }
  }
  c.lineTo(X, Y);
  c.strokeStyle = p[3];
  c.lineWidth = fork ? 3 : 2;
  c.stroke();
  c.strokeStyle = p[0];
  c.lineWidth = 1;
  c.stroke();
}
function seal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  a: number,
  p: string[],
) {
  ring(c, x, y, r, p[2]);
  ring(c, x, y, r * 0.84, p[1], a, tau, 1, 3);
  ring(c, x, y, r * 0.84, p[2], a + Math.PI, tau, 1, 3);
  for (let i = 0; i < 6; i++)
    star(
      c,
      x + r * cos(a + (i * tau) / 6),
      y + r * sin(a + (i * tau) / 6),
      2,
      p[0],
    );
}

export function draw(
  c: CanvasRenderingContext2D,
  event: Cast,
  options: Options = {},
) {
  const { t, from, to, tier = 1, element, seed = 1, colors = [] } = event;
  if (t < 0 || t >= 1) return;
  const {
    charge = true,
    core = true,
    trail = true,
    burst = true,
    aftermath = true,
    glow = 1,
    reduced = false,
  } = options;
  const p = palettes[element] ?? palettes.arcane;
  const f = from.x,
    g = from.y,
    X = to.x,
    Y = to.y,
    s = 0.7 + 0.29 * tier;
  const u = clamp((t - 0.3) / 0.3),
    b = clamp((t - 0.6) / 0.4);
  const melee = element === "physical",
    ward = element === "shield",
    storm = element === "storm";
  c.save();
  c.lineWidth = 1;
  if (reduced) {
    if (t < 0.3 ? charge : t < 0.6 ? core : burst) {
      c.globalAlpha = 0.7 * sin(Math.PI * t);
      ring(
        c,
        t < 0.6 ? f : X,
        t < 0.6 ? g : Y,
        14 * s,
        p[1],
        0,
        tau,
        1,
        ward ? 6 : 32,
      );
      star(c, t < 0.6 ? f : X, t < 0.6 ? g : Y, 6, p[1]);
    }
    c.restore();
    return;
  }
  if (t < 0.3 && charge) {
    const q = t / 0.3;
    halo(c, f, g, 35 * s, p[2], glow * q);
    for (let i = 0; i < 14 * tier; i++) {
      const a = rand(seed + i) * tau + q * 1.7;
      const r = (1 - q) * (12 + rand(seed - i) * 40);
      dot(c, f + cos(a) * r, g + sin(a) * r, 1 + 2 * q, p[i % 3]);
    }
    disk(c, f, g, 8 * s * q, p[1]);
    star(c, f, g, 13 * s * q, p[0]);
    if (tier > 1) seal(c, f, g, (21 - 9 * q) * s, t * 4, p);
  }
  // One orbit per selected card, collapsing into the travelling nucleus.
  if (t < 0.6 && (t < 0.3 ? charge : trail)) {
    const v = storm ? Math.sqrt(u) : u * u;
    const x = f + (X - f) * v,
      y =
        g +
        (Y - g) * v -
        (storm || melee || ward ? 0 : sin(v * Math.PI) * 16 * s);
    colors.forEach((color, i) => {
      const a = (i * tau) / colors.length + t * 10;
      const r = s * (20 + 20 * Math.max(0, 1 - t * 4)) * (1 - u);
      ring(c, x, y, r, color, a - 0.68, 0.68, 0.72, 10);
      disk(c, x + r * cos(a), y + 0.72 * r * sin(a), 3, color);
      dot(c, x + r * cos(a), y + 0.72 * r * sin(a), 2, p[0]);
    });
  }
  if (t >= 0.3 && t < 0.6 && !melee && !ward) {
    const v = storm ? Math.sqrt(u) : u * u;
    const x = f + (X - f) * v,
      y = g + (Y - g) * v - (storm ? 0 : sin(v * Math.PI) * 16 * s);
    if (trail && storm) bolt(c, f, g, x, y, seed + floor(t * 22) * 41, p);
    if (trail && !storm) {
      for (let i = 32; i > 0; i--) {
        const k = i / 32,
          z = Math.max(0, v - k * 0.38);
        const dx = f + (X - f) * z,
          dy = g + (Y - g) * z - sin(z * Math.PI) * 16 * s;
        c.globalAlpha = 1 - k;
        disk(
          c,
          dx,
          dy + sin(k * 10 + t * 28) * 5 * k,
          (1 - k) * 7 * s,
          p[2 + floor(k * 2)],
        );
        dot(c, dx, dy + (rand(i + seed) - 0.5) * 32 * k, 2, p[1]);
      }
      c.globalAlpha = 1;
    }
    if (core) {
      halo(c, x, y, 30 * s, p[2], glow);
      if (element === "ice")
        shard(c, x, y, Math.atan2(Y - g, X - f), 15 * s, p);
      else if (element === "arcane") seal(c, x, y, 12 * s, t * 8, p);
      else {
        disk(c, x, y, 8 * s, p[2]);
        disk(c, x, y, 6 * s, p[1]);
        disk(c, x, y, 4 * s, p[0]);
        star(c, x, y, 12 * s, p[0]);
      }
    }
  }
  if (melee && t > 0.45 && t < 0.7 && core) {
    const a = (t - 0.45) * 16;
    for (let i = 0; i < 8; i++)
      ring(c, X, Y, 32 - i, p[i >> 1], a - 2 + i * 0.16, 2 - i * 0.15);
  }
  if (ward && t > 0.35 && core) {
    c.globalAlpha = clamp((1 - t) * 4);
    const r = 33 * clamp((t - 0.35) * 5);
    ring(c, X, Y, r, p[0], 0, tau, 1, 6);
    ring(c, X, Y, r * 0.87, p[2], 0, tau, 1, 6);
    halo(c, X, Y, r, p[2], glow * 0.6);
    c.globalAlpha = 1;
  }
  if (t >= 0.6 && burst) {
    halo(c, X, Y, 48 * s, p[2], glow * (1 - b) ** 2);
    if (b < 0.44) {
      const r = 1 - b / 0.44;
      star(c, X, Y, 27 * s * r, p[0]);
      disk(c, X, Y, r * 11 * s, p[0]);
      c.globalAlpha = r;
      ring(c, X, Y, (1 - r) * 42 * s, p[1]);
    }
    if (element === "ice") {
      for (let i = -3; i <= 3; i++)
        shard(
          c,
          X + i * 7,
          Y + 18,
          -tau / 4 + i * 0.21,
          (33 - Math.abs(i) * 5) * s * (1 - b),
          p,
        );
    }
    if (element === "divine") {
      c.fillStyle = p[1];
      c.globalAlpha = 0.55 * (1 - b);
      c.fillRect(X - 7 * s, 0, 14 * s, Y + 20);
      ring(c, X, Y - 20, 24, p[1], 0, tau, 0.24);
    }
    if (storm && b < 0.5) bolt(c, X - 22, 0, X, Y, seed + floor(b * 12), p);
    if (element === "arcane" || tier === 3) {
      c.globalAlpha = 1 - b;
      seal(c, X, Y, (17 + 18 * b) * s, t * 6, p);
    }
    emit(c, X, Y, b, p, seed, options, {
      ...bursts[element],
      amount: (bursts[element]?.amount ?? 24) * s,
    });
  }
  if (t >= 0.6 && aftermath) {
    c.globalAlpha = (1 - b) * 0.84;
    ring(c, X, Y + 22, 15 + 28 * b * s, p[2], 0, tau, 0.22);
    if (element === "fire")
      emit(c, X, Y + 8, b, ["#99402e", "#644051", "#535069"], seed, options, {
        shape: "cloud",
        rate: 19,
        gravity: -92,
        speed: 25,
        size: 6,
        opacity: 0.32,
      });
    else if (storm && b < 0.8)
      bolt(c, X - 20, Y + 16, X + 19, Y + 18, seed + floor(t * 18), p, false);
    else if (element === "ice")
      emit(c, X, Y + 20, b, p, seed, options, {
        shape: "cloud",
        size: 4,
        opacity: 0.28,
        spread: 0.35,
        angle: Math.PI,
      });
  }
  c.restore();
}
