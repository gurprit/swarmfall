import { paint, surface } from "./art";

// Extra texture on all sides lets us scroll a source window instead of
// regenerating scenery as the player moves or turns the device.
const width = 2048,
  height = 96,
  margin = 8;
const base = "#162f39";

function panorama() {
  let seed = 782;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function layer() {
    const ctx = surface(width, height + 2 * margin);
    ctx.translate(0, margin);
    return ctx;
  }
  const sky = surface(1, height);
  const gradient = sky.createLinearGradient(0, 0, 0, height);
  [
    "#241c4d",
    "#523872",
    "#9f507f",
    "#ed786c",
    "#ffa455",
    "#ffe492",
    "#e98966",
  ].forEach((color, i) => gradient.addColorStop(i / 6, color));
  sky.fillStyle = gradient;
  sky.fillRect(0, 0, 1, height);

  const sun = surface(176, 176);
  const glow = sun.createRadialGradient(88, 88, 12, 88, 88, 88);
  glow.addColorStop(0, "#ffdb5ac9");
  glow.addColorStop(1, "#ff652000");
  sun.fillStyle = glow;
  sun.fillRect(0, 0, 176, 176);
  const disc = paint(sun);
  for (let y = -15; y <= 15; y++) {
    const half = Math.round(Math.sqrt(15.5 ** 2 - y * y));
    disc(
      88 - half,
      88 + y,
      half * 2,
      1,
      y < 4 ? "#fff8ca" : y < 10 ? "#fff098" : "#ffdc7f",
    );
  }

  const clouds = layer();
  const skyPixel = paint(clouds);
  for (let i = 0; i < 540; i++)
    skyPixel(random() * width, random() ** 2 * 39, 1, 1, "#ffeaca8f");
  for (let i = 0; i < 105; i++) {
    const x = random() * width,
      y = Math.floor(7 + random() * 53);
    const broad = y < 38,
      span = (broad ? 50 : 30) * (random() + 0.5);
    for (let j = 0; j < 10; j++) {
      const h = Math.ceil(random() * (broad ? 9 : 3));
      skyPixel(
        x + random() * span,
        y - h,
        span * (0.12 + random() * 0.55),
        h,
        broad ? "#5b346f60" : "#de55734a",
      );
    }
    skyPixel(x, y, span * 1.3, 1, broad ? "#ed8d8e8a" : "#ffdf8cbb");
    skyPixel(x + span * 0.3, y + 2, span * 0.4, 1, "#ffbb7577");
  }

  // Slightly mismatched ridges keep the slopes, crags and snow broken up.
  function ridge(
    y: number,
    amplitude: number,
    shadow: string,
    light: string,
    ice: string,
  ) {
    const ctx = layer(),
      pixel = paint(ctx);
    const offset = random() * 600;
    let rough = 0;
    for (let x = 0; x < width; x++) {
      const k = x + offset;
      rough = rough * 0.82 + random() * 3 - 1.5;
      const crest = Math.round(
        y +
          amplitude *
            (Math.sin(k * 0.032) * 0.42 +
              Math.sin(k * 0.076) * 0.27 +
              Math.sin(k * 0.14) * 0.21 +
              Math.sin(k * 0.3) * 0.1) +
          rough,
      );
      pixel(x, crest, 1, height + margin - crest, shadow);
      const slope =
        Math.cos(k * 0.076) + Math.cos(k * 0.14) + Math.cos(k * 0.3);
      const lit = slope < 0.15;
      const face = Math.max(
        1,
        Math.round((lit ? 6 : 1) - slope * 2 + rough + random() * 3),
      );
      pixel(x, crest, 1, face, light);
      if (lit && crest < y - 4)
        pixel(
          x,
          crest,
          1,
          Math.max(1, Math.min(face, (y - crest) * 0.28 + random() * 1.5)),
          ice,
        );
      if (random() < 0.5) pixel(x, crest + face + 2, 1, random() * 3, light);
    }
    return ctx.canvas;
  }
  const peaks = ridge(57, 22, "#af4d72", "#da706f", "#ffbc86");
  const crags = ridge(68, 17, "#6a3963", "#99476d", "#e37675");

  const keep = surface(160, 96),
    stone = paint(keep);
  const wall = "#392346",
    shadow = "#291e3e",
    edge = "#b14b65";
  for (let x = 0; x < 160; x++) {
    const y =
      63 + Math.abs(x - 80) * 0.44 + Math.sin(x * 0.24) * 1.6 + random() * 3;
    stone(x, y, 1, 96 - y, wall);
    stone(x, y + random() * 8, 1, random() * 17, shadow);
  }
  function spire(x: number, top: number, r: number) {
    const y = top + 3 * r;
    stone(x - r, y, r * 2, 74 - y, wall);
    stone(x, y, r, 74 - y, shadow);
    stone(x - r, y, 1, 70 - y, edge);
    for (let j = 0; j < 3 * r; j++) {
      const w = Math.floor((j / (3 * r)) ** 1.5 * (r + 2));
      stone(x - w, top + j, w * 2 + 1, 1, shadow);
      stone(x - w, top + j, 1, 1, edge);
    }
    stone(x - r - 1, y, 2 * r + 2, 2, wall);
    stone(x - r - 1, y, 2 * r, 1, "#834164");
    for (let row = y + 4; row < 66; row += 7) {
      for (let dx = 1 - r; dx < r; dx += 3)
        if (random() < 0.65) stone(x + dx, row, 1, 2, "#ffa366");
    }
    stone(x, top - 4, 1, 6, shadow);
    if (r > 3)
      for (let j = 0; j < 10; j++)
        stone(x - j, top - 4 + Math.sin(j * 0.6), 1, 3 - j * 0.25, "#c62f4f");
  }
  spire(65, 34, 4);
  spire(87, 26, 4);
  spire(77, 17, 6);
  stone(55, 56, 50, 12, wall);
  for (let j = 56; j < 104; j += 4) stone(j, 54, 2, 3, shadow);
  spire(55, 48, 3);
  spire(97, 39, 4);
  spire(106, 51, 2);
  spire(70, 46, 4);
  for (let x = 0; x < 6; x++)
    stone(83 + x, 59 + Math.abs(2 - x), 1, 9, "#ff9855");

  function forest(y: number, size: number, dark: string, highlight: string) {
    const ctx = layer(),
      pixel = paint(ctx);
    const offset = random() * 80;
    for (let x = 0; x < width; x++) {
      const floor = Math.floor(
        y +
          Math.sin((x + offset) * 0.061) * 2 +
          Math.sin((x + offset) * 0.017) * 3,
      );
      pixel(x, floor, 1, height + margin - floor, dark);
      if (random() > 0.35) continue;
      const h = Math.ceil(size * (0.35 + 0.85 * random() ** 2));
      pixel(x, floor - h, 1, h, dark);
      for (let j = 2; j < h; j++) {
        const w = Math.floor(j * (0.11 + random() * 0.1));
        pixel(x - w, floor - h + j, 2 * w + 1, 1, dark);
        if (random() < 0.5) pixel(x - w, floor - h + j, 1, 1, highlight);
      }
    }
    return ctx.canvas;
  }
  const hills = forest(80, 9, "#39274c", "#603653");
  const pines = forest(89, 16, base, "#344453");

  // A broken reflection across the lake between the mountains and tree line.
  const lake = surface(width, 48);
  const water = paint(lake);
  const blue = lake.createLinearGradient(0, 0, 0, 48);
  blue.addColorStop(0, "#162f39");
  blue.addColorStop(0.13, "#593e61");
  blue.addColorStop(0.25, "#965472");
  blue.addColorStop(0.52, "#554b70");
  blue.addColorStop(0.8, "#273953");
  blue.addColorStop(1, "#172f3900");
  lake.fillStyle = blue;
  lake.fillRect(0, 0, width, 48);
  for (let x = 0; x < width; x++) {
    const bank = 3 + Math.sin(x * 0.04) * 2 + Math.sin(x * 0.09) + random() * 2;
    water(x, 0, 1, bank, base);
    if (random() < 0.45) water(x, bank + 1, 1 + random() * 5, 1, "#26183380");
  }
  for (let j = 0; j < 2400; j++) {
    const x = random() * width;
    const y = 6 + random() * 32;
    water(
      x,
      y,
      ((1 + random() * 8) * y) / 17,
      1,
      random() < 0.5 ? "#271f443d" : "#f695861f",
    );
  }
  return {
    lake: lake.canvas,
    sky: sky.canvas,
    sun: sun.canvas,
    clouds: clouds.canvas,
    peaks,
    crags,
    keep: keep.canvas,
    hills,
    pines,
  };
}

