import { paint, surface } from "./art";

type Prop = { x: number; y: number; image: HTMLCanvasElement; height: number };
let seed = 1725;
const roll = (n: number) =>
  Math.floor(((seed = (seed * 16807) % 2147483647) * n) / 2147483647);
const ink = "#11182b",
  gold = "#d98b49",
  light = "#ffda81";

// Irregular skirts of boughs, with a little of the sunset caught on the tips.
function pine() {
  const c = surface(35, 68),
    p = paint(c);
  const trunk = 17,
    lean = roll(6) - 3;
  const green = ["#214655", "#1f4c4a", "#204455", "#285654"][roll(4)];
  p(trunk - 3, 30, 6, 38, ink);
  p(trunk - 2, 31, 2, 36, "#643c44");
  p(trunk - 5, 66, 10, 2, ink);
  for (let i = 5; i >= 0; --i) {
    const base = 11 + i * 9,
      length = 10 + i * 2;
    const mid = trunk + Math.round(lean * (1 - i / 5));
    for (let side of [-1, 1]) {
      const radius = 4 + i * 2 + roll(3);
      for (let dx = 0; dx <= radius; dx++) {
        const x = mid + dx * side;
        const top =
          base -
          length +
          Math.round(length * (dx / radius) ** 0.74 * 0.85) +
          roll(3) -
          1;
        const depth = base - top + roll(3) + (dx % 3);
        p(x, top, 1, depth, ink);
        p(x, top, 1, depth - 2, "#122e3e");
        if (side < 0 || dx < 2 || !roll(4))
          p(x, top, 1, Math.ceil(depth * 0.55), green);
        if (side < 0) {
          p(x, top, 1, 1 + roll(3), roll(3) ? "#40766a" : "#67906a");
          if (!roll(3) || dx === radius) p(x, top, 1, 1, "#df9961");
        }
      }
    }
  }
  return c.canvas;
}

function ruin(kind: "banner" | "fire" | "broken") {
  const c = surface(33, kind === "banner" ? 56 : kind === "fire" ? 38 : 23);
  const p = paint(c),
    h = c.canvas.height;
  const block = (y: number, half: number, size: number) => {
    p(15 - half, y, 3 + 2 * half, size, ink);
    p(16 - half, y, 1 + 2 * half, size - 1, "#39465e");
    p(16 - half, y, 1 + half, size - 1, "#68738a");
    p(16 - half, y, 2, size - 1, "#bf886b");
    p(16 - half, y, 1 + 2 * half, 1, "#8e92a0");
    p(16 - half, y, half, 1, "#ffd086");
  };
  block(h - 4, 10, 4);
  block(h - 7, 8, 3);
  block(h - 16, 6, 9);
  p(13, h - 14, 1, 6, "#364257");
  p(18, h - 14, 2, 6, "#27314b");
  if (kind === "broken") {
    block(3, 6, 5);
    p(10, 1, 6, 3, "#936967");
    p(9, 1, 7, 1, "#ffc375");
    p(16, 4, 2, 5, ink);
    p(17, 8, 2, 4, ink);
    p(13, 3, 4, 2, "#496742");
  } else if (kind === "banner") {
    block(h - 18, 8, 3);
    p(14, 4, 5, 34, ink);
    p(15, 4, 2, 34, gold);
    for (let i = 0; i <= 4; i++) {
      const w = 2 - Math.abs(i - 2);
      p(16 - w, i, 2 * w + 1, 1, light);
    }
    p(1, 6, 31, 3, ink);
    p(2, 6, 29, 1, gold);
    for (let i = -10; i <= 10; i++) {
      const n = 25 - Math.floor(Math.abs(i) * 0.6);
      p(16 + i, 7, 1, n, ink);
      p(
        16 + i,
        7,
        1,
        n - 2,
        Math.abs(i) === 9
          ? gold
          : i < -7 || i === 6
            ? "#9c2943"
            : i < 0
              ? "#ec5746"
              : "#b93648",
      );
      p(16 + i, 7 + n - 4, 1, 1, gold);
    }
    for (let i = -6; i <= 6; i++) {
      const w = Math.floor((6 - Math.abs(i)) * 0.8);
      p(16 - w, 17 + i, 2 * w + 1, 1, light);
      if (w >= 2) p(17 - w, 17 + i, w * 2 - 1, 1, "#9c2943");
    }
    p(16, 15, 1, 5, light);
  } else {
    block(19, 8, 4);
    for (let j = 0; j < 5; j++) {
      p(5 + j, 15 + j, 23 - j * 2, 1, ink);
      p(7 + j, 15 + j, 7 - j, 1, j === 1 ? light : gold);
    }
    const glow = c.createRadialGradient(16, 12, 1, 16, 12, 16);
    glow.addColorStop(0, "#ff9426dd");
    glow.addColorStop(1, "#fd551500");
    c.fillStyle = glow;
    c.fillRect(0, 0, 33, 28);
    for (let i = 0; i < 13; i++) {
      const w = Math.round(i * 0.55),
        x = 16 + Math.round(2 * Math.sin(i * 0.47));
      p(x - w, 3 + i, 2 * w + 1, 1, "#f85522");
      if (i > 4) p(x - w + 2, 3 + i, 2 * w - 3, 1, "#ffb132");
      if (i > 7) p(14, 3 + i, 5, 1, "#fff4a9");
    }
    p(9, 5, 1, 2, light);
    p(21, 1, 1, 2, light);
    p(23, 9, 1, 2, gold);
  }
  for (let i = 0; i < 12; i++) {
    const x = 4 + roll(25),
      n = 1 + roll(4);
    p(x, h - n, 2, n, "#23413f");
    p(x, h - n, 1, 1, "#65905c");
  }
  return c.canvas;
}

