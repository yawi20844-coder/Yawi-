// NEIGHBORHOOD WARS AR: INFINITY — data-driven game content.
// Weapons, components, research, drones, bosses, campaign, missions, drops.
// Everything here is configuration consumed by the engine in screens/Game.js;
// adding a weapon/mission/boss is a data change, not an engine rewrite.
//
// Feature status (see docs/DEVELOPMENT_LOG.md for the full matrix):
// - 18 functional weapons across 10 categories (target: 155 long-term)
// - Weapon Lab components with compatibility rules + blueprints
// - Research tree, support drones, campaign missions, 10 bosses

// ---- Weapons ---------------------------------------------------------------
// dmg         damage per hit/pellet          rate     shots per second
// mag         rounds (or energy cells)       reload   seconds
// heatPerShot heat build-up (0-100)          pellets  projectiles per shot
// blast       explosion radius % (0=hitscan) auto     hold FIRE to keep firing
// pierce      shots pass through targets along the line to the aim point
// burst       rounds fired per trigger pull (0 = single/auto per settings)
// charge      seconds of hold to charge a shot (release FIRE to loose it)
// energy      no reloads: `mag` is a cell pool that regenerates (energyRegen/s,
//             energyCost per shot)
// multiMode   Experimental: in-match toggle cycles auto/burst/semi
// blastStun   ms of stun applied by blasts from this weapon
// projSpeed   projectile speed multiplier (rockets/grenades)
export const WEAPONS = [
  // Pistols
  { id: 'onyx', category: 'Pistols', name: 'Onyx Revolver', role: 'Starter sidearm', price: 0, dmg: 34, rate: 2.2, mag: 6, reload: 1.4, heatPerShot: 6, pellets: 1, blast: 0, auto: false, color: '#94a3b8', icon: '◎', desc: 'Heavy-hitting revolver. Slow, accurate, devastating.' },
  { id: 'viper', category: 'Pistols', name: 'Viper Pistol', role: 'Rapid sidearm', price: 500, dmg: 13, rate: 5.5, mag: 14, reload: 1.1, heatPerShot: 4, pellets: 1, blast: 0, auto: false, color: '#a3e635', icon: 'ϟ', desc: 'Fast trigger, low heat. Rewards aggressive tapping.' },
  { id: 'railpistol', category: 'Pistols', name: 'Rail Pistol', role: 'Charged piercer', price: 1800, dmg: 34, rate: 1.2, mag: 8, reload: 1.5, heatPerShot: 9, pellets: 1, blast: 0, auto: false, pierce: true, charge: 0.65, color: '#67e8f9', icon: '⊣', desc: 'Hold FIRE to charge a rail slug, release to pierce every target in a line.' },
  // SMGs
  { id: 'squall', category: 'SMGs', name: 'Squall SMG', role: 'Bullet hose', price: 1400, dmg: 9, rate: 11, mag: 40, reload: 1.6, heatPerShot: 7, pellets: 1, blast: 0, auto: true, color: '#a78bfa', icon: '≋', desc: 'Blistering fire rate. Melts drones — and overheats if you hold it down.' },
  { id: 'hornet', category: 'SMGs', name: 'Hornet SMG', role: 'Burst SMG', price: 1600, dmg: 10, rate: 9, mag: 30, reload: 1.5, heatPerShot: 5, pellets: 1, blast: 0, auto: false, burst: 3, color: '#fde047', icon: '¥', desc: 'Every tap looses a tight 3-round burst. Precise at mid-range.' },
  // Assault Rifles
  { id: 'arx', category: 'Assault Rifles', name: 'ARX Rifle', role: 'Balanced auto rifle', price: 600, dmg: 16, rate: 6, mag: 30, reload: 1.8, heatPerShot: 4, pellets: 1, blast: 0, auto: true, color: '#22d3ee', icon: '⬢', desc: 'The all-rounder. Solid damage, solid rate, honest recoil.' },
  { id: 'pulsar', category: 'Assault Rifles', name: 'Pulsar AR', role: 'Energy rifle', price: 2400, dmg: 13, rate: 7, mag: 100, reload: 0, heatPerShot: 0, pellets: 1, blast: 0, auto: true, energy: true, energyCost: 2, energyRegen: 32, color: '#f472b6', icon: '✳', desc: 'Energy-cell rifle: no reloads, just manage the cell pool.' },
  // Battle Rifles
  { id: 'longbow', category: 'Battle Rifles', name: 'Longbow BR', role: 'Heavy marksman rifle', price: 1500, dmg: 38, rate: 2.1, mag: 12, reload: 2.0, heatPerShot: 8, pellets: 1, blast: 0, auto: false, color: '#fdba74', icon: '⬣', desc: 'Semi-auto battle rifle. Every round lands like a truck.' },
  // Shotguns
  { id: 'scatter', category: 'Shotguns', name: 'Scatter Cannon', role: 'Room clearer', price: 2200, dmg: 11, rate: 1.4, mag: 5, reload: 2.2, heatPerShot: 9, pellets: 5, blast: 0, auto: false, color: '#fb923c', icon: '✦', desc: 'Fires 5 pellets in a cone. Point-blank deletes anything.' },
  { id: 'breacher', category: 'Shotguns', name: 'Breacher SG', role: 'Door-kicker', price: 1900, dmg: 8, rate: 1.1, mag: 6, reload: 2.4, heatPerShot: 11, pellets: 8, blast: 0, auto: false, color: '#fca5a5', icon: '✸', desc: 'Eight pellets, huge cone. Room-clearing at can-opener range.' },
  // Sniper Rifles
  { id: 'lance', category: 'Sniper Rifles', name: 'Lance Sniper', role: 'Anti-materiel rifle', price: 2800, dmg: 95, rate: 0.7, mag: 5, reload: 2.6, heatPerShot: 14, pellets: 1, blast: 0, auto: false, pierce: true, color: '#7dd3fc', icon: '⊹', desc: 'One enormous piercing round. Lines up whole drone columns.' },
  // Machine Guns
  { id: 'tempest', category: 'Machine Guns', name: 'Tempest MG', role: 'Suppression gun', price: 2600, dmg: 11, rate: 9, mag: 120, reload: 3.6, heatPerShot: 5, pellets: 1, blast: 0, auto: true, color: '#fbbf24', icon: '▦', desc: '120 rounds of suppression. Slow reload, endless dakka.' },
  // Heavy Weapons
  { id: 'rpg', category: 'Heavy Weapons', name: 'RPG-90', role: 'Rocket launcher', price: 3800, dmg: 60, rate: 0.9, mag: 4, reload: 2.6, heatPerShot: 12, pellets: 1, blast: 16, auto: false, color: '#f87171', icon: '➤', desc: 'Slow rocket, enormous blast radius. Clears clusters and bosses.' },
  { id: 'mortar', category: 'Heavy Weapons', name: 'Siege Mortar', role: 'Heavy lobber', price: 3200, dmg: 85, rate: 0.7, mag: 3, reload: 3.0, heatPerShot: 14, pellets: 1, blast: 22, auto: false, projSpeed: 0.55, color: '#c084fc', icon: '◉', desc: 'Slow, arcing, gigantic blast. Deletes anything standing still.' },
  // Energy Weapons
  { id: 'photon', category: 'Energy Weapons', name: 'Photon Blaster', role: 'Continuous beam gun', price: 2200, dmg: 10, rate: 10, mag: 100, reload: 0, heatPerShot: 0, pellets: 1, blast: 0, auto: true, energy: true, energyCost: 1, energyRegen: 20, color: '#e879f9', icon: '☀', desc: 'Pure photon stream on a regenerating cell. Never reloads.' },
  { id: 'ion', category: 'Energy Weapons', name: 'Ion Cannon', role: 'Charged lance', price: 2500, dmg: 26, rate: 1.4, mag: 100, reload: 0, heatPerShot: 0, pellets: 1, blast: 0, auto: false, energy: true, energyCost: 16, energyRegen: 30, charge: 1.0, color: '#818cf8', icon: '⌬', desc: 'Hold to charge an ion lance (up to ×3 damage), release to fire.' },
  // Experimental
  { id: 'arcweaver', category: 'Experimental', name: 'Arcweaver X9', role: 'Multi-mode prototype', price: 3000, dmg: 16, rate: 6, mag: 28, reload: 1.7, heatPerShot: 4, pellets: 1, blast: 0, auto: true, multiMode: true, color: '#34d399', icon: '⚡', desc: 'Prototype frame: toggle AUTO/BURST/SEMI mid-match with the mode button.' },
  { id: 'gravcannon', category: 'Experimental', name: 'Gravity Cannon', role: 'Singularity launcher', price: 3400, dmg: 42, rate: 1.0, mag: 6, reload: 2.4, heatPerShot: 12, pellets: 1, blast: 14, auto: false, blastStun: 1200, color: '#a5b4fc', icon: '◎', desc: 'Collapses a pocket singularity: blast damage plus a brief stun.' },
];