let layers: ReturnType<typeof panorama> | undefined;

export function drawHorizon(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  worldX: number,
  worldY: number,
  seconds: number,
  lakeDepth: number,
) {
  if (w <= 0 || h <= 0) return;
  const art = (layers ??= panorama());
  const scale = h / height;
  const span = Math.min(width - 240, Math.ceil(w / scale));
  const x = worldX / 750,
    y = worldY / 750;
  function scroll(img: HTMLCanvasElement, depth: number, wind = 0) {
    const start = Math.round((width - span) / 2 + x * depth + wind);
    const top = margin + Math.round(y * depth * 0.065);
    c.drawImage(img, start, top, span, height, 0, 0, w, h);
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.imageSmoothingEnabled = false;
  c.drawImage(art.sky, 0, 0, w, h);
  // Leave room for the central HUD in compact landscape layouts.
  const sunAnchor =
    w > 700 || h < 125
      ? Math.min(0.2, Math.max(0.12, 0.5 - (h < 125 ? 232 : 325) / w))
      : 0.2;
  const sx = w * sunAnchor - scale * 4 * x,
    sy = h * 0.51;
  c.drawImage(
    art.sun,
    Math.round(sx - scale * 88),
    Math.round(sy - scale * 88),
    scale * 176,
    scale * 176,
  );
  scroll(art.clouds, 7, Math.sin(seconds * 0.035) * 32);
  scroll(art.peaks, 14);
  scroll(art.crags, 28);
  const keepScale = scale * Math.min(1, span / 265);
  const keepAnchor = Math.max(0.67, Math.min(0.81, 0.44 + span / 1000));
  const kx = w * keepAnchor - keepScale * 39 * x;
  c.drawImage(
    art.keep,
    Math.round(kx - 80 * keepScale),
    Math.round(h * 0.76 - keepScale * 72 - y * scale * 2),
    160 * keepScale,
    96 * keepScale,
  );
  scroll(art.hills, 58);
  scroll(art.pines, 97);
  c.fillStyle = base;
  c.fillRect(0, h - 2, w, 2);
  c.restore();
  const offset = Math.round((width - span) / 2 + x * 116);
  c.drawImage(art.lake, offset, 0, span, 48, 0, h, w, lakeDepth);
  const water = paint(c);
  for (let i = 0; i < 45; i++) {
    const distance = (i * 0.618) % 1;
    const wave = Math.sin(i * 33.4 + seconds * 1.75);
    const length = (4 + Math.sin(7.1 * i) * 3 + wave * 2) * scale;
    const dx = (Math.sin(i * 2.7) * (7 + distance * 17) + wave * 2) * scale;
    water(
      sx + dx,
      h + lakeDepth * (0.18 + distance * 0.54),
      length,
      Math.max(1, lakeDepth / 60),
      distance < 0.36 ? "#ffd292ae" : "#ffad8360",
    );
  }
}
