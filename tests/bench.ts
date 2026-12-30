import { Game } from "../src/game";
for (const count of [100, 500, 1000, 2000, 5000]) {
  const g = new Game(777);
  g.cash = 99999;
  g.god = true;
  g.n = 15;
  for (let i = 0; i < 12; i++)
    g.build(i % 6, {
      x: 200 * Math.cos((i * Math.PI) / 6),
      y: 200 * Math.sin((i * Math.PI) / 6),
    });
  g.start();
  g.left = 0;
  function fill() {
    while (g.mobs.length < count) {
      const m = g.spawn(g.serial % 5);
      const r = 0.2 + 0.8 * g.rng();
      m.x *= r;
      m.y *= r;
    }
  }
  const times: number[] = [];
  for (let i = 0; i < 360; i++) {
    fill();
    if (g.phase !== "fight") throw Error(g.phase);
    g.xp = -1000000;
    const start = performance.now();
    g.tick(1 / 30);
    times.push(performance.now() - start);
  }
  times.splice(0, 60);
  times.sort((a, b) => a - b);
  console.log(count, times[150].toFixed(3), times[285].toFixed(3));
}
