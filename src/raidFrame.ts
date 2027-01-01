import { Game, type Mob } from "./game";
import { batteries, capacity, type Raid } from "./raid";
import { foes } from "./data";
import type { ForgeUnit } from "./forge";

// Short-lived sprites need stable identities for interpolation, even when
// another projectile is removed from the middle of its array.
const identities = new WeakMap<object, number>();
let nextId = 0;
function key(sprite: object) {
  if (!identities.has(sprite)) identities.set(sprite, ++nextId);
  const id = identities.get(sprite)!;
  return [(id >>> 15) & 32767, id & 32767];
}

// A full positional frame is independent of its predecessor. Slow connections
// can skip old frames without losing a death, a pickup or a late join.
export function pack(g: Raid) {
  const status =
    g.phase === "dead" ? 2 : g.phase === "won" ? 3 : g.rest ? 1 : 0;
  const a = [
    g.n,
    status,
    g.rest,
    Math.ceil(g.hp),
    Math.ceil(g.keep),
    g.left,
    g.kills,
    g.xp,
    g.level,
    +(g.power > 0),
    +(g.speed > 0),
    g.towers.length,
    ...g.towers.map((t) => Math.round(t.cd * 100)),
    g.party.length,
  ];
  const unit = (u: ForgeUnit) =>
    a.push(
      ...key(u),
      u.k,
      u.rank,
      u.x,
      u.y,
      u.lift,
      u.angle * 100,
      u.age * 30,
      u.life * 30,
      u.cd * 30,
    );
  for (const f of g.party) {
    a.push(
      f.id,
      f.hero.x,
      f.hero.y,
      f.hero.cd * 100,
      f.aim * 100,
      f.strike,
      +f.melee,
      ...f.forge.cooldowns.map((v) => Math.max(0, Math.ceil(v))),
    );
    a.push(f.forge.orbits.length);
    f.forge.orbits.forEach(unit);
    a.push(f.forge.units.length);
    f.forge.units.forEach(unit);
  }
  a.push(g.mobs.length);
  for (const m of g.mobs) {
    const flags =
      +m.elite +
      2 * Number(!!m.champion) +
      4 * Number(m.ice > 0) +
      8 * Number(m.stun > 0) +
      16 * Number(m.slow > 0);
    a.push(m.id, m.k, m.x, m.y, flags, m.hp, m.max, m.cd * 10);
  }
  a.push(g.shots.length);
  for (const s of g.shots) a.push(...key(s), s.k, s.x, s.y, s.target);
  a.push(g.drops.length);
  for (const d of g.drops)
    a.push(...key(d), d.k, d.x, d.y, Number(!!d.pullTime));
  a.push(g.bursts.length);
  for (const b of g.bursts) a.push(...b);
  g.bursts.length = 0;
  const p = g.warning;
  a.push(p ? 1 : 0);
  if (p) a.push(p.x, p.y, p.time * 100);
  return Int16Array.from(a, (v) =>
    Math.round(Math.min(32767, Math.max(-32768, v))),
  ).buffer;
}

