import { Perspective, type Projected } from "./projection";
import { drawPlane, mapTile } from "./plane";
import { drawHorizon } from "./horizon";
import { scenery } from "./scenery";
import { Game, home, Point, Tower } from "./game";
import { weapons } from "./data";
import {
  defender,
  type Mood,
  paint,
  sprite,
  title,
  citadel,
  surface,
} from "./art";
const frames = Array.from({ length: 13 }, (_, i) =>
  Array.from({ length: 8 }, (_, f) => sprite(i, f)),
);
export const art = frames.map((row) => row[0]);
const turrets = [1, 2, 3].map((l) =>
  frames
    .slice(0, 6)
    .map((row, i) => (l === 1 ? row : row.map((_, f) => sprite(i, f, l)))),
);
const fort = frames[0].map((_, f) => citadel(f));
const poses = new Map<string, HTMLCanvasElement>();
function wizard(
  f: number,
  walk: boolean,
  mood: Mood,
  pose: "idle" | "cast" | "slash",
) {
  const key = [f, walk, mood, pose].join();
  let img = poses.get(key);
  if (!img) {
    img = defender(f, walk, mood, pose);
    poses.set(key, img);
  }
  return img;
}
let attackAt = -10,
  hurtAt = -10,
  angle = 0,
  blade = false,
  reverse = false,
  lastHp = 100;
export function bindWizard(g: Game) {
  attackAt = hurtAt = -10;
  lastHp = g.hp;
  reverse = false;
  g.onAttack = (aim, melee) => {
    angle = Math.atan2(Math.sin(aim) * camera.tilt, Math.cos(aim));
    attackAt = clock;
    blade = melee;
    if (melee) reverse = !reverse;
  };
}
function animateWizard(c: CanvasRenderingContext2D, g: Game, frame: number) {
  const age = clock - attackAt;
  const slashing = blade && age < 0.29,
    casting = !blade && age < 0.24;
  if (g.hp < lastHp) hurtAt = clock;
  lastHp = g.hp;
  let threats = 0;
  for (const m of g.mobs) {
    if (
      (m.x - g.hero.x) ** 2 + (m.y - g.hero.y) ** 2 < 165 ** 2 &&
      ++threats >= 4
    )
      break;
  }
  const mood: Mood =
    clock - hurtAt < 0.28
      ? "hurt"
      : g.hp <= 30
        ? "critical"
        : g.power > 0
          ? "charged"
          : threats >= 4 || slashing
            ? "fury"
            : age < 0.75 || threats
              ? "focused"
              : "calm";
  const f = walking ? Math.floor(clock * 15) % 8 : frame;
  const img = wizard(
    f,
    walking,
    mood,
    slashing ? "slash" : casting ? "cast" : "idle",
  );
  const portrait = document.getElementById(
    "portrait",
  ) as HTMLCanvasElement | null;
  if (portrait) {
    const ctx = portrait.getContext("2d")!;
    ctx.fillStyle = {
      calm: "#282046",
      hurt: "#ce3d32",
      focused: "#52316c",
      critical: "#812231",
      fury: "#9f441e",
      charged: "#08796f",
    }[mood];
    ctx.fillRect(0, 0, 32, 32);
    ctx.drawImage(img, 5, 17, 32, 32, 0, 0, 32, 32);
    if (portrait.dataset.mood !== mood) {
      portrait.dataset.mood = mood;
      portrait.setAttribute("aria-label", "Defender " + mood);
    }
  }
  const direction =
    slashing || casting ? (Math.cos(angle) < 0 ? -1 : 1) : facing;
  c.save();
  c.scale(direction, 1);
  c.drawImage(glows[g.power > 0 ? 1 : 4], -42, -42, 84, 84);
  c.drawImage(img, -44, -76, 88, 120);
  if (casting) {
    const t = age / 0.24;
    c.translate(30, -24);
    c.rotate(t * 2);
    c.globalAlpha = 1 - t;
    c.drawImage(glows[4], -34, -34, 68, 68);
    c.strokeStyle = "#a0fff4";
    c.lineWidth = 2;
    for (let j = 0; j < 6; j++) {
      c.rotate(Math.PI / 3);
      c.strokeRect(9 + t * 18, -2, 4, 4);
    }
  }
  c.restore();
  if (slashing) {
    const t = age / 0.29,
      sign = reverse ? -1 : 1;
    const sweep = angle + sign * (1 - (1 - t) ** 3 - 0.5) * 2.65;
    c.save();
    c.rotate(sweep);
    c.globalAlpha = Math.min(1, (1 - t) * 4);
    for (let j = 0; j < 10; j++) {
      c.fillStyle = j < 3 ? "#fffac9" : "#65fcf3";
      c.globalAlpha = (1 - j / 10) * (1 - t);
      c.fillRect(49 + j, -3, 19 - j, 6);
      c.rotate(-sign * 0.1);
    }
    c.globalAlpha = Math.min(1, (1 - t) * 4);
    c.rotate(sign);
    c.fillStyle = "#dd913c";
    c.fillRect(10, -3, 24, 6);
    c.fillRect(25, -11, 5, 22);
    c.fillStyle = "#83d6ed";
    c.fillRect(30, -5, 33, 10);
    c.fillStyle = "#fffbea";
    c.fillRect(30, -5, 33, 5);
    c.fillRect(63, -3, 5, 6);
    c.fillRect(68, -1, 4, 2);
    c.restore();
  }
}
const glows = weapons.map((w) => {
  const ctx = surface(96, 96),
    grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, w.color + "88");
  grad.addColorStop(1, w.color + "00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  return ctx.canvas;
});
// Reuse previous positions across render frames without adding them to saves.
const previous = new WeakMap<Point, Point & { id?: number }>();
let facing = 1,
  walking = false,
  clock = 0;