// Long-term arsenal targets per category (spec §5) — for Armory progress display.
export const WEAPON_CATEGORY_TARGETS = [
  ['Pistols', 15], ['SMGs', 15], ['Assault Rifles', 25], ['Battle Rifles', 10],
  ['Shotguns', 15], ['Sniper Rifles', 15], ['Machine Guns', 15], ['Heavy Weapons', 15],
  ['Energy Weapons', 20], ['Experimental', 10],
];

export const weaponById = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];

// ---- Attachments (owned once, equipped per-gun, max 2 slots per gun) -------
export const ATTACHMENTS = [
  { id: 'optic', name: 'Holo Optic', price: 700, icon: '⊕', desc: '+25% hitbox size — shots count over more of the target.', apply: (s) => { s.hitboxMult += 0.25; } },
  { id: 'stabilizer', name: 'Gyro Stabilizer', price: 900, icon: '≈', desc: '−50% crosshair sway.', apply: (s) => { s.swayMult *= 0.5; } },
  { id: 'extmag', name: 'Extended Mag', price: 650, icon: '▤', desc: '+50% magazine size (or energy pool) on this gun.', apply: (s) => { s.magMult += 0.5; } },
  { id: 'overclock', name: 'Overclock Mod', price: 1100, icon: '↯', desc: '+25% fire rate, +30% heat.', apply: (s) => { s.rateMult *= 1.25; s.heatMult *= 1.3; } },
  { id: 'heavy', name: 'Heavy Caliber', price: 1200, icon: '⬟', desc: '+25% damage, −10% fire rate.', apply: (s) => { s.dmgMult *= 1.25; s.rateMult *= 0.9; } },
  { id: 'laser', name: 'Target Laser', price: 1000, icon: '✛', desc: 'Crosshair turns green the instant it is on a valid target.', apply: (s) => { s.laser = true; } },
];

