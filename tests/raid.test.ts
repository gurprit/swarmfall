import { describe, test, expect } from "vitest";
import { wave } from "../src/data";
import { Raid, capacity } from "../src/raid";
import { pack, RaidView } from "../src/raidFrame";

describe("shared field", () => {
  test("swarms scale with real participants, not reconnects", () => {
    const g = new Raid(42);
    expect(g.left).toBe(wave(1).count * 3);
    expect(g.addPlayer()).toBe(2);
    expect(g.left).toBe(wave(1).count * 4);
    g.advance();
    expect(g.serial).toBe(36);
    const remaining = g.left;
    g.removePlayer(2);
    expect(g.addPlayer()).toBe(2);
    expect(g.left).toBe(remaining);
    for (let i = 3; i <= capacity; i++) expect(g.addPlayer()).toBe(i);
    expect(g.addPlayer()).toBeUndefined();
    expect(g.party).toHaveLength(capacity);
  });
  test("guest can steer, cast, kill and collect once for the team", () => {
    const g = new Raid(53);
    g.addPlayer();
    const guest = g.party[1];
    const start = { ...guest.hero };
    const host = { ...g.hero };
    g.timer = 100;
    const target = g.spawn(0, { x: start.x + 2, y: start.y });
    g.drops.push({ x: start.x, y: start.y, k: 0 });
    g.steer(2, 30, 0);
    g.advance();
    expect(g.kills).toBe(1);
    expect(g.byId.has(target.id)).toBe(false);
    expect(g.xp).toBe(1);
    expect(guest.strike).toBe(1);
    expect(guest.hero.x - start.x).toBeCloseTo(185 / 30);
    expect(g.hero.x).toBe(host.x);
    for (let i = 0; i < 24; i++) g.advance();
    const x = guest.hero.x;
    g.steer(2, NaN, Infinity);
    g.advance();
    expect(guest.hero.x).toBe(x);
    expect(g.party[0].forge.orbits).not.toBe(guest.forge.orbits);
  });
  test("late joiners see the same wave, damage, keep, drops and monsters", () => {
    const g = new Raid(53);
    for (let i = 0; i < 120; i++) g.advance();
    g.addPlayer();
    const a = new RaidView(),
      b = new RaidView();
    for (let i = 0; i < 60; i++) {
      g.steer(2, -1, 0);
      g.advance();
      g.advance();
      const packet = pack(g);
      a.applyFrame(packet, 1);
      b.applyFrame(packet, 2);
    }
    expect(a.team).toEqual(b.team);
    expect(a.hero.x).not.toEqual(b.hero.x);
    expect(a.mobs.length).toBeGreaterThan(0);
    expect(a.mobs).toEqual(b.mobs);
    expect(a.drops).toEqual(b.drops);
    expect(a.kills).toEqual(g.kills);
    expect(b.keep).toEqual(Math.ceil(g.keep));
    expect(b.left).toBe(g.left);
    expect(b.n).toBe(g.n);
    expect(b.byId.size).toBe(g.mobs.length);
  });
  test("automatic wave breaks, victory and defeat never wait on a player", () => {
    const g = new Raid(31);
    g.left = 0;
    g.advance();
    expect(g.n).toBe(2);
    expect(g.rest).toBe(90);
    for (let i = 0; i < 90; i++) g.advance();
    expect(g.phase).toBe("fight");
    g.n = 20;
    g.left = 0;
    g.advance();
    expect(g.phase).toBe("won");
    const lost = new Raid(32);
    lost.keep = 0;
    lost.advance();
    expect(lost.phase).toBe("dead");
    for (let i = 0; i < 182; i++) {
      g.advance();
      lost.advance();
    }
    expect([g.rest, lost.rest]).toEqual([0, 0]);
  });
  test("view rejects malformed frames, oversized counts and invalid seats", () => {
    const packet = pack(new Raid(99));
    const v = new RaidView();
    expect(() => v.applyFrame(packet.slice(0, 24), 1)).toThrow();
    expect(() => v.applyFrame(packet, 2)).toThrow();
    new Int16Array(packet)[11] = 100;
    expect(() => v.applyFrame(packet, 1)).toThrow();
  });
});

test("both players see the guest's lightning fan and share its damage", () => {
  const g = new Raid(53);
  g.addPlayer();
  g.timer = 100;
  g.towers = [];
  for (const f of g.party) {
    f.hero.cd = 10;
    f.forge.ranks.fill(0);
  }
  const [host, guest] = g.party;
  expect(guest.forge.lightning).toBeGreaterThan(host.forge.lightning);
  const { x, y } = guest.hero;
  guest.forge.lightning = 0;
  const a = g.spawn(2, { x: x - 180, y }),
    b = g.spawn(2, { x: x - 200, y: y + 60 });
  g.advance();
  expect([a.max - a.hp, b.max - b.hp]).toEqual([24, 14]);
  const packet = pack(g);
  for (const id of [1, 2]) {
    const view = new RaidView();
    const links: number[][] = [];
    view.fx = (a, b, k, _r, label) => {
      if (k === 2 && !label) links.push([a.x, a.y, b.x, b.y]);
    };
    view.applyFrame(packet, id);
    expect(links).toEqual([
      [x, y, x - 99, y],
      [x - 99, y, x - 180, y],
      [x - 99, y, x - 200, y + 60],
    ]);
    expect(view.mobs.map((m) => m.hp)).toEqual([
      Math.ceil(a.hp),
      Math.ceil(b.hp),
    ]);
  }
});

test("late raid frames preserve tower levels, solar markers, blades and Prism rays", () => {
  const g = new Raid(33);
  g.n = 17;
  g.start();
  g.timer = 100;
  g.hero.cd = 100;
  for (const t of g.towers) {
    const m = g.spawn(2, { x: t.x + 42, y: t.y });
    m.hp = m.max = 5000;
  }
  g.advance();
  const view = new RaidView();
  let beams = 0;
  view.fx = (_a, _b, k, r) => {
    if (k === 18 && r === 22) beams++;
  };
  view.applyFrame(pack(g), 1);
  expect(view.towers.map((t) => [t.k, t.l])).toEqual(
    g.towers.map((t) => [t.k, 5]),
  );
  expect(
    view.forge.units.filter((u) => u.k === 9 && u.rank === 5),
  ).toHaveLength(3);
  expect(view.forge.units.filter((u) => u.k === 22)).toHaveLength(5);
  expect(beams).toBe(5);
});
