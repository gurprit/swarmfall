import { attackBeat, flight } from "../src/motion";
import { drawImpact } from "../src/impacts";
import { test, expect } from "vitest";
import { Game, home } from "../src/game";
import { Perspective } from "../src/projection";
import { campaign } from "./run";
const p = { x: 100, y: 0 },
  dt = 1 / 30;
test("placement, escalation, upgrades and refund", () => {
  const g = new Game();
  for (const pos of [home, { x: 720, y: 0 }]) g.build(0, pos);
  g.build(0, p);
  g.build(0, p);
  expect(g.towers).toHaveLength(1);
  expect(g.price(0)).toBe(50);
  const t = g.towers[0];
  g.change(t);
  expect(t.l).toBe(2);
  expect(g.cash).toBe(51);
  g.change(t, true);
  expect(g.cash).toBe(109);
  g.start();
  g.build(0, p);
  expect(g.towers).toHaveLength(0);
});
test("movement, closest target, cooldown and projectile", () => {
  const g = new Game(1);
  g.build(0, p);
  g.start();
  g.left = 0;
  g.hero.cd = 100;
  const far = g.spawn(0, { x: 300, y: 0 }),
    near = g.spawn(2, { x: 160, y: 0 });
  g.tick(dt);
  expect(far.x).toBeLessThan(300);
  expect(g.shots[0].target).toBe(near.id);
  for (let i = 0; i < 6; i++) g.tick(dt);
  expect(near.hp).toBeLessThan(near.max);
  expect(g.shots).toHaveLength(0);
  expect(g.towers[0].cd).toBeGreaterThan(0);
});
test("armour resists bolts", () => {
  const g = new Game(),
    m = g.spawn(3);
  g.hit(m, 10, 6);
  expect(m.hp).toBe(50.5);
});
test.each([1, 3, 2])("frozen reaction and splash for weapon %i", (k) => {
  const g = new Game(),
    m = g.spawn(2, p),
    other = g.spawn(2, { x: 120, y: 0 });
  g.index();
  m.ice = 2;
  g.impact(m, k, 10, 1);
  expect(other.hp).toBeCloseTo(k === 2 ? 80 : 73);
});
test("gravity groups a chilled outlier into bomb range", () => {
  const g = new Game(2),
    m = g.spawn(2, p),
    other = g.spawn(2, { x: 220, y: 0 });
  g.index();
  g.impact(m, 5, 1, 2);
  g.index();
  g.impact(m, 4, 1, 1);
  expect(other.slow).toBe(2);
  m.ice = other.ice = 0;
  g.impact(m, 1, 10, 1);
  expect(other.hp).toBe(78);
});
test("collect, level, pick and resume", () => {
  const g = new Game();
  g.start();
  g.xp = g.need - 1;
  g.drops = [
    { ...g.hero, k: 0 },
    { ...g.hero, k: 1 },
  ];
  g.tick(dt);
  expect(g.cash).toBe(139);
  expect(g.level).toBe(2);
  expect(g.cards).toHaveLength(3);
  g.pick(0);
  expect(g.phase).toBe("fight");
});
test.each([10, 20])("boss wave %i summons runners", (n) => {
  const g = new Game();
  g.n = n;
  g.start();
  g.tick(dt);
  expect(g.mobs[0].k).toBe(5);
  const runners = g.mobs.filter((m) => m.k === 1).length;
  g.left = 0;
  g.mobs[0].cd = 0;
  g.tick(dt);
  expect(g.mobs.filter((m) => m.k === 1)).toHaveLength(3 + runners);
});
test.each(["hp", "keep"] as const)("%s loss ends play", (key) => {
  const g = new Game();
  g.start();
  g.hero.cd = 1;
  g[key] = 0.01;
  g.spawn(0, key === "hp" ? g.hero : home);
  g.tick(dt);
  expect(g.phase).toBe("dead");
});
test("same seed and mid-flight save reproduce state", () => {
  const g = new Game(123),
    b = new Game(123);
  for (const a of [g, b]) {
    a.start();
    a.spawn(2, p);
    a.tick(dt);
  }
  expect(g.save()).toBe(b.save());
  const copy = Game.load(g.save());
  for (let i = 0; i < 600; i++) {
    copy.tick(dt);
    g.tick(dt);
  }
  expect(copy.save()).toBe(g.save());
});
test("victory offers endless continuation", () => {
  const g = new Game();
  g.n = 20;
  g.start();
  g.left = 0;
  g.tick(dt);
  g.pick(1);
  expect(g.phase).toBe("won");
  g.next();
  expect(g.n).toBe(21);
});
test("full campaign playable without cheats", () => {
  const result = campaign();
  expect(result.phase).toBe("won");
  expect(result.time).toBeGreaterThan(1150);
  expect(result.time).toBeLessThan(1800);
}, 60000);
test("telegraphed boss strike rewards moving", () => {
  const g = new Game(1);
  g.start();
  g.left = 0;
  g.spawn(5).cd = 0;
  g.tick(dt);
  expect(g.warning).toBeDefined();
  const dodge = Game.load(g.save());
  for (let j = 0; j < 52; j++) {
    g.tick(dt);
    dodge.tick(dt, 1, 0);
  }
  expect(g.hp).toBe(68);
  expect(dodge.hp).toBe(100);
});
test("alternative explosive opening clears the campaign", () => {
  expect(campaign(123, [1, 2, 5, 4, 3, 0]).phase).toBe("won");
}, 60000);
test("nearby loot accelerates and continues after save, distant loot waits", () => {
  const g = new Game(4);
  const near = { x: g.hero.x + 130, y: g.hero.y, k: 1 };
  const far = { x: g.hero.x + 200, y: g.hero.y, k: 0 };
  g.drops = [{ ...near }, { ...far }];
  g.tick(dt);
  const x = g.drops[0].x;
  expect(x).toBeLessThan(near.x);
  expect(g.cash).toBe(135);
  g.tick(dt);
  expect(x - g.drops[0].x).toBeGreaterThan(near.x - x);
  const copy = Game.load(g.save());
  for (let i = 0; i < 30; i++) copy.tick(dt, -1);
  expect(copy.cash).toBe(139);
  expect(copy.drops).toEqual([far]);
});
test("opening pressure starts immediately", () => {
  const g = new Game(7);
  g.start();
  g.tick(dt);
  expect(g.mobs.length).toBe(9);
  expect(g.left + g.mobs.length).toBe(66);
  expect(g.mobs.every((m) => Math.hypot(m.x, m.y) < 400)).toBe(true);
});
test("sword hits immediately at close range and magic travels at distance", () => {
  const g = new Game(9);
  const attacks: boolean[] = [];
  g.onAttack = (_, melee) => attacks.push(melee);
  const enemy = g.spawn(2, { x: g.hero.x + 49, y: g.hero.y });
  g.index();
  g.fire(g.hero, dt);
  expect(enemy.hp).toBeLessThan(enemy.max);
  expect(g.shots.length).toBe(0);
  enemy.x = g.hero.x + 120;
  g.index();
  g.fire(g.hero, 1);
  expect(g.shots.length).toBe(1);
  expect(attacks).toEqual([true, false]);
});

