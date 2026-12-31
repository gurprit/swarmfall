import { weapons } from "./data";

const white = "#fffde1",
  aqua = "#62ffd9",
  violet = "#c69aff";

// Sample only the hit's clock and identity. The same hit can be redrawn at
// another camera depth without advancing particles or consuming game RNG.
export function drawImpact(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  k: number,
  age: number,
  seed: number,
  detail: boolean,
  combo?: string,
): void {
  if (scale <= 0 || age < 0 || age >= 0.42 || (!detail && age >= 0.12)) return;
  const tint = weapons[k].color;
  const t = age / 0.42,
    out = 1 - (1 - t) ** 3;
  const phase = ((seed & 15) * Math.PI) / 8;
  const side = seed & 1 ? 1 : -1;

  // Center each stamp on its projected position and snap both dimensions.
  function stamp(u: number, v: number, w: number, color: string, h = w) {
    const width = Math.max(1, Math.round(scale * w));
    const height = Math.max(1, Math.round(scale * h));
    c.fillStyle = color;
    c.fillRect(
      Math.round(x + u * scale - width / 2),
      Math.round(y + v * scale - height / 2),
      width,
      height,
    );
  }
  function glint(u: number, v: number, r: number, color: string) {
    stamp(u, v, r * 2, color, r * 0.6);
    stamp(u, v, r * 0.6, color, r * 2);
    stamp(u, v, r * 0.75, white);
  }
  // A faceted sliver, edge-on for one step as it rolls past the light.
  function shard(u: number, v: number, frame: number, r: number) {
    const flip = frame & 1,
      lean = frame & 2 ? -1 : 1;
    stamp(u, v, r * (flip ? 3 : 0.8), "#3385dd", r * (flip ? 0.8 : 3));
    stamp(u, v, r * (flip ? 1.8 : 2), "#65efff", r * (flip ? 1.3 : 1.7));
    stamp(u - lean * r * 0.5, v - r * 0.6, r * 0.75, "#efffff", r);
  }

  c.save();
  if (!detail) {
    glint(0, 0, 5, k === 6 ? aqua : tint);
    c.restore();
    return;
  }
  c.globalAlpha *= Math.min(1, (0.42 - age) / 0.08);

  if (k === 0) {
    // A through-cut followed by splinters.
    if (age < 0.21) {
      for (let i = -4; i <= 4; i++) {
        const d = i * 3.5 + t * 16;
        stamp(
          d * side,
          -d * 0.6,
          4,
          Math.abs(i) < 2 ? white : tint,
          5 - Math.abs(i),
        );
      }
    }
    if (age < 0.31) {
      stamp(side * out * 18, -out * 17, 3, white);
      stamp(side * out * 23, out * 3, 4, tint, 2);
      stamp(side * -out * 13, out * 11, 3, tint);
    }
  } else if (k === 1) {
    // Three tongues peel off a hot center and lift at different speeds.
    for (let i = -1; i <= 1; i++) {
      const u = i * (4 + out * 8) + 2 * Math.sin(phase + i * 3 + t * 10);
      const v = 4 - t * (27 - Math.abs(i) * 7 + side * i * 4);
      const w = (1 - t) * (10 - Math.abs(i) * 2) + 1;
      stamp(u, v, w, "#e74736");
      stamp(u + side * w * 0.17, v - w * 0.57, w * 0.63, tint, w);
      stamp(u, v, w * 0.58, t < 0.35 ? white : "#ffca46", w * 0.85);
      stamp(u - side * 3, v - 8 + i * 2, 3 - t, tint);
    }
  } else if (k === 2) {
    // The forks lose their roots first. Only separated terminal sparks remain.
    const cut = Math.floor(t * 11);
    for (let i = 0; i < 3; i++) {
      const a = phase + (i * Math.PI * 2) / 3;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      for (let j = cut; j <= 7; j++) {
        const off = j < 4 ? j : j - 6;
        stamp(
          dx * j * 3 - dy * off,
          dy * j * 3 + dx * off,
          j < 6 ? 4 : 3,
          j % 3 ? tint : white,
        );
      }
      if (cut < 4) {
        stamp(dx * 10 - dy * 6, dy * 10 + dx * 6, 3, "#d6ebff");
        stamp(dx * 11 - dy * 9, dy * 11 + dx * 9, 2, tint);
      } else stamp(dx * 23, dy * 23 + t * 5, 3 - t, white);
    }
  } else if (k === 3) {
    // Hot, radial fragments trailing short red exhaust steps.
    for (let i = 0; i < 6; i++) {
      const a = phase + (i * Math.PI) / 3;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const d = out * (i % 2 ? 17 : 23);
      for (let j = 0; j < 3; j++) {
        const r = d - j * 4 * (1 - t);
        stamp(
          dx * r,
          dy * r + t * t * 5,
          5 - 3 * t - j * 0.75,
          j === 0 ? white : j === 1 ? "#ffa149" : tint,
        );
      }
    }
  } else if (k === 4) {
    // Ground spread leads the vertical hop. Shards roll as they fall.
    const flight = Math.max(0, (t - 0.1) / 0.9);
    for (let i = -2; i <= 2; i++) {
      const u = i * (4 + 7 * Math.min(1, out * 2));
      const rise = 32 - 5 * Math.abs(i) + side * i * 2;
      const v = 8 - 4 * flight * (1 - flight) * rise + 6 * flight;
      shard(u, v, seed + i + Math.floor(t * 6), 4.2 - 2.3 * t);
    }
  } else if (k === 5) {
    // Counterpart to the expanding blast. Four hooked trails fold inward.
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        const a = phase + (i * Math.PI) / 2 + side * (t * 4 - j * 0.22);
        const r = 21 * (1 - t) + j * 1.8;
        stamp(
          Math.cos(a) * r,
          Math.sin(a) * r * 0.8,
          5 - j * 1.3,
          j === 0 ? "#ffe3ff" : j === 1 ? tint : "#884de1",
        );
      }
    }
    stamp(0, 0, 9 - 6 * t, "#261333");
  } else {
    // The defender's twin bolt colors separate into four-point stars.
    for (let i = 0; i < 4; i++) {
      const a = phase + (i * Math.PI) / 2 + side * t;
      const r = (i % 2 ? 19 : 24) * out;
      glint(
        Math.cos(a) * r,
        Math.sin(a) * r - 3 * t,
        6 - t * 5,
        i % 2 ? violet : aqua,
      );
    }
  }

  if (age < 0.085) glint(0, 0, 10 - age * 70, k === 6 ? aqua : tint);

  // Combo fragments trace a broken outer ring, outside the short contact flash.
  const cluster =
    combo === "Cluster destruction" || combo === "Cluster Destruction";
  if (combo === "Shatter" || combo === "Overload" || cluster) {
    for (let i = 0; i < 6; i++) {
      const a = phase + (i * Math.PI) / 3 + t * 0.4;
      const r = 13 + 15 * out;
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      if (combo === "Shatter")
        shard(u, v, i + Math.floor(t * 8), 3.5 - 1.5 * t);
      else if (combo === "Overload") {
        stamp(u + 2, v - 3, 3, aqua);
        stamp(u, v, 6, white, 3);
        stamp(u - 2, v + 3, 3, "#ffdc54");
      } else {
        stamp(u, v, 7 - t * 4, violet);
        stamp(u, v, 4 - t * 2, "#ffda6e");
        stamp(u * 0.76, v * 0.76, 3, tint);
      }
    }
  }
  c.restore();
}
