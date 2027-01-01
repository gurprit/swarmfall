import { forgeSprite } from "../src/forgeArt";
import { elements, draw } from "../src/arcaneForge";
import { sprite, surface } from "../src/art";
import { towerSprite } from "../src/towerArt";
import { towerIds, weapons } from "../src/data";
import { drawImpact } from "../src/impacts";

const names = [
  ...weapons.map((w) => w.name),
  "Shatter",
  "Overload",
  "Cluster Destruction",
];
const kinds = [...weapons.map((_, k) => k), 1, 2, 3];
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
html{background:#0b0d1d}
body{margin:0;color:#ffefcf;background:radial-gradient(ellipse at top,#21203f,#0b0d1d 80%) fixed;accent-color:#ffbc57;font:bold 15px ui-monospace,monospace}
main{width:min(94%,850px);margin:5vh auto;display:grid;grid-template-columns:minmax(0,1fr) 222px;gap:20px}
header,.row,label,button{display:flex;align-items:center;gap:10px}
header{grid-column:1/-1;border-bottom:2px solid #544762;padding-bottom:16px}
h1{font:900 clamp(22px,4vw,36px) system-ui;letter-spacing:-1px;text-shadow:0 2px #bb5426,0 5px #150d24;margin:0}
header span{margin-left:auto;color:#ffca71;text-transform:uppercase;letter-spacing:2px;font-size:13px}
button,select,input{font:inherit;cursor:pointer;margin:0}
button,select{color:inherit;background:#211e36;border:1px solid #564960;border-bottom-width:3px;padding:0 10px;min-height:42px}
button:hover,select:hover{border-color:#ecb565}
button[aria-pressed=true]{background:#40304a;border-color:#ffbd60;color:#ffcf84}
:focus-visible{outline:3px solid #68e8e5;outline-offset:2px}
nav{display:grid;gap:5px;max-height:72vh;overflow:auto}
nav button{font-size:14px;text-align:left;gap:6px}
nav button:nth-child(n+8){background-image:linear-gradient(90deg,#7660d137,transparent)}
canvas{image-rendering:pixelated}
figure{margin:0;position:relative;border:2px solid #8a6582;box-shadow:0 5px #070917}
#view{display:block;width:100%}
figcaption{position:absolute;inset:12px 13px auto;font-size:13px;color:#ffa}
#time{float:right;color:#d7cbe2}
.row{justify-content:space-between;flex-wrap:wrap;margin-top:14px}
#play{justify-content:center;color:#26142e;background:#ffbb51;border-color:#ffdf9b;border-bottom-color:#bc6226;min-width:84px}
#seek{flex:1;min-width:0;height:42px}
label,small{color:#c5b8d4;font-size:13px}
select{color:#ffefcf;font-size:16px}
input[type=checkbox]{width:18px;height:18px}
small{display:block;font-weight:normal;line-height:1.5;margin-top:16px}
@media(max-width:740px){main{grid-template-columns:1fr;margin:18px auto;gap:14px}nav{grid-template-columns:1fr 1fr}nav button{font-size:clamp(11px,3.2vw,14px);padding:0 5px}header span{font-size:11px}.row,label{gap:6px}figcaption{font-size:11px;inset:8px 9px auto}small{margin-top:10px}}
</style>
<main>
<header><h1>SWARMFALL</h1><span>◆ Impact lab</span></header>
<section aria-label="Playback">
<figure><canvas id="view" width="160" height="92" role="img"></canvas>
<figcaption><span id="name"></span><span id="time"></span></figcaption></figure>
<div class="row"><button id="play"></button>
<input id="seek" aria-label="Impact time in milliseconds" type="range" min="0" max="600" step="1"></div>
<div class="row">
<label>Speed <select id="speed">${[0.1, 0.25, 0.5, 1].map((n) => `<option value="${n}" ${n === 0.5 ? "selected" : ""}>${n}×</option>`).join("")}</select></label>
<label>Seed <select id="seed">${Array.from({ length: 16 }, (_, i) => `<option>${i}</option>`).join("")}</select></label>
<label><input type="checkbox" id="reduced">Reduced detail</label>
</div>
<small>Drag to pause. Use the slider’s arrow keys to step by 1 ms. Each loop lasts 600 ms including the rest.</small>
</section>
<nav aria-label="Weapon and combo effects"></nav>
</main>`;

const get = (id: string) => document.getElementById(id)!;
const view = get("view") as HTMLCanvasElement;
const c = view.getContext("2d")!;
const seek = get("seek") as HTMLInputElement;
const seed = get("seed") as HTMLSelectElement;
const speed = get("speed") as HTMLSelectElement;
const reduced = get("reduced") as HTMLInputElement;
const playingButton = get("play");
const nav = document.querySelector("nav")!;
let chosen = 7,
  age = 95,
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  last = performance.now(),
  frame = 0;
seed.value = "5";

// Paint the stage and enemy once, so the hit is the only moving part.
const stage = surface(view.width, view.height);
stage.imageSmoothingEnabled = false;
for (let i = 0; i < 92; i++) {
  stage.fillStyle =
    i < 26 ? "#10132b" : i < 45 ? "#191e3d" : i < 55 ? "#24294c" : "#15203a";
  stage.fillRect(0, i, 160, 1);
}
stage.fillStyle = "#4a527a";
for (let i = 1; i < 60; i++)
  stage.fillRect((i * 101) % 160, (i * i * 7) % 52, 1, 1);
stage.fillStyle = "#273553";
for (const y of [55, 58, 63, 70, 80]) stage.fillRect(0, y, 160, 1);
for (let i = -9; i <= 9; i++)
  for (let j = 0; j < 37; j++)
    stage.fillRect(Math.round(80 + i * (8 + j * 0.45)), 55 + j, 1, 1);
stage.fillStyle = "#0d1024";
stage.fillRect(57, 67, 46, 3);
stage.drawImage(sprite(9, 0, false), 54, 21, 52, 52);

function paint() {
  const ms = Math.round(age);
  c.drawImage(stage.canvas, 0, 0);
  if (kinds[chosen] >= 7) {
    draw(
      c,
      {
        from: { x: 25, y: 49 },
        to: { x: 80, y: 47 },
        t: age / 600,
        seed: Number(seed.value),
        element: elements[chosen],
        tier: 2,
        colors: [weapons[chosen].color, "#ffce50"],
      },
      { reduced: reduced.checked },
    );
  } else
    drawImpact(
      c,
      80,
      47,
      1,
      kinds[chosen],
      age / 1000,
      Number(seed.value),
      !reduced.checked,
      chosen >= weapons.length ? names[chosen] : undefined,
    );
  seek.value = String(ms);
  get("time").textContent =
    (ms >= (reduced.checked ? 120 : 420) ? "Rest · " : "") +
    String(ms).padStart(3, "0") +
    " ms";
}
function select(index: number) {
  chosen = index;
  for (let i = 0; i < nav.children.length; i++)
    nav.children[i].setAttribute("aria-pressed", String(i === chosen));
  get("name").textContent = names[chosen];
  view.setAttribute("aria-label", names[chosen] + " hitting a Brute");
  if (playing || age >= (reduced.checked ? 120 : 420)) age = playing ? 0 : 95;
  paint();
}
names.forEach((name, i) => {
  const button = document.createElement("button");
  const icon = surface(32, 32);
  icon.imageSmoothingEnabled = false;
  if (towerIds.includes(i)) icon.drawImage(towerSprite(i, 0, 1), 0, 0, 32, 32);
  else if (i === 6) icon.drawImage(sprite(i), 0, 0, 32, 32);
  else if (i < weapons.length) icon.drawImage(forgeSprite(i, 0), 0, 0, 32, 32);
  else drawImpact(icon, 16, 16, 0.53, kinds[i], 0.14, 1, true, name);
  button.append(icon.canvas, name);
  button.onclick = () => select(i);
  nav.append(button);
});
function step(now: number) {
  if (!playing) return;
  age = (age + Math.max(0, now - last) * Number(speed.value)) % 600;
  last = now;
  paint();
  frame = requestAnimationFrame(step);
}
function toggle(next: boolean) {
  playing = next;
  playingButton.textContent = playing ? "Pause" : "Play";
  last = performance.now();
  cancelAnimationFrame(frame);
  if (playing) frame = requestAnimationFrame(step);
}
playingButton.onclick = () => toggle(!playing);
seek.oninput = () => {
  toggle(false);
  age = Number(seek.value);
  paint();
};
reduced.onchange = seed.onchange = () => select(chosen);
select(chosen);
toggle(playing);
