import { Game } from "./game";
import { maxTier } from "./data";

// A repeatable live-fire preview. It uses the normal tower economy and wave
// simulation, but never occupies the campaign save slot.
export class TowerRange extends Game {
  constructor() {
    super(843);
    this.n = 14;
    this.level = 10;
    this.hero.x = 0;
    this.hero.y = 176;
    this.cash = 10000;
    for (const [k, x, y, delay] of [
      [8, -192, 87, 0],
      [9, -111, -31, 0.35],
      [17, 111, -31, 0.65],
      [18, 192, 87, 1.1],
    ]) {
      this.build(k, { x, y });
      const t = this.towers.at(-1)!;
      for (let j = 1; j < maxTier; j++) this.change(t);
      t.cd = delay;
    }
    this.cash = 5000;
  }

  override start() {
    if (this.phase !== "prep") return;
    super.start();
    if (this.n !== 14) return;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 11; col++) {
        this.spawn(row === 1 ? 3 : 2, {
          x: (col - 5) * 48 + row * 6,
          y: -224 - 69 * row,
        });
        this.left--;
      }
    }
    this.timer = 2;
  }
}
