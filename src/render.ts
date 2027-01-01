import { RaidView } from "./raidFrame";
import { colors, rate } from "./raid";
import { read } from "./storage";
import { forgeSprite, foeSprite } from "./forgeArt";
import { draw as arcane, elements } from "./arcaneForge";
import { sunRadius } from "./forge";
import { towerSprite, wheel } from "./towerArt";
import { spectrum, sunPillar } from "./siegeFX";
import { chapter, towerIds } from "./data";
import { cast, bolt, discharge, moonMote, sword } from "./combatArt";
import { crystals } from "./crystal";
import { drawImpact } from "./impacts";
import { attackBeat, flight, type Launch } from "./motion";
import { Perspective, type Projected } from "./projection";
import { drawPlane, mapTile } from "./plane";
import { drawHorizon } from "./horizon";
import { scenery } from "./scenery";
import { Game, home, Point, Tower, type Mob } from "./game";
import { weapons } from "./data";
import {
  defender,
  weaponAnchor,
  type Mood,
  paint,
  sprite,
  title,
  citadel,
  surface,
} from "./art";
const sequence = (fn: (f: number) => HTMLCanvasElement) =>
  Array.from({ length: 8 }, (_, i) => fn(i));
const frames = Array.from({ length: 11 }, (_, k) =>
  sequence((f) => (k < 6 ? sprite(k + 7, f) : foeSprite(k, f))),
);
const forgeFrames = Array.from({ length: 13 }, (_, i) =>
  sequence((f) => forgeSprite(i + 10, f)),
);
export const iconFrame = (k: number, f: number) => forgeFrames[k - 10][f % 8];
const wheels = sequence(wheel);
// Cache only tiers that have actually been built.
const turrets = new Map<number, HTMLCanvasElement[]>();
export function towerFrame(k: number, l: number, f: number) {
  const id = k * 10 + l;
  let row = turrets.get(id);
  if (!row) {
    row = sequence((i) => towerSprite(k, i, l));
    turrets.set(id, row);
  }
  return row[f % 8];
}
export const art = Array.from({ length: 23 }, (_, k) =>
  towerIds.includes(k)
    ? towerFrame(k, 1, 0)
    : k === 6
      ? sprite(6)
      : iconFrame(k, 0),
);
export const enemyArt = frames.map((row) => row[0]);
const fort = sequence(citadel);
const poses = new Map<string, HTMLCanvasElement>();
function wizard(
  f: number,
  walk: boolean,
  mood: Mood,
  pose: "idle" | "cast" | "slash",
  phase: 0 | 1 | 2,
  robe?: string,
) {
  const key = [f, walk, mood, pose, phase, robe].join();
  let img = poses.get(key);
  if (!img) {
    img = defender(f, walk, mood, pose, phase, robe);
    if (poses.size >= 192) poses.delete(poses.keys().next().value!);
    poses.set(key, img);
  }
  return img;
}
const launches = new WeakMap<Point, Launch>();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function mobSize(m: Mob) {
  return m.champion
    ? 105
    : m.k === 5
      ? 124
      : m.elite
        ? 75
        : [44, 48, 62, 54, 52, 124, 56, 58, 56, 78][m.k];
}
function contactHeight(p: Point) {
  return "elite" in p ? mobSize(p as Mob) * 0.43 : 44;
}
let attackAt = -10,
  period = weapons[6].time,
  hurtAt = -10,
  angle = 0,
  blade = false,
  reverse = false,
  lastHp = 100;