export const attachmentById = (id) => ATTACHMENTS.find((a) => a.id === id);

// ---- Weapon Lab components ---------------------------------------------------
// One component per slot per weapon build. `requires` lists weapon categories
// the component fits; `conflicts` lists component ids it cannot combine with.
// Every component has a trade-off. Bought with credits + Components (earned
// from bosses/campaign/supply drops) — crafting, not IAP.
export const COMPONENT_SLOTS = [
  'Frame', 'Energy Core', 'Barrel', 'Cooling', 'Power', 'Optics', 'Grip', 'Magazine', 'Processor', 'Cosmetic',
];

export const COMPONENTS = [
  { id: 'frame-light', slot: 'Frame', name: 'Feather Frame', icon: '◇', price: 500, components: 2, requires: null, conflicts: [], desc: '−20% sway, −10% damage. Light builds settle faster.', apply: (s) => { s.swayMult *= 0.8; s.dmgMult *= 0.9; } },
  { id: 'frame-reinforced', slot: 'Frame', name: 'Reinforced Frame', icon: '⬢', price: 800, components: 3, requires: ['Heavy Weapons', 'Battle Rifles', 'Sniper Rifles'], conflicts: [], desc: '+12% damage, −12% fire rate. Heavy frames only.', apply: (s) => { s.dmgMult *= 1.12; s.rateMult *= 0.88; } },
  { id: 'core-plasma', slot: 'Energy Core', name: 'Plasma Core', icon: '✳', price: 1100, components: 4, requires: ['Energy Weapons', 'Experimental'], conflicts: [], desc: 'Energy weapons: +20% damage, +30% cell regen.', apply: (s) => { s.dmgMult *= 1.2; s.energyRegen *= 1.3; } },
  { id: 'core-kinetic', slot: 'Energy Core', name: 'Kinetic Core', icon: '↯', price: 900, components: 3, requires: null, conflicts: [], desc: 'Non-energy frames: +10% damage, +15% heat.', apply: (s) => { s.dmgMult *= 1.1; s.heatMult *= 1.15; }, excludeEnergy: true },
  { id: 'barrel-long', slot: 'Barrel', name: 'Long Barrel', icon: '⊣', price: 850, components: 3, requires: ['Sniper Rifles', 'Battle Rifles', 'Assault Rifles'], conflicts: [], desc: '+15% damage, −10% fire rate. Precision builds.', apply: (s) => { s.dmgMult *= 1.15; s.rateMult *= 0.9; } },
  { id: 'barrel-short', slot: 'Barrel', name: 'Short Barrel', icon: '⊢', price: 700, components: 2, requires: ['Shotguns', 'SMGs', 'Pistols'], conflicts: [], desc: '+18% fire rate, −10% damage. Up-close volume.', apply: (s) => { s.rateMult *= 1.18; s.dmgMult *= 0.9; } },
  { id: 'cooling-cryo', slot: 'Cooling', name: 'Cryo Cooling', icon: '❄', price: 1000, components: 4, requires: null, conflicts: ['proc-overclocked'], desc: '−40% heat build-up. Conflicts with Overclocked Processor.', apply: (s) => { s.heatMult *= 0.6; } },
  { id: 'cooling-vent', slot: 'Cooling', name: 'Vent Array', icon: '≈', price: 550, components: 2, requires: null, conflicts: [], desc: '−18% heat build-up.', apply: (s) => { s.heatMult *= 0.82; } },
  { id: 'power-cell', slot: 'Power', name: 'Cell Regulator', icon: '▣', price: 900, components: 3, requires: ['Energy Weapons', 'Experimental'], conflicts: [], desc: 'Energy: +40% regen, +30% cell pool.', apply: (s) => { s.energyRegen *= 1.4; s.magMult += 0.3; } },
  { id: 'power-servo', slot: 'Power', name: 'Servo Loader', icon: '↻', price: 750, components: 2, requires: null, excludeEnergy: true, conflicts: [], desc: 'Non-energy: −20% reload time.', apply: (s) => { s.reloadMult *= 0.8; } },
  { id: 'optic-reddot', slot: 'Optics', name: 'Red Dot Sight', icon: '⊕', price: 650, components: 2, requires: null, conflicts: [], desc: '+15% hitbox size.', apply: (s) => { s.hitboxMult += 0.15; } },
  { id: 'grip-vertical', slot: 'Grip', name: 'Vertical Grip', icon: '⫴', price: 600, components: 2, requires: null, conflicts: [], desc: '−25% sway.', apply: (s) => { s.swayMult *= 0.75; } },
  { id: 'mag-drum', slot: 'Magazine', name: 'Drum Magazine', icon: '▤', price: 800, components: 3, requires: null, conflicts: [], desc: '+40% magazine / cell pool.', apply: (s) => { s.magMult += 0.4; } },
  { id: 'proc-overclocked', slot: 'Processor', name: 'Overclocked Processor', icon: '↯', price: 1200, components: 5, requires: null, conflicts: ['cooling-cryo'], desc: '+22% fire rate, +28% heat. Conflicts with Cryo Cooling.', apply: (s) => { s.rateMult *= 1.22; s.heatMult *= 1.28; } },
  { id: 'proc-tuned', slot: 'Processor', name: 'Tuned Processor', icon: '✛', price: 950, components: 3, requires: null, conflicts: [], desc: 'Enables Target Laser tracking and +10% hitbox.', apply: (s) => { s.laser = true; s.hitboxMult += 0.1; } },
  { id: 'cosmetic-neontrim', slot: 'Cosmetic', name: 'Neon Trim Layer', icon: '✦', price: 600, components: 1, requires: null, conflicts: [], desc: 'Cosmetic layer: overrides gun/tracer colour to hot pink.', apply: (s) => { s.cosmeticColor = '#ec4899'; } },
];

