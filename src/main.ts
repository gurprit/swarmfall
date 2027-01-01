import { TowerRange } from "./towerRange";
import { Session } from "./multiplayer";
import { RaidView } from "./raidFrame";
import { colors, rate } from "./raid";
import { read, write, temporary } from "./storage";
import { icons, workshop, animateRelic, guide, summary } from "./workshop";
import { bossName, towerIds, chapter, chapters } from "./data";
import Phaser from "phaser";
import "./style.css";
import "./forge.css";
import { Game, Point, Tower, dist, startPoint } from "./game";
import { weapons, upgrades, maxTier, towerDamage, towerDelay } from "./data";
import { Joystick } from "./joystick";
import {
  bindWizard,
  towerFrame,
  camera,
  effect,
  render,
  settings,
  snapshot,
  unlock,
} from "./render";
const main = document.querySelector("main")!,
  debug = new URLSearchParams(location.search).has("debug");
const el = (id: string) => document.getElementById(id)!;
let session: Session | undefined;
let game: Game | null = null,
  paused = false,
  kind = -1,
  focus: Tower | undefined,
  ghost: Point | undefined,
  tutorial = 0,
  fps = 60,
  saveTime = 0;
const keys = new Set<string>();
const joy = new Joystick();
function save() {
  if (!game || debug || session || game instanceof TowerRange) return;
  if (game.phase === "dead") write("run");
  else write("run", game.save());
  if (game.phase === "won") write("crown", "1");
  write("best", String(Math.max(game.n, Number(read("best") || 0))));
}
function clear() {
  kind = -1;
  focus = ghost = undefined;
}
function menu() {
  session?.stop();
  session = undefined;
  keys.clear();
  joy.reset();
  game = null;
  paused = false;
  clear();
  main.innerHTML =
    '<section class="menu"><h1>SWARMFALL</h1><div class="tag">◆ &nbsp; ARCANE FORGE &nbsp; ◆</div><button class="gold" id="play">PLAY</button>' +
    (read("run") && !debug ? '<button id="continue">CONTINUE</button>' : "") +
    '<button id="multiplayer">MULTIPLAYER<small>Public co-op · Up to 8</small></button>' +
    (read("crown") ? '<button id="nightmare">NIGHTMARE</button>' : "") +
    '<button id="help">HOW TO PLAY</button><button id="settings">SETTINGS</button>' +
    (temporary
      ? "<small>Progress lasts until you close this page.</small>"
      : "") +
    '</section><div class="version">V.0.8 &nbsp; / &nbsp; ' +
    (debug
      ? "SANDBOX"
      : read("best")
        ? "BEST WAVE " + read("best")
        : "20 WAVES") +
    "</div>";
}
function panel(title: string, html: string) {
  joy.reset();
  main.innerHTML =
    '<section class="overlay"><div class="panel"><h2>' +
    title +
    "</h2>" +
    html +
    "</div></section>";
}
function multiplayer() {
  session?.stop();
  const status = (message: string, failed: boolean) => {
    game = null;
    paused = false;
    keys.clear();
    panel(
      "Multiplayer",
      "<p>" +
        message +
        "</p>" +
        (failed
          ? '<button id="multiplayer" class="gold">Retry</button>'
          : "<p>Defend one keep together. Your shield and XP are shared. Towers and spells upgrade automatically.</p>") +
        '<button id="menu">Back to title</button>',
    );
  };
  status("Joining the shared field…", false);
  session = new Session((view) => begin(view), status);
  session.start();
}
let selection = 11;
function openForge(g: Game, k: number, flash = false) {
  if (g.phase !== "prep" || !Object.hasOwn(g.forge.ranks, k - 10)) return;
  joy.reset();
  paused = true;
  selection = k;
  main.innerHTML = workshop(g, k);
  animateRelic(k, g.forge.ranks[k - 10], flash);
}
function options() {
  panel(
    "Settings",
    `<fieldset class="stick-choice">
      <legend>Touch joystick</legend>
      <label><input type="radio" name="stickMode" id="stickFloating" value="floating">Floating</label>
      <label><input type="radio" name="stickMode" id="stickLeft" value="left">Fixed left</label>
      <label><input type="radio" name="stickMode" id="stickRight" value="right">Fixed right</label>
    </fieldset>` +
      (["shake", "particles", "numbers"] as const)
        .map(
          (k, i) =>
            "<label>" +
            ["Screen shake", "Full particles", "Damage numbers"][i] +
            '<input type="checkbox" id="' +
            k +
            '" ' +
            (settings[k] ? "checked" : "") +
            "></label>",
        )
        .join("") +
      '<label>Sound volume<input id="volume" type="range" value="' +
      settings.volume +
      '"></label><button id="back">Back</button>',
  );
  for (const mode of ["floating", "left", "right"] as const) {
    const radio = main.querySelector<HTMLInputElement>(
      `input[name="stickMode"][value="${mode}"]`,
    )!;
    radio.checked =
      mode === (settings.floatingStick ? "floating" : settings.stickSide);
    radio.onchange = () => {
      settings.floatingStick = mode === "floating";
      if (mode !== "floating") settings.stickSide = mode;
      write("settings", JSON.stringify(settings));
    };
  }
  for (const k of ["shake", "particles", "numbers", "volume"] as const) {
    const input = el(k) as HTMLInputElement;
    input.oninput = () => {
      if (k === "volume") settings[k] = +input.value;
      else settings[k] = input.checked;
      write("settings", JSON.stringify(settings));
    };
  }
}
function pause() {
  if (!game) return;
  paused = true;
  if (session) {
    keys.clear();
    session.steer(0, 0);
    panel(
      "Multiplayer",
      '<p>The battle continues while this menu is open.</p><button id="resume" class="gold">Return to battle</button><button id="settings">Settings</button><button id="menu">Leave battle</button>',
    );
    return;
  }
  save();
  panel(
    "Paused",
    '<button id="resume" class="gold">Resume</button><button id="settings">Settings</button><button id="restart">Restart</button><button id="menu">' +
      (game instanceof TowerRange
        ? "Leave range"
        : temporary
          ? "Title"
          : "Save & quit") +
      "</button>",
  );
}
function begin(g: Game, teach = false) {
  game = g;
  selection = 11;
  g.fx = effect;
  bindWizard(g);
  tutorial = teach ? 1 : 0;
  paused = false;
  clear();
  screen();
}
function screen() {
  const g = game!;
  joy.reset();
  keys.clear();
  save();
  if (g.phase === "choose") {
    panel(
      g.finished ? "Wave " + g.n + " clear" : "Level " + g.level,
      (g.finished
        ? '<p class="reward">' +
          (g.n === 20
            ? "The Rift King has fallen. Choose your final gift."
            : chapters[chapter(g.n + 1)] +
              " · " +
              (g.forge.ranks.every((l) => l === 3)
                ? "+50 scrap"
                : "+1 Forge ember")) +
          "</p>"
        : "") +
        g.cards
          .map(
            ({ i, tier }, j) =>
              '<button class="card" id="pick' +
              j +
              '">' +
              upgrades[i] +
              "<b>" +
              ["", "Common", "Rare ×2", "Legendary ×3"][tier] +
              "</b></button>",
          )
          .join(""),
    );
    return;
  }
  if (g.phase === "dead" || g.phase === "won") {
    panel(
      g.phase === "won"
        ? "Victory"
        : g.hp <= 0
          ? "Defender fallen"
          : "Stronghold lost",
      summary(g) +
        (g.phase === "won" && !g.nightmare && !(g instanceof TowerRange)
          ? "<p>Nightmare unlocked on the title screen.</p>"
          : "") +
        (g.phase === "won"
          ? '<button id="endless" class="gold">Endless mode</button>'
          : "") +
        '<button id="restart">Restart</button><button id="menu">Title</button>',
    );
    return;
  }
  main.innerHTML =
    '<div class="hud"><canvas width="32" height="32" id="portrait" aria-label="Defender"></canvas><div id="hp"></div><div id="base"></div><div id="wave"></div><div id="scrap"></div><div id="xp"></div><button id="pause" aria-label="Pause"></button></div><div id="tip"></div><div id="stick" aria-hidden="true"><i></i></div>' +
    (g.phase === "prep"
      ? `<div class="info"></div><button class="gold" id="start">Start Wave ${g.n}<small>${bossName(g.n) || (g.n > 20 ? "Endless" : chapters[chapter(g.n)])}</small></button><div class="dock">
        ${towerIds.map((k) => `<button id="tower${k}" class="${kind === k ? "active" : ""}"><canvas aria-hidden="true" width="48" height="48"></canvas>${weapons[k].name} <b>${g.price(k)}</b></button>`).join("")}
        <button id="forge" class="${g.forge.embers ? "ready" : ""}" aria-label="Arcane Forge, ${g.forge.embers} embers"><img alt="" src="${icons[22]}">Forge <b>◆${g.forge.embers}</b></button></div>`
      : "") +
    (g.phase === "fight"
      ? '<div class="belt" aria-label="Spell cooldowns">' +
        g.forge.ranks
          .slice(0, 4)
          .map((rank, i) =>
            rank
              ? `<div><img src="${icons[i + 10]}" alt="${weapons[i + 10].name}"><span id="cd${i}"></span></div>`
              : "",
          )
          .join("") +
        "</div>"
      : "") +
    (debug && !session
      ? '<details><summary id="fps">Debug</summary>Wave <input id="wn" type="number" value="' +
        g.n +
        '"> Seed <input id="seed" value="' +
        g.seed +
        '"><br><button id="warp">Reset</button><button id="rich">+∞</button><button id="spawn">Spawn 100</button><button id="god">God ' +
        g.god +
        "</button></details>"
      : "");
  main.dataset.stick = settings.stickSide;
  const stick = el("stick");
  if (settings.floatingStick) {
    stick.classList.add("floating");
    stick.hidden = true;
  } else {
    stick.onpointerdown = (e) => joy.start(e, stick);
  }
  if (session) {
    el("pause").setAttribute("aria-label", "Battle menu");
    el("pause").classList.add("battleMenu");
  }
  if (g.phase === "prep") {
    const dock = main.querySelector(".dock")!;
    const tiles = towerIds.map((k) =>
      el("tower" + k)
        .querySelector("canvas")!
        .getContext("2d")!,
    );
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function paintDock() {
      if (!dock.isConnected) return;
      const frame = still ? 0 : Math.floor(performance.now() / 140);
      tiles.forEach((ctx, i) => {
        ctx.clearRect(0, 0, 48, 48);
        ctx.drawImage(towerFrame(towerIds[i], 1, frame), 0, 0);
      });
      if (!still) setTimeout(paintDock, 140);
    }
    paintDock();
  }
  info();
  hud();
}
function info() {
  const g = game!,
    box = document.querySelector<HTMLElement>(".info");
  if (!box) return;
  const t = focus,
    k = t?.k ?? kind,
    w = weapons[k];
  el("start").hidden = !!w;
  if (!w) {
    box.innerHTML = "";
    return;
  }
  const l = t?.l ?? 1;
  const steps = w.path.split("|");
  const price = g.price(k);
  const title = k === 7 ? "Granny Lodge" : w.name;
  const cost = t ? g.cost(t) : price;
  const button = t
    ? (l < maxTier
        ? `<button class="gold" id="up" ${g.cash < cost ? "disabled" : ""}>Upgrade ${cost}</button>`
        : "") + `<button id="sell">Sell ${Math.floor(t.paid * 0.7)}</button>`
    : g.cash < price
      ? `Need ${price - g.cash} scrap`
      : !ghost
        ? "Tap terrain"
        : !g.valid(ghost)
          ? "Choose open ground"
          : '<button class="gold" id="build">Build</button>';
  box.style.setProperty("--tint", w.color);
  box.innerHTML = `<div class="tower-readout">
    <canvas width="48" height="48" id="schematic" aria-hidden="true"></canvas>
    <div><strong>${title}</strong> <b>${t ? "Lv " + l + " / " + maxTier : price + " scrap"}</b>
    <div>${steps[l - 1]}</div>
    <small>${Math.round(towerDamage(k, l, g.stats))} dmg · ${+towerDelay(k, l, g.stats).toFixed(2)}s · ${w.r} range</small></div>
    </div>
    <div class="next-rank">${l === maxTier ? "★ Fully upgraded" : "Next · " + steps[l]}</div>
    <div class="tower-actions">${button}<button id="cancel">${t ? "Done" : "Cancel"}</button></div>`;
  const canvas = el("schematic") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function preview() {
    if (!canvas.isConnected) return;
    ctx.clearRect(0, 0, 48, 48);
    ctx.drawImage(
      towerFrame(k, l, still ? 0 : Math.floor(performance.now() / 100)),
      0,
      0,
    );
    if (!still) setTimeout(preview, 100);
  }
  preview();
}

