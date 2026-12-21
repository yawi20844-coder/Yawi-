# NEIGHBORHOOD WARS AR: INFINITY — Development Log

Living document per master spec §18. Update on every phase. Honesty rules:
never claim a feature done until implemented and tested; simulated opponents
are labelled bots; blocked items stay blocked until actually built.

Feature status classes used throughout this repo:

1. Implemented + tested (automated tests pass here)
2. Implemented, not fully tested (built + bundle-verified; on-device playtest pending)
3. In development
4. Planned
5. Blocked (environment/external dependency — see reason)

---

## 2026-12-21 — INFINITY expansion on the Expo build (Stage 1/5/6/7 groundwork)

Scope decision recorded in chat: keep the working Expo/React Native game
(package id `com.yawi.lightstrikear` preserved), rebrand to
**Neighborhood Wars AR: Infinity**, and implement everything achievable in
this stack. Unity + ARCore and a real online backend cannot be built or
tested in this environment (no Unity/Android SDK/ARCore device/hosting) and
are reported as **Blocked**, never faked with placeholders.

### Implemented this phase

- **Data layer rewrite** (`src/data/game.js`): 18 functional weapons in 10
  categories toward the 155-weapon long-term target (per-category targets in
  `WEAPON_CATEGORY_TARGETS`); new firing behaviours in data — burst,
  charge-and-release, pierce, energy cells with regen, multi-mode toggle,
  blast stun, slow projectiles, pellets. 16 Weapon Lab components across 10
  slots with category fits, `excludeEnergy`, slot occupancy and mutual
  conflicts (`canEquipComponent`); `weaponStats()` enforces compatibility
  again at apply-time (defense in depth) and Fair Rules disables
  attachments + components. Weapon mastery tiers (+2% dmg/tier).
  12-node Research tree (3 branches) via `researchBonuses()`. 4 support
  drones. 10 bosses. 12 sequential campaign missions + `evaluateCampaign()`.
  Supply-drop pools now also pay Components. Arena themes.
- **Profile v2** (`src/lib/profile.js`): same AsyncStorage key (v1 saves
  migrate via `migrateProfile()`), new fields RP/Components/components
  inventory/blueprints/research/drones/themes/campaign/boss trophies/
  weaponKills/zombieKills. Migration is idempotent and filters stale ids.
- **Engine** (`src/screens/Game.js`): shield absorption + out-of-combat
  recharge, HP regen (Research/Mender), crit rolls, zombie headshots,
  burst scheduling, charge/release, pierce line hits, energy pools,
  fire-mode cycling, blast stun, support-drone behaviours (mark +12% dmg/
  +10% hitbox, Wasp zap, Mender regen, Aegis shield), enemy support-drone
  repairs, guardian shield cycle, Sentinel rapid-combo + Oracle double-blink,
  fair Game Director (spawn composition only — never touches hit chance),
  zombie melee + drift toward player/Core, Core Defense with a 300 HP core
  target, mode-aware wave spawning for solo/campaign/co-op/zombie/core/
  boss-rush/time-attack/training, training mode pays nothing, results now
  carry zombieKills/RP/Components/per-weapon kills/boss ids/core status.
  Ally bots never damage the player in Teams/co-op (friendly fire off).
- **HQ** (`src/screens/HQ.js` + Home/App routing): Command Center hub and
  rooms — Weapon Lab (craft/equip 10 slots, save/apply/delete blueprints),
  Research Lab, Hangar (support drones), Trophy Room (10 bosses), Personal
  Room (accent colour, arena themes), Campaign (sequential operations).
  Armory = existing Gunsmith (now shows mastery + arsenal progress vs 155);
  Training Room = training match. No AI Laboratory room, per spec.
- **App wiring**: match-end applies RP/Components/mastery/trophies once,
  sequential campaign completion pays its reward exactly once, supply drops
  honour the daily cap. Results screen shows RP/Components/campaign/core.
  Rebrand in `app.json`/Home (slug + package id unchanged for install/EAS
  continuity), version 1.1.0.