export const componentById = (id) => COMPONENTS.find((c) => c.id === id);

// Compatibility check for the Weapon Lab (returns a human reason when blocked).
export function canEquipComponent(comp, weapon, equippedComponentIds) {
  if (!comp) return { ok: false, reason: 'Unknown component' };
  if (comp.requires && !comp.requires.includes(weapon.category)) {
    return { ok: false, reason: `Fits only: ${comp.requires.join(', ')}` };
  }
  if (comp.excludeEnergy && (weapon.energy || weapon.category === 'Energy Weapons')) {
    return { ok: false, reason: 'Not compatible with energy weapons' };
  }
  if (equippedComponentIds.some((id) => componentById(id)?.slot === comp.slot)) {
    return { ok: false, reason: `Slot "${comp.slot}" already occupied` };
  }
  if ((comp.conflicts || []).some((cid) => equippedComponentIds.includes(cid))) {
    const other = (comp.conflicts || []).map((cid) => componentById(cid)?.name).filter(Boolean).join(', ');
    return { ok: false, reason: `Conflicts with ${other}` };
  }
  for (const id of equippedComponentIds) {
    const other = componentById(id);
    if (other?.conflicts?.includes(comp.id)) {
      return { ok: false, reason: `Conflicts with ${other.name}` };
    }
  }
  return { ok: true, reason: '' };
}

// Effective combat stats: base -> attachments -> components (skipped in Fair rules).
export function weaponStats(weaponId, equippedIds = [], fairRules = false, componentIds = []) {
  const w = weaponById(weaponId);
  const s = {
    dmg: w.dmg, rate: w.rate, mag: w.mag, reload: w.reload,
    heatPerShot: w.heatPerShot, pellets: w.pellets, blast: w.blast, auto: w.auto,
    pierce: !!w.pierce, burst: w.burst || 0, charge: w.charge || 0,
    energy: !!w.energy, energyCost: w.energyCost || 1, energyRegen: w.energyRegen || 0,
    multiMode: !!w.multiMode, blastStun: w.blastStun || 0, projSpeed: w.projSpeed || 1,
    hitboxMult: 1, swayMult: 1, magMult: 0, dmgMult: 1, rateMult: 1, heatMult: 1, reloadMult: 1,
    laser: false, cosmeticColor: null,
  };
  if (!fairRules) {
    for (const id of equippedIds) attachmentById(id)?.apply(s);
    // Compatibility is also enforced here (defense in depth): a component
    // that doesn't fit the weapon/category/slots is simply not applied.
    const kept = [];
    for (const id of componentIds) {
      const c = componentById(id);
      if (c && canEquipComponent(c, w, kept).ok) { kept.push(id); c.apply(s); }
    }
  }
  s.dmg *= s.dmgMult;
  s.rate *= s.rateMult;
  s.reload *= s.reloadMult;
  s.mag = Math.max(1, Math.round(s.mag * (1 + s.magMult)));
  s.heatPerShot *= s.heatMult;
  return s;
}

