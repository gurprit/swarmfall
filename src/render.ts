import { Game, home, Point, Tower } from "./game";
import { weapons } from "./data";
import { paint, sprite, terrain, title } from "./art";
export const art = Array.from({ length: 13 }, (_, i) => sprite(i));
const backdrop = title(),
  floor = terrain();
export const settings = {
  shake: true,
  particles: true,
  numbers: false,
  volume: 25,
  ...JSON.parse(localStorage.settings || "{}"),
} as { shake: boolean; particles: boolean; numbers: boolean; volume: number };
type Effect = Point & {
  end: Point;
  k: number;
  r: number;
  label: string;
  t: number;
};
const effects: Effect[] = [];
let audio: AudioContext | undefined,
  lastSound = 0,
  shake = 0;
export function unlock() {
  if (window.AudioContext) {
    audio ??= new AudioContext();
    void audio.resume();
  }
}
export function effect(a: Point, b: Point, k: number, r = 0, label = "") {
  if (!settings.numbers && Number(label) > 0) return;
  if (effects.length < (settings.particles ? 120 : 32))
    effects.push({
      x: a.x,
      y: a.y,
      end: { x: b.x, y: b.y },
      k,
      r,
      label,
      t: 0.42,
    });
  if (r >= 65 && settings.shake) shake = 3;
  if (
    audio &&
    settings.volume &&
    performance.now() - lastSound > 85 &&
    (!label || r)
  ) {
    lastSound = performance.now();
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime;
    o.type = "triangle";
    o.frequency.value = [520, 110, 830, 165, 950, 240, 640][k];
    o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    g.gain.value = settings.volume * 0.001;
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(t + 0.15);
  }
}
export const camera = { x: 0, y: 0, z: 1 };
export function render(
  c: CanvasRenderingContext2D,
  g: Game | null,
  dt: number,
  focus?: Tower,
  ghost?: Point,
  kind = -1,
  low = false,
) {
  const W = c.canvas.width,
    H = c.canvas.height,
    b = paint(c);
  c.save();
  c.imageSmoothingEnabled = false;
  if (!g) {
    const z = Math.max(W / 576, H / 324);
    c.drawImage(
      backdrop,
      (W - 576 * z) * (W < H ? 0.81 : 0.5),
      (H - 324 * z) * 0.5,
      576 * z,
      324 * z,
    );
    for (let i = 0; i < 46; i++) {
      const t = performance.now() * 0.0001 + i * 0.317;
      b(
        W * (0.45 + ((i * 0.137) % 0.55)) + Math.sin(t * 7) * 9,
        H * (1 - (t % 1) * 0.48),
        2,
        3,
        "#ffbb66bb",
      );
    }
    c.restore();
    return;
  }
  const z = (camera.z = Math.min(
    1.55,
    Math.max(0.74, Math.min(W / 600, H / 490)),
  ));
  camera.x = W / 2 - g.hero.x * z;
  camera.y = H / 2 - g.hero.y * z;
  c.translate(
    Math.round(camera.x + Math.sin(performance.now()) * shake),
    Math.round(camera.y),
  );
  c.scale(z, z);
  shake *= 0.8;
  c.drawImage(floor, -850, -850, 1700, 1700);
  function circle(p: Point, r: number, color: string) {
    c.beginPath();
    c.arc(p.x, p.y, r, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.stroke();
  }
  function text(p: Point, s: string, color: string) {
    c.font = "bold 14px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#080a18";
    c.fillText(s, p.x, p.y + 2);
    c.fillStyle = color;
    c.fillText(s, p.x, p.y);
  }
  circle(home, 49, "#66ebcb80");
  for (const x of [-32, 0, 32]) {
    const h = x ? 32 : 55;
    b(x - 14, 25 - h, 28, h + 6, "#131728");
    b(x - 12, 22 - h, 24, h, "#697691");
    b(x, 22 - h, 12, h, "#425169");
    for (let j = -1; j <= 1; j++) b(x + j * 10 - 4, 16 - h, 8, 11, "#abb2bd");
    b(x - 4, 33 - h, 8, 14, "#75fce1");
  }
  for (let i = -8; i <= 8; i++)
    b(-9 + Math.abs(i), -49 + i * 1.5, 18 - Math.abs(i) * 2, 2, "#79ffdc");
  b(-28, 32, 56, 5, "#111323");
  b(-28, 32, (56 * Math.max(0, g.keep)) / 500, 4, "#80ebcf");
  for (const p of g.drops) {
    const color = [
      "#75f9cf",
      "#ffcb59",
      "#fd6876",
      "#ff753a",
      "#61dbff",
      "#ed77ff",
    ][p.k];
    b(p.x - 5, p.y - 5, 10, 10, "#0f1127");
    b(p.x - 4, p.y - 4, 8, 8, color);
    if (!p.k) b(p.x - 2, p.y - 6, 4, 12, color);
    if (p.k > 1) text(p, ["", "", "+", "!", "»", "✦"][p.k], color);
  }
  if (ghost || focus) {
    const p = ghost ?? focus!;
    circle(p, weapons[focus?.k ?? kind].r, "#ffda73ac");
    circle(p, 29, focus || g.valid(p) ? "#76ffb4" : "#ff5353");
  }
  for (const t of g.towers) {
    c.drawImage(art[t.k], t.x - 30, t.y - 30, 60, 60);
    for (let i = 0; i < t.l; i++) b(t.x - 7 + i * 6, t.y + 17, 4, 4, "#fff7bc");
  }
  if (ghost) {
    c.globalAlpha = 0.55;
    c.drawImage(art[kind], ghost.x - 30, ghost.y - 30, 60, 60);
    c.globalAlpha = 1;
  }
  for (const m of g.mobs) {
    if (
      Math.abs(m.x - g.hero.x) > W / z / 2 + 60 ||
      Math.abs(m.y - g.hero.y) > H / z / 2 + 60
    )
      continue;
    const size = m.k === 5 ? 126 : m.elite ? 76 : 54;
    c.drawImage(
      art[7 + m.k],
      Math.round(m.x - size / 2),
      Math.round(m.y - size / 2) + (low ? 0 : Math.sin(m.cd * 12) * 2),
      size,
      size,
    );
    if (m.elite || m.ice > 0 || m.stun > 0 || m.slow > 0)
      text(
        { x: m.x, y: m.y - 16 },
        m.ice > 0 ? "❄" : m.stun > 0 ? "ϟ" : m.slow > 0 ? "↓" : "★",
        m.elite ? "#ffc858" : "#9efaff",
      );
  }
  if (g.warning) {
    circle(g.warning, 95, "#ff524f");
    circle(g.warning, (95 * g.warning.time) / 1.6, "#ffb758");
    text({ x: g.warning.x, y: g.warning.y - 45 }, "MOVE!", "#fff4c1");
  }
  const h = g.hero;
  circle(h, 20, "#85ffce99");
  c.drawImage(art[6], h.x - 32, h.y - 32, 64, 64);
  for (const a of g.shots) {
    b(a.x - 5, a.y - 4, 10, 8, weapons[a.k].color);
    b(a.x - 2, a.y - 2, 4, 4, "white");
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i],
      color = weapons[e.k].color;
    if ((e.t -= dt) <= 0) {
      effects.splice(i, 1);
      continue;
    }
    c.globalAlpha = Math.min(1, e.t * 4);
    if (e.r) {
      const r = e.r * (1 - e.t * 1.8);
      circle(e, r, color);
      if (settings.particles && !low)
        for (let j = 0; j < 9; j++)
          b(e.x + Math.cos(j * 7) * r, e.y + Math.sin(j * 7) * r, 4, 4, color);
    } else if (!e.label) {
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(e.x, e.y);
      for (let j = 1; j <= 6; j++)
        c.lineTo(
          e.x + ((e.end.x - e.x) * j) / 6 + (j % 2 ? 10 : 0),
          e.y + ((e.end.y - e.y) * j) / 6,
        );
      c.stroke();
    }
    if (e.label) text({ x: e.x, y: e.y - 60 + e.t * 80 }, e.label, color);
  }
  c.restore();
  const s = Math.min(122, W * 0.17, H * 0.24),
    x = W - s - 6,
    y = W < 860 ? 75 : 8;
  b(x, y, s, s, "#060819bd");
  function dot(p: Point, color: string, r: number) {
    b(
      x + s * (0.5 + p.x / 1650) - r / 2,
      y + s * (0.5 + p.y / 1650) - r / 2,
      r,
      r,
      color,
    );
  }
  for (const m of g.mobs) dot(m, "#ff6367", m.k === 5 ? 7 : 2);
  for (const t of g.towers) dot(t, "#ffd173", 3);
  dot(home, "white", 6);
  dot(h, "#43ffc1", 5);
}
