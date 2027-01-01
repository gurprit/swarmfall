import { draw, elements } from "./arcaneForge";
import { chapter, chapters, foes, weapons } from "./data";
import { newFoes } from "./menagerie";
import { art, enemyArt, iconFrame } from "./render";
import type { Game } from "./game";

export const icons = art.map((canvas) => canvas.toDataURL());
const stars = (r: number) =>
  [0, 1, 2].map((i) => '<i class="' + (i < r ? "lit" : "") + '"></i>').join("");
const bonds = [
  "Holy Hand Grenade gives sheep a stunning halo.",
  "Granny Lodge fighters leave a parting bomb.",
  "Sheep Bomb gains a stunning halo.",
  "Aegis shields double the number of plasma vines.",
  "Aegis makes each mote chill enemies.",
  "Chill with Moon Motes. Double BFG vines.",
  "Gloop ghosts burst into dragon fire.",
];
const powers = [10, 11, 12, 13, 14, 15, 16];
export function workshop(g: Game, k: number) {
  const w = weapons[k],
    f = g.forge,
    rank = f.ranks[k - 10];
  const action = !f.embers
    ? '<button class="gold" id="forgeReturn">Back to field</button>'
    : rank === 3
      ? '<button class="gold" id="temper" disabled>Fully forged</button>'
      : `<button class="gold" id="temper">${rank ? "Upgrade" : "Forge"} · 1 ember</button>`;
  const slot = (
    id: number,
  ) => `<button id="power${id}" aria-pressed="${id === k}" style="--tint:${weapons[id].color}">
   <img src="${icons[id]}" alt=""><span>${weapons[id].name}</span><small>${stars(f.ranks[id - 10])}</small></button>`;
  return `<section class="overlay"><div class="workshop">
   <header><h2>Arcane Forge</h2><strong>◆ ${f.embers} ember${f.embers === 1 ? "" : "s"}</strong>
    <button id="forgeClose" class="gold" aria-label="Close Arcane Forge">×</button></header>
   <div class="arsenal">${powers.map(slot).join("")}<button id="resume" class="anvil"><img src="${icons[22]}" alt=""><span>Back to field</span></button></div>
   <section class="relic" style="--tint:${w.color}">
    <canvas width="248" height="100" id="showcase"></canvas>
    <h3>${w.name}</h3>
    <small>${k < 14 ? "AUTO CAST · " + w.time + "s" : "ORBITAL GUARD"} &nbsp; / &nbsp; RANK ${rank} OF 3</small>
    <p>${w.path}</p><div class="bond"><b>Link</b> · ${bonds[k - 10]}</div>
    ${action}
   </section>
   <footer><span>Powers stack for the whole run.</span><b>+1 ember per wave</b></footer>
 </div></section>`;
}
export function animateRelic(k: number, rank: number, flash = false) {
  const canvas = document.querySelector<HTMLCanvasElement>("#showcase")!,
    c = canvas.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();
  c.imageSmoothingEnabled = false;
  function paint(now: number) {
    if (!canvas.isConnected) return;
    const t = Math.max(0, now - start) / 1000,
      frame = Math.floor(t * 10);
    c.clearRect(0, 0, 248, 100);
    for (let i = 0; i < 42; i++) {
      c.fillStyle = i % 2 ? "#fcd48188" : "#abe4ff77";
      c.fillRect((i * 67) % 248, 100 - ((i * 29 + t * 8) % 100), 1, 2);
    }
    const center = { x: 124, y: 48 };
    draw(
      c,
      {
        from: center,
        to: center,
        element: elements[k],
        tier: Math.max(1, rank),
        seed: k,
        t: flash && t < 0.58 ? 0.6 + (0.4 * t) / 0.58 : (t % 2) * 0.14,
        colors: [weapons[k].color, "#ffc555", "#a989fa"],
      },
      { reduced },
    );
    c.drawImage(
      iconFrame(k, frame),
      83,
      6 + Math.round(3 * Math.sin(3 * t)),
      82,
      82,
    );
    if (!reduced) requestAnimationFrame(paint);
  }
  paint(start);
}
export function guide() {
  const lines = [
    "Closes in on the keep in packs.",
    "Chases the wizard at close range.",
    "Slow and tough. Lure it into a blast.",
    "Resists arrow and wizard bolts.",
    "Heals enemies nearby. Take it out first.",
    "Summons runners. Escape the marked circle.",
    ...newFoes.map((m) => m.description),
    "Opens flanking rifts on wave 20. Watch for Bloodwings.",
  ];
  return (
    '<div class="bestiary">' +
    enemyArt
      .map(
        (img, i) =>
          `<div><img width="56" height="56" src="${img.toDataURL()}" alt=""><span><b>${foes[i]?.name ?? "The Rift King"}</b><br>${lines[i]}</span></div>`,
      )
      .join("") +
    '</div><button id="back">Back</button>'
  );
}

export function summary(g: Game) {
  const time = Math.floor(g.elapsed);
  return `<p>${chapters[chapter(g.n)]} · Wave ${g.n} · Level ${g.level}</p><p><b>${g.kills}</b> slain · <b>${g.towers.length}</b> towers · ${Math.floor(time / 60)}m ${time % 60}s</p>
 <div class="trophies">${powers
   .filter((k) => g.forge.ranks[k - 10])
   .map(
     (k) =>
       `<span><img width="44" src="${icons[k]}" alt="${weapons[k].name}"><small>${stars(g.forge.ranks[k - 10])}</small></span>`,
   )
   .join("")}</div>`;
}