// ---- Weapon mastery ---------------------------------------------------------
export const MASTERY_TIERS = [
  { name: 'Trainee', kills: 0 },
  { name: 'Familiar', kills: 10 },
  { name: 'Proficient', kills: 30 },
  { name: 'Expert', kills: 75 },
  { name: 'Master', kills: 150 },
];

export function masteryFor(kills) {
  let idx = 0;
  MASTERY_TIERS.forEach((t, i) => { if (kills >= t.kills) idx = i; });
  const cur = MASTERY_TIERS[idx];
  const next = MASTERY_TIERS[idx + 1] || null;
  return { index: idx, name: cur.name, next, progress: next ? (kills - cur.kills) / (next.kills - cur.kills) : 1, dmgMult: 1 + idx * 0.02 };
}

// ---- Weapon tints ------------------------------------------------------------
export const TINTS = [
  { id: 'neon', name: 'Neon Violet', price: 0, color: '#8b5cf6', rarity: 'common' },
  { id: 'cyan', name: 'Pulse Cyan', price: 400, color: '#22d3ee', rarity: 'common' },
  { id: 'crimson', name: 'Crimson', price: 400, color: '#ef4444', rarity: 'rare' },
  { id: 'toxic', name: 'Toxic', price: 700, color: '#84cc16', rarity: 'rare' },
  { id: 'gold', name: '24K Gold', price: 2500, color: '#f59e0b', rarity: 'legendary' },
  { id: 'void', name: 'Void', price: 1500, color: '#e2e8f0', rarity: 'epic' },
];

// ---- Tacticals ---------------------------------------------------------------
export const TACTICALS = [
  { id: 'grenade', name: 'Frag Grenade', icon: '✸', count: 3, desc: 'lobbed blast at your crosshair — big AoE damage.' },
  { id: 'flash', name: 'Flashbang', icon: '✺', count: 2, desc: 'stuns every hostile for 3 seconds. (Reduced-flash setting softens it.)' },
  { id: 'smoke', name: 'Smoke Screen', icon: '☁', count: 2, desc: '8 seconds of cover — enemies shoot slower and miss more.' },
];

// ---- Support drones (Hangar equipment; one equipped at a time) --------------
export const SUPPORT_DRONES = [
  { id: 'scout', name: 'Scout Drone', icon: '◎', price: 800, desc: 'Marks targets: enemies take +12% damage and have +10% hitbox. No direct fire.', key: 'mark' },
  { id: 'wasp', name: 'Wasp Combat Drone', icon: 'ϟ', price: 1500, desc: 'Zaps the nearest hostile for 12 damage every 4s. Fragile game, real help.', key: 'zap' },
  { id: 'mender', name: 'Mender Drone', icon: '✚', price: 1200, desc: 'Slowly repairs you: +1.5 HP/s (stacks with Research regen).', key: 'mend' },
  { id: 'aegis', name: 'Aegis Shield Drone', icon: '⬟', price: 2000, desc: '+30 shield that absorbs damage and recharges when you avoid fire.', key: 'shield' },
];

// ---- Research Lab -------------------------------------------------------------
// Research Points (RP) are earned from boss kills, campaign and milestones.
// Nodes form three chains; each level is a real engine/passive effect.
export const RESEARCH_NODES = [
  { id: 'dmg1', branch: 'Weapons', tier: 1, name: 'Calibrated Barrels', cost: 2, desc: '+6% damage on all weapons.', requires: null },
  { id: 'dmg2', branch: 'Weapons', tier: 2, name: 'Match-Grade Rifling', cost: 4, desc: '+6% damage (stacks).', requires: 'dmg1' },
  { id: 'crit1', branch: 'Weapons', tier: 3, name: 'Weak-Point Analysis', cost: 6, desc: '+7% chance for critical hits (×2 damage).', requires: 'dmg2' },
  { id: 'crit2', branch: 'Weapons', tier: 4, name: 'Critical Systems', cost: 9, desc: '+7% critical chance (stacks).', requires: 'crit1' },
  { id: 'hp1', branch: 'Defense', tier: 1, name: 'Plated Vest', cost: 2, desc: '+25 max HP.', requires: null },
  { id: 'hp2', branch: 'Defense', tier: 2, name: 'Composite Armor', cost: 4, desc: '+25 max HP (stacks).', requires: 'hp1' },
  { id: 'regen1', branch: 'Defense', tier: 3, name: 'Nano-Repair', cost: 6, desc: 'Regenerate 2 HP/s after 5s without taking damage.', requires: 'hp2' },
  { id: 'shield1', branch: 'Defense', tier: 4, name: 'Energy Aegis', cost: 9, desc: '+25 shield that absorbs damage and recharges.', requires: 'regen1' },
  { id: 'heat1', branch: 'Efficiency', tier: 1, name: 'Thermal Management', cost: 2, desc: '−15% heat build-up on all weapons.', requires: null },
  { id: 'reload1', branch: 'Efficiency', tier: 2, name: 'Quick Hands', cost: 4, desc: '−15% reload time.', requires: 'heat1' },
  { id: 'credits1', branch: 'Efficiency', tier: 3, name: 'Salvage Protocols', cost: 6, desc: '+10% credits from all sources.', requires: 'reload1' },
  { id: 'credits2', branch: 'Efficiency', tier: 4, name: 'War Bonds', cost: 9, desc: '+10% credits (stacks).', requires: 'credits1' },
];