test("perspective keeps ground taps aligned through camera movement and rotation", () => {
  const camera = new Perspective();
  for (const [w, h, x, y] of [
    [390, 844, 120, 64],
    [844, 390, 657, -430],
    [1100, 680, -350, 470],
  ]) {
    camera.follow(w, h, x, y, 1.75);
    expect(camera.unproject(w / 2, camera.horizon)).toBeUndefined();
    for (const [sx, sy] of [
      [7, h - 1],
      [w / 2, h * 0.59],
      [w - 14, h * 0.4],
    ]) {
      const ground = camera.unproject(sx, sy)!;
      const p = camera.project(ground.x, ground.y);
      expect(p.x).toBeCloseTo(sx);
      expect(p.y).toBeCloseTo(sy);
      expect(camera.project(ground.x, ground.y, 30).y).toBeCloseTo(
        sy - p.scale * 30,
      );
    }
    const near = camera.project(x + 20, y + 100);
    const far = camera.project(x + 20, y - 100);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.x).toBeGreaterThan(far.x);
    expect(near.y).toBeGreaterThan(far.y);
  }
});
test("overlapping towers are picked in visible depth order", () => {
  const camera = new Perspective();
  camera.follow(880, 420, 0, 100);
  const g = new Game();
  g.build(0, { x: 0, y: -160 });
  g.build(0, { x: 0, y: -100 });
  const point = camera.project(0, -160);
  expect(camera.towerAt(g.towers, point.x, point.y)).toBe(g.towers[1]);
  expect(camera.towerAt([...g.towers].reverse(), point.x, point.y)).toBe(
    g.towers[1],
  );
  expect(camera.towerAt(g.towers, point.x, point.y - 50 * point.scale)).toBe(
    g.towers[0],
  );
});

