import type { Game, Point, Mob, Tower } from "./game";
import { weapons, towerDelay, towerDamage } from "./data";

export type ForgeUnit = Point & {
  k: number;
  age: number;
  life: number;
  lift: number;
  angle: number;
  cd: number;
  target: number;
  damage: number;
  rank: number;
  dx: number;
  dy: number;
  hits?: number[];
};
export function freshForge() {
  return {
    ranks: [1, 0, 0, 0, 1, 0, 0],
    embers: 2,
    bonus: [0, 0, 0, 0],
    lightning: 0.45,
    cooldowns: [0.65, 1.2, 2, 2.8],
    units: [] as ForgeUnit[],
    orbits: [] as ForgeUnit[],
    time: 0,
  };
}
export function clearForge(g: Game) {
  g.forge.units = [];
  const fresh = freshForge();
  g.forge.cooldowns = fresh.cooldowns;
  g.forge.lightning = fresh.lightning;
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function unit(
  k: number,
  p: Point,
  d: number,
  l: number,
  life: number,
  m?: Mob,
): ForgeUnit {
  return {
    k,
    x: p.x,
    y: p.y,
    damage: d,
    rank: l,
    age: 0,
    life,
    lift: 0,
    angle: 0,
    cd: 0,
    target: m?.id ?? 0,
    dx: m?.x ?? p.x,
    dy: m?.y ?? p.y,
  };
}
function add(g: Game, u: ForgeUnit) {
  if (g.forge.units.length < 128) g.forge.units.push(u);
}
function push(m: Mob, p: Point, step: number) {
  if (m.k === 5) return;
  const f = step / Math.max(1, distance(m, p));
  m.x = Math.min(800, Math.max(-800, m.x + (m.x - p.x) * f));
  m.y = Math.min(800, Math.max(-800, m.y + (m.y - p.y) * f));
}
// Aim one ray down the centre of the pack. Extra rays fan out symmetrically.
function spread(l: number) {
  return l === 5
    ? [0, -0.32, 0.32, -0.64, 0.64]
    : l === 4
      ? [0, -0.32, 0.32]
      : l === 3
        ? [0, 0.32]
        : [0];
}
export function forgeTower(g: Game, t: Tower, dt: number) {
  if ((t.cd -= dt) > 0) return;
  const { k, l } = t,
    w = weapons[k],
    m = g.nearest(t, w.r);
  if (!m) {
    t.cd = 0.1;
    return;
  }
  t.cd = towerDelay(k, l, g.stats);
  const d = towerDamage(k, l, g.stats);
  const aim = Math.atan2(m.y - t.y, m.x - t.x);
  if (k === 17 || k === 18) {
    for (const angle of spread(l)) {
      const a = aim + angle,
        dx = Math.cos(a),
        dy = Math.sin(a);
      if (k === 17) {
        const blade = unit(22, t, d, l, 1.4);
        blade.angle = a;
        blade.lift = 20;
        add(g, blade);
      } else {
        const end = { x: t.x + dx * w.r, y: t.y + dy * w.r };
        g.fx(t, end, k, l === 1 ? 12 : 22);
        g.grid.visit(t, w.r, (e) => {
          const x = e.x - t.x,
            y = e.y - t.y;
          if (
            x * dx + y * dy >= 0 &&
            Math.abs(x * dy - y * dx) <= (l === 1 ? 12 : 22)
          )
            g.hit(e, d, k);
        });
      }
    }
    return;
  }
  const count =
    k === 9
      ? l === 5
        ? 3
        : l >= 3
          ? 2
          : 1
      : k === 7
        ? [1, 2, 2, 3, 4][l - 1]
        : Math.min(7, 1 + 2 * l);
  const seen: Mob[] = [];
  for (let i = 0; i < count; i++) {
    const target = i === 0 ? m : (g.nearest(t, w.r, seen) ?? m);
    seen.push(target);
    if (k === 9) {
      // A fixed warning sigil is also the centre of the eventual blast.
      add(g, unit(9, target, d, l, 0.48 + 0.21 * i));
      continue;
    }
    const u = unit(k === 7 ? 17 : 18, t, d, l, k === 7 ? 5 : 3, target);
    u.x += (i - (count - 1) / 2) * 9;
    u.lift = k === 7 ? 0 : 35;
    u.angle = aim;
    u.cd = k === 7 ? 0 : i * 0.09;
    add(g, u);
  }
}

export const sunRadius = (rank: number) => 84 + rank * 14;
function flySaw(g: Game, u: ForgeUnit) {
  // The launch point stays in dx/dy, even after a mid-flight save.
  const back = u.age >= 0.7;
  const reach = weapons[17].r * Math.max(0, 1 - Math.abs(1 - u.age / 0.7));
  u.x = u.dx + Math.cos(u.angle) * reach;
  u.y = u.dy + Math.sin(u.angle) * reach;
  const hits = (u.hits ??= []);
  g.grid.visit(u, u.rank === 1 ? 28 : 42, (m) => {
    const pass = back ? -m.id : m.id;
    if (hits.includes(pass)) return;
    hits.push(pass);
    g.hit(m, u.damage, 17);
  });
}

function orbit(g: Game, dt: number) {
  const f = g.forge,
    h = g.hero;
  let index = 0;
  for (let k = 14; k <= 16; k++) {
    const w = weapons[k],
      rank = f.ranks[k - 10];
    const count = rank ? rank + Number(k === 14) : 0;
    for (let i = 0; i < count; i++) {
      let u = f.orbits[index];
      if (!u || u.k !== k) u = f.orbits[index] = unit(k, h, 0, rank, 0);
      index++;
      const a =
        f.time * (k === 14 ? 2.9 : k === 15 ? -2.1 : 1.35) +
        (2 * Math.PI * i) / count;
      const r = k === 16 ? 115 : w.r;
      u.angle = a;
      u.age = f.time;
      u.x = h.x + Math.cos(a) * r;
      u.y = h.y + Math.sin(a) * r;
      u.lift = (k === 16 ? 60 : 30) + 4 * Math.sin(a * 3);
      if (g.phase !== "fight" || (u.cd -= dt) > 0) continue;
      const d =
        w.d *
        (1 + 0.32 * (rank - 1)) *
        (1 + 0.15 * g.stats[0]) *
        (g.power > 0 ? 2 : 1);
      if (k === 16) {
        const m = g.nearest(u, w.r);
        if (m) {
          const shot = unit(21, u, d, rank, 1.1, m);
          shot.lift = u.lift;
          add(g, shot);
          u.cd = w.time;
        }
      } else {
        g.grid.visit(u, k === 14 ? 29 : 40, (m) => {
          g.hit(m, d, k);
          u.cd = w.time;
          if (k === 14 && f.ranks[5]) m.slow = Math.max(1, m.slow);
          if (k === 15) {
            push(m, h, 55);
            m.stun = Math.max(m.stun, 0.32);
          }
        });
        if (u.cd > 0 && k === 15) g.fx(u, u, k, 42);
      }
    }
  }
  f.orbits.length = index;
}

function cast(g: Game, k: number, l: number, m: Mob) {
  const h = g.hero,
    w = weapons[k],
    d =
      w.d *
      (1 + 0.4 * (l - 1)) *
      (1 + 0.18 * g.stats[0]) *
      (g.power > 0 ? 2 : 1);
  for (let i = 0; i < (k === 10 ? l : 1); i++) {
    const u = unit(
      k,
      h,
      d,
      l,
      k === 10 ? 3 : k === 11 ? 4 : k === 12 ? 1.12 : 0.64,
      m,
    );
    u.angle = Math.atan2(m.y - h.y, m.x - h.x);
    if (k === 10) {
      u.x -= Math.sin(u.angle) * i * 36;
      u.y += Math.cos(u.angle) * i * 36;
    }
    if (k === 12) {
      u.dx = (m.x - u.x) / 0.82;
      u.dy = (m.y - u.y) / 0.82;
    }
    if (k === 13) u.lift = 50;
    add(g, u);
  }
}

function advance(g: Game, u: ForgeUnit, dt: number) {
  const k = u.k,
    l = u.rank,
    d = u.damage,
    area = 1 + 0.18 * g.stats[7];
  u.age += dt;
  u.life -= dt;
  u.cd -= dt;
  const expired = u.life <= 0;
  if (k === 9) {
    if (expired) {
      const r = sunRadius(l);
      g.blast(u, r, d, 9);
      if (l >= 4) g.grid.visit(u, r, (m) => (m.stun = Math.max(m.stun, 0.8)));
    }
    return;
  }
  if (k === 22) {
    flySaw(g, u);
    return;
  }
  if (k === 23) {
    if (u.cd <= 0) {
      g.grid.visit(u, 58, (m) => {
        g.hit(m, d * 0.22, 8);
        m.slow = Math.max(m.slow, 0.65);
      });
      u.cd = 0.35;
    }
    if (expired && l === 5) g.blast(u, 84, d, 8);
    return;
  }
  if (k === 20) {
    if (expired) g.blast(u, 112 * area, d, 11, "Handbag!");
    return;
  }
  if (k === 12) {
    const step = Math.max(0, Math.min(dt, 0.82 - (u.age - dt)));
    u.x += u.dx * step;
    u.y += u.dy * step;
    u.lift = 18 + Math.sin(Math.min(1, u.age / 0.82) * Math.PI) * 94;
    if (expired) {
      g.blast(u, (130 + 24 * l) * area, d, k, "Hallelujah!");
      g.hp = Math.min(100, g.hp + 4 * (l - 1));
    }
    return;
  }
  let m = g.byId.get(u.target);
  if (!m || m.hp <= 0) {
    m = g.nearest(u, 380);
    if (m) u.target = m.id;
  }
  if (m) {
    u.dx = m.x;
    u.dy = m.y;
  }
  const dx = u.dx - u.x,
    dy = u.dy - u.y,
    dist = Math.hypot(dx, dy);
  if (dist > 0.01) u.angle = Math.atan2(dy, dx);
  if (k === 13) {
    if (expired) {
      const orb = unit(19, u, d, l, 3, m);
      orb.dx = u.dx;
      orb.dy = u.dy;
      orb.lift = 34;
      add(g, orb);
    }
    return;
  }
  if (k === 18 && u.cd > 0) return;
  if (k === 17 && expired && g.forge.ranks[1])
    add(g, unit(20, u, d * 2, l, 0.48));
  if (k === 17 && dist < 34 && m) {
    if (u.cd <= 0) {
      g.hit(m, d, 7);
      u.cd = 0.56;
      if (l === 5) add(g, unit(20, u, d * 0.75, l, 0.42));
      if (l >= 3) {
        g.grid.visit(u, 48, (e) => {
          if (e !== m) g.hit(e, d * 0.45, 7);
          e.stun = 0.28;
        });
        g.fx(u, u, 7, 48);
      }
    }
    return;
  }
  if (k === 19 && u.cd <= 0) {
    let links = 0;
    g.grid.visit(u, 145, (e) => {
      if (links >= (l + 2) * (g.forge.ranks[5] ? 2 : 1)) return;
      links++;
      g.hit(e, d * 0.3, 13);
      g.fx(u, e, 13);
    });
    u.cd = 0.16;
  }
  if (k === 11 && u.cd <= 0 && u.rank > 1 && dist < 85 * u.rank) {
    add(g, unit(20, u, d, l, 0.75));
    u.rank--;
    u.cd = 0.26;
  }
  const speed =
    k === 10 ? 255 : k === 11 ? 198 : k === 17 ? 168 : k === 19 ? 169 : 386;
  const step = Math.min(speed * dt, dist);
  if (dist > 0) {
    u.x += (dx / dist) * step;
    u.y += (dy / dist) * step;
  }
  if (k === 10) u.lift = 24 * Math.abs(Math.sin(u.age * 9));
  if (k === 18)
    u.lift =
      19 +
      Math.min(1, dist / 100) * (17 + Math.sin(u.age * 14 + u.x * 0.08) * 9);
  if (k === 21) u.lift = Math.max(17, u.lift - 70 * dt);
  if (k === 17 || (!expired && dist - step > 12)) return;
  if (k === 10) {
    if (g.forge.ranks[2]) {
      g.grid.visit(u, 112 * area, (e) => {
        e.stun = Math.max(e.stun, 1.2);
      });
      g.fx(u, u, 12, 112 * area, "Holy flock!");
    }
    g.blast(u, 96 * area, d, 10, g.forge.ranks[2] ? "" : "Baa-boom!");
  }
  if (k === 11) {
    for (let i = 0; i < u.rank; i++)
      add(g, unit(20, { x: u.x + 28 * i, y: u.y }, d, l, 0.48 + i * 0.18));
    g.fx(u, u, 11, 32, "Special delivery");
  }
  if (k === 19) g.blast(u, 131 * area, d, 13, "Bloom!");
  if (k === 18 && m && dist - step <= 12) {
    g.hit(m, d, 8);
    g.fx(u, u, 8, 36);
    if (l >= 4) add(g, unit(23, u, d, l, 1.55));
    if (g.forge.ranks[6]) g.blast(u, 46, d * 0.48, 16);
    m.slow = Math.max(m.slow, 0.8);
  }
  if (k === 21) g.blast(u, 43, d, 16);
  u.life = 0;
}
// Branches share one midair junction. Pick the entire fan before dealing
// damage, so even a lethal first hit leaves the other branches connected.
function forkLightning(g: Game, dt: number) {
  const f = g.forge;
  // Older saves have the original seven Forge ranks but no lightning timer.
  f.lightning = Math.max(0, (f.lightning ?? 0.45) - dt);
  if (f.lightning > 0) return;
  const h = g.hero,
    lead = g.nearest(h, 340);
  if (!lead) return;
  const targets = [lead];
  const limit = Math.min(5, 3 + Math.floor(g.level / 5) + g.stats[8]);
  while (targets.length < limit) {
    const m = g.nearest(lead, 210, targets);
    if (!m) break;
    targets.push(m);
  }
  const split =
    targets.length === 1
      ? h
      : {
          x: h.x + (lead.x - h.x) * 0.55,
          y: h.y + (lead.y - h.y) * 0.55,
        };
  // Use the same electric link and hit events that the raid already sends.
  if (split !== h) g.fx(h, split, 2);
  for (const m of targets) g.fx(split, m, 2);
  const power = (1 + 0.18 * g.stats[0]) * (g.power > 0 ? 2 : 1);
  for (const m of targets) g.hit(m, (m === lead ? 24 : 14) * power, 2);
  f.lightning = 2.4 / (1 + 0.06 * g.stats[1]);
}

export function forgeTick(g: Game, dt: number) {
  const f = g.forge;
  f.time += dt;
  orbit(g, dt);
  if (g.phase !== "fight") return;
  forkLightning(g, dt);
  for (let i = 0; i < 4; i++) {
    const k = i + 10,
      w = weapons[k],
      bonus = f.bonus[i] > 0;
    f.cooldowns[i] -= dt;
    if (!bonus && (!f.ranks[i] || f.cooldowns[i] > 0)) continue;
    const m = g.nearest(g.hero, bonus ? 700 : w.r);
    if (!m) continue;
    cast(g, k, Math.max(1, f.ranks[i]), m);
    if (bonus) f.bonus[i]--;
    else f.cooldowns[i] = w.time / (1 + 0.06 * g.stats[1]);
  }
  for (let i = f.units.length - 1; i >= 0; i--) {
    const u = f.units[i];
    advance(g, u, dt);
    if (u.life <= 0) f.units.splice(i, 1);
  }
}