export const researchById = (id) => RESEARCH_NODES.find((n) => n.id === id);

export function researchBonuses(research = {}) {
  const has = (id) => !!research[id];
  return {
    dmgMult: (has('dmg1') ? 1.06 : 1) * (has('dmg2') ? 1.06 : 1),
    critChance: (has('crit1') ? 0.07 : 0) + (has('crit2') ? 0.07 : 0),
    maxHpBonus: (has('hp1') ? 25 : 0) + (has('hp2') ? 25 : 0),
    regenPerSec: has('regen1') ? 2 : 0,
    shieldMax: has('shield1') ? 25 : 0,
    heatMult: has('heat1') ? 0.85 : 1,
    reloadMult: has('reload1') ? 0.85 : 1,
    creditMult: (has('credits1') ? 1.1 : 1) * (has('credits2') ? 1.1 : 1),
  };
}

// ---- Bots / difficulties -------------------------------------------------------
export const BOT_NAMES = ['Vex', 'Nova', 'Rau', 'Pixel', 'Juno', 'Kade', 'Sable', 'Orin', 'Tally', 'Rook'];

export const DIFFICULTIES = [
  { id: 'rookie', name: 'Rookie', desc: 'Relaxed bots and drones. ×1 rewards.', mult: 1, botSkill: 0.8, droneHp: 0.85, droneSpeed: 0.85 },
  { id: 'pro', name: 'Pro', desc: 'A fair fight. ×1.5 rewards.', mult: 1.5, botSkill: 1, droneHp: 1, droneSpeed: 1 },
  { id: 'elite', name: 'Elite', desc: 'Fast, tanky, accurate. ×2.5 rewards.', mult: 2.5, botSkill: 1.3, droneHp: 1.25, droneSpeed: 1.2 },
];

// ---- Bosses (10 encounter configs; behaviour flags drive distinct patterns) ---
export const BOSSES = [
  { id: 'warden', name: 'WARDEN', hpMult: 16, speed: 0.55, behavior: 'shield', color: '#f59e0b', desc: 'Frontal shield cycles — strike during WEAK POINT windows.' },
  { id: 'barrage', name: 'BARRAGE', hpMult: 13, speed: 0.8, behavior: 'rapid', color: '#ef4444', desc: 'Non-stop fire. Strafe with ◀ ▶ buttons.' },
  { id: 'halo', name: 'HALO', hpMult: 12, speed: 1.1, behavior: 'blink', color: '#22d3ee', desc: 'Teleports around the arena. Track the flash.' },
  { id: 'hydra', name: 'HYDRA', hpMult: 18, speed: 0.5, behavior: 'split', color: '#84cc16', desc: 'Spawns mini-drones as it takes damage.' },
  { id: 'twins', name: 'THE TWINS', hpMult: 14, speed: 0.9, behavior: 'rapid', color: '#d946ef', desc: 'Twin cores, one health pool. Focus one side.' },
  { id: 'shade', name: 'SHADE', hpMult: 15, speed: 1.2, behavior: 'stealth', color: '#a78bfa', desc: 'Flickers invisible. Laser Sight helps track it.' },
  { id: 'hoarder', name: 'HOARDER', hpMult: 11, speed: 0.7, behavior: 'loot', color: '#fbbf24', desc: 'Stuffed with credits. Kill it for a payday.' },
  { id: 'sentinel', name: 'SENTINEL', hpMult: 17, speed: 0.85, behavior: 'shield', color: '#38bdf8', desc: 'Shielded sentinel: bursts of fire between shield windows. Punish the gaps.' },
  { id: 'leviathan', name: 'LEVIATHAN', hpMult: 21, speed: 0.45, behavior: 'split', color: '#34d399', desc: 'Slow, enormous, sheds swarm drones. Bring AoE.' },
  { id: 'oracle', name: 'ORACLE', hpMult: 16, speed: 1.05, behavior: 'blink', color: '#e879f9', desc: 'Blinking oracle with stealth flicker between jumps.' },
];