type Mate = {
  id: number;
  x: number;
  y: number;
  aim: number;
  strike: number;
  melee: boolean;
  cd: number;
};
export class RaidView extends Game {
  team: Mate[] = [];
  seat = 0;
  status = 0;
  rest = 0;
  updated = 0;
  private sprites = new Map<number, object>();
  constructor() {
    super();
    this.phase = "fight";
    this.forge.ranks.fill(1);
  }
  // Only numeric, length-bounded records cross the network. Never load a
  // stranger's JSON save, labels, URLs or arbitrary fields into the game.
  applyFrame(buffer: ArrayBuffer, seat: number) {
    if (buffer.byteLength > 65536 || buffer.byteLength % 2)
      throw Error("Frame size");
    const data = new Int16Array(buffer);
    let i = 0;
    function read(min = -32768, max = 32767) {
      const v = data[i++];
      if (v === undefined || v < min || v > max)
        throw Error("Invalid raid record");
      return v;
    }
    const list = <T>(limit: number, fn: () => T) =>
      Array.from({ length: read(0, limit) }, fn);
    this.n = read(1, 20);
    this.status = read(0, 3);
    this.rest = read(0, 180);
    this.hp = read();
    this.keep = read();
    this.left = read(0, 1200);
    this.kills = read(0);
    this.xp = read(0);
    this.level = read(1);
    this.power = read(0, 1);
    this.speed = read(0, 1);
    this.seat = seat;
    const batteriesForWave = batteries(this.status === 1 ? this.n - 1 : this.n);
    const cooldowns = list(11, () => read() / 100);
    this.towers = batteriesForWave
      .slice(0, cooldowns.length)
      .map((t, index) =>
        Object.assign(this.towers[index] ?? {}, t, { cd: cooldowns[index] }),
      );
    const key = () => read(0) * 32768 + read(0);
    const previous = this.sprites;
    this.sprites = new Map();
    const sprite = <T extends object>(id: number, value: T) => {
      if (this.sprites.has(id)) throw Error("Duplicate sprite");
      const item = Object.assign(previous.get(id) ?? {}, value);
      this.sprites.set(id, item);
      return item;
    };
    const units: ForgeUnit[] = [];
    function unit(): ForgeUnit {
      return sprite(key(), {
        k: read(9, 23),
        rank: read(1, 5),
        x: read(),
        y: read(),
        lift: read(),
        angle: read() / 100,
        age: read(0) / 30,
        life: read() / 30,
        cd: read() / 30,
        dx: 0,
        dy: 0,
        target: 0,
        damage: 0,
      });
    }
    const old = this.team;
    this.team = list(capacity, () => {
      const id = read(1, capacity),
        x = read(-750, 750),
        y = read(-750, 750),
        cd = read() / 100,
        aim = read() / 100,
        strike = read(0),
        melee = !!read();
      const cds = [read(), read(), read(), read()];
      units.push(...list(10, unit), ...list(128, unit));
      if (id === seat) {
        this.forge.cooldowns = cds;
        Object.assign(this.hero, { x, y, cd });
        if (strike && old.find((p) => p.id === seat)?.strike !== strike)
          this.onAttack?.(aim, melee);
      }
      return Object.assign(old.find((p) => p.id === id) ?? {}, {
        id,
        x,
        y,
        cd,
        aim,
        strike,
        melee,
      });
    });
    if (!this.team.some((p) => p.id === seat)) throw Error("Missing wizard");
    this.forge.units = units;
    const prev = this.byId;
    this.byId = new Map();
    this.mobs = list(2600, () => {
      const id = read(1),
        k = read(0, foes.length - 1),
        x = read(),
        y = read(),
        flags = read(0, 31),
        hp = read(),
        max = read(1),
        cd = read() / 10;
      const mob: Mob = Object.assign(prev.get(id) ?? {}, {
        id,
        k,
        x,
        y,
        elite: !!(flags & 1),
        champion: !!(flags & 2),
        ice: flags & 4,
        stun: flags & 8,
        slow: flags & 16,
        hp,
        max,
        cd,
        pull: 0,
      });
      this.byId.set(id, mob);
      return mob;
    });
    this.shots = list(512, () =>
      sprite(key(), {
        k: read(0, 6),
        x: read(),
        y: read(),
        target: read(),
        d: 0,
        l: 1,
      }),
    );
    this.drops = list(2048, () => {
      const id = key(),
        k = read(0, 13);
      if (k > 5 && k < 10) throw Error("Drop type");
      return sprite(id, { k, x: read(), y: read(), pullTime: read() });
    });
    list(48, () =>
      this.fx(
        { x: read(), y: read() },
        { x: read(), y: read() },
        read(0, 18),
        read(0, 1000),
        String(read(0) || ""),
      ),
    );
    this.warning = read(0, 1)
      ? { x: read(), y: read(), time: read() / 100 }
      : undefined;
    this.updated = performance.now();
  }
}