test("auto-attack anticipation fits the cooldown and never delays a hit", () => {
  expect(attackBeat(2, 0.35, 0.09, false, 239)).toBeUndefined();
  expect(attackBeat(2, 0.35, 0.09, false, 70)).toMatchObject({
    pose: "slash",
    phase: 0,
  });
  expect(attackBeat(2, 0.35, 0.09, true, 71)).toMatchObject({
    pose: "cast",
    phase: 0,
  });
  for (const duration of [0.35, 0.12]) {
    expect(attackBeat(0, duration, duration, true, 200)).toEqual({
      pose: "slash",
      phase: 1,
      t: 0,
    });
    expect(
      attackBeat(duration * 0.5, duration, duration * 0.5, false, 60)?.phase,
    ).toBe(2);
    expect(
      attackBeat(duration * 0.85, duration, duration * 0.15, true, 160)?.phase,
    ).toBe(0);
  }
});

test("painted flight connects the weapon and the target, including lobbed shots", () => {
  const from = { x: 100, y: 100 },
    to = { x: -60, y: 220 };
  const launch = { dx: -30, lift: 72, distance: 200 };
  for (const lob of [true, false]) {
    expect(flight(from, to, launch, 20, lob)).toEqual({
      x: 70,
      y: 100,
      lift: 72,
    });
    expect(flight(to, to, launch, 20, lob)).toEqual({ ...to, lift: 20 });
    expect(flight({ x: 20, y: 160 }, to, launch, 20, lob).lift).toBe(
      lob ? 84 : 46,
    );
  }
});

test("the launch event samples the muzzle while leaving save and combat unchanged", () => {
  const g = new Game(3);
  g.start();
  g.spawn(2, { x: g.hero.x + 146, y: g.hero.y });
  const plain = Game.load(g.save());
  let count = 0;
  g.onLaunch = (shot, source, target) => {
    count++;
    expect(shot.x).toBe(source.x);
    expect(shot.y).toBe(source.y);
    expect(shot.target).toBe(target.id);
  };
  for (let i = 0; i < 120; i++) {
    g.tick(dt);
    plain.tick(dt);
  }
  expect(count).toBeGreaterThan(1);
  expect(g.save()).toBe(plain.save());
});

test("pixel impacts are distinct, bounded, seekable and expire on time", () => {
  function sample(kind: number, time: number, detail = true, combo?: string) {
    const pixels: unknown[] = [];
    const ctx = {
      globalAlpha: 1,
      fillStyle: "",
      save() {},
      restore() {},
      fillRect(...args: number[]) {
        if (!args.every(Number.isFinite)) throw Error("Invalid pixel geometry");
        pixels.push([this.fillStyle, ...args]);
      },
    };
    drawImpact(
      ctx as unknown as CanvasRenderingContext2D,
      128,
      128,
      1.5,
      kind,
      time,
      92,
      detail,
      combo,
    );
    return pixels;
  }
  const frames = new Set<string>();
  for (let k = 0; k < 7; k++) {
    const first = sample(k, 0.08);
    frames.add(JSON.stringify(first));
    expect(first.length).toBeGreaterThan(sample(k, 0.08, false).length);
    for (const t of [0, 0.14, 0.23, 0.38])
      expect(sample(k, t).length).toBeLessThan(100);
    expect(sample(k, 0.42)).toEqual([]);
    expect(sample(k, 0.08)).toEqual(first);
  }
  expect(frames.size).toBe(7);
  for (const [k, label] of [
    [1, "Shatter"],
    [2, "Overload"],
    [3, "Cluster destruction"],
  ] as const)
    expect(sample(k, 0.12, true, label)).not.toEqual(sample(k, 0.12));
});

test("forge grants starters to old saves and limits spending to preparation", () => {
  const state = JSON.parse(new Game(90).save());
  delete state.forge;
  const g = Game.load(JSON.stringify(state));
  expect(g.forge.ranks).toEqual([1, 0, 0, 0, 1, 0, 0]);
  expect(g.temper(9)).toBe(false);
  expect(g.temper(13)).toBe(true);
  expect(g.temper(13)).toBe(true);
  expect(g.temper(13)).toBe(false);
  g.start();
  g.forge.embers++;
  expect(g.temper(13)).toBe(false);
  g.left = 0;
  g.tick(dt);
  g.pick(0);
  expect(g.forge.embers).toBe(2);
  expect(g.temper(13)).toBe(true);
  expect(g.temper(13)).toBe(false);
  expect(g.forge.embers).toBe(1);
});

