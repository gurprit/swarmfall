# Swarmfall

**Build. Upgrade. Annihilate.** Defend the keep through 20 waves, then risk an endless run. This is a browser prototype with one arena and one defender.

## Run locally

Use Node 22 or 24 with npm. No API keys, backend or runtime CDN are needed.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a phone on a trusted LAN, run `npm run dev -- --host 0.0.0.0` and open the network address. For distribution run `npm run build`. Serve the self-contained `dist/index.html` with any static host or try opening it directly in a browser that permits local HTML and storage. Capacitor can use dist as its web directory. Native packaging is future work.

| Command | Purpose |
|---|---|
| npm test | Vitest simulation checks including full campaigns |
| npm run build | Strict type checking and Vite production bundle |
| npm run e2e | Playwright against the built HTML on loopback port 4201. Build first. Install Chromium via npx playwright install chromium if /usr/bin/chromium is absent |
| npm run bench | Seeded simulation benchmark |

## Field guide

Choose **How to Play → Play tutorial** for a guided run. Play starts a new save immediately. Continue resumes the last autosave. Escape or the pause button opens the run menu. Move with WASD, arrow keys or the virtual stick. The defender aims automatically. The minimap marks the keep in white, threats in red and the defender in mint.

Preparation has no timer. Select a tower, tap a location and confirm Build. Tap an existing installation to improve or sell it. All towers are passable so enemies always have a route. Use range overlap to cover the keep. Start Wave discards remaining ground loot.

All drops accelerate toward you within 145 units, plus 40 per Magnet stack. Hunt mint XP gems, gold scrap, health crosses, temporary power and haste, and rare nova drops. Scrap buys towers. XP levels grant a choice among three cards, as does clearing a wave. Rare and legendary cards grant two and three stacks respectively. Protect both health bars. On boss waves, leave the shrinking warning ring before impact and intercept summoned runners.

### Sandbox

Append `?debug` to the page URL and expand the FPS readout. Reset selects a wave and numeric seed. +∞ grants 999,999 scrap, Spawn adds 100 enemies, God toggles invulnerability. Use Start Wave to run the simulation. Sandbox runs bypass normal save and best-wave writes. Preferences are shared.

## Architecture and design decisions

- `src/game.ts` runs at 30 fixed ticks per second. Inputs are movement vectors and discrete commands. An unsigned 32-bit linear congruential generator controls spawns, drops, combat rolls and card draws. JSON snapshots include RNG state, projectile target IDs, cooldowns and cards. The grid, ID lookup and enemy pool are transient. Restore rebuilds the lookup and grid. Replays require identical input ticks.
- `src/data.ts` holds weapon and enemy templates, card names and wave curves. Game.fire selects targets through a 100-unit spatial grid. Game.impact resolves damage, chill, freeze, stun and gravity marks. Splash uses nearby cells and avoids recursive reactions. Additional effects can hook into impact and blast. Enemies pass through each other. Cells are refreshed each tick.
- `src/main.ts` handles Phaser lifecycle, DOM menus, touch input, autosave every five seconds and on transitions, and local preferences. `src/render.ts` paints the camera, HUD map and bounded effects on Phaser's canvas. Below 42 estimated FPS it skips decorative particles and enemy bobbing. `src/art.ts` generates original pixel artwork. Web Audio synthesizes short effects. No music is bundled.
- Phaser uses the MIT license. Fontsource packages provide Press Start 2P and Chakra Petch under the SIL Open Font License. Vite embeds notices in the output HTML.

## Balance reference

Values below are starting parameters. Range and movement use world units. Fire interval is seconds per volley. All weapons start with the nearest living target.

| Weapon | Scrap | Damage | Interval | Range | Development |
|---|---:|---:|---:|---:|---|
| Arrow |45|14|0.46|255|Pierce, 18% double damage, extra targets|
| Bomb |65|47|2.00|245|91 radius, two secondary blasts from tier 2|
| Tesla |80|21|1.10|215|Three initial targets, chains within 142, 24% stun|
| Rocket |95|60|1.85|345|Homing, 66 radius, one missile per tier|
| Frost |55|10|1.30|200|Two seconds of chill, 22% freeze chance per tier|
| Gravity |75|15|1.80|225|Pull 32 per tier toward impact|
| Defender |–|19|0.35|238|Card-based growth|

