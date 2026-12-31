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