function hud() {
  const g = game!;
  const bar = (s: string, v: number, max: number) =>
    s +
    " " +
    Math.max(0, Math.ceil(v)) +
    '<meter value="' +
    Math.max(0, Math.ceil(v)) +
    '" max="' +
    max +
    '"></meter>';
  function put(id: string, s: string) {
    const p = el(id);
    if (p.dataset.v !== s) {
      p.dataset.v = s;
      p.innerHTML = s;
    }
  }
  const raid = g instanceof RaidView ? g : undefined;
  put("hp", bar(raid ? "Ward" : "HP", g.hp, 100));
  put("base", bar("Keep", g.keep, 500));
  put(
    "wave",
    (g.nightmare ? "Night " : "Wave ") +
      g.n +
      "<br>" +
      (g.phase === "prep" ? "Prepare" : g.left + g.mobs.length + " left"),
  );
  if (raid) {
    put(
      "scrap",
      '<b style="color:' +
        colors[raid.seat - 1] +
        '">P' +
        raid.seat +
        "</b><br>" +
        raid.team.length +
        " online",
    );
    put("xp", "Team Lv " + g.level + "<br>" + g.kills + " kills");
  } else {
    put("xp", bar("Lv " + g.level + " ·", g.xp, g.need));
    put("scrap", "Scrap<br>" + g.cash);
  }
  if (g.phase === "fight")
    for (let i = 0; i < 4; i++) {
      if (raid) {
        const icon = el("cd" + i).parentElement!;
        if (icon.hidden !== i >= raid.n + 1) icon.hidden = i >= raid.n + 1;
      }
      if (g.forge.ranks[i])
        put(
          "cd" + i,
          g.forge.cooldowns[i] <= 0
            ? "◆"
            : String(Math.ceil(g.forge.cooldowns[i])),
        );
    }
  const boss = g.mobs.find((m) => m.k === 5 || m.champion);
  if (tutorial === 1 && dist(g.hero, startPoint) > 25) tutorial = 2;
  if (tutorial === 4 && g.shots.length) tutorial = 5;
  if (tutorial === 5 && (g.xp || g.level > 1)) tutorial = 0;
  put(
    "tip",
    g instanceof TowerRange && g.phase === "prep"
      ? "Tower Range · No saves"
      : raid && raid.status
        ? [
            "",
            "Wave cleared · Next wave",
            "Defeat · New battle",
            "Victory! · New battle",
          ][raid.status] +
          " in " +
          Math.ceil(raid.rest / 30)
        : boss
          ? bar(bossName(g.n) || "Colossus", boss.hp, boss.max)
          : raid && raid.team.length === 1
            ? "Field open · Friends can join now"
            : [
                "",
                settings.floatingStick
                  ? "Drag on the field to move, or use WASD or arrow keys"
                  : "Move with the joystick, WASD or arrow keys",
                "Select Arrow, tap open ground near the keep, then Build",
                "Start Wave to defend the keep",
                "Approach red dots to fire automatically",
                "Walk over green gems for XP and gold for scrap",
              ][tutorial] ||
              (g.phase === "prep" && g.drops.length
                ? "Collect loot before starting the next wave"
                : g.power > 0
                  ? "Double damage "
                  : "") + (g.speed > 0 ? "Haste" : ""),
  );
  if (debug && !session)
    put("fps", Math.round(fps) + " FPS · " + g.mobs.length + " mobs");
}
main.onclick = (e) => {
  const id = (e.target as HTMLElement).closest("button")?.id;
  if (!id) return;
  unlock();
  if (id === "range" || (id === "restart" && game instanceof TowerRange))
    return begin(new TowerRange());
  if (id === "multiplayer") return multiplayer();
  if (
    id === "play" ||
    id === "restart" ||
    id === "learn" ||
    id === "nightmare"
  ) {
    const next = new Game();
    next.nightmare =
      id === "nightmare" || (id === "restart" && !!game?.nightmare);
    return begin(next, id === "learn");
  }
  if (id === "continue") return begin(Game.load(read("run")));
  if (id === "settings") return options();
  if (id === "menu") return menu();
  if (id === "back") return game ? pause() : menu();
  if (id === "guide") return panel("Bestiary", guide());
  if (id === "help")
    return panel(
      "How to Play",
      '<p>Protect the keep for 20 waves. Your wizard fires bolts and swings a sword up close. Fork Lightning automatically splits into nearby enemies. Level up to hit more targets.</p><p>Multiplayer puts up to eight wizards in one public battle. Dodge red circles to protect the shared ward. The first wizard hosts. Direct connections may reveal your IP address to the other end.</p><p>Touch the field to bring up the floating joystick. Drag to steer and lift to stop. You can also use WASD, arrow keys or a fixed joystick in Settings.</p><p>Tap a tower, then open ground. Confirm Build. Tap built towers between waves to upgrade or sell. Each tower has five levels. Try pulling enemies together with Gravity before Sunfall hits.</p><p>Collect mint gems for XP, coins for scrap and glowing spell icons for bonus casts. Open the Forge between waves to spend embers. Sheep Bomb and orbiting Moon Motes start unlocked.</p><button id="range">Tower Range · Try level 5</button><button id="guide">Bestiary</button><button id="learn" class="gold">Play tutorial</button><button id="back">Back</button>',
    );
  const g = game!;
  if (id === "forge")
    return openForge(
      g,
      g.forge.ranks[selection - 10] === 3
        ? Math.max(10, 10 + g.forge.ranks.findIndex((l) => l < 3))
        : selection,
    );
  if (id.startsWith("power")) return openForge(g, Number(id.slice(5)));
  if (id === "temper") {
    if (g.temper(selection)) {
      save();
      openForge(g, selection, true);
    }
    return;
  }
  if (id === "pause") return pause();
  if (id === "resume" || id === "forgeClose" || id === "forgeReturn")
    paused = false;
  if (id === "endless") g.next();
  if (id.startsWith("pick")) g.pick(+id.at(-1)!);
  if (id === "start") {
    g.start();
    if (tutorial) tutorial = 4;
  }
  if (id === "build" && ghost) {
    g.build(kind, ghost);
    if (tutorial) tutorial = 3;
  }
  if (focus && (id === "up" || id === "sell")) {
    g.change(focus, id === "sell");
    if (id === "up") return screen();
  }
  if (debug) {
    if (id === "warp") {
      const a = new Game(+(el("seed") as HTMLInputElement).value);
      a.n = Math.max(1, Math.floor(+(el("wn") as HTMLInputElement).value));
      return begin(a);
    }
    if (id === "rich") g.cash = 999999;
    if (id === "god") g.god = !g.god;
    if (id === "spawn") for (let i = 0; i < 100; i++) g.spawn(i % 5);
  }
  clear();
  if (id.startsWith("tower")) kind = Number(id.slice(5));
  screen();
};
window.onpointerdown = (e) => {
  const canvas = e.target;
  if (
    !(canvas instanceof HTMLCanvasElement) ||
    canvas.closest("main") ||
    !game ||
    paused ||
    (game.phase !== "prep" && game.phase !== "fight")
  )
    return;
  const tap = () => tapField(canvas, e.clientX, e.clientY);
  if (settings.floatingStick && e.pointerType === "touch") {
    joy.start(e, el("stick"), tap);
  } else tap();
};

