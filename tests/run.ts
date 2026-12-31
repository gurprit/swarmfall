import { Game } from "../src/game";
export function campaign(seed = 43, order = [0, 4, 1, 2, 3, 5], forge = false) {
  const g = new Game(seed);
  let time = 0,
    a = 0;
  while (time < 2400) {
    if (g.phase === "prep") {
      if (forge)
        for (const id of [16, 15, 12, 11, 13, 10, 14]) if (g.temper(id)) break;
      const i = g.towers.length;
      const t = g.towers.find((t) => t.l < 3);
      if (t && i >= 5 && g.cash >= g.cost(t)) g.change(t);
      else if (g.cash >= g.price(order[i % 6]) && i < 22) {
        const angle = i * 2.4,
          r = i < 8 ? 105 : 202;
        const p = { x: r * Math.cos(angle), y: r * Math.sin(angle) };
        if (g.valid(p)) {
          g.build(order[i % 6], p);
          continue;
        }
        g.start();
      } else g.start();
    } else if (g.phase === "choose") {
      if (g.finished && process.env.LOG)
        console.log(
          g.n,
          Math.round(time),
          g.level,
          g.cash,
          g.towers.length,
          Math.floor(g.hp),
          Math.floor(g.keep),
          g.drops.length,
        );
      g.pick(0);
    } else if (g.phase === "fight") {
      a += 0.026;
      g.tick(
        1 / 30,
        (Math.cos(a) * 180 - g.hero.x) / 20,
        (Math.sin(a) * 180 - g.hero.y) / 20,
      );
      time += 1 / 30;
    } else break;
  }
  return { phase: g.phase, wave: g.n, time, stats: g.stats };
}
