# NEIGHBORHOOD WARS AR: INFINITY — Roadmap & Feature Status

Status classes: **1** implemented+tested · **2** implemented, not fully
tested (on-device playtest pending) · **3** in development · **4** planned ·
**5** blocked (see reason). See `docs/DEVELOPMENT_LOG.md` for phase reports.

## Staged roadmap (spec §16) vs reality

| Stage | Scope | Status |
|---|---|---|
| 1 Foundation | Project structure, data-driven content, profile/economy core | **2** — Expo build; data layer + profile v2 done and unit-tested |
| 2 AR | Unity + ARCore room-scale AR, arena placement, safety boundaries | **5 blocked** in this env (no Unity/Android SDK/ARCore device). Interim: camera-background AR-style view + gyro/touch aim + labelled simulated fallback, safety checklist gate (**2**) |
| 3 Multiplayer | Private friend rooms, server-authoritative validation | **5 blocked** (no backend). Interim: local bots, honestly labelled (**2**). No public discovery/matchmaking/location features will be added (spec restriction) |
| 4 Arsenal | 155 weapons, Weapon Lab | **2** for the 18-weapon launch set + full Lab; **4** for weapons 19–155 (data-driven: new gun = new row + behaviour flags) |
| 5 AI & bosses | Conventional AI + Game Director, 10-boss framework | **2** (director adjusts spawns only; all 10 bosses have distinct behaviour flags) |
| 6 HQ & progression | 8 rooms, research/mastery/economy | **2** (all rooms exist; no AI Laboratory room, per spec) |
| 7 Modes | 22 modes long-term | **2** for 9 playable modes below; **4** for the remaining long-term set (tournament brackets, extraction, etc. need the Stage 3 backend first) |
| 8 Expansion | New weapons/modes/HQ content via data | **4** — systems are data-driven to make this cheap |
| 9 Optimization & release | Perf/battery passes, store release | **3** — bundle verified (591 modules, 1.85 MB); device perf/battery pass pending a physical device |

## Feature matrix (current build)

| Feature | Class | Notes |
|---|---|---|
| Data functions (`weaponStats`, `researchBonuses`, `canEquipComponent`, `evaluateCampaign`, `masteryFor`, `rollDrop`, boss rotation) | 1 | Node unit tests pass (2026-12-21) |
| Profile v1→v2 migration | 1 | Node tests with stubbed storage pass; on-device AsyncStorage round-trip still to spot-check |
| Core combat loop (aim/fire/heat/reload/swap/tacticals/dodge stances) | 2 | Bundle-verified; device feel/balance pending |
| Camera AR-style background + gyro aim; simulated-arena fallback (labelled) | 2 | ARCore true room-scale: class 5 here |
| Weapons (18) incl. burst/charge/pierce/energy/multi-mode/blast-stun | 2 | Data-tested; per-weapon feel pending |
| 155-weapon arsenal | 4 | Targets + progress UI in Armory; content added per release |
| Weapon Lab: 10 slots, compatibility, crafting, blueprints | 2 | Logic unit-tested (fits/conflicts/slots) |
| Research tree (12 nodes, 3 branches) | 2 | Bonus math unit-tested |
| Support drones (Scout/Wasp/Mender/Aegis) + enemy support/guardian AI | 2 | |
| Weapon mastery | 2 | Tier math unit-tested |
| Modes: Solo, Co-op, Zombie Horde, Core Defense, Boss Rush, Time Attack, Training, FFA (bots), Teams 3v3 (bots) | 2 | Bots always labelled; no fake "online" claims |
| Campaign (12 sequential ops) | 2 | Objective evaluation unit-tested; rewards applied once at match end |
| HQ: Command Center, Armory, Weapon Lab, Research Lab, Training Room, Trophy Room, Hangar, Personal Room | 2 | No AI Laboratory room (spec) |
| Bosses ×10 (shield/rapid/blink/split/stealth/loot + Sentinel/Oracle combos) | 2 | Twins two-body variant: 4 |
| Game Director (fair, spawn-only) | 2 | Never alters hit registration (spec §7) |
| Economy (credits/RP/Components; no pay-to-win, no IAP) | 2 | Drops capped 10/day; odds shown before opening |
| Supply Drops incl. Components rewards | 2 | Roll logic unit-tested |
| Daily missions, ranks, achievements, stats | 2 | |
| Private online multiplayer + server-authoritative anti-cheat | 5 | Needs backend decision + hosting-cost disclosure (spec §1) |
| Unity/APK-native release track | 5 | Needs Unity/Android SDK; EAS preview profile exists for the Expo track |
| Graphics presets + FPS counter + adaptive quality | 2 | Presets wired to tick cadence/fx caps/shake with real-dt simulation; effects auto-step down on sustained overrun; FPS/FX readout in-match. On-device before/after measurement still pending |
| Remaining ~13 long-term modes (tournaments, extraction…) | 4 | Most need Stage 3 backend |

## Next steps (priority order)

1. On-device playtest pass (Expo Go / EAS preview APK): aim feel, heat
   economy, boss HP, zombie speed, battery/thermal check. Reclassify
   class-2 items to 1 as they pass.
2. THE TWINS as two bodies sharing one pool.
3. Weapons batch 2 (data-only additions reusing existing behaviours) with
   per-category counts reported in the Armory.
4. Backend decision for private rooms (server-authoritative scores/damage);
   only then class 3 → 2 for online play. No public matchmaking/discovery
   (spec restriction is permanent).
5. ~~Graphics presets~~ — done in the 2026-12-21 perf pass; remaining
   work is on-device FPS/battery verification per preset.
6. Unity/ARCore spike only if/when a Unity-capable environment exists;
   until then it stays class 5 in every report.