test.each([10, 11, 12, 13])(
  "spell sigil %i casts without altering loadout and survives a mid-flight save",
  (k) => {
    const g = new Game(8);
    g.start();
    g.left = 0;
    g.hero.cd = 99;
    g.forge.ranks.fill(0);
    const target = g.spawn(2, { x: g.hero.x + 158, y: g.hero.y });
    target.hp = target.max = 5000;
    target.ice = 10;
    g.drops.push({ x: g.hero.x, y: g.hero.y, k });
    g.tick(dt);
    expect(g.forge.units[0].k).toBe(k);
    expect(g.forge.ranks[k - 10]).toBe(0);
    const copy = Game.load(g.save());
    for (let n = 0; n < 100; n++) {
      g.tick(dt);
      copy.tick(dt);
    }
    expect(copy.save()).toBe(g.save());
    expect(target.hp).toBeLessThan(target.max);
  },
);
test("orbiters follow the wizard, repel threats and launch fire", () => {
  const g = new Game(7);
  g.temper(15);
  g.temper(16);
  g.tick(dt, 1);
  expect(g.forge.orbits.map((u) => u.k)).toEqual([14, 14, 15, 16]);
  const hits: number[] = [];
  g.fx = (_a, _b, k) => {
    hits.push(k);
  };
  const shield = g.forge.orbits[2];
  g.start();
  g.left = 0;
  g.hero.cd = 5;
  const target = g.spawn(2, { x: shield.x, y: shield.y });
  g.tick(dt);
  expect(target.stun).toBeGreaterThan(0);
  expect(target.x - g.hero.x).toBeGreaterThan(90);
  expect(hits).toContain(16);
});
test.each([7, 8, 9])(
  "tier 3 tower %i dispatches allies or twin solar strikes",
  (k) => {
    const g = new Game(45);
    g.cash = 500;
    g.build(k, p);
    const t = g.towers[0];
    g.change(t);
    g.change(t);
    g.start();
    g.left = 0;
    g.hero.cd = 100;
    g.forge.ranks.fill(0);
    const m = g.spawn(2, { x: 210, y: 0 });
    m.hp = m.max = 5000;
    g.tick(dt);
    expect(g.forge.units.length).toBe(k === 7 ? 2 : k === 8 ? 7 : 2);
    for (let i = 0; i < 30; i++) g.tick(dt);
    expect(m.hp).toBeLessThan(m.max);
    if (k === 9) expect(g.forge.units).toHaveLength(0);
  },
);
test("jester splits once, mimic drops scrap, and champions arrive on schedule", () => {
  const g = new Game(70);
  g.start();
  g.left = 0;
  g.spawn(6, p).hp = 0;
  g.spawn(7, p).hp = 0;
  g.tick(dt);
  expect(g.mobs.map((m) => m.k)).toEqual([0, 0]);
  expect(g.drops.filter((d) => d.k === 1).length).toBeGreaterThanOrEqual(2);
  for (const n of [5, 15]) {
    const u = new Game(8);
    u.n = n;
    u.start();
    u.tick(dt);
    expect(u.mobs[0].champion).toBe(true);
    expect(u.mobs[0].k).toBe(n === 5 ? 7 : 9);
  }
});
test("full forge campaign with the three new towers reaches victory", () => {
  expect(campaign(63, [7, 8, 9, 4, 1, 2], true).phase).toBe("won");
}, 60000);

test("Fork Lightning waits for range, branches once per enemy and cools down", () => {
  const g = new Game(54);
  g.start();
  g.timer = g.hero.cd = 100;
  g.forge.ranks.fill(0);
  g.forge.lightning = 0;
  const { x, y } = g.hero;
  const spawn = (dx: number, dy: number) =>
    g.spawn(2, { x: x + dx, y: y + dy });
  const far = spawn(490, 50);
  g.tick(dt);
  expect(g.forge.lightning).toBe(0);
  const targets = [
    spawn(155, 0),
    spawn(200, 40),
    spawn(200, -55),
    spawn(300, 25),
    far,
  ];
  const links: number[][] = [];
  g.fx = (a, b, k, _r, label) => {
    if (k === 2 && !label) links.push([a.x, a.y, b.x, b.y]);
  };
  g.tick(dt);
  const junction = x + 155 * 0.55;
  expect(links).toEqual([
    [x, y, junction, y],
    [junction, y, x + 155, y],
    [junction, y, x + 200, y + 40],
    [junction, y, x + 200, y - 55],
  ]);
  g.tick(dt);
  expect(links).toHaveLength(4);
  expect(targets.map((m) => m.max - m.hp)).toEqual([24, 14, 14, 0, 0]);
});