function tapField(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  if (!game || paused || game.phase !== "prep") return;
  const bounds = canvas.getBoundingClientRect();
  const sx = ((clientX - bounds.left) * canvas.width) / bounds.width,
    sy = ((clientY - bounds.top) * canvas.height) / bounds.height;
  const { x, y, size } = camera.map;
  if (sx >= x && sx <= x + size && sy >= y && sy <= y + size) return;
  if (kind >= 0) {
    const p = camera.unproject(sx, sy);
    // Discard sky and distant scenery, where no build site can exist.
    ghost = p && Math.max(Math.abs(p.x), Math.abs(p.y)) <= 750 ? p : undefined;
  } else focus = camera.towerAt(game.towers, sx, sy);
  info();
}
window.onkeydown = (e) => {
  if (e.target instanceof HTMLInputElement) return;
  keys.add(e.code);
  if (e.code === "Escape" && !e.repeat && game) {
    if (paused) {
      paused = false;
      screen();
    } else if (kind >= 0 || focus) {
      clear();
      screen();
    } else if (["prep", "fight"].includes(game.phase)) pause();
  }
};
window.onkeyup = (e) => keys.delete(e.code);
function suspendInput() {
  joy.reset();
  keys.clear();
  if (game?.phase === "fight" && !paused) pause();
}
window.addEventListener("blur", suspendInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspendInput();
});
window.onpagehide = () => {
  joy.reset();
  if (session) menu();
  else save();
};
class Arena extends Phaser.Scene {
  acc = 0;
  elapsed = 0;
  update(_: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.12);
    this.elapsed = paused ? 0 : dt;
    fps = 0.95 * fps + 0.05 / (dt || 0.016);
    const g = game;
    if (g && !paused && (g.phase === "fight" || g.phase === "prep")) {
      const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
      if (session) {
        session.steer(
          joy.x + down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
          joy.y + down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
        );
        hud();
        return;
      }
      this.acc += dt;
      while (this.acc >= 1 / 30) {
        const before: Game["phase"] = g.phase,
          cash = g.cash;
        snapshot(g);
        g.tick(
          1 / 30,
          joy.x + down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
          joy.y + down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
        );
        this.acc -= 1 / 30;
        if (before !== g.phase) {
          screen();
          break;
        }
        if (cash !== g.cash && before === "prep") info();
        hud();
      }
      if ((saveTime += dt) > 5) {
        saveTime = 0;
        save();
      }
    }
  }
  create() {
    const world = el("world");
    const resize = () => {
      const w = world.clientWidth,
        h = world.clientHeight;
      if (!w || !h) return;
      this.scale.resize(w, h);
      joy.reset();
    };
    new ResizeObserver(resize).observe(world);
    resize();
    this.game.events.on(Phaser.Core.Events.POST_RENDER, () =>
      render(
        this.game.canvas.getContext("2d")!,
        game,
        this.elapsed,
        focus,
        ghost,
        kind,
        fps < 42,
        game instanceof RaidView
          ? Math.min(1, ((performance.now() - game.updated) * rate) / 1000)
          : Math.min(1, this.acc * 30),
      ),
    );
  }
}
if (new URLSearchParams(location.search).has("arsenal"))
  begin(new TowerRange());
else menu();
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "world",
  scale: {
    mode: Phaser.Scale.NONE,
    expandParent: false,
    width: innerWidth,
    height: innerHeight,
  },
  scene: Arena,
  pixelArt: true,
  banner: false,
  backgroundColor: "#101224",
  audio: { noAudio: true },
});