### Tests run (2026-12-21, sandbox)

- Node unit tests over `game.js` (~44 assertions): weapon catalogue sanity,
  category targets sum to 155, stat application (attachments/components/
  fair-rules/energy), component compatibility + conflicts, research stacking,
  mastery, boss rotation, campaign evaluation (incl. core-lost failure),
  drop-roll sanity, drone catalogue. **All pass.**
- Node unit tests over `profile.js` migration (stubbed AsyncStorage):
  v1 progress preserved, stale ids filtered, defaults merged, idempotent,
  achievement predicates never throw. **All pass.**
- `npx expo export --platform android`: **passes** — 591 modules, 1.85 MB
  Hermes bundle. (Baseline LightStrike export was 590 modules / 1.76 MB.)

Not yet done: on-device playtest (camera/gyro feel, balance, heat economy)
— impossible in this sandbox; that is why gameplay features below are
class 2, not class 1.

### Known issues / honest limits

- Unity + C#/ARCore room-scale AR and APK-native build: **blocked here**.
  The Expo build uses the camera as an AR-style background with gyro/touch
  aiming and a clearly labelled simulated-arena fallback.
- Real online private multiplayer + server-authoritative validation:
  **blocked** (no backend hosting in this environment; per spec §1 any
  hosting cost must be disclosed, not assumed). All current opponents are
  local bots and are labelled as such in-game.
- THE TWINS boss is one rapid-fire body ("focus" flavour), not two bodies
  sharing a pool yet — two-body version is planned.
- `graphicsPreset`/`showFpsCounter` were dead settings in the previous
  build — **fixed in the performance pass above** (wired + Settings UI).
- Boss HP scaling is a first-pass formula; needs device balance passes.
- iOS build not exported in this phase (Android-first per spec).

## 2026-12-21 (later) — Lag/performance pass ("fix lag, no fake fixes")

User report: lag. Audit found the real hot spots; all fixes below are
functional, and two previously-dead settings (`graphicsPreset`,
`showFpsCounter`) are now wired to real behaviour instead of being
decorative (they were class 4/planned; reclassified in ROADMAP).

- **Paused game no longer renders**: the 25 fps loop used to `setTick`
  (full-tree re-render) even behind the pause overlay. Loop now skips sim
  *and* render while paused; pause/resume force their own render.
- **Graphics presets are real** (Settings → Graphics & Performance):
  High = 40 ms tick/full fx, Medium = 50 ms/reduced fx caps, Low = 65 ms/
  minimal fx/no shake. Simulation uses **real clamped dt**, so lower
  cadence never becomes slow motion.
- **Adaptive quality**: sustained tick overrun (>20 ms EMA) or sustained
  late frames steps effects down one level mid-match (killfeed announces
  it). Gameplay, spawns and hit chances are never altered.
- **Haptics throttled** to one burst per 85 ms (was unthrottled for
  hit/heavy/kill — pellet storms machine-gunned the motor).
- **Memoized hot HUD pieces**: weapon-slot buttons, tactical buttons,
  floating damage text, tracer lines and the gun view now skip re-renders
  when their displayed values are unchanged.
- Heat/movement loops iterate the live entity array (no per-tick copy).
- **FPS counter wired**: Settings toggle shows live FPS + active FX level
  in-match, so preset effects are measurable on your own device.

Verification: `npx expo export --platform android` passes (1.86 MB);
Node data/profile unit suites still pass. On-device before/after FPS
(High vs Low) is the remaining manual check — enable "Show FPS counter".

## Earlier history (pre-INFINITY)

- Baseline LightStrike AR Expo game (Solo waves/bosses, FFA + Teams vs bots,
  Gunsmith, tacticals, credits/ranks/daily missions/supply drops, Armory
  Rules, pause/restart) committed in `3122403` and PR #1.
- Before that the repo held a YawiTV anime-site clone (`f205597`, replaced by
  project-owner decision; recoverable from git history).