export function bossForWave(wave) {
  const bossIndex = Math.floor(wave / 5) - 1;
  return BOSSES[Math.max(0, bossIndex) % BOSSES.length];
}

// ---- Campaign (data-driven missions; sequential unlock) ------------------------
// objective types: wave (reach), kills (mode kills), zombieKills, bossKills, surviveSec
export const CAMPAIGN_MISSIONS = [
  { id: 'c1', chapter: 1, title: 'Boot Camp', mode: 'solo', desc: 'Reach wave 3 against the drone swarm.', objective: { type: 'wave', value: 3 }, reward: { credits: 200, rp: 1, components: 1 } },
  { id: 'c2', chapter: 1, title: 'Drone School', mode: 'solo', desc: 'Tag 25 drones in one Solo run.', objective: { type: 'kills', value: 25 }, reward: { credits: 300, rp: 1, components: 2 } },
  { id: 'c3', chapter: 1, title: 'First Boss', mode: 'bossrush', desc: 'Destroy any boss in Boss Rush.', objective: { type: 'bossKills', value: 1 }, reward: { credits: 400, rp: 2, components: 2 } },
  { id: 'c4', chapter: 2, title: 'Wave Rider', mode: 'solo', desc: 'Reach wave 8.', objective: { type: 'wave', value: 8 }, reward: { credits: 450, rp: 2, components: 3 } },
  { id: 'c5', chapter: 2, title: 'Horde Night', mode: 'zombie', desc: 'Tag 30 zombies before they overrun you.', objective: { type: 'zombieKills', value: 30 }, reward: { credits: 500, rp: 2, components: 3 } },
  { id: 'c6', chapter: 2, title: 'Last Core', mode: 'core', desc: 'Defend the Core for 60 seconds.', objective: { type: 'surviveSec', value: 60 }, reward: { credits: 550, rp: 3, components: 4 } },
  { id: 'c7', chapter: 3, title: 'Boss Chain', mode: 'bossrush', desc: 'Destroy 3 bosses in one Boss Rush run.', objective: { type: 'bossKills', value: 3 }, reward: { credits: 700, rp: 3, components: 5 } },
  { id: 'c8', chapter: 3, title: 'Deep Run', mode: 'solo', desc: 'Reach wave 12.', objective: { type: 'wave', value: 12 }, reward: { credits: 800, rp: 3, components: 5 } },
  { id: 'c9', chapter: 3, title: 'Zombie King', mode: 'zombie', desc: 'Tag 80 zombies in one run.', objective: { type: 'zombieKills', value: 80 }, reward: { credits: 900, rp: 4, components: 6 } },
  { id: 'c10', chapter: 4, title: 'Boss Legend', mode: 'bossrush', desc: 'Destroy 5 bosses in one run.', objective: { type: 'bossKills', value: 5 }, reward: { credits: 1200, rp: 4, components: 8 } },
  { id: 'c11', chapter: 4, title: 'Infinity Run', mode: 'solo', desc: 'Reach wave 15.', objective: { type: 'wave', value: 15 }, reward: { credits: 1500, rp: 5, components: 8 } },
  { id: 'c12', chapter: 4, title: 'Grand Campaign', mode: 'bossrush', desc: 'Destroy 8 bosses in one Boss Rush run.', objective: { type: 'bossKills', value: 8 }, reward: { credits: 2500, rp: 6, components: 12 } },
];

export const campaignById = (id) => CAMPAIGN_MISSIONS.find((m) => m.id === id);

// Evaluate a campaign objective against a finished match's results.
// Returns {done, progressText}
export function evaluateCampaign(mission, results) {
  if (!mission || !results) return { done: false, progressText: '' };
  const o = mission.objective;
  switch (o.type) {
    case 'wave': {
      const v = results.waveReached || 0;
      return { done: v >= o.value, progressText: `Wave ${Math.min(v, o.value)}/${o.value}` };
    }
    case 'kills': {
      const v = (results.soloKills || 0) + (results.zombieKills || 0) + (results.botKills || 0);
      return { done: v >= o.value, progressText: `${Math.min(v, o.value)}/${o.value} tags` };
    }
    case 'zombieKills': {
      const v = results.zombieKills || 0;
      return { done: v >= o.value, progressText: `${Math.min(v, o.value)}/${o.value} zombies` };
    }
    case 'bossKills': {
      const v = results.bossKills || 0;
      return { done: v >= o.value, progressText: `${Math.min(v, o.value)}/${o.value} bosses` };
    }
    case 'surviveSec': {
      const v = results.seconds || 0;
      return { done: v >= o.value && !results.coreLost, progressText: `${Math.min(v, o.value)}/${o.value}s defended` };
    }
    default:
      return { done: false, progressText: '' };
  }
}

