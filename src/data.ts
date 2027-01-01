import { newFoes } from "./menagerie";
export const meleeReach = 70;
export const weapons = [
  {
    name: "Arrow",
    cost: 45,
    d: 14,
    time: 0.46,
    r: 255,
    color: "#efca70",
    path: "Piercing arrows|Twin bows|Rapid triple shot|Four long piercers|Five explosive arrows",
  },
  {
    name: "Bomb",
    cost: 65,
    d: 47,
    time: 2,
    r: 245,
    color: "#ff904f",
    path: "Explosive shells|Twin bomblets|Rapid clusters|Four bomblets|Eight-way firestorm",
  },
  {
    name: "Tesla",
    cost: 80,
    d: 21,
    time: 1.1,
    r: 215,
    color: "#93afff",
    path: "Chain stun|Fourth link|Rapid five-link arc|Longer jumps|Shockwave per link",
  },
  {
    name: "Rocket",
    cost: 95,
    d: 60,
    time: 1.85,
    r: 345,
    color: "#ff627b",
    path: "Homing blast|Twin rockets|Rapid salvo|Four heavy rockets|Five crater blasts",
  },
  {
    name: "Frost",
    cost: 55,
    d: 10,
    time: 1.3,
    r: 200,
    color: "#63ecff",
    path: "Chilling mist|Deep freeze|Rapid blizzard|Wider whiteout|Shatter frozen foes",
  },
  {
    name: "Gravity",
    cost: 75,
    d: 15,
    time: 1.8,
    r: 225,
    color: "#d58aff",
    path: "Pull enemies in|Stronger vortex|Rapid singularity|Crushing core|Implosion pulse",
  },
  {
    name: "Defender",
    cost: 0,
    d: 19,
    time: 0.35,
    r: 238,
    color: "#fff6cb",
    path: "",
  },
  {
    name: "Granny",
    cost: 70,
    d: 22,
    time: 3.6,
    r: 310,
    color: "#ff8aae",
    path: "Rolling-pin fighter|Twin fighters|Stunning swings|Three grannies|Four bomb grannies",
  },
  {
    name: "Gloop",
    cost: 65,
    d: 12,
    time: 2.6,
    r: 325,
    color: "#a5ff4a",
    path: "Three slime ghosts|Five ghosts|Seven ghosts|Acid pools|Pools erupt",
  },
  {
    name: "Sunfall",
    cost: 90,
    d: 74,
    time: 3.5,
    r: 365,
    color: "#ffb13a",
    path: "Call a sunbeam|Wider impact|Twin strikes|Stunning flares|Triple supernova",
  },
  {
    name: "Sheep Bomb",
    cost: 0,
    d: 82,
    time: 6.5,
    r: 410,
    color: "#ff9a51",
    path: "A woolly missile leaps into the pack. Each rank adds a sheep.",
  },
  {
    name: "Granny Bomb",
    cost: 0,
    d: 78,
    time: 9,
    r: 410,
    color: "#ff80a5",
    path: "A sprinter leaves exploding handbags in her wake. Each rank adds a bag.",
  },
  {
    name: "Holy Hand Grenade",
    cost: 0,
    d: 145,
    time: 12,
    r: 440,
    color: "#ffdf72",
    path: "Lob a sunburst into a crowd. Higher ranks widen the blast and heal you.",
  },
  {
    name: "BFG",
    cost: 0,
    d: 110,
    time: 14,
    r: 450,
    color: "#91ff65",
    path: "Big Fern Gun. A plasma seed lashes foes with vines before bursting. Grow more tendrils.",
  },
  {
    name: "Moon Motes",
    cost: 0,
    d: 17,
    time: 0.25,
    r: 88,
    color: "#7df5ff",
    path: "Stars of charged dust hit foes as they orbit. Add one star per rank.",
  },
  {
    name: "Aegis",
    cost: 0,
    d: 8,
    time: 0.65,
    r: 61,
    color: "#bb9afc",
    path: "Enchanted shields orbit in reverse and knock threats away. Add a shield per rank.",
  },
  {
    name: "Ember Wyrm",
    cost: 0,
    d: 22,
    time: 1.4,
    r: 230,
    color: "#ff6f48",
    path: "Tiny dragons circle you and spit fire. Hatch one dragon per rank.",
  },
  {
    name: "Ripper",
    cost: 75,
    d: 24,
    time: 2.25,
    r: 290,
    color: "#ff865c",
    path: "Returning saw|Wider blade|Twin saws|Three saws|Five-way shredder",
  },
  {
    name: "Prism",
    cost: 100,
    d: 38,
    time: 2.1,
    r: 335,
    color: "#ff82df",
    path: "Piercing laser|Wider beam|Twin rays|Three rays|Five-ray spectrum",
  },
];
export const towerIds = [0, 1, 2, 3, 4, 5, 7, 8, 9, 17, 18];
export const maxTier = 5;
export function towerDamage(k: number, l: number, stats: number[]) {
  return weapons[k].d * (1 + 0.65 * (l - 1)) * (1 + 0.18 * stats[5]);
}
export function towerDelay(k: number, l: number, stats: number[]) {
  return weapons[k].time / ((1 + 0.15 * stats[6]) * (l >= 3 ? 1.45 : 1));
}
export function bossName(n: number) {
  if (n === 5) return "Gilded Maw";
  if (n === 15) return "War Maestro";
  if (n % 10 === 0) return n >= 20 ? "Rift King" : "Colossus";
  return "";
}
export const chapters = ["Ember Vale", "Moonfen", "Frostveil", "The Rift"];
export const chapter = (n: number) => Math.min(3, Math.floor((n - 1) / 5));
export const foes = [
  { name: "Swarm", hp: 18, v: 51, p: 3 },
  { name: "Runner", hp: 24, v: 86, p: 4 },
  { name: "Brute", hp: 90, v: 33, p: 10 },
  { name: "Armoured", hp: 56, v: 44, p: 6 },
  { name: "Support", hp: 44, v: 40, p: 4 },
  { name: "Colossus", hp: 1450, v: 27, p: 28 },
  ...newFoes,
];
export const upgrades = [
  "Damage +25%",
  "Fire rate +18%",
  "Extra bolt",
  "Speed +15%",
  "Magnet +40",
  "Tower damage +18%",
  "Tower rate +15%",
  "Blast radius +18%",
  "Chain +1",
  "Freeze +0.4s",
  "Scrap +25%",
];
export function wave(n: number) {
  return {
    count: Math.round(30 + 6 * n + 1.45 * n * n + Math.max(0, 32 - 3 * n)),
    pack: Math.min(12, Math.max(3, Math.ceil(n / 2))),
    opening: n <= 5 ? 9 : 0,
    duration: 36 + Math.min(24, n * 1.5),
    health: 1 + 0.09 * (n - 1) + 0.015 * (n - 1) ** 2,
    boss: n % 10 === 0,
    types: Math.min(5, 1 + Math.floor(n / 2)),
  };
}
