import { surface } from "./art";
import { ground } from "./ground";
import type { Perspective } from "./projection";

// The Mode 7 scanline step is in texels. One texel covers two world units.
// Sample the outer grass strip beyond the texture so the plaza never repeats.
function edge(i: number, size: number) {
  return i < 0 ? i & 127 : i >= size ? size - 128 + (i & 127) : i;
}
export const mapTile = surface(110, 110);
function bake() {
  const tile = ground();
  // The radar covers 1,650 world units. Match its roads to the actual arena.
  const thumbnail = mapTile.createImageData(110, 110);
  const map = new Uint32Array(thumbnail.data.buffer);
  for (let y = 0; y < 110; y++)
    for (let x = 0; x < 110; x++) {
      const u = Math.floor(tile.size / 2 + (x - 55) * 7.5);
      const v = Math.floor(tile.size / 2 + (y - 55) * 7.5);
      map[y * 110 + x] = tile.pixels[v * tile.size + u];
    }
  mapTile.putImageData(thumbnail, 0, 0);
  return tile;
}
let tile: ReturnType<typeof ground> | undefined;
let lastView:
  | {
      x: number;
      y: number;
      center: number;
      width: number;
      height: number;
      low: boolean;
    }
  | undefined;
const plane = surface(1, 1);
let image: ImageData;
let buffer: Uint32Array;
export function drawPlane(
  c: CanvasRenderingContext2D,
  view: Perspective,
  low: boolean,
) {
  const { size, pixels } = (tile ??= bake());
  const { width, height, horizon } = view;
  const span = height - horizon;
  // Limit fill cost on large displays and keep nearest-neighbour pixel edges.
  const block = Math.max(low ? 2.25 : 1.5, width / 800, span / 520);
  const w = Math.ceil(width / block);
  const h = Math.ceil(span / block);
  if (!image || image.width !== w || image.height !== h) {
    plane.canvas.width = w;
    plane.canvas.height = h;
    image = plane.createImageData(w, h);
    buffer = new Uint32Array(image.data.buffer);
  }
  const { x, y, center } = view;
  if (
    !lastView ||
    lastView.x !== x ||
    lastView.y !== y ||
    lastView.center !== center ||
    lastView.width !== width ||
    lastView.height !== height ||
    low !== lastView.low
  ) {
    lastView = { x, y, center, width, height, low };
    let out = 0;
    for (let row = 0; row < h; row++) {
      const scale = view.rowScale(horizon + ((row + 0.5) * span) / h);
      const offset =
        edge(Math.floor((view.rowY(scale) + size) / 2), size) * size;
      const step = width / (w * 2 * scale);
      let u = (view.x + size - view.center / scale) / 2 + step / 2;
      for (let col = 0; col < w; col++, u += step)
        buffer[out++] = pixels[offset + edge(Math.floor(u), size)];
    }
    plane.putImageData(image, 0, 0);
  }
  c.drawImage(plane.canvas, 0, horizon, width, span);
  const haze = c.createLinearGradient(
    0,
    horizon,
    0,
    horizon + view.depth * view.tilt * view.zoom,
  );
  haze.addColorStop(0, "#162f39");
  haze.addColorStop(0.18, "#344458ed");
  haze.addColorStop(0.4, "#7e639566");
  haze.addColorStop(0.85, "#51487100");
  c.fillStyle = haze;
  c.fillRect(0, horizon, width, span);
}