function remember(p: Point & { id?: number }) {
  let old = previous.get(p);
  if (!old) {
    old = { x: 0, y: 0 };
    previous.set(p, old);
  }
  old.x = p.x;
  old.y = p.y;
  old.id = p.id;
}
export function snapshot(g: Game) {
  remember(g.hero);
  for (const m of g.mobs) remember(m);
  for (const a of g.shots) remember(a);
  for (const d of g.drops) if (d.pullTime) remember(d);
}
const recoil = new WeakMap<Tower, { cd: number; shot: number }>();
const flashes = new WeakMap<Point, number>();

const backdrop = title();
const shade = surface(36, 12).canvas;
const brush = paint(shade.getContext("2d")!);
for (let j = 0; j < 12; j++) {
  const half = Math.floor(18 * Math.sqrt(1 - ((j - 5.5) / 6) ** 2));
  brush(18 - half, j, half * 2, 1, "#070e2280");
}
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
  if (Number(label) > 0) {
    flashes.set(a, clock + 0.09);
    if (!settings.numbers) return;
  }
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
export const camera = new Perspective();
export function render(
  c: CanvasRenderingContext2D,
  g: Game | null,
  dt: number,
  focus?: Tower,
  ghost?: Point,
  kind = -1,
  low = false,
  alpha = 1,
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
  clock += dt;
  const frame = Math.floor(clock * 10) % 8,
    pulse = Math.sin(clock * 4);
  const old = previous.get(g.hero);
  walking = !!old && (old.x !== g.hero.x || old.y !== g.hero.y);
  if (old && old.x !== g.hero.x) facing = g.hero.x > old.x ? 1 : -1;
  const hx = g.hero.x + ((old?.x ?? g.hero.x) - g.hero.x) * (1 - alpha);
  const hy = g.hero.y + ((old?.y ?? g.hero.y) - g.hero.y) * (1 - alpha);
  camera.follow(W, H, hx, hy, Math.sin(clock * 90) * shake);
  shake = shake > 0.1 ? shake * Math.exp(-12 * dt) : 0;
  drawPlane(c, camera, low);
  drawHorizon(
    c,
    W,
    camera.horizon,
    hx,
    hy,
    clock,
    camera.project(0, -1550).y - camera.horizon,
  );

  // Ground markings follow the same projection as the flagstones. Clip paths
  // below the viewport before projecting, so wide rings cannot wrap into the sky.
  const bottom = camera.rowY(camera.rowScale(H + 5));
  function circle(p: Point, r: number, color: string) {
    if (p.y - r > bottom) return;
    c.beginPath();
    const steps = r > 60 ? 80 : 24;
    for (let j = 0; j <= steps; j++) {
      const a = (j * 2 * Math.PI) / steps;
      const q = camera.project(
        p.x + Math.cos(a) * r,
        Math.min(bottom, p.y + Math.sin(a) * r),
      );
      c.lineTo(q.x, q.y);
    }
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

  if (ghost || focus) {
    const p = ghost ?? focus!;
    circle(p, weapons[focus?.k ?? kind].r, "#ffda73d4");
    circle(p, 29, focus || g.valid(p) ? "#76ffb4" : "#ff5353");
  }
  if (g.warning) {
    circle(g.warning, 95, "#ff524f");
    circle(g.warning, (95 * g.warning.time) / 1.6, "#ffb758");
  }

  // Billboards stay vertical. Sort by the depth of their feet, never by the
  // tops of hats, roofs or wings. Cull before adding any drawing work.
  const actors: { p: Projected; draw: () => void }[] = [];
  const hero = camera.project(hx, hy);
  function visible(p: Projected, width: number, height: number) {
    return (
      camera.inFront(p) &&
      p.x > (-width * p.scale) / 2 &&
      p.x < W + (width * p.scale) / 2 &&
      p.y - height * p.scale < H
    );
  }
  function shadow(width: number) {
    c.drawImage(shade, -width * 0.5, -width * 0.14, width, width * 0.3);
  }
  function obscuresHero(p: Projected, w: number, h: number) {
    return (
      p.y > hero.y &&
      p.y - h * p.scale < hero.y - 22 * hero.scale &&
      Math.abs(p.x - hero.x) < 26 * hero.scale + w * p.scale * 0.5
    );
  }
  for (const prop of scenery) {
    const { image, height } = prop;
    const width = (height * image.width) / image.height;
    const p = camera.project(prop.x, prop.y);
    if (!visible(p, width, height)) continue;
    actors.push({
      p,
      draw: () => {
        c.globalAlpha = Math.min(
          1,
          (p.scale / camera.zoom) * 2.4,
          (camera.zoom * 5 - p.scale) / camera.zoom,
        );
        if (obscuresHero(p, width, height)) c.globalAlpha *= 0.27;
        if (height > 28) shadow(width * 0.84);
        c.drawImage(image, -width / 2, -height, width, height);
      },
    });
  }

  const keep = camera.project(home.x, home.y);
  if (visible(keep, 144, 150))
    actors.push({
      p: keep,
      draw: () => {
        shadow(154);
        if (obscuresHero(keep, 126, 130)) c.globalAlpha = 0.32;
        c.translate(0, -40);
        c.drawImage(glows[4], -82, -96, 164, 160);
        c.drawImage(fort[frame], -68, -86, 136, 148);
        c.drawImage(glows[4], -29, -98 + pulse * 3, 58, 58);
        for (const x of [-23, 23]) {
          b(x - 3, 9, 6, 12, "#23152b");
          b(x - 3, 3 + pulse * 2, 6, 9, "#ff7232");
          b(x - 1, 6, 3, 6, "#fff6ae");
          c.drawImage(glows[1], x - 22, -14, 44, 44);
        }
        b(-28, 32, 56, 5, "#111323");
        b(-28, 32, (56 * Math.max(0, g.keep)) / 500, 4, "#80ebcf");
      },
    });
  for (const drop of g.drops) {
    const o = previous.get(drop),
      x = drop.x + ((o?.x ?? drop.x) - drop.x) * (1 - alpha),
      y = drop.y + ((o?.y ?? drop.y) - drop.y) * (1 - alpha);
    const p = camera.project(x, y);
    if (!visible(p, 28, 28)) continue;
    actors.push({
      p,
      draw: () => {
        const color = [
          "#75f9cf",
          "#ffcb59",
          "#fd6876",
          "#ff753a",
          "#61dbff",
          "#ed77ff",
        ][drop.k];
        const lift =
          10 + Math.sin(clock * 5 + drop.x) * (drop.pullTime ? 0 : 2);
        shadow(15);
        c.translate(0, -lift);
        if (drop.pullTime && o && !low) {
          const tail = camera.project(o.x, o.y, lift);
          c.strokeStyle = color + "99";
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo((tail.x - p.x) / p.scale, (tail.y - p.y) / p.scale + lift);
          c.stroke();
        }
        if (!low) c.drawImage(glows[drop.k === 0 ? 4 : 0], -14, -14, 28, 28);
        if (drop.k < 2) {
          const w =
            drop.k === 0 ? 5 : 3 + Math.abs(Math.cos(clock * 4 + drop.y)) * 3;
          b(-w - 1, -5, 2 * w + 2, 10, "#10182a");
          b(-w, -4, 2 * w, 8, color);
          b(-w * 0.5, -6, w, 12, color);
          b(-w * 0.5, -4, 2, 5, "#fff9bf");
        } else {
          b(-9, -10, 18, 18, "#101429");
          text({ x: 0, y: 4 }, ["", "", "+", "!", "»", "✦"][drop.k], color);
        }
      },
    });
  }
  for (const t of g.towers) {
    const p = camera.project(t.x, t.y);
    const size = 68 + t.l * 5;
    if (!visible(p, size, size)) continue;
    actors.push({
      p,
      draw: () => {
        let motion = recoil.get(t);
        if (!motion) {
          motion = { cd: t.cd, shot: -1 };
          recoil.set(t, motion);
        }
        if (t.cd > motion.cd && t.cd > 0.1) motion.shot = clock;
        motion.cd = t.cd;
        const kick = Math.max(0, 1 - (clock - motion.shot) * 6);
        shadow(size);
        if (obscuresHero(p, size * 0.67, size * 0.85)) c.globalAlpha = 0.4;
        if (!low) c.drawImage(glows[t.k], -40, -70, 80, 80);
        c.drawImage(
          turrets[t.l - 1][t.k][frame],
          -size / 2,
          -size * 0.86 + kick * 7,
          size,
          size - kick * 7,
        );
        for (let i = 0; i < t.l; i++) b(-7 + i * 6, -4, 4, 4, "#fff7bc");
        if (kick > 0) {
          c.globalAlpha *= kick;
          c.drawImage(glows[t.k], -38, -80, 76, 76);
        }
      },
    });
  }
  if (ghost) {
    const p = camera.project(ghost.x, ghost.y);
    if (visible(p, 73, 73))
      actors.push({
        p,
        draw: () => {
          c.globalAlpha = 0.65;
          c.drawImage(art[kind], -36, -63, 73, 73);
        },
      });
  }
  for (const m of g.mobs) {
    const size = m.k === 5 ? 124 : m.elite ? 75 : [44, 48, 62, 54, 52][m.k];
    const o = previous.get(m),
      blend = o?.id === m.id ? 1 - alpha : 0;
    const x = m.x + ((o?.x ?? m.x) - m.x) * blend,
      y = m.y + ((o?.y ?? m.y) - m.y) * blend;
    const p = camera.project(x, y);
    if (!visible(p, size, size)) continue;
    if (m.ice > 0) circle({ x, y }, size * 0.38, "#8eebff");
    actors.push({
      p,
      draw: () => {
        const f =
          m.ice > 0 || m.stun > 0
            ? 0
            : (Math.floor(clock * (m.k === 1 ? 16 : 10)) + m.id) % 8;
        if (!low) shadow(size * 0.82);
        if (obscuresHero(p, size * 0.7, size * 0.8)) c.globalAlpha = 0.62;
        c.drawImage(frames[7 + m.k][f], -size / 2, -size * 0.86, size, size);
        if ((flashes.get(m) ?? 0) > clock)
          c.drawImage(glows[6], -size / 2, -size * 0.86, size, size);
        if (m.elite || m.ice > 0 || m.stun > 0 || m.slow > 0)
          text(
            { x: 0, y: -size * 0.83 },
            m.ice > 0 ? "❄" : m.stun > 0 ? "ϟ" : m.slow > 0 ? "↓" : "★",
            m.elite ? "#ffc858" : "#9efaff",
          );
      },
    });
  }
  actors.push({
    p: hero,
    draw: () => {
      shadow(74);
      c.translate(0, -36);
      animateWizard(c, g, frame);
    },
  });
  actors.sort((a, b) => a.p.y - b.p.y);
  for (const { p, draw } of actors) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale, p.scale);
    draw();
    c.restore();
  }
  if (g.warning) {
    const p = camera.project(g.warning.x, g.warning.y, 62);
    if (p.scale > 0) text(p, "MOVE!", "#fff4c1");
  }

  if (!low && settings.particles) {
    for (let j = 0; j < 185; j++) {
      const x = ((j * 319) % 1601) - 800 + Math.sin(j + clock * 0.75) * 10,
        y = ((j * 113 + 1600 - ((clock * 9) % 1600)) % 1600) - 800;
      const p = camera.project(x, y, 25 + Math.cos(j + clock) * 17);
      if (visible(p, 4, 4))
        b(
          p.x,
          p.y,
          2 * p.scale,
          2 * p.scale,
          Math.sin(clock * 2 + j) > 0.5 ? "#ffdf83aa" : "#93ffc044",
        );
    }
  }
  for (const a of g.shots) {
    const o = previous.get(a),
      target = g.byId.get(a.target);
    const x = a.x + ((o?.x ?? a.x) - a.x) * (1 - alpha),
      y = a.y + ((o?.y ?? a.y) - a.y) * (1 - alpha);
    const p = camera.project(x, y, 28);
    if (!visible(p, 70, 32)) continue;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale, p.scale);
    if (target) {
      const aim = camera.project(
        target.x,
        Math.min(camera.rowY(camera.zoom * 6), target.y),
        28,
      );
      c.rotate(Math.atan2(aim.y - p.y, aim.x - p.x));
    }
    const color = weapons[a.k].color;
    if (!low) c.drawImage(glows[a.k], -20, -20, 40, 40);
    b(-26, -1, 21, 3, color + "66");
    b(-16, -2, 15, 4, color);
    if (a.k === 6) {
      c.drawImage(glows[4], -21, -21, 42, 42);
      for (let j = 0; j < 6; j++) {
        const offset = Math.sin(clock * 35 - j * 0.9) * 5;
        b(-j * 4, offset, 4, 3, "#43efcf");
        b(-j * 4, -offset, 4, 3, "#bd92ff");
      }
      b(-5, -5, 10, 10, "#56eedd");
      b(-3, -3, 7, 7, "#ffffec");
    } else if (a.k === 1) {
      b(-6, -6, 12, 12, "#131529");
      b(-4, -5, 7, 3, color);
      b(-1, -2, 4, 4, "#fff");
    } else if (a.k === 3) {
      b(-9, -4, 12, 8, "#e1eafa");
      b(3, -3, 5, 6, color);
      b(-17, -3, 7, 6, "#ff982b");
    } else {
      b(-6, -3, 10, 6, color);
      b(-5, -1, 12, 2, "#fff");
    }
    c.restore();
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i],
      color = weapons[e.k].color;
    if ((e.t -= dt) <= 0) {
      effects.splice(i, 1);
      continue;
    }
    c.globalAlpha = Math.min(1, e.t * 4);
    const p = camera.project(e.x, e.y);
    if (e.label === "Heal" && e.k === 4 && e.r === 115) {
      // Simultaneous support casts share the same patch of ground.
      if (!visible(p, 60, 90)) continue;
      for (let j = -1; j <= 1; j++) {
        const x = p.x + j * 21 * p.scale,
          y = p.y - (65 - e.t * 100 + Math.abs(j) * 11) * p.scale;
        b(x - 5, y - 2, 11, 4, "#b5f36b");
        b(x - 2, y - 5, 4, 11, "#b5f36b");
      }
      continue;
    }
    if (e.r === 17 && !e.label && settings.particles && !low) {
      const age = 0.42 - e.t;
      for (let j = 0; j < 7; j++) {
        const q = camera.project(
          e.x + Math.cos(j * 4.5) * age * 74,
          e.y + Math.sin(j * 4.5) * age * 68,
          14 + 90 * age - 280 * age * age,
        );
        if (visible(q, 4, 4))
          b(q.x, q.y, 4 * q.scale, 4 * q.scale, j % 2 ? "#ff6762" : "#ffd889");
      }
      continue;
    }
    if (e.r) {
      const r = e.r * (1 - e.t * 1.8);
      const life = 1 - e.t / 0.42;
      if (!low && visible(p, 2 * e.r, e.r)) {
        const radius = e.r * (0.65 + life * 0.55) * p.scale;
        c.drawImage(
          glows[e.k],
          p.x - radius,
          p.y - radius * 0.85,
          radius * 2,
          radius * 1.45,
        );
      }
      circle(e, e.k === 5 ? e.r * (1 - life) : r, color);
      if (e.r > 50 && life < 0.4) circle(e, r * 0.68, "#fff4ba");
      if (settings.particles && !low && e.r > 50) {
        for (let j = 0; j < 13; j++) {
          const angle = j * 2.4 + life * (e.k === 5 ? 3 : 0.1);
          const reach =
            (e.k === 5 ? 1 - life : Math.sqrt(life)) *
            (0.6 + (j % 4) * 0.15) *
            e.r;
          const q = camera.project(
            e.x + Math.cos(angle) * reach,
            e.y + Math.sin(angle) * reach,
            Math.sin(life * Math.PI) * 24,
          );
          if (!visible(q, 12, 12)) continue;
          const size = (2 + 10 * (1 - life)) * q.scale;
          b(q.x - size / 2, q.y - size / 2, size, size, color);
          b(q.x - size / 4, q.y - size / 4, size * 0.5, size * 0.5, "#fff5bc");
        }
      }
      if (settings.particles && !low)
        for (let j = 0; j < 9; j++) {
          const q = camera.project(
            e.x + Math.cos(j * 7) * r,
            e.y + Math.sin(j * 7) * r,
            5,
          );
          if (visible(q, 4, 4)) b(q.x, q.y, 4 * q.scale, 4 * q.scale, color);
        }
    } else if (!e.label) {
      // Project both ends of each lightning link, including the height of the coil.
      c.strokeStyle = color;
      c.lineWidth = 5;
      c.beginPath();
      const near = camera.rowY(camera.zoom * 4);
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        const link = camera.project(
          e.x +
            (e.end.x - e.x) * t +
            (j === 0 || j === 6 ? 0 : Math.sin(j * 13 + clock * 58) * 13),
          Math.min(near, e.y + (e.end.y - e.y) * t),
          43 - 23 * t,
        );
        c.lineTo(link.x, link.y);
      }
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = "white";
      c.stroke();
    }
    if (e.label && visible(p, 120, 90))
      text({ x: p.x, y: p.y - (78 - e.t * 80) * p.scale }, e.label, color);
  }
  c.restore();
  const { size: s, x, y } = camera.map;
  c.save();
  c.imageSmoothingEnabled = false;
  b(x - 3, y - 3, s + 6, s + 6, "#0b0d20");
  b(x - 1, y - 1, s + 2, s + 2, "#82688d");
  for (const dx of [-1, 1])
    for (const dy of [-1, 1]) {
      const a = x + ((dx + 1) * s) / 2,
        btm = y + ((dy + 1) * s) / 2;
      b(a + dx * 2, btm + dy * 2, -dx * 8, -dy * 2, "#efba69");
      b(a + dx * 2, btm + dy * 2, -dx * 2, -dy * 8, "#efba69");
    }
  c.drawImage(mapTile.canvas, x, y, s, s);
  b(x, y, s, s, "#100e2482");
  // Mark the visible wedge so enemies approaching from behind are easy to spot.
  c.beginPath();
  c.rect(x, y, s, s);
  c.clip();
  c.beginPath();
  const far = camera.project(hx, -825).y;
  for (const [sx, sy] of [
    [0, far],
    [W, far],
    [W, H],
    [0, H],
  ]) {
    const p = camera.unproject(sx, sy)!;
    c.lineTo(x + s * (0.5 + p.x / 1650), y + s * (0.5 + p.y / 1650));
  }
  c.closePath();
  c.fillStyle = "#6bc5c22b";
  c.fill();
  c.lineWidth = 1;
  c.strokeStyle = "#88dad877";
  c.stroke();
  c.restore();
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
  dot(g.hero, "#43ffc1", 5);
}