function verge(rock: boolean) {
  const c = surface(22, 11),
    p = paint(c);
  if (rock) {
    p(3, 5, 16, 6, ink);
    p(6, 2, 10, 5, ink);
    p(4, 5, 14, 4, "#3c4758");
    p(6, 3, 8, 4, "#6c7a80");
    p(7, 2, 7, 1, "#cea07c");
    p(5, 4, 3, 2, "#8e9383");
  }
  for (let i = 0; i < 10; i++) {
    const x = 2 + roll(18),
      n = rock ? 1 + roll(4) : 2 + roll(8);
    p(x, 11 - n, 2, n, "#1b3a36");
    p(x + (roll(3) - 1), 10 - n, 1, n - 1, "#387359");
    p(x, 10 - n, 1, 1, roll(4) ? "#8da961" : "#eea354");
  }
  return c.canvas;
}

export const scenery: Prop[] = [];
const trees = Array.from({ length: 8 }, pine);
const grass = [verge(true), verge(false), verge(false)];
const banner = ruin("banner"),
  fire = ruin("fire"),
  broken = ruin("broken");
function add(x: number, y: number, image: HTMLCanvasElement, height: number) {
  scenery.push({ x, y, image, height });
}
function tree(x: number, y: number, height: number) {
  add(x, y, trees[roll(trees.length)], height);
}
// Stagger the tree line to leave glimpses of the horizon between groups.
for (let row = 0; row < 3; row++) {
  for (let x = -1830; x <= 1830; x += 44 + roll(37)) {
    tree(x, -824 - row * 245 - roll(155), 88 + roll(111));
    if (!roll(3)) tree(x + 30, -795 - row * 245 - roll(70), 65 + roll(42));
  }
}
for (const side of [-1, 1]) {
  for (let y = -790; y <= 780; y += 41 + roll(34)) {
    tree(side * (839 + roll(80)), y, 92 + roll(82));
    tree(side * (962 + roll(146)), y + roll(68), 107 + roll(78));
  }
  for (const end of [-1, 1]) {
    add(148 * side, 625 * end, banner, 114);
    add(106 * side, 411 * end, fire, 66);
    add(606 * side, 113 * end, fire, 69);
    add(521 * side, 492 * end, broken, 52);
    add(471 * side, 514 * end, broken, 31);
    add(292 * side, 649 * end, broken, 49);
    add(281 * side, 144 * end, broken, 28);
  }
  for (let i = 0; i < 55; i++) {
    const near = side * (86 + roll(99)),
      far = 208 + roll(530);
    const x = i % 2 ? near : far * side,
      y = (i % 2 ? far : Math.abs(near)) * (roll(2) ? 1 : -1);
    add(x, y, grass[roll(3)], 9 + roll(11));
  }
}
