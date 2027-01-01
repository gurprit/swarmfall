# Swarmfall

**Arcane Forge · 0.8** has an offline solo campaign and a public co-op battle for up to eight wizards. Defend one keep for 20 waves, unlock Nightmare, or push the same build into Endless. The four chapters change the atmosphere and enemies of the same arena. Neither mode needs an account.

[Play in your browser](https://gurprit.github.io/swarmfall/) · [Download the standalone game](https://raw.githubusercontent.com/gurprit/swarmfall/gh-pages/Swarmfall-Arcane-Forge.zip)

On Android, open the play link in Chrome. For offline use, extract the ZIP before opening the HTML file. A browser that blocks storage can keep progress only while the page stays open. The hosted game, local copies and different browsers may each have separate saves.

## Tower Range

[Try the four new towers at level five](https://gurprit.github.io/swarmfall/?arsenal=08) or select **How to Play → Tower Range**. Tap **Start Wave 14** to face three ranks of enemies immediately. You have 5,000 spare scrap for experimenting. Restart restores the practice setup. Choose **Leave range** from the pause menu to return to the title. Practice never writes the campaign, best wave or Nightmare unlock.

All eleven towers have five levels. Select a tower to see its animated model, current damage and fire interval, and what the next upgrade does. Tap Upgrade repeatedly to keep spending scrap. Done closes the panel. Existing Hive and Bell builds become Gloop and Sunfall at the same level, position and resale value.

## Multiplayer

Refresh the game on every device when changing versions. Version 0.8 uses a separate co-op room because the network frames now include tower cooldowns, helper ranks and new weapon effects. Open the play link on each device and tap **Multiplayer**. Everyone joins the same public battlefield automatically. Whoever arrives first starts fighting immediately. Check the online count and the colored player numbers to find teammates. Your wizard has a **YOU** marker and a white dot on the minimap.

- Drag anywhere on the field or use WASD or arrow keys. Each wizard attacks automatically and gets their own orbiting Moon Motes and shield. Red circles mark incoming blasts. Move out before the ring closes.
- Defend a shared keep and a team health bar called the Ward. Anyone can collect XP and heals for the group. Spell drops give a bonus cast to the wizard who picks them up.
- Towers, spells and team upgrades advance automatically. Gloop and Sunfall start the defense. The keep adds a tower each wave through wave 10. All towers gain a level on waves 4, 8, 12 and 16. There are 20 waves with three-second breaks. Defeat or victory starts a new battle after six seconds. The battle menu lets you leave without changing your solo save.
- The first player hosts. Keep the host tab in the foreground. If the host leaves, remaining players try to find a new host and start a fresh battle. A full field asks newcomers to retry. There are no private rooms, accounts, persistent raid saves or host verification.

**Network and privacy.** This is a public peer-hosted game. PeerJS uses a WebSocket for matchmaking. Browser connections use WebRTC data channels and may use STUN or TURN. Direct connections can expose network addresses to the other endpoint. Only movement and gameplay data are needed. No camera or microphone permissions are required. Mobile sleep, restrictive networks or a signaling outage can interrupt a run. The host controls the simulation, so use this for casual play.

## Run locally

Use Node 22 or 24 with npm. The solo game runs entirely in the browser. Multiplayer uses PeerJS Cloud by default.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a phone on a trusted LAN, run `npm run dev -- --host 0.0.0.0` and open the network address. For distribution run `npm run build`. Serve the self-contained `dist/index.html` with any static host or try opening it directly in a browser that permits local HTML and storage. Capacitor can use dist as its web directory. Native packaging is future work.

| Command | Purpose |
|---|---|
| npm test | Vitest camera and simulation checks including full campaigns |
| npm run build | Strict type checking and Vite production bundle |
| npm run build:lab | Bundle the optional pixel effect viewer into `dist/lab/index.html`. Run after the game build |
| npm run e2e | Playwright against the built HTML on loopback port 4201. Build first. Install Chromium via npx playwright install chromium if /usr/bin/chromium is absent |
| npm run bench | Seeded simulation benchmark |

### Local multiplayer testing

Run `npx peerjs --host 127.0.0.1 --port 4202` in another terminal. Open the Vite game on `127.0.0.1` with `?localRaid` in two browser windows. This loopback-only switch keeps tests off the public field. Playwright starts the local signaling server automatically. On managed machines blocking direct WebRTC, `RAID_TEST_TURN=1 npm run e2e` expects a test-only TURN server on loopback TCP port 4203 with the local credentials in `tests/raid.e2e.ts`. Never expose that test relay to a network.

## Solo field guide

Choose **How to Play → Play tutorial** for a guided run. Play starts a new save immediately. Continue resumes the last autosave. Escape or the pause button opens the run menu. Move with WASD, arrow keys or the virtual stick. The defender aims automatically. The minimap marks the keep in white, threats in red and the defender in mint. The shaded wedge shows the ground in view. Watch for enemies outside it, particularly to the south.

The touch joystick defaults to **Floating**. Touch anywhere on the battlefield to set the center, drag in any direction to steer, and lift to stop and hide the joystick. The next touch gives you a fresh center on either side. During preparation, a quick tap selects a tower or build site. Dragging leaves your selection alone.

For a stationary joystick, choose **Settings → Touch joystick → Fixed left** or **Fixed right** from the title screen or pause menu. The browser remembers your choice. On short landscape screens, the tower bar sits opposite your last fixed joystick side.

Preparation has no timer. Select a tower, tap the ground at the desired base position and confirm Build. Tap the body or base of an existing tower to improve or sell it. All towers are passable so enemies always have a route. Use range overlap to cover the keep. Start Wave discards remaining ground loot.

All drops accelerate toward you within 145 units, plus 40 per Magnet stack. Hunt mint XP gems, gold scrap, health crosses, temporary power and haste, and rare nova drops. Scrap buys towers. XP levels grant a choice among three cards, as does clearing a wave. Rare and legendary cards grant two and three stacks respectively. Protect both health bars. On boss waves, leave the shrinking warning ring before impact and intercept summoned runners.

### Fork Lightning and Moon Motes

Every wizard casts **Fork Lightning** from wave one, on a separate cooldown from the melee sword and ranged bolts. Move within 340 units of a group. The bolt shoots from your wizard toward the nearest enemy and splits in midair. It hits that enemy for 24 base damage and up to two others within 210 units of it for 14 each. Levels 5 and 10 each add one target. Chain +1 also adds a target, up to five total. The base cooldown is 2.4 seconds. A charged spell waits until an enemy comes into range. Co-op wizards start with staggered casts.

**Moon Motes** replace the orbiting swords. The bright cores deal contact damage and leave trails of cyan and violet pixels. Your saved ranks and Aegis bonus carry over. Reduced motion keeps the cores and branching bolts visible while cutting back on sparks and flicker.

### Arcane Forge

Before a wave, open **Forge** at the end of the tower bar. Sheep Bomb and two Moon Motes are active at the start. You get two embers to spend immediately. Select a power, spend an ember to learn or upgrade it, then choose **Back to field** or the **×** at the top right. With zero embers, the upgrade button becomes a second **Back to field** button. All learned powers work together until the run ends. Each has three ranks. Advancing a wave grants one ember, or 50 extra scrap once everything is maxed. A glowing spell drop queues a free cast, even for a power you have not learned. Collect it before starting the next wave. Queued casts persist across waves, up to three per spell.

| Power | What it does | Link |
|---|---|---|
| Sheep Bomb | Sends up to three bouncing sheep into the pack | Holy Hand Grenade adds a stunning halo |
| Granny Bomb | A sprinter drops ticking handbags | Granny Lodge fighters drop a bomb on departure |
| Holy Hand Grenade | Arcs into a radiant blast, healing the wizard at higher ranks | Enables Holy Flock with Sheep Bomb |
| BFG · Big Fern Gun | Charges a green seed that lashes foes and bursts | Aegis doubles its vine targets |
| Moon Motes | Two to four stars of charged dust sweep the outer ring | Aegis adds chill on contact |
| Aegis | Counter-rotating shields shove enemies back | Enhances motes and the BFG |
| Ember Wyrm | One to three orbiting dragons spit fire | Gloop ghosts burst into dragon fire |

Each chapter ends with a boss. Gilded Maw leaps and releases slimes in Ember Vale, the Colossus calls runners in Moonfen, War Maestro rallies armour in Frostveil and the Rift King opens flanking portals in The Rift. See **How to Play → Bestiary** for enemy tactics. Defeat wave 20 and choose the last reward to unlock **Nightmare** on the title screen. That mode multiplies enemy health by 1.65 and standard approach speed by 1.14. Endless starts at wave 21 and keeps your current powers and towers.

### Sandbox

Append `?debug` to the page URL and expand the FPS readout. Reset selects a wave and numeric seed. +∞ grants 999,999 scrap, Spawn adds 100 enemies, God toggles invulnerability. Use Start Wave to run the simulation. Sandbox runs bypass normal save and best-wave writes. Preferences are shared.

## Architecture and design decisions

- `src/multiplayer.ts` uses one versioned PeerJS ID to elect the host. Guests send two signed bytes of movement input. The host assigns seats, clamps movement, and drops stale movement after half a second. Only the host simulates enemies, projectiles, pickups and damage. `src/raidFrame.ts` sends self-contained numeric frames 15 times per second, skips backed-up connections, and bounds record counts before rendering. The camera follows each player's own wizard.
- `src/raid.ts` schedules waves at 75% of the solo spawn duration. A wave starts with the solo count multiplied by (2 + the number of wizards), capped at 1,200 scheduled enemies. A late join adds reinforcements for the remaining part of the wave. Rejoining the same seat cannot repeatedly inflate a wave. Summons and splits are extra.
- `src/game.ts` runs at 30 fixed ticks per second. Inputs are movement vectors and discrete commands. An unsigned 32-bit linear congruential generator controls spawns, drops, combat rolls and card draws. JSON snapshots include RNG state, projectile target IDs, cooldowns and cards. The grid, ID lookup and enemy pool are transient. Restore rebuilds the lookup and grid. Replays require identical input ticks.
- `src/data.ts` holds weapon and enemy templates, card names and wave curves. Game.fire selects targets through a 100-unit spatial grid. Game.impact resolves damage, chill, freeze, stun and gravity marks. Splash uses nearby cells and avoids recursive reactions. Additional effects can hook into impact and blast. Enemies pass through each other. Cells are refreshed each tick.
- `src/main.ts` handles Phaser lifecycle, DOM menus, touch input, autosave every five seconds and on transitions, and local preferences. `src/joystick.ts` captures a single pointer, distinguishes taps from steering and resets movement when the gesture ends. `src/render.ts` paints the camera, HUD map and bounded effects on Phaser's canvas. Below 42 estimated FPS it lowers ground resolution and skips decorative particles and some glows. `src/art.ts` generates original pixel artwork. Web Audio synthesizes short effects. No music is bundled.
- Phaser uses the MIT license. Fontsource packages provide Press Start 2P and Chakra Petch under the SIL Open Font License. Vite embeds notices in the output HTML.

- `src/forge.ts` keeps ranks, queued casts, cooldowns, helpers and orbiters in the run save. Transient helpers are capped at 128 and cleared between waves. `src/menagerie.ts` schedules substitutions and special enemy turns. Saves made before 0.5 receive starter powers and start their kill and elapsed counters on load.
- `src/towerArt.ts` draws 48-pixel tiles with eight cached frames per tower and level. `src/siegeFX.ts` projects the solar columns and spectrum beams. `src/towerRange.ts` creates the practice battle.
- `src/forgeArt.ts` generates eight-frame pixel sprites. `src/arcaneForge.ts` adapts the Dungeon Deck Arcane Forge study to typed canvas drawing with sampled charge, orbit, burst and aftermath effects. `src/workshop.ts` presents powers, links and the bestiary.

## Balance reference

Values below are starting parameters. Range and movement use world units. Fire interval is seconds per volley. All weapons start with the nearest living target.

| Weapon | Scrap | Damage | Interval | Range | Development |
|---|---:|---:|---:|---:|---|
| Arrow |45|14|0.46|255|Pierce, 18% double damage, long shots and explosive arrows|
| Bomb |65|47|2.00|245|91 radius, two, four and finally eight secondary blasts|
| Tesla |80|21|1.10|215|Three initial targets, 24% stun, longer jumps and shockwaves|
| Rocket |95|60|1.85|345|One missile per tier, blast radius rises from 66 to 112|
| Frost |55|10|1.30|200|Chill, freeze and triple damage to already frozen targets at level five|
| Gravity |75|15|1.80|225|Pull 32 per tier toward impact, crush nearby enemies, then implode|
| Granny Lodge |70|22|3.60|310|Rolling pins, area stun, up to four fighters who drop bombs|
| Gloop |65|12|2.60|325|Three to seven homing slime ghosts, slowing acid pools, eruptions|
| Sunfall |90|74|3.50|365|Marks one to three fixed impact zones, then strikes from the sky|
| Ripper |75|24|2.25|290|One to five spinning saws hit once on each pass|
| Prism |100|38|2.10|335|Piercing beams widen and spread into a five-ray fan|
| Defender |–|19|0.35|238|Card-based growth|

Start with 135 scrap. Each standing tower adds 5 to new build prices. Upgrades cost ceil(base × 0.85 × current tier). Each tier adds 65% base damage. Tiers 3–5 multiply rate by 1.45. Selling returns 70% rounded down. Minimum spacing is 58 between towers and 70 from center.

**Shatter** consumes freeze for a 70% secondary blast. **Overload** adds a full-strength radius 95 shock on Tesla hits against frozen enemies. **Cluster Destruction** uses actual displacement to increase blast coverage. The label triggers on explosive hits within two seconds of a pull.

| Enemy | Base HP | Speed | Contact DPS | Behavior |
|---|---:|---:|---:|---|
| Swarm |18|51|3|Numerous|
| Runner |24|86|4|Pursues within 155|
| Brute |90|33|10|Slow frontline|
| Armoured |56|44|6|45% bolt and arrow resistance|
| Support |44|40|4|Heals 15% within 115|
| Colossus |1450|27|28|Summons three runners, charges and marks the defender for 32 damage after 1.6 s|
| Jelly Jester |26|45|4|Splits into two half-health minions|
| Coin Maw |52|34|7|Lunges and drops extra scrap|
| Bloodwing |27|62|4|Dives at the player and heals on a bite|
| Drum Ogre |84|35|8|Pushes nearby troops forward|

Waves 1–5 open with nine nearby attackers. Wave n fields round(30 + 6n + 1.45n² + max(0, 32 − 3n)) enemies over roughly 36 + min(24, 1.5n) seconds, plus cleanup. HP multiplier is 1 + 0.09(n−1) + 0.015(n−1)². Contact damage rises 4.5% of base per wave. Elites from wave 4 have double health and damage. Every fifth wave includes a boss. Normal drop probability tapers toward 155 drops per wave. Clearing grants 40 + 2n scrap. Advancing repairs 45 keep HP and heals 22 player HP. XP needed is 6 + 4 × level.

## Verification and limitations

52 Vitest checks passed, including five-tier upgrades for all towers, returning blades, acid pools, delayed sunbeams, piercing beams, co-op tower frames, branching hits, shared lightning in co-op, old saves, orbital chill, projection, tower selection, animation timing, projectile anchors, deterministic impacts and save parity with launch callbacks. Three seeded simulations cleared wave 20 without cheats using a circular patrol and first-card picks. Two opened with Arrow/Frost or Bomb/Tesla. The third bought Forge ranks and opened with Granny Lodge, Gloop and Sunfall. Combat took about 20 minutes of simulated time, excluding menus. These are scripted runs. Human pacing and difficulty still need playtesting. The production build passed. Fifteen Chromium Playwright checks passed covering practice upgrades and campaign isolation, reduced-motion combat, mouse and emulated portrait touch placement, wave start, pause, save, continue, restart and rotation during placement, combat and the Wave 10 reward screen. A mobile test with storage disabled checks starting a wave and continuing within the same tab. Mobile Forge tests cover crafting, all three exits with zero embers, upgrade persistence, reloading, building Granny Lodge and entering combat. The joystick tests cover floating controls on both sides, tap versus drag, steering through turns, touch cancellation, focus loss and rotation. They also check upgrading from an old settings save, changing the fixed side while paused and persistence across reload. The placement test also rejects a sky tap, verifies the saved tower location, rotates to landscape and upgrades the same tower by tapping its elevated sprite.

With seed 1234 and circular patrols, the first wave produced 288 kills for two simulated wizards and 720 for eight, including splits. The eight-wizard run peaked at 138 enemies alive across the arena. These figures measure simulation load, not rendered phone performance.

The multiplayer browser test uses two Chromium contexts and local signaling. It checks shared kills, joining during a wave, leaving, rejoining, a host change and solo save preservation. A separate offline test checks the retry path and solo play. The Cloud run used a loopback TCP TURN relay. Public PeerJS matchmaking and two physical phones on different networks were not verified in this environment.

### Performance

Linux cloud VM, AMD EPYC 9V74, 5 visible logical CPUs, Node 24.22.3. Observed milliseconds per simulation tick, seed 777, wave 15, 12 original towers, starter Forge powers, invulnerable defender, level prompts suppressed. Replenish before each tick, discard 60 warmup ticks, measure 300. Timings exclude replenishment, draw calls, browser UI and storage.

| Simultaneous enemies | Median ms | p95 ms |
|---:|---:|---:|
|100|0.085|0.422|
|500|0.138|0.647|
|1,000|0.253|1.786|
|2,000|0.428|1.819|
|5,000|1.588|6.668|

Physical Android frame rates remain unmeasured. Closely packed enemies may overlap. Dense support and area queries can spike. Upgrades are linear with named tier effects. Tower inspection includes tier and card bonuses. Damage is per hit and omits situational multipliers. Save data is local to the browser origin with one slot and no schema migration. Managed browsers may block file URLs. Very small landscape layouts have limited placement space.

## Roadmap

1. Profile rendered frame times and input on mid-range Android devices. Validate safe areas, suspend/resume and portrait layouts in Capacitor.
2. Playtest late waves, balance card stacking and expand boss patterns. Add branching evolutions and a combat event registry for new elements.
3. Add versioned save migrations, accessibility controls, replay fixtures and extended endless-mode soak tests.

## Visual update 0.2

The renderer interpolates previous and current simulation positions at display refresh, while gameplay stays at 30 ticks per second. Eight cached frames per character animate movement, idle poses, banners and weapon cores. Tower tiers have distinct trim and active lights. Per-shot recoil, pickup trails, hit flashes and particles are presentation-only. Low frame rates reduce decorative effects. The mobile layout and camera continue to use the measured viewport. The new sprites have no effect on placement distances or hit detection.

## Wizard update

The defender automatically swaps the first spell bolt for an immediate sword strike when the nearest target is within 70 world units. Bonus bolts, damage scaling and cooldowns still apply. The animated portrait responds to targeting, four or more nearby enemies, sword strikes, incoming damage, critical health (30 HP or less) and double damage. The hat, cloak, sword and portrait are original pixel artwork.

## Mode 7 view 0.3

The camera follows the defender with north fixed at the top. The wizard starts to the right of the keep in new games so both silhouettes are clear. Existing saves keep the original coordinates. Distances, weapons, movement controls and the save format are unchanged.

- `src/projection.ts` maps positions and optional height above the ground to screen coordinates. Its inverse maps terrain taps back to world coordinates. Range rings and blast warnings sample their outlines on the same plane. Tower selection checks the projected sprite and resolves overlaps from front to back.
- `src/ground.ts` bakes the plaza, roads, grass and inlaid compass into a 1,536 × 1,536 texture. `src/plane.ts` samples it one horizontal scanline at a time with nearest-neighbour scaling and reuses the result while the camera is still.
- `src/horizon.ts` scrolls the sky, clouds, mountains, distant spires, forest and lake at different speeds. `src/scenery.ts` places trees, banners, fire bowls, stones and grass around the arena.
- `src/render.ts` sorts upright 2D sprites by their ground positions. Large objects fade when they would obscure the wizard. All artwork is generated locally. The camera uses the current canvas dimensions in both orientations.

## Combat animation 0.4

The wizard now winds up during the existing cooldown. His blade extends or staff releases on the actual attack tick, then the hat, cape and beard follow through. Faster attacks shorten recovery. Walking cycles follow distance travelled. Movement speed, damage, attack range and save format are unchanged.

- `src/art.ts` shares the grip and staff positions between poses and effects. `src/motion.ts` blends each projectile's painted origin towards the target's body as the simulated shot travels. Shots already in flight on load use a neutral height until impact.
- `src/combatArt.ts` draws sword crescents, charging orbits, bolt trails and branching electrical links. `src/crystal.ts` caches 16 frames of a rotating, layered gem for the keep and XP drops.
- `src/impacts.ts` draws each burst from its age and target ID. Visual sampling never consumes gameplay random numbers. The renderer keeps up to 48 recent contacts, with detailed effects on up to 16 visible hits at once or four at low frame rates. Switching off Full particles gives short contact glints. The system reduced-motion preference also suppresses camera shake, enemy recoil, crystal rotation and large blade sweeps.
- The optional **Impact Lab** includes the seven original weapon impacts, three combinations and twelve Forge and tower effect previews. Some powers share an elemental effect family. Visit `/tools/` in the development server or open the separate lab build. Choose a seed and compare the effects at the same point on the timeline. Drag to pause, use the arrow keys for 1 ms steps or play at 0.1× to 1× speed. The lab has no access to run state and writes no saves.