Start with 135 scrap. Each standing tower adds 5 to new build prices. Upgrades cost ceil(base × 0.85 × current tier). Each tier adds 65% base damage. Tier 3 multiplies rate by 1.45. Selling returns 70% rounded down. Minimum spacing is 58 between towers and 70 from center.

**Shatter** consumes freeze for a 70% secondary blast. **Overload** adds a full-strength radius 95 shock on Tesla hits against frozen enemies. **Cluster Destruction** uses actual displacement to increase blast coverage. The label triggers on explosive hits within two seconds of a pull.

| Enemy | Base HP | Speed | Contact DPS | Behavior |
|---|---:|---:|---:|---|
| Swarm |18|51|3|Numerous|
| Runner |24|86|4|Pursues within 155|
| Brute |90|33|10|Slow frontline|
| Armoured |56|44|6|45% bolt and arrow resistance|
| Support |44|40|4|Heals 15% within 115|
| Colossus |1450|27|28|Summons three runners, charges and marks the defender for 32 damage after 1.6 s|

Waves 1–5 open with nine nearby attackers. Wave n fields round(30 + 6n + 1.45n² + max(0, 32 − 3n)) enemies over roughly 36 + min(24, 1.5n) seconds, plus cleanup. HP multiplier is 1 + 0.09(n−1) + 0.015(n−1)². Contact damage rises 4.5% of base per wave. Elites from wave 4 have double health and damage. Every tenth wave includes a boss. Normal drop probability tapers toward 155 drops per wave. Clearing grants 40 + 2n scrap. Advancing repairs 45 keep HP and heals 22 player HP. XP needed is 6 + 4 × level.

## Verification and limitations

20 Vitest checks passed. Two seeded, unassisted simulations cleared wave 20 with different openings (Arrow/Frost and Bomb/Tesla), a circular patrol and first-card picks. Combat took about 20 minutes of simulated time, excluding menus. These are scripted runs. Human pacing and difficulty still need playtesting. The production build passed. Four Chromium Playwright checks passed covering mouse and emulated portrait touch placement, wave start, pause, save, continue, restart and rotation during placement, combat and the Wave 10 reward screen.

### Performance

Linux cloud VM, AMD EPYC 9V74, 5 visible logical CPUs, Node 24.22.3. Observed milliseconds per simulation tick, seed 777, wave 15, 12 towers, invulnerable defender, level prompts suppressed. Replenish before each tick, discard 60 warmup ticks, measure 300. Timings exclude replenishment, draw calls, browser UI and storage.

| Simultaneous enemies | Median ms | p95 ms |
|---:|---:|---:|
|100|0.063|0.793|
|500|0.119|1.175|
|1,000|0.203|1.262|
|2,000|0.373|1.499|
|5,000|1.430|5.092|

These results establish no physical Android FPS claim. Closely packed enemies may overlap. Dense support and area queries can spike. Upgrades are linear with named tier effects. Tower inspection shows base intervals before bonuses. Save data is local to the browser origin with one slot and no schema migration. Managed browsers may block file URLs. Very small landscape layouts have limited placement space.

## Roadmap

1. Profile rendered frame times and input on mid-range Android devices. Validate safe areas, suspend/resume and portrait layouts in Capacitor.
2. Playtest late waves, balance card stacking and expand boss patterns. Add branching evolutions and a combat event registry for new elements.
3. Add versioned save migrations, accessibility controls, replay fixtures and extended endless-mode soak tests.

## Visual update 0.2

The renderer interpolates previous and current simulation positions at display refresh, while gameplay stays at 30 ticks per second. Eight cached frames per character animate movement, idle poses, banners and weapon cores. Tower tiers have distinct trim and active lights. Per-shot recoil, pickup trails, hit flashes and particles are presentation-only. Low frame rates reduce decorative effects. The mobile layout and camera continue to use the measured viewport. The new sprites have no effect on placement distances or hit detection.

## Wizard update

The defender automatically swaps the first spell bolt for an immediate sword strike when the nearest target is within 70 world units. Bonus bolts, damage scaling and cooldowns still apply. The animated portrait responds to targeting, four or more nearby enemies, sword strikes, incoming damage, critical health (30 HP or less) and double damage. The hat, cloak, sword and portrait are original pixel artwork.
