import type { Game, Mob } from "./game";

// Slots 6–9 follow the original foes. The Rift King retains the boss slot.
export const newFoes = [
  {
    name: "Jelly Jester",
    hp: 26,
    v: 45,
    p: 4,
    description:
      "Splits into two fragile swarm minions. Save a blast for the encore.",
  },
  {
    name: "Coin Maw",
    hp: 52,
    v: 34,
    p: 7,
    description: "Coils up and lunges at the keep. Drops extra scrap.",
  },
  {
    name: "Bloodwing",
    hp: 27,
    v: 62,
    p: 4,
    description: "Dives at the wizard. A bite restores its health.",
  },
  {
    name: "Drum Ogre",
    hp: 84,
    v: 35,
    p: 8,
    description:
      "Each drumbeat pushes its allies ahead. Freeze the pack to stop it.",
  },
];

// Replace scheduled spawns without changing wave counts or reserving the boss slot.
export function extraFoe(n: number, spawned: number): number | undefined {
  if (spawned % 22 === 4) return 6;
  if (spawned % 41 === 8) return 7;
  if (n >= 2 && spawned % 16 === 6) return 8;
  if (n >= 3 && spawned % 32 === 9) return 9;
}

export function onDefeat(g: Game, m: Mob) {
  if (m.k === 6) {
    for (const side of [-1, 1]) {
      const child = g.spawn(0, { x: m.x + side * 18, y: m.y });
      child.hp = child.max = child.max / 2;
    }
    g.fx(m, m, 4, 33, "Split!");
  } else if (m.k === 7) {
    g.drops.push({ x: m.x - 10, y: m.y, k: 1 }, { x: m.x + 10, y: m.y, k: 1 });
    g.fx(m, m, 0, 40, "Jackpot");
  }
}

// Stop short of the keep so contact damage still uses the normal defence rules.
function advance(m: Mob, step: number) {
  const length = Math.hypot(m.x, m.y);
  if (length <= 40) return false;
  const scale = Math.max(40, length - step) / length;
  m.x *= scale;
  m.y *= scale;
  return true;
}

// Only a special movement or attack consumes a turn. Cooldowns pause naturally
// when the game skips a frozen or stunned enemy's turn.
export function enemyTurn(g: Game, m: Mob, dt: number): boolean {
  const h = g.hero;
  if (m.k === 5 && g.n >= 20 && m.cd <= 0) {
    // Flank the keep on both sides, clear of the wizard's current position.
    const angle = Math.atan2(m.y, m.x);
    for (const side of [-1, 1]) {
      let x = -side * 300 * Math.sin(angle);
      let y = side * 300 * Math.cos(angle);
      if (Math.hypot(x - h.x, y - h.y) < 150) {
        x *= 1.6;
        y *= 1.6;
      }
      const bat = g.spawn(8, { x, y });
      g.fx(bat, bat, 5, 56, "Rift");
    }
  }
  if (m.k === 7) {
    if (m.cd <= -0.3) {
      m.cd = 2.5;
      if (m.champion)
        for (const side of [-1, 1]) g.spawn(6, { x: m.x + side * 45, y: m.y });
    }
    if (m.cd > 0.4 || Math.hypot(m.x, m.y) <= 40) return false;
    if (m.cd + dt > 0.4) g.fx(m, m, 0, 28, "Snap!");
    // Telegraph with a short pause, then bound forward over nine ticks.
    if (m.cd > 0) return true;
    return advance(m, dt * 255 * (m.slow > 0 ? 0.48 : 1));
  }
  if (m.k === 8 && m.cd <= 0) {
    const dx = h.x - m.x;
    const dy = h.y - m.y;
    const distance = Math.hypot(dx, dy);
    if (m.cd <= -0.85 || distance > 240) {
      m.cd = distance > 240 ? 0.35 : 2.8;
      return false;
    }
    if (distance <= 23) {
      if (!g.god) {
        g.hp -= (m.elite ? 6 : 3) * (1 + g.n * 0.045);
        m.hp = Math.min(m.max, m.hp + m.max * 0.35);
        g.fx(m, m, 3, 29, "Bite");
      }
      m.cd = 2.8;
      return true;
    }
    if (m.cd + dt > 0) g.fx(m, m, 3, 25, "Dive!");
    const f = Math.min(1, (dt * (m.slow > 0 ? 110 : 230)) / distance);
    m.x += dx * f;
    m.y += dy * f;
    return true;
  }
  if (m.k === 9 && m.cd <= 0) {
    m.cd = m.champion ? 2.6 : 3.8;
    if (m.champion)
      for (const side of [-1, 1]) g.spawn(3, { x: m.x + side * 38, y: m.y });
    g.grid.visit(m, 150, (ally) => {
      if (ally !== m && ally.k !== 5 && ally.ice <= 0 && ally.stun <= 0)
        advance(ally, ally.slow > 0 ? 16 : 34);
    });
    g.fx(m, m, 0, 150, "March!");
  }
  return false;
}