// ---- Ranks ----------------------------------------------------------------------
export const RANKS = [
  { name: 'Private', xp: 0 },
  { name: 'Trooper', xp: 200 },
  { name: 'Striker', xp: 550 },
  { name: 'Elite', xp: 1100 },
  { name: 'Warden', xp: 2000 },
  { name: 'Warlord', xp: 3400 },
  { name: 'Legend', xp: 5600 },
  { name: 'Mythic', xp: 9000 },
];

export function rankForXp(xp) {
  let idx = 0;
  RANKS.forEach((r, i) => { if (xp >= r.xp) idx = i; });
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: idx, name: cur.name, next, progress };
}

// ---- Daily missions ---------------------------------------------------------------
export const MISSIONS = [
  { id: 'drones', text: 'Tag {n} drones in Solo', counter: 'soloKills', target: 30, reward: 300 },
  { id: 'waves', text: 'Survive to wave {n} total', counter: 'waves', target: 6, reward: 300 },
  { id: 'bots', text: 'Eliminate {n} bots (FFA/Teams)', counter: 'botKills', target: 8, reward: 350 },
  { id: 'credits', text: 'Earn {n} credits', counter: 'creditsEarned', target: 600, reward: 250 },
  { id: 'boss', text: 'Destroy {n} bosses', counter: 'bossKills', target: 1, reward: 500 },
];

export function missionForToday(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  const m = MISSIONS[dayOfYear % MISSIONS.length];
  return { ...m, dayKey: `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}` };
}

// ---- Supply drops -------------------------------------------------------------------
export const DROP_ODDS = [
  { rarity: 'common', label: 'Common', odds: 0.60, color: '#9a9ac4' },
  { rarity: 'rare', label: 'Rare', odds: 0.25, color: '#60a5fa' },
  { rarity: 'epic', label: 'Epic', odds: 0.11, color: '#d946ef' },
  { rarity: 'legendary', label: 'Legendary', odds: 0.04, color: '#f59e0b' },
];

export const DROP_POOL = {
  common: [
    { kind: 'credits', amount: 150, text: '+150 credits' },
    { kind: 'credits', amount: 250, text: '+250 credits' },
    { kind: 'tactical', amount: 1, text: '+1 tactical refill token (auto-applied next match)' },
  ],
  rare: [
    { kind: 'credits', amount: 400, text: '+400 credits' },
    { kind: 'components', amount: 3, text: '+3 Components (Weapon Lab crafting)' },
    { kind: 'tint', tintId: 'crimson', text: 'Crimson tint unlocked' },
    { kind: 'tint', tintId: 'cyan', text: 'Pulse Cyan tint unlocked' },
  ],
  epic: [
    { kind: 'credits', amount: 900, text: '+900 credits' },
    { kind: 'components', amount: 6, text: '+6 Components (Weapon Lab crafting)' },
    { kind: 'tint', tintId: 'toxic', text: 'Toxic tint unlocked' },
    { kind: 'tint', tintId: 'void', text: 'Void tint unlocked' },
  ],
  legendary: [
    { kind: 'credits', amount: 2000, text: '+2,000 credits' },
    { kind: 'components', amount: 12, text: '+12 Components (Weapon Lab crafting)' },
    { kind: 'tint', tintId: 'gold', text: '24K GOLD tint unlocked!' },
  ],
};

export function rollDrop() {
  let r = Math.random();
  let rarity = 'common';
  for (const tier of DROP_ODDS) {
    if (r < tier.odds) { rarity = tier.rarity; break; }
    r -= tier.odds;
  }
  const pool = DROP_POOL[rarity];
  const reward = pool[Math.floor(Math.random() * pool.length)];
  return { rarity, reward };
}

export const MAX_DROPS_PER_DAY = 10;

// ---- Arena themes (Personal Room cosmetics; simulated-arena wall colours) ---------
export const ARENA_THEMES = [
  { id: 'void', name: 'Void HQ', price: 0, wall: '#151530', floor: '#0a0a1e', accent: '#8b5cf6' },
  { id: 'crimson', name: 'Crimson Zone', price: 600, wall: '#2a1218', floor: '#160a10', accent: '#ef4444' },
  { id: 'toxic', name: 'Toxic Yard', price: 600, wall: '#14240f', floor: '#0a1206', accent: '#84cc16' },
  { id: 'ocean', name: 'Ocean Lab', price: 900, wall: '#0c1e33', floor: '#071221', accent: '#22d3ee' },
  { id: 'solar', name: 'Solar Deck', price: 1500, wall: '#2b1d09', floor: '#171006', accent: '#f59e0b' },
];
