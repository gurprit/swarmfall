import { paint } from "./art";
import type { Projected } from "./projection";
type Pen = CanvasRenderingContext2D;

// Project the two ends independently so a fan also works up the horizon.
export function spectrum(
  c: Pen,
  a: Projected,
  b: Projected,
  age: number,
  width: number,
  detail: boolean,
) {
  const length = Math.hypot(b.y - a.y, b.x - a.x);
  const w = Math.min(18, width * a.scale * 0.54) * (1 - age / 0.42);
  const rect = paint(c);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  rect(0, -w * 1.6, length, w * 3.2, "#d856ff4a");
  rect(0, -w, length, w * 0.7, "#ff4ab4");
  rect(0, w * 0.3, length, w * 0.7, "#59faff");
  rect(0, -w * 0.55, length, w * 1.1, "#fffcf2");
  if (detail) {
    for (let j = 0; j < 12; j++) {
      const x = ((j / 12 + age * 2) % 1) * length;
      const side = j % 2 ? 1 : -1;
      rect(
        x,
        side * (w + Math.sin(j + age * 18) * 6),
        3 + (j % 4) * 2,
        2,
        j % 3 ? "#ffe682" : "#fff",
      );
    }
    for (const x of [0, length]) {
      rect(x - 1, -w * 2, 3, w * 4, "#fff9b0");
      rect(x - 9, -1, 18, 3, "#fff");
    }
  }
  c.restore();
}

export function sunPillar(c: Pen, p: Projected, age: number, detail: boolean) {
  const rect = paint(c);
  const t = age / 0.42,
    r = (detail ? 38 : 16) * p.scale * (1 - t);
  c.save();
  c.translate(p.x, p.y);
  // A tapered pillar from above and two hot bands at the impact point.
  for (const [width, col] of [
    [1.6, "#ff481935"],
    [1, "#ff7c30aa"],
    [0.68, "#ffda46"],
    [0.35, "#fffce6"],
  ] as const)
    rect(-r * width, -p.y, r * width * 2, p.y, col);
  rect(-r * 2, -6, r * 4, 8, "#ff9a21");
  rect(-r * 1.75, -5, r * 3.5, 5, "#fffcca");
  if (detail)
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? -1 : 1) * r * (0.85 + (i % 5) * 0.28);
      const y = -((i * 77 + t * 350) % 390);
      rect(x, y, 2 + (i % 3), 8 + (i % 4) * 8, i % 2 ? "#ffce59" : "#fff6ae");
    }
  c.restore();
}