export function bindWizard(g: Game) {
  attackAt = hurtAt = -10;
  lastHp = g.hp;
  reverse = false;
  period = weapons[6].time;
  effects.length = hits.length = 0;
  shake = 0;
  facing = 1;
  g.onLaunch = (shot, origin, target) => {
    const hero = origin === g.hero;
    const anchor = hero ? weaponAnchor(blade ? "slash" : "cast", 1) : undefined;
    launches.set(shot, {
      dx: anchor ? (Math.cos(angle) < 0 ? -1 : 1) * anchor.x : 0,
      lift: anchor ? 36 - anchor.y : 46 + 3 * origin.l,
      distance: Math.hypot(target.x - origin.x, target.y - origin.y),
    });
    // The first simulation tick advances a new shot, so save its muzzle here.
    remember(shot);
  };
  g.onAttack = (aim, melee) => {
    angle = Math.atan2(Math.sin(aim) * camera.tilt, Math.cos(aim));
    attackAt = clock;
    period = g.hero.cd;
    blade = melee;
    if (melee) reverse = !reverse;
  };
}
function animateWizard(
  c: CanvasRenderingContext2D,
  g: Game,
  frame: number,
  detail: boolean,
) {
  const age = clock - attackAt;
  if (g.hp < lastHp) hurtAt = clock;
  lastHp = g.hp;
  let threats = 0,
    closest = Infinity,
    aim = angle;
  for (const m of g.mobs) {
    const dx = m.x - g.hero.x,
      dy = m.y - g.hero.y;
    const d = dx * dx + dy * dy;
    if (d < 165 ** 2) threats++;
    if (d < closest) {
      closest = d;
      aim = Math.atan2(dy * camera.tilt, dx);
    }
  }
  const beat = attackBeat(
    age,
    period,
    g.hero.cd,
    blade,
    g.phase === "fight" ? Math.sqrt(closest) : Infinity,
  );
  if (beat?.phase !== 0) aim = angle;
  const slashing = beat?.pose === "slash";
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
  const f = walking
    ? Math.floor((previous.get(g.hero)?.travel ?? 0) / 12) % 8
    : frame;
  const img = wizard(
    f,
    walking,
    mood,
    beat?.pose ?? "idle",
    beat?.phase ?? 0,
    g instanceof RaidView ? colors[g.seat - 1] : undefined,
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
  const direction = beat ? (Math.cos(aim) < 0 ? -1 : 1) : facing;
  c.save();
  c.scale(direction, 1);
  if (detail) c.drawImage(glows[g.power > 0 ? 1 : 4], -42, -42, 84, 84);
  c.drawImage(img, -44, -76, 88, 120);
  if (beat) {
    const anchor = weaponAnchor(beat.pose, beat.phase);
    c.translate(anchor.x, anchor.y);
    if (slashing) {
      const localAim = Math.atan2(Math.sin(aim), Math.abs(Math.cos(aim)));
      sword(
        c,
        reducedMotion.matches ? 0 : beat.t,
        localAim,
        beat.phase === 0 ? !reverse : reverse,
        detail,
      );
    } else {
      if (detail) c.drawImage(glows[g.power > 0 ? 1 : 4], -34, -34, 68, 68);
      cast(c, beat.t, g.power > 0, detail);
    }
  }
  c.restore();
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
const previous = new WeakMap<Point, Point & { id?: number; travel: number }>();
let facing = 1,
  walking = false,
  clock = 0;
function remember(p: Point & { id?: number }) {
  let old = previous.get(p);
  if (!old) {
    old = { x: p.x, y: p.y, travel: 0 };
    previous.set(p, old);
  }
  // Count stride length between simulation ticks. Ignore pulls and pooled
  // identities so neither teleportation nor reuse makes a gait jump.
  if (old.id !== p.id) old.travel = 0;
  else if (p.id !== undefined || "cd" in p) {
    const step = Math.hypot(old.x - p.x, old.y - p.y);
    if (step < 25) old.travel += step;
  }
  old.x = p.x;
  old.y = p.y;
  old.id = p.id;
}
export function snapshot(g: Game) {
  remember(g.hero);
  if (g instanceof RaidView) for (const mate of g.team) remember(mate);
  for (const u of g.forge.units) remember(u);
  for (const u of g.forge.orbits) remember(u);
  for (const m of g.mobs) remember(m);
  for (const a of g.shots) remember(a);
  for (const d of g.drops) if (d.pullTime) remember(d);
}
const recoil = new WeakMap<Tower, { cd: number; shot: number }>();
type Hit = Point & {
  time: number;
  k: number;
  id: number;
  lift: number;
  label: string;
};
const hits: Hit[] = [];
const flashes = new WeakMap<Point, Hit>();

const backdrop = title();
const shade = surface(36, 12).canvas;
const brush = paint(shade.getContext("2d")!);
for (let j = 0; j < 12; j++) {
  const half = Math.floor(18 * Math.sqrt(1 - ((j - 5.5) / 6) ** 2));
  brush(18 - half, j, half * 2, 1, "#070e2280");
}
export const settings = {
  floatingStick: true,
  stickSide: "right",
  shake: true,
  particles: true,
  numbers: false,
  volume: 25,
  ...JSON.parse(read("settings") || "{}"),
} as {
  floatingStick: boolean;
  stickSide: "left" | "right";
  shake: boolean;
  particles: boolean;
  numbers: boolean;
  volume: number;
};
type Effect = Point & {
  end: Point;
  lift: number;
  endLift: number;
  k: number;
  r: number;
  label: string;
  time: number;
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
  const damage = Number(label) > 0;
  if (damage) {
    const hit = {
      x: a.x,
      y: a.y,
      id: "id" in a && typeof a.id === "number" ? a.id : 0,
      time: clock,
      k,
      lift: contactHeight(a),
      label,
    };
    flashes.set(a, hit);
    // Separate the burst budget from area markers and chain links. All
    // targets still react even if an entire wave gets hit in one tick.
    if (hits.length < 48) hits.push(hit);
  } else if (effects.length < (settings.particles ? 120 : 32))
    effects.push({
      x: a.x,
      y: a.y,
      end: { x: b.x, y: b.y },
      lift: contactHeight(a),
      endLift: contactHeight(b),
      k,
      r,
      label,
      time: clock,
    });
  if (r >= 65 && settings.shake && !reducedMotion.matches) shake = 3;
  if (
    audio &&
    settings.volume &&
    performance.now() - lastSound > 85 &&
    (damage || !label || r)
  ) {
    lastSound = performance.now();
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime;
    o.type = damage && (k === 1 || k === 3) ? "sawtooth" : "triangle";
    o.frequency.value =
      [
        520, 110, 830, 165, 950, 240, 640, 320, 715, 535, 195, 310, 1190, 85,
        890, 410, 140, 320, 1450,
      ][k] ?? 430;
    o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    g.gain.value = settings.volume * (damage ? 0.00042 : 0.001);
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
  // Keep the primary attack readable on slower phones. Secondary sparks and
  // simultaneous bursts are the first things to scale back.
  const accents = settings.particles && !reducedMotion.matches;
  const detail = !low && accents;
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

  const zone = chapter(g.n);
  if (zone) {
    c.fillStyle = ["", "#24277b69", "#329bd04a", "#9c14485c"][zone];
    c.fillRect(0, 0, W, H);
    if (detail) {
      for (let j = 0; j < 96; j++) {
        const t = clock * (zone === 2 ? 42 : 24) + j * 133;
        const px = (j * 257 + Math.sin(t / 32) * 15 - hx * 0.12 + 2 * W) % W;
        const py = zone === 2 ? t % H : H - (t % H);
        b(
          px,
          py,
          zone === 2 ? 3 : 2,
          zone === 3 ? 6 : 3,
          ["", "#94fff4cc", "#ecffffdf", "#ff914dcc"][zone],
        );
      }
    }
  }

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
        const bob = reducedMotion.matches ? 0 : pulse * 3;
        if (detail) c.drawImage(glows[4], -29, -98 + bob, 58, 58);
        c.drawImage(
          crystals[reducedMotion.matches ? 0 : Math.floor(clock * 14) % 16],
          -12,
          -83 + bob,
          24,
          28,
        );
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
        if (drop.k >= 10) {
          shadow(32);
          c.translate(0, -18 + pulse * 3);
          c.drawImage(glows[drop.k], -32, -32, 64, 64);
          b(-16, -16, 32, 32, "#110f2c");
          c.strokeStyle = weapons[drop.k].color;
          c.strokeRect(-16, -16, 32, 32);
          c.drawImage(iconFrame(drop.k, frame), -16, -16, 32, 32);
          return;
        }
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
        if (drop.k === 0) {
          const index = reducedMotion.matches
            ? 0
            : Math.floor(clock * 15 + Math.abs(drop.x)) % 16;
          c.drawImage(crystals[index], -6, -7, 12, 14);
        } else if (drop.k === 1) {
          const w = 3 + Math.abs(Math.cos(clock * 4 + drop.y)) * 3;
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
        const kick = reducedMotion.matches
          ? 0
          : Math.max(0, 1 - (clock - motion.shot) * 6);
        shadow(size);
        if (obscuresHero(p, size * 0.67, size * 0.85)) c.globalAlpha = 0.4;
        if (!low) c.drawImage(glows[t.k], -40, -70, 80, 80);
        c.drawImage(
          towerFrame(
            t.k,
            t.l,
            reducedMotion.matches
              ? 0
              : (frame + Math.abs(Math.round(t.x + t.y))) % 8,
          ),
          -size / 2,
          -size * 0.86 + kick * 7,
          size,
          size - kick * 7,
        );
        if (detail && t.l >= 4) {
          for (let j = 0; j < 4; j++) {
            const a = clock * 2.5 + j * 1.57;
            b(
              Math.cos(a) * size * 0.43,
              -size * 0.42 + Math.sin(a) * 9,
              4,
              4,
              j % 2 ? "#fff3b9" : weapons[t.k].color,
            );
          }
        }
        if (kick > 0) {
          c.globalAlpha *= kick;
          c.drawImage(glows[t.k], -38, -80, 76, 76);
          if (detail) {
            const y = -size * 0.56;
            for (let j = 0; j < 7; j++) {
              const a = 3.14 + j * 0.52;
              b(
                Math.cos(a) * (1 - kick) * 40,
                y + Math.sin(a) * (1 - kick) * 44,
                4,
                4,
                weapons[t.k].color,
              );
            }
            b(-12 * kick, y, 24 * kick, 3, "#fffcdf");
            b(-2, y - 13 * kick, 4, 26 * kick, "#fffcdf");
          }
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
          c.drawImage(
            towerFrame(kind, 1, accents ? frame : 0),
            -36,
            -63,
            73,
            73,
          );
        },
      });
  }
  for (const m of g.mobs) {
    const size = mobSize(m);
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
        const moving = o?.id === m.id && (o.x !== m.x || o.y !== m.y);
        const f =
          moving && m.ice <= 0 && m.stun <= 0
            ? (Math.floor(o.travel / (size * 0.115)) + m.id) % 8
            : 0;
        if (!low) shadow(size * 0.82);
        if (obscuresHero(p, size * 0.7, size * 0.8)) c.globalAlpha = 0.62;
        if (m.champion) {
          c.drawImage(glows[0], -70, -126, 140, 140);
          b(-14, -94, 28, 6, "#ffac38");
          for (const x of [-14, -3, 8]) b(x, -101, 6, 10, "#ffe369");
        }
        const hit = flashes.get(m);
        const age = hit && hit.id === m.id ? clock - hit.time : Infinity;
        // Pivot the body around its planted feet. No gameplay displacement.
        c.save();
        if (age < 0.17 && !reducedMotion.matches) {
          const lean =
            Math.sin(Math.PI * Math.sqrt(age / 0.17)) *
            (m.k === 5 ? 0.07 : 0.17);
          c.rotate(lean * (m.x >= hx ? 1 : -1));
        }
        const skin = m.k === 5 && g.n >= 20 ? 10 : m.k;
        if (m.k === 8) c.translate(0, -10 - pulse * 4);
        if (m.k === 7 && m.cd < 0) c.translate(0, Math.sin(m.cd * 10) * 13);
        c.drawImage(
          frames[skin][m.k === 8 && m.ice <= 0 ? frame : f],
          -size / 2,
          -size * 0.86,
          size,
          size,
        );
        if (hit && age < 0.085 && !reducedMotion.matches)
          c.drawImage(glows[hit.k], -size / 2, -size * 0.86, size, size);
        c.restore();
        if (m.elite || m.ice > 0 || m.stun > 0 || m.slow > 0)
          text(
            { x: 0, y: -size * 0.83 },
            m.ice > 0 ? "❄" : m.stun > 0 ? "ϟ" : m.slow > 0 ? "↓" : "★",
            m.elite ? "#ffc858" : "#9efaff",
          );
      },
    });
  }
  function drawAlly(u: import("./forge").ForgeUnit) {
    if (u.k === 18 && u.cd > 0) return;
    const o = previous.get(u);
    const x = u.x + ((o?.x ?? u.x) - u.x) * (1 - alpha);
    const y = u.y + ((o?.y ?? u.y) - u.y) * (1 - alpha);
    const p = camera.project(x, y);
    const k = u.k;
    if (k === 9 || k === 23) {
      const solar = k === 9;
      const r = solar ? sunRadius(u.rank) : 58;
      if (u.y - r > bottom || !visible(p, r * 2, 180)) return;
      circle(u, r, solar ? "#ffd466b0" : "#93ff4e96");
      c.fillStyle = solar ? "#ffab3020" : "#65de383d";
      c.fill();
      if (solar) {
        circle(u, (r * u.life) / (u.age + u.life), "#fff6ae");
        if (detail) {
          const q = camera.project(x, y, 32 + u.life * 150);
          c.drawImage(glows[9], q.x - 42, q.y - 42, 84, 84);
          b(q.x - 2, q.y - 15, 4, 30, "#fff291");
          b(q.x - 14, q.y - 2, 28, 4, "#fff6b7");
          b(q.x - 5, q.y - 5, 10, 10, "#fff");
        }
      }
      if (detail)
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4 + (solar ? u.age * 2 : 0);
          const radius = solar ? r : 10 + ((j * 23) % 44);
          const q = camera.project(
            x + Math.cos(a) * radius,
            y + Math.sin(a) * radius,
            solar ? 0 : (u.age * 28 + j * 5) % 20,
          );
          if (camera.inFront(q))
            b(
              q.x - 2,
              q.y - 2,
              4,
              solar ? 7 : 4,
              solar ? "#ffffbb" : "#beff63",
            );
        }
      return;
    }
    const size =
      k === 22
        ? u.rank === 1
          ? 50
          : 72
        : [48, 58, 37, 74, 39, 38, 45, 55, 51, 55, 31, 18][k - 10];
    if (!visible(p, size + 30, size + u.lift + 30)) return;
    const grounded = k === 10 || k === 11 || k === 17 || k === 20;
    const colorId = k >= 17 ? [7, 8, 13, 11, 16, 17][k - 17] : k;
    if (detail && (k === 18 || k === 22)) {
      const direction = k === 22 && u.age > 0.7 ? -1 : 1;
      for (let j = 1; j <= 7; j++) {
        const tail = j * 6 * direction;
        const q = camera.project(
          x - Math.cos(u.angle) * tail,
          y - Math.sin(u.angle) * tail,
          u.lift + Math.sin(j * 2 + u.age * 15) * 7,
        );
        const w = q.scale * (9 - j);
        if (camera.inFront(q))
          b(
            q.x - w / 2,
            q.y - w / 2,
            w,
            w,
            j % 3 === 0 ? "#fff8a8" : weapons[colorId].color + "bf",
          );
      }
    }
    if (k === 12 || k === 20)
      circle(u, k === 12 ? 46 : 30, weapons[colorId].color);
    if (k === 14) {
      // Sample the trail around THIS wizard's orbit, including remote players.
      // Every spark has its own drift and fades into violet at the tail.
      const r = weapons[k].r;
      const count = detail ? 26 : accents ? 11 : 0;
      const angle =
        u.angle - ((1 - alpha) * 2.9) / (g instanceof RaidView ? rate : 30);
      const cx = x - r * Math.cos(angle),
        cy = y - r * Math.sin(angle);
      const time = accents ? clock : 0;
      actors.push({
        p,
        draw: () => {
          for (let j = count; j > 0; j--) {
            const t = j / count;
            const a = angle - t * 1.22;
            const drift = Math.sin(j * 5 + time * 6) * (2 + 9 * t);
            const q = camera.project(
              cx + Math.cos(a) * (r + drift),
              cy + Math.sin(a) * (r + drift),
              u.lift + Math.cos(j * 2.3 + time * 7) * (3 + t * 10),
            );
            if (!camera.inFront(q)) continue;
            const w = ((2 + 5 * (1 - t)) * q.scale) / p.scale;
            const sx = (q.x - p.x) / p.scale,
              sy = (q.y - p.y) / p.scale;
            b(
              sx - w / 2,
              sy - w / 2,
              w,
              w,
              t > 0.72
                ? "#ab8cff"
                : t > 0.42
                  ? "#5284ff"
                  : j % 3
                    ? "#49edff"
                    : "#edffff",
            );
            if (detail && j % 5 === 0)
              b(sx + drift, sy + drift * 1.7, 3, 3, "#90ffdc");
          }
          c.translate(0, -u.lift);
          if (accents) c.drawImage(glows[k], -30, -30, 60, 60);
          moonMote(c, time, detail);
        },
      });
      return;
    }
    if (detail && (k === 15 || k === 16)) {
      for (let j = 1; j <= 8; j++) {
        const a = u.angle - j * (k === 15 ? -0.05 : 0.05),
          r = k === 16 ? 115 : weapons[k].r;
        const q = camera.project(
          x + (Math.cos(a) - Math.cos(u.angle)) * r,
          y + (Math.sin(a) - Math.sin(u.angle)) * r,
          u.lift,
        );
        if (visible(q, 10, 10))
          b(
            q.x,
            q.y,
            (6 - j * 0.55) * q.scale,
            3 * q.scale,
            weapons[k].color + "aa",
          );
      }
    }
    actors.push({
      p,
      draw: () => {
        if (grounded || detail) shadow(size * 0.65);
        c.translate(0, -u.lift);
        if (detail)
          c.drawImage(
            glows[colorId],
            -size,
            -size * (grounded ? 1.4 : 1),
            size * 2,
            size * 2,
          );
        if (k === 13) {
          if (accents)
            arcane(c, {
              from: { x: 0, y: 0 },
              to: { x: 0, y: 0 },
              element: "shadow",
              t: u.age * 0.45,
              tier: u.rank,
              colors: ["#bcff5a", "#91ffef"],
            });
          c.rotate(Math.atan2(Math.sin(u.angle) * 0.62, Math.cos(u.angle)));
          if (Math.cos(u.angle) < 0) c.scale(1, -1);
        } else if (k !== 12 && Math.cos(u.angle) < 0) c.scale(-1, 1);
        if (k === 17 && u.cd > 0.36) c.rotate((u.cd - 0.36) * 1.5);
        if (k === 20 && u.life < 0.25) c.scale(1.22, 1.22);
        c.drawImage(
          k === 22
            ? wheels[Math.floor(u.age * 24) % 8]
            : iconFrame(k, Math.floor(u.age * 14)),
          -size / 2,
          -size * (grounded ? 0.86 : 0.5),
          size,
          size,
        );
      },
    });
  }
  for (const u of g.forge.orbits) drawAlly(u);
  for (const u of g.forge.units) drawAlly(u);
  function badge(id: number, local = false) {
    const color = colors[id - 1];
    b(-19, -123, 38, 19, "#0a0b20e6");
    b(-19, -105, 38, 2, color);
    text({ x: 0, y: -109 }, local ? "YOU" : "P" + id, color);
  }
  if (g instanceof RaidView) {
    for (const mate of g.team) {
      if (mate.id === g.seat) continue;
      const o = previous.get(mate);
      const p = camera.project(
        mate.x + ((o?.x ?? mate.x) - mate.x) * (1 - alpha),
        mate.y + ((o?.y ?? mate.y) - mate.y) * (1 - alpha),
      );
      if (!visible(p, 88, 120)) continue;
      actors.push({
        p,
        draw: () => {
          const moving = !!o && (o.x !== mate.x || o.y !== mate.y);
          const attacking = mate.cd > 0.1 && mate.strike > 0;
          const img = wizard(
            frame,
            moving,
            attacking ? "focused" : "calm",
            attacking ? (mate.melee ? "slash" : "cast") : "idle",
            mate.cd > 0.2 ? 1 : 2,
            colors[mate.id - 1],
          );
          if (obscuresHero(p, 70, 100)) c.globalAlpha = 0.55;
          shadow(70);
          badge(mate.id);
          if (attacking ? Math.cos(mate.aim) < 0 : o && o.x > mate.x)
            c.scale(-1, 1);
          c.drawImage(img, -44, -112, 88, 120);
        },
      });
    }
  }
  actors.push({
    p: hero,
    draw: () => {
      shadow(74);
      if (g instanceof RaidView) badge(g.seat, true);
      c.translate(0, -36);
      animateWizard(c, g, frame, accents);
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

  if (detail) {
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
    const source = launches.get(a);
    const lift = target ? contactHeight(target) : 22;
    const shot =
      source && target
        ? flight({ x, y }, target, source, lift, a.k === 1)
        : { x, y, lift };
    const p = camera.project(shot.x, shot.y, shot.lift);
    if (!visible(p, 70, 32)) continue;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale, p.scale);
    if (target) {
      const aim = camera.project(
        target.x,
        Math.min(camera.rowY(camera.zoom * 6), target.y),
        lift,
      );
      c.rotate(Math.atan2(aim.y - p.y, aim.x - p.x));
    }
    const color = weapons[a.k].color;
    if (detail) c.drawImage(glows[a.k], -20, -20, 40, 40);
    b(-26, -1, 21, 3, color + "66");
    b(-16, -2, 15, 4, color);
    if (a.k === 6) {
      if (detail) c.drawImage(glows[4], -21, -21, 42, 42);
      bolt(c, clock, accents);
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
  let burstsLeft = 8;
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i],
      color = weapons[e.k].color;
    const age = clock - e.time;
    const remaining = 0.42 - age;
    if (remaining <= 0) {
      effects.splice(i, 1);
      continue;
    }
    c.globalAlpha = Math.min(1, remaining * 4);
    const p = camera.project(e.x, e.y);
    if (e.k === 18 && (e.r === 12 || e.r === 22)) {
      const near = camera.rowY(camera.zoom * 4);
      if (e.y <= near || e.end.y <= near) {
        const a = camera.project(e.x, Math.min(near, e.y), 47);
        const end = camera.project(e.end.x, Math.min(near, e.end.y), 22);
        spectrum(c, a, end, age, e.r, detail);
      }
      continue;
    }
    if (e.k === 9 && e.r >= 98 && visible(p, 190, 240))
      sunPillar(c, p, age, detail);
    if (e.label === "Heal" && e.k === 4 && e.r === 115) {
      // Simultaneous support casts share the same patch of ground.
      if (!visible(p, 60, 90)) continue;
      for (let j = -1; j <= 1; j++) {
        const x = p.x + j * 21 * p.scale,
          y = p.y - (65 - remaining * 100 + Math.abs(j) * 11) * p.scale;
        b(x - 5, y - 2, 11, 4, "#b5f36b");
        b(x - 2, y - 5, 4, 11, "#b5f36b");
      }
      continue;
    }
    if (e.r === 17 && !e.label) {
      if (!detail) continue;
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
    if (
      ((e.k >= 7 && e.r >= 40) || (e.k <= 5 && e.r >= 60)) &&
      visible(p, 190, 180) &&
      burstsLeft-- > 0
    ) {
      const point = { x: p.x, y: p.y - 20 * p.scale };
      arcane(
        c,
        {
          from: point,
          to: point,
          t: 0.6 + (age / 0.42) * 0.4,
          element: elements[e.k],
          tier: e.k === 12 || e.k === 13 || e.r >= 140 ? 3 : 2,
          seed: Math.round(e.x + e.y),
        },
        { reduced: !detail, density: 0.65 },
      );
    }
    if (e.r) {
      const r = e.r * (1 - remaining * 1.8);
      const life = age / 0.42;
      if (detail && visible(p, 2 * e.r, e.r)) {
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
      if (detail && e.r > 50) {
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
      if (
        e.label === "Shatter" ||
        e.label === "Overload" ||
        e.label === "Cluster destruction"
      ) {
        const q = camera.project(e.x, e.y, e.lift);
        if (visible(q, 96, 70))
          drawImpact(
            c,
            q.x,
            q.y,
            q.scale,
            e.k,
            age,
            Math.round(e.x + e.y),
            accents,
            e.label,
          );
      }
    } else if (!e.label) {
      const near = camera.rowY(camera.zoom * 4);
      if (e.y > near && e.end.y > near) continue;
      const a = camera.project(e.x, Math.min(near, e.y), e.lift);
      const b = camera.project(e.end.x, Math.min(near, e.end.y), e.endLift);
      c.save();
      c.translate(a.x, a.y);
      if (e.k === 13) {
        c.strokeStyle = color;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(
          (b.x - a.x) / 2,
          (b.y - a.y) / 2 + Math.sin(age * 35) * 14,
          b.x - a.x,
          b.y - a.y,
        );
        c.stroke();
      } else
        discharge(
          c,
          b.x - a.x,
          b.y - a.y,
          age,
          Math.round(e.x + e.end.y),
          detail,
        );
      c.restore();
    }
    if (e.label && visible(p, 120, 90))
      text(
        { x: p.x, y: p.y - (78 - remaining * 80) * p.scale },
        e.label,
        color,
      );
  }
  c.globalAlpha = 1;
  let bursts = 0;
  for (let i = hits.length - 1; i >= 0; i--) {
    const hit = hits[i],
      age = clock - hit.time;
    if (age >= 0.42) {
      hits.splice(i, 1);
      continue;
    }
    const p = camera.project(hit.x, hit.y, hit.lift);
    if (!visible(p, 80, 60)) continue;
    drawImpact(
      c,
      p.x,
      p.y,
      p.scale,
      hit.k,
      age,
      hit.id,
      accents && bursts++ < (low ? 4 : 16),
    );
    if (settings.numbers)
      text(
        { x: p.x, y: p.y - (20 + age * 74) * p.scale },
        hit.label,
        weapons[hit.k].color,
      );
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
  for (const m of g.mobs) dot(m, "#ff6367", m.k === 5 ? 7 : m.k >= 6 ? 4 : 2);
  for (const t of g.towers) dot(t, "#ffd173", 3);
  dot(home, "white", 6);
  if (g instanceof RaidView)
    for (const p of g.team) dot(p, colors[p.id - 1], 5);
  dot(g.hero, g instanceof RaidView ? "#ffffff" : "#43ffc1", 5);
  // Sample new contact events at age zero before advancing the visual clock.
  clock += dt;
}
