import { paint, surface } from "./art";

// A square cut repeats after a quarter turn. Each horizontal slice shares
// one axis, so the front ridge travels while the two pointed ends stay put.
const radii = [1, 2, 3, 4, 5, 6, 6, 6, 5.5, 5, 4, 3, 2, 1];
const jade = [
  "#07435a",
  "#006768",
  "#039480",
  "#0fbc91",
  "#27e5bf",
  "#65ffd2",
  "#afffea",
  "#ffffe6",
];
export const crystals: HTMLCanvasElement[] = Array.from(
  { length: 16 },
  (_, f) => {
    const c = surface(14, 16),
      p = paint(c);
    const angle = ((f - 8) * Math.PI) / 32;
    const widths = radii.map((r) => Math.round(r * Math.cos(angle)));
    widths.forEach((w, i) => p(6 - w, i, 2 * w + 2, 3, "#0d213b"));
    widths.forEach((w, i) => {
      const ridge = Math.round(radii[i] * Math.sin(angle));
      for (let x = -w; x < w; ++x) {
        // Cut a shallow V across the waist. The lower faces catch less light.
        const side = x < ridge ? -1 : 1;
        const normal = angle + (side * Math.PI) / 4;
        const top = i < 8 - Math.abs(x + 0.5) * 0.45;
        const light = Math.round(2 * Math.cos(normal + 0.7));
        const edge = x === -w || (x === ridge - 1 && ridge < w);
        const tint = (top ? 3 : 1) + light + (edge ? 1 : 0);
        p(7 + x, i + 1, 1, 1, jade[tint]);
      }
    });
    const spark = 2 - Math.abs(f - 6);
    if (spark >= 0) {
      const x = 6 + Math.round((f - 6) / 2);
      p(x - spark, 5, 2 * spark + 1, 1, jade[7]);
      p(x, 5 - spark, 1, 2 * spark + 1, jade[7]);
    }
    return c.canvas;
  },
);
