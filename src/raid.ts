import { Game, dist, type Point, type Tower } from "./game";
import { freshForge, clearForge } from "./forge";
import { wave } from "./data";

export const colors = [
  "#69ffce",
  "#ffc964",
  "#9bd3ff",
  "#ff94c9",
  "#bdaaff",
  "#e6fe72",
  "#ff916e",
  "#70edf6",
];
export const capacity = colors.length;
export const rate = 15;
export const step = 1 / 30;
type Fighter = {
  id: number;
  hero: Tower;
  forge: ReturnType<typeof freshForge>;
  input: Point;
  idle: number;
  aim: number;
  strike: number;
  melee: boolean;
};
const fleet = [8, 9, 7, 17, 18, 2, 1, 4, 3, 5, 0];
export function batteries(n: number) {
  return fleet.slice(0, Math.min(fleet.length, n + 1)).map((k, i) => {
    const a = i * 2.4 + 0.8;
    return {
      x: Math.round(185 * Math.cos(a)),
      y: Math.round(185 * Math.sin(a)),
      k,
      l: Math.min(5, 1 + Math.floor(n / 4)),
      paid: 0,
      cd: 0,
    };
  });
}

// The host owns the one mob grid, loot pool, XP bar, shield and keep.
// Only the hero and Forge context vary while firing each wizard's weapons.
export class Raid extends Game {
  party: Fighter[] = [];
  bursts: number[][] = [];
  rest = 0;
  private schedule = wave(1);
  private waveSize = 1;
  private nextRift = 12;
  private target = 0;
  constructor(seed?: number) {
    super(seed);
    this.stats[2] = 1;
    this.stats[4] = 1;
    this.addPlayer();
    this.start();
    this.fx = (p, q, k, r = 0, label = "") => {
      // Reserve room for the rays and area markers even in a dense crowd.
      const damage = Number(label) > 0;
      if (this.bursts.length < (damage ? 32 : 48) && (r || k === 2 || damage))
        this.bursts.push([
          Math.round(p.x),
          Math.round(p.y),
          Math.round(q.x),
          Math.round(q.y),
          k,
          Math.round(r),
          Number(label) || 0,
        ]);
    };
  }
  private equip(f: Fighter) {
    f.forge.ranks = [
      1 + Number(this.n >= 4),
      1,
      Number(this.n >= 2),
      Number(this.n >= 3),
      1 + Number(this.n >= 6),
      1,
      Number(this.n >= 2),
    ];
  }
  addPlayer() {
    if (this.party.length >= capacity) return;
    let id = 1;
    while (this.party.some((f) => f.id === id)) id++;
    const a = id === 2 ? 1.96 : (id - 1) * 2.4 + 0.5;
    const f: Fighter = {
      id,
      hero: {
        ...this.hero,
        x: Math.round(140 * Math.cos(a)),
        y: Math.round(140 * Math.sin(a)),
        cd: 0,
      },
      forge: freshForge(),
      input: { x: 0, y: 0 },
      idle: 0,
      aim: 0,
      strike: 0,
      melee: false,
    };
    this.equip(f);
    f.forge.lightning += (id - 1) * 0.23;
    this.party.push(f);
    if (id === 1) this.select(f);
    // Reinforce a running wave without replaying its opening or boss.
    if (
      this.phase === "fight" &&
      this.left > 0 &&
      this.party.length > this.waveSize
    ) {
      this.waveSize = this.party.length;
      const extra = Math.min(
        1200 - this.schedule.count,
        Math.ceil(this.left / (this.party.length + 1)),
      );
      this.schedule.count += extra;
      this.left += extra;
      this.schedule.pack = Math.min(32, this.schedule.pack + 2);
      if (this.left === this.schedule.count) this.schedule.opening += 9;
    }
    return id;
  }
  removePlayer(id: number) {
    if (id > 1) this.party = this.party.filter((f) => f.id !== id);
  }
  steer(id: number, x: number, y: number) {
    const f = this.party.find((p) => p.id === id);
    if (!f || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const len = Math.max(1, Math.hypot(x, y));
    f.input = { x: x / len, y: y / len };
    f.idle = 0;
  }
  private select(f: Fighter) {
    this.hero = f.hero;
    this.forge = f.forge;
  }
  protected override plan() {
    return this.schedule;
  }
  override start() {
    const w = wave(this.n),
      size = this.party.length;
    this.waveSize = size;
    this.schedule = {
      ...w,
      duration: w.duration * 0.75,
      health:
        w.health * (1 + Math.min(1, this.n / 12) * (0.1 + 0.23 * (size - 1))),
      count: Math.min(1200, w.count * (size + 2)),
      opening: 9 * (size + 2),
      pack: Math.min(32, w.pack * (size + 2)),
    };
    this.towers = batteries(this.n);
    for (const f of this.party) {
      this.equip(f);
      this.select(f);
      clearForge(this);
      f.forge.lightning += (f.id - 1) * 0.23;
    }
    this.select(this.party[0]);
    super.start();
  }
  override hurt(amount: number, blast = false) {
    // Blast warnings give the whole team time to dodge.
    this.hp -= blast ? 24 : amount / this.party.length;
  }
  protected override bonusForge(collector: Tower) {
    return this.party.find((f) => f.hero === collector)!.forge;
  }
  protected override defender(p: Point) {
    let closest = this.party[0].hero;
    for (let i = 1; i < this.party.length; i++) {
      const h = this.party[i].hero;
      if (dist(h, p) < dist(closest, p)) closest = h;
    }
    return closest;
  }
  protected override moveHero(dt: number) {
    for (const f of this.party) {
      this.select(f);
      if ((f.idle += dt) < 0.5) super.moveHero(dt, f.input.x, f.input.y);
    }
    this.select(this.party[0]);
  }
  protected override defend(dt: number) {
    for (const f of this.party) {
      this.select(f);
      this.onAttack = (angle, melee) => {
        f.aim = angle;
        f.melee = melee;
        f.strike++;
      };
      super.defend(dt);
    }
    this.select(this.party[0]);
  }
  get complete() {
    return this.phase === "dead" || this.phase === "won";
  }
  advance() {
    if (this.rest > 0) {
      this.rest--;
      if (!this.rest && this.phase === "prep") this.start();
      return;
    }
    if (this.complete) return;
    // Aim at a different wizard each time. The existing red ring telegraphs
    // the impact, so a team camping at the keep has to keep moving.
    if (this.elapsed >= this.nextRift && !this.warning) {
      const { x, y } = this.party[this.target++ % this.party.length].hero;
      this.warning = { x, y, time: 1.6 };
      this.nextRift = this.elapsed + Math.max(5, 11 - this.n * 0.45);
    }
    this.tick(step);
    if (this.phase === "choose") {
      // A shared run never stops for one player's draft or build screen.
      if (this.finished) {
        this.keep = Math.min(500, this.keep + 65);
        this.hp = Math.min(100, this.hp + 20);
        this.cards = [];
        if (this.n === 20) this.phase = "won";
        else {
          this.next();
          this.rest = 90;
        }
      } else {
        const order = [0, 1, 6, 5, 4, 7, 2, 3, 0, 1];
        const index = order[(this.level - 2) % order.length];
        this.stats[index] = Math.min(
          index === 2 || index === 3 ? 4 : 9,
          this.stats[index] + 1,
        );
        this.cards = [];
        this.phase = "fight";
      }
    }
    if (this.complete) this.rest = 180;
  }
}
