import { enemyTurn, onDefeat, extraFoe } from "./menagerie";
import { freshForge, forgeTick, forgeTower, clearForge } from "./forge";
import { towerIds, maxTier, towerDamage, towerDelay } from "./data";
import { weapons, foes, wave, upgrades, meleeReach } from "./data";
export type Point = { x: number; y: number };
export type Tower = Point & { k: number; l: number; cd: number; paid: number };
export type Mob = Point & {
  id: number;
  k: number;
  hp: number;
  max: number;
  elite: boolean;
  champion?: boolean;
  slow: number;
  ice: number;
  stun: number;
  pull: number;
  cd: number;
};
type Shot = Point & { target: number; k: number; l: number; d: number };
// Open with the keep beside the wizard, clear of the hat and staff.
export const startPoint = { x: 120, y: 64 };
export const home = { x: 0, y: 0 },
  dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number) => Math.max(-750, Math.min(750, v));
function move(a: Point, b: Point, s: number) {
  const f = Math.min(1, s / (dist(a, b) || 1));
  a.x += (b.x - a.x) * f;
  a.y += (b.y - a.y) * f;
}
class Grid {
  cells: Mob[][] = Array.from({ length: 400 }, () => []);
  rebuild(ms: Mob[]) {
    for (const c of this.cells) c.length = 0;
    for (const m of ms)
      this.cells[
        Math.floor((m.x + 1000) / 100) + 20 * Math.floor((m.y + 1000) / 100)
      ].push(m);
  }
  visit(p: Point, r: number, fn: (m: Mob) => void) {
    for (
      let y = Math.max(0, Math.floor((p.y - r + 1000) / 100));
      y <= Math.min(19, (p.y + r + 1000) / 100);
      y++
    )
      for (
        let x = Math.max(0, Math.floor((p.x - r + 1000) / 100));
        x <= Math.min(19, (p.x + r + 1000) / 100);
        x++
      )
        for (const m of this.cells[x + y * 20])
          if (m.hp > 0 && (m.x - p.x) ** 2 + (m.y - p.y) ** 2 <= r * r) fn(m);
  }
}
export class Game {
  phase: "prep" | "fight" | "choose" | "dead" | "won" = "prep";
  hero: Tower = { ...startPoint, k: 6, l: 1, paid: 0, cd: 0 };
  hp = 100;
  keep = 500;
  cash = 135;
  forge = freshForge();
  kills = 0;
  nightmare = false;
  elapsed = 0;
  temper(k: number) {
    const i = k - 10;
    if (
      this.phase !== "prep" ||
      this.forge.embers < 1 ||
      !(this.forge.ranks[i] < 3)
    )
      return false;
    this.forge.ranks[i]++;
    this.forge.embers--;
    return true;
  }
  n = 1;
  xp = 0;
  level = 1;
  power = 0;
  speed = 0;
  towers: Tower[] = [];
  mobs: Mob[] = [];
  shots: Shot[] = [];
  drops: (Point & { k: number; pullTime?: number })[] = [];
  stats: number[] = upgrades.map(() => 0);
  cards: { i: number; tier: number }[] = [];
  warning?: Point & { time: number };
  left = 0;
  timer = 0;
  serial = 0;
  finished = false;
  god = false;
  grid = new Grid();
  pool: Mob[] = [];
  byId = new Map<number, Mob>();
  onLaunch?: (shot: Shot, origin: Tower, target: Mob) => void;
  onAttack?: (angle: number, melee: boolean) => void;
  fx = (a: Point, b: Point, k: number, r = 0, label = "") => {};
  constructor(public seed = Date.now() >>> 0) {}
  rng() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  save() {
    const { grid, pool, byId, fx, ...state } = this;
    return JSON.stringify(state);
  }
  static load(s: string) {
    const g = Object.assign(new Game(), JSON.parse(s)) as Game;
    g.index();
    return g;
  }
  index() {
    this.grid.rebuild(this.mobs);
    for (const m of this.mobs) this.byId.set(m.id, m);
  }
  price(k: number) {
    return weapons[k].cost + 5 * this.towers.length;
  }
  valid(p: Point) {
    return (
      Math.abs(p.x) <= 710 &&
      Math.abs(p.y) <= 710 &&
      dist(p, home) >= 70 &&
      this.towers.every((t) => dist(t, p) >= 58)
    );
  }
  build(k: number, p: Point) {
    if (
      this.phase !== "prep" ||
      !towerIds.includes(k) ||
      !this.valid(p) ||
      this.cash < this.price(k)
    )
      return;
    const paid = this.price(k);
    this.cash -= paid;
    this.towers.push({ x: p.x, y: p.y, k, paid, l: 1, cd: 0 });
    this.fx(p, p, k, 50, "Built");
  }
  cost(t: Tower) {
    return Math.ceil(weapons[t.k].cost * 0.85 * t.l);
  }
  change(t: Tower, sell = false) {
    if (this.phase !== "prep" || !this.towers.includes(t)) return;
    if (sell) {
      this.cash += Math.floor(t.paid * 0.7);
      this.towers.splice(this.towers.indexOf(t), 1);
    } else if (t.l < maxTier && this.cash >= this.cost(t)) {
      this.cash -= this.cost(t);
      t.paid += this.cost(t);
      t.l++;
      this.fx(t, t, t.k, 54, "Lv " + t.l);
    }
  }
  hurt(amount: number, _blast = false) {
    this.hp -= amount;
  }
  protected plan() {
    return wave(this.n);
  }
  protected defender(_p: Point) {
    return this.hero;
  }
  start() {
    if (this.phase === "prep") {
      this.drops.length = 0;
      this.left = this.plan().count;
      this.timer = 0;
      this.phase = "fight";
    }
  }
  spawn(k: number, p?: Point, elite = false) {
    const a = this.rng() * Math.PI * 2,
      hp =
        foes[k].hp *
        this.plan().health *
        (elite ? 2 : 1) *
        (this.nightmare ? 1.65 : 1);
    const m = Object.assign(
      this.pool.pop() ?? ({} as Mob),
      p ?? { x: 720 * Math.cos(a), y: 720 * Math.sin(a) },
      {
        k,
        hp,
        max: hp,
        id: ++this.serial,
        elite,
        champion: false,
        ice: 0,
        slow: 0,
        stun: 0,
        pull: 0,
        cd: 2,
      },
    );
    this.mobs.push(m);
    this.byId.set(m.id, m);
    return m;
  }
  nearest(p: Point, r: number, skip?: Mob[]) {
    let best: Mob | undefined;
    this.grid.visit(p, r, (m) => {
      const d = dist(p, m);
      if (d <= r && !skip?.includes(m)) {
        best = m;
        r = d;
      }
    });
    return best as Mob | undefined;
  }
  hit(m: Mob, d: number, k: number) {
    if (m.hp <= 0) return;
    if (m.k === 3 && (k === 0 || k === 6)) d *= 0.55;
    m.hp -= d;
    this.fx(m, m, k, 0, String(Math.ceil(d)));
  }
  blast(p: Point, r: number, d: number, k: number, label = "") {
    this.fx(p, p, k, r, label);
    this.grid.visit(p, r, (m) => this.hit(m, d, k));
  }
  impact(m: Mob, k: number, d: number, l: number) {
    const explosive = k === 1 || k === 3;
    if (explosive) {
      const r =
        (k === 1 ? 91 : l >= 5 ? 112 : l === 4 ? 86 : 66) *
        (1 + 0.18 * this.stats[7]);
      let cluster = false;
      this.grid.visit(m, r, (e) => {
        this.hit(e, d, k);
        if (e.pull > 0) cluster = true;
        if (e.ice > 0) {
          e.ice = 0;
          this.blast(e, 87, d * 0.7, k, "Shatter");
        }
      });
      this.fx(m, m, k, r, cluster ? "Cluster destruction" : "");
      if (k === 1 && l > 1) {
        const count = l === 5 ? 8 : l === 4 ? 4 : 2,
          reach = l >= 4 ? 106 : 69;
        for (let i = 0; i < count; i++) {
          const a = (i * Math.PI * 2) / count;
          this.blast(
            { x: m.x + Math.cos(a) * reach, y: m.y + Math.sin(a) * reach },
            65,
            d * 0.45,
            k,
          );
        }
      }
    } else if (k === 4 || k === 5) {
      const r = (k === 4 ? 82 : 120) + 18 * l;
      this.grid.visit(m, r, (e) => {
        this.hit(e, d, k);
        if (k === 4) {
          if (l === 5 && e.ice > 0) this.hit(e, d * 2, k);
          e.slow = 2;
          if (this.rng() < 0.22 * l) e.ice = 1 + 0.4 * this.stats[9];
        } else {
          if (l >= 4 && dist(e, m) < 65) this.hit(e, d, k);
          move(e, m, 32 * l);
          e.pull = 2;
        }
      });
      this.fx(m, m, k, r);
      if (k === 5 && l === 5) this.blast(m, 96, d * 1.5, k);
    } else if (k === 2) {
      if (l === 5) this.blast(m, 60, d * 0.45, k);
      if (m.ice > 0) this.blast(m, 95, d, k, "Overload");
      if (this.rng() < 0.24) m.stun = 0.55;
      this.hit(m, d, k);
    } else this.hit(m, k === 0 && this.rng() < 0.18 ? d * 2 : d, k);
  }
  fire(t: Tower, dt: number) {
    if ((t.cd -= dt) > 0) return;
    const { k, l } = t,
      w = weapons[k],
      s = this.stats;
    let target = this.nearest(t, w.r);
    if (!target) {
      t.cd = 0.1;
      return;
    }
    t.cd = k === 6 ? w.time / (1 + 0.18 * s[1]) : towerDelay(k, l, s);
    const d =
      k === 6
        ? w.d * (1 + 0.25 * s[0]) * (this.power > 0 ? 2 : 1)
        : towerDamage(k, l, s);
    const melee = k === 6 && dist(t, target) <= meleeReach;
    if (k === 6)
      this.onAttack?.(Math.atan2(target.y - t.y, target.x - t.x), melee);
    const seen: Mob[] = [];
    const count =
      k === 2 ? 2 + l + s[8] : k === 6 ? 1 + s[2] : k === 0 || k === 3 ? l : 1;
    for (let i = 0; i < count && target; i++) {
      seen.push(target);
      if (melee && i === 0) {
        // The blade replaces the lead bolt. Bonus projectiles retain their range.
        this.hit(target, d, 6);
        target =
          this.nearest(t, w.r, seen) ?? (target.hp > 0 ? target : undefined);
      } else if (k === 2) {
        this.fx(seen[i - 1] ?? t, target, k);
        this.impact(target, k, d, l);
        target = this.nearest(target, l >= 4 ? 212 : 142, seen);
      } else {
        const shot = { x: t.x, y: t.y, k, l, d, target: target.id };
        this.shots.push(shot);
        this.onLaunch?.(shot, t, target);
        target =
          this.nearest(t, w.r, seen) ??
          (k === 3 || k === 6 ? target : undefined);
      }
    }
  }
  get need() {
    return 6 + this.level * 4;
  }
  offer(end: boolean) {
    this.phase = "choose";
    this.finished = end;
    this.cards = [];
    const ids = upgrades
      .map((_, i) => i)
      .filter(
        (i) =>
          (i < 5 ||
            i === 10 ||
            this.towers.some(
              (t) =>
                i < 7 ||
                (i === 7 ? [1, 3].includes(t.k) : t.k === (i === 8 ? 2 : 4)),
            )) &&
          (!(i === 2 || i === 3) || this.stats[i] < 6),
      );
    while (this.cards.length < 3) {
      const roll = this.rng();
      this.cards.push({
        i: ids.splice(Math.floor(this.rng() * ids.length), 1)[0],
        tier: roll < 0.05 ? 3 : roll < 0.28 ? 2 : 1,
      });
    }
  }
  pick(index: number) {
    if (this.phase !== "choose" || !this.cards[index]) return;
    const { i, tier } = this.cards[index];
    this.stats[i] += tier;
    this.cards = [];
    if (this.finished) {
      if (this.n === 20) this.phase = "won";
      else this.next();
    } else this.phase = "fight";
  }
  next() {
    if (this.forge.ranks.every((l) => l === 3)) this.cash += 50;
    else this.forge.embers++;
    this.n++;
    this.phase = "prep";
    this.hp = Math.min(100, this.hp + 22);
    this.keep = Math.min(500, this.keep + 45);
  }
  protected bonusForge(_collector: Tower) {
    return this.forge;
  }
  collect(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const p = this.drops[i],
        collector = this.defender(p);
      if (
        p.pullTime === undefined &&
        dist(collector, p) > 145 + this.stats[4] * 40
      )
        continue;
      p.pullTime = (p.pullTime ?? 0) + dt;
      move(p, collector, dt * Math.min(900, 170 + 1550 * p.pullTime));
      if (dist(collector, p) > 12) continue;
      this.drops.splice(i, 1);
      if (p.k >= 10 && p.k <= 13) {
        const { bonus } = this.bonusForge(collector);
        bonus[p.k - 10] = Math.min(3, bonus[p.k - 10] + 1);
        this.fx(collector, collector, p.k, 44, weapons[p.k].name + "!");
        continue;
      }
      if (p.k === 0) this.xp++;
      if (p.k === 1) this.cash += Math.round(4 + this.stats[10]);
      if (p.k === 2) this.hp = Math.min(100, this.hp + 20);
      if (p.k === 3) this.power = 10;
      if (p.k === 4) this.speed = 10;
      if (p.k === 5) this.blast(collector, 380, 250, 2, "Nova");
      this.fx(
        p,
        p,
        6,
        18,
        ["+XP", "Scrap", "Heal", "Power", "Haste", "Nova"][p.k],
      );
    }
  }
  protected moveHero(dt: number, x: number, y: number) {
    const h = this.hero,
      f =
        (dt * 185 * (1 + 0.15 * this.stats[3]) * (this.speed > 0 ? 1.6 : 1)) /
        Math.max(1, Math.hypot(x, y));
    h.x = clamp(h.x + x * f);
    h.y = clamp(h.y + y * f);
  }
  protected defend(dt: number) {
    this.fire(this.hero, dt);
    forgeTick(this, dt);
  }
  tick(dt: number, x = 0, y = 0) {
    if (this.phase !== "prep" && this.phase !== "fight") return;
    this.moveHero(dt, x, y);
    this.collect(dt);
    if (this.phase === "prep") {
      forgeTick(this, dt);
      return;
    }
    this.elapsed += dt;
    this.speed -= dt;
    this.power -= dt;
    const w = this.plan();
    this.timer -= dt;
    while (this.left && this.timer <= 0) {
      const spawned = w.count - this.left + 1;
      const captain = spawned === 1 && (this.n === 5 || this.n === 15);
      const m = this.spawn(
        captain
          ? this.n === 5
            ? 7
            : 9
          : w.boss && this.left === w.count
            ? 5
            : (extraFoe(this.n, spawned) ??
              (this.rng() < 0.52 ? 0 : Math.floor(this.rng() * w.types))),
        undefined,
        this.n >= 4 && this.rng() < 0.04,
      );
      if (captain) {
        m.champion = true;
        m.elite = false;
        m.max = m.hp =
          foes[m.k].hp * this.plan().health * 11 * (this.nightmare ? 1.65 : 1);
      }
      this.left--;
      if (spawned <= w.opening) {
        // Start close enough for immediate action, away from roaming players.
        const scale = (335 + 25 * (spawned % 3)) / 720;
        m.x *= scale;
        m.y *= scale;
        if (dist(m, this.defender(m)) < 180) {
          m.x *= -1;
          m.y *= -1;
        }
        if (spawned === w.opening) this.timer += 1;
      } else if ((spawned - w.opening) % w.pack === 0)
        this.timer += (w.pack * w.duration) / (w.count - w.opening);
    }
    this.grid.rebuild(this.mobs);
    this.defend(dt);
    for (const t of this.towers) {
      if (t.k >= 7) forgeTower(this, t, dt);
      else this.fire(t, dt);
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const a = this.shots[i],
        m = this.byId.get(a.target);
      if (m && m.hp > 0) {
        const from = { x: a.x, y: a.y };
        move(a, m, dt * (a.k === 1 ? 315 : 545));
        if (dist(a, m) > 1) continue;
        this.impact(m, a.k, a.d, a.l);
        if (a.k === 0) {
          const len = dist(from, m) || 1;
          if (a.l === 5) this.blast(m, 51, a.d * 0.6, 0);
          this.grid.visit(m, a.l >= 4 ? 165 : 85, (e) => {
            if (
              e !== m &&
              dist(e, from) > dist(e, m) &&
              Math.abs(
                (e.x - m.x) * (from.y - m.y) - (e.y - m.y) * (from.x - m.x),
              ) /
                len <
                19
            )
              this.hit(e, a.d, 0);
          });
        }
      }
      this.shots.splice(i, 1);
    }
    const total = this.mobs.length;
    for (let i = total - 1; i >= 0; i--) {
      const m = this.mobs[i],
        b = foes[m.k];
      if (m.hp <= 0) {
        this.kills++;
        if (m.k >= 6) onDefeat(this, m);
        // Rotate bonus sigils so every build gets to try all four spells.
        if (this.kills % 24 === 4 || m.k === 5 || m.champion)
          this.drops.push({
            x: m.x,
            y: m.y,
            k: 10 + ((Math.floor(this.kills / 24) + 1) % 4),
          });
        const r = this.rng();
        if (this.n <= 3 || this.rng() < Math.min(1, 155 / w.count))
          this.drops.push({
            x: m.x,
            y: m.y,
            k:
              r < 0.68
                ? 0
                : r < 0.91
                  ? 1
                  : r < 0.95
                    ? 2
                    : r < 0.97
                      ? 3
                      : r < 0.995
                        ? 4
                        : 5,
          });
        this.fx(m, m, 1, 17);
        this.byId.delete(m.id);
        this.pool.push(m);
        this.mobs[i] = this.mobs[this.mobs.length - 1];
        this.mobs.pop();
        continue;
      }
      m.ice -= dt;
      m.slow -= dt;
      m.stun -= dt;
      m.pull -= dt;
      if (m.ice > 0 || m.stun > 0) continue;
      m.cd -= dt;
      const h = this.defender(m);
      if (m.k >= 5 && enemyTurn(this, m, dt, h)) continue;
      if (m.k === 4 && m.cd <= 0) {
        this.grid.visit(
          m,
          115,
          (e) => (e.hp = Math.min(e.max, e.hp + e.max * 0.15)),
        );
        m.cd = 3;
        this.fx(m, m, 4, 115, "Heal");
      }
      if (m.k === 5 && m.cd <= 0) {
        this.warning = { x: h.x, y: h.y, time: 1.6 };
        for (let j = -1; j <= 1; j++)
          this.spawn(1, { x: m.x + j * 35, y: m.y });
        m.cd = 6;
        this.fx(m, m, 1, 110, "Reinforcements");
      }
      const goal = dist(m, h) < (m.k === 1 ? 155 : 44) && m.k !== 5 ? h : home;
      if (dist(m, goal) > (goal === home ? 40 : 23))
        move(
          m,
          goal,
          b.v *
            (this.nightmare ? 1.14 : 1) *
            (m.champion ? 0.8 : 1) *
            dt *
            (m.slow > 0 ? 0.48 : 1) *
            (m.elite ? 1.25 : 1) *
            (m.k === 5 && m.cd < 2 ? 2.4 : 1),
        );
      else if (!this.god) {
        const damage = b.p * dt * (1 + this.n * 0.045) * (m.elite ? 2 : 1);
        if (goal === home) this.keep -= damage;
        else this.hurt(damage);
      }
    }
    if (this.warning && (this.warning.time -= dt) <= 0) {
      const p = this.warning;
      if (!this.god && dist(p, this.defender(p)) < 95) this.hurt(32, true);
      this.fx(p, p, 3, 95, "Rupture");
      this.warning = undefined;
    }
    if (this.hp <= 0 || this.keep <= 0) {
      this.phase = "dead";
      return;
    }
    if (this.xp >= this.need) {
      this.xp -= this.need;
      this.level++;
      this.offer(false);
    } else if (!this.left && !this.mobs.length) {
      this.cash += 40 + this.n * 2;
      this.warning = undefined;
      this.shots = [];
      clearForge(this);
      this.offer(true);
    }
  }
}