test("pre-lightning combat saves gain a working spell with a five-target cap", () => {
  const run = new Game(42);
  run.start();
  run.timer = run.hero.cd = 100;
  run.forge.ranks.fill(0);
  run.level = 15;
  const state = JSON.parse(run.save());
  delete state.forge.lightning;
  const g = Game.load(JSON.stringify(state));
  for (let i = 0; i < 6; i++)
    g.spawn(2, { x: g.hero.x + 170, y: g.hero.y + 20 * i });
  for (let i = 0; i < 15; i++) g.tick(dt);
  expect(g.mobs.filter((m) => m.hp < m.max)).toHaveLength(5);
  expect(g.forge.lightning).toBeGreaterThan(2);
  expect(Game.load(g.save()).forge.lightning).toEqual(g.forge.lightning);
});

test("saved orbital ranks give four Moon Motes and Aegis chills on contact", () => {
  const run = new Game(57);
  run.temper(14);
  run.temper(14);
  run.forge.embers++;
  run.temper(15);
  const g = Game.load(run.save());
  g.tick(dt);
  const motes = g.forge.orbits.filter((u) => u.k === 14);
  expect(motes).toHaveLength(4);
  g.start();
  g.timer = g.hero.cd = 100;
  const m = g.spawn(2, { x: motes[1].x, y: motes[1].y });
  g.tick(dt);
  expect(m.hp).toBeLessThan(m.max);
  expect(m.slow).toBeGreaterThan(0);
});

function arsenal(k: number, l = 1) {
  const g = new Game(77);
  g.cash = 2000;
  g.build(k, p);
  for (let i = 1; i < l; i++) g.change(g.towers[0]);
  g.start();
  g.timer = g.hero.cd = g.forge.lightning = 100;
  g.forge.ranks.fill(0);
  const target = g.spawn(2, { x: p.x + 150, y: 0 });
  target.stun = 5;
  target.hp = target.max = 5000;
  return { g, target };
}

test("each tower can reach tier five, reload and sell at its actual price", () => {
  for (const k of [0, 1, 2, 3, 4, 5, 7, 8, 9, 17, 18]) {
    const { g, target } = arsenal(k, 5);
    g.tick(dt);
    for (let i = 0; i < 30; i++) g.tick(dt);
    expect(target.hp, k.toString()).toBeLessThan(target.max);
    const loaded = Game.load(g.save());
    loaded.phase = "prep";
    const t = loaded.towers[0];
    const cash = loaded.cash;
    loaded.change(t);
    expect(t.l).toBe(5);
    expect(loaded.cash).toBe(cash);
    loaded.change(t, true);
    expect(loaded.cash).toBe(cash + Math.floor((2000 - cash) * 0.7));
  }
});

test("Ripper hits once on each pass even after a save inside an enemy", () => {
  const { g, target } = arsenal(17);
  for (let i = 0; i < 12; i++) g.tick(dt);
  expect(target.hp).toBe(4976);
  const loaded = Game.load(g.save());
  for (let i = 0; i < 32; i++) {
    g.tick(dt);
    loaded.tick(dt);
  }
  expect(target.hp).toBe(4952);
  expect(loaded.save()).toBe(g.save());
});

test("Prism cuts through a row and misses flanking or rear enemies", () => {
  const { g } = arsenal(18);
  for (const [x, y] of [
    [350, 2],
    [350, 55],
    [-70, 0],
    [500, 0],
  ])
    g.spawn(2, { x, y });
  g.tick(dt);
  expect(g.mobs.map((m) => m.max - m.hp)).toEqual([38, 38, 0, 0, 0]);
});

test("Gloop leaves acid pools which slow and erupt", () => {
  const { g, target } = arsenal(8, 5);
  let eruptions = 0;
  g.fx = (_a, _b, k, r) => {
    if (k === 8 && r === 84) eruptions++;
  };
  g.tick(dt);
  expect(g.forge.units.filter((u) => u.k === 18)).toHaveLength(7);
  for (let i = 0; i < 31; i++) g.tick(dt);
  expect(g.forge.units.filter((u) => u.k === 23)).toHaveLength(7);
  expect(target.slow).toBeGreaterThan(0);
  for (let i = 0; i < 45; i++) g.tick(dt);
  expect(eruptions).toBe(7);
});

test("Sunfall marks ground before three staggered hits", () => {
  const { g, target } = arsenal(9, 5);
  target.stun = 0;
  let bursts = 0;
  g.fx = (_a, _b, k, r) => {
    if (k === 9 && r === 154) bursts++;
  };
  for (let i = 0; i < 13; i++) g.tick(dt);
  expect(target.hp).toBe(target.max);
  expect(g.forge.units).toHaveLength(3);
  for (let i = 0; i < 5; i++) g.tick(dt);
  expect(bursts).toBe(1);
  expect(target.stun).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++) g.tick(dt);
  expect(bursts).toBe(3);
});
