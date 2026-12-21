// Game data: guns, attachments, tints, tacticals, bots, bosses, ranks, missions.
// Every price is in credits ("LC") earned by playing — there is no IAP.

// ---- Weapons ---------------------------------------------------------------
// dmg         damage per hit/pellet
// rate        shots per second
// mag         rounds per magazine
// reload      seconds
// heatPerShot heat build-up (0-100); overheat blocks firing until cooled
// pellets     projectiles per shot (scatter)
// blast       explosion radius in % of screen width (0 = hitscan)
// auto        hold FIRE for continuous fire
export const WEAPONS = [
  {
    id: 'onyx', name: 'Onyx Revolver', role: 'Starter sidearm',
    desc: 'Heavy-hitting revolver. Slow, accurate, devastating up close.',
    price: 0, dmg: 34, rate: 2.2, mag: 6, reload: 1.4, heatPerShot: 6,
    pellets: 1, blast: 0, auto: false, color: '#94a3b8', icon: '◎',
  },
  {
    id: 'arx', name: 'ARX Rifle', role: 'Balanced auto rifle',
    desc: 'The all-rounder. Solid damage, solid rate of fire, honest recoil.',
    price: 600, dmg: 16, rate: 6, mag: 30, reload: 1.8, heatPerShot: 4,
    pellets: 1, blast: 0, auto: true, color: '#22d3ee', icon: '⬢',
  },
  {
    id: 'squall', name: 'Squall SMG', role: 'Bullet hose',
    desc: 'Blistering fire rate. Melts drones — and overheats if you hold it down.',
    price: 1400, dmg: 9, rate: 11, mag: 40, reload: 1.6, heatPerShot: 7,
    pellets: 1, blast: 0, auto: true, color: '#a78bfa', icon: '≋',
  },
  {
    id: 'scatter', name: 'Scatter Cannon', role: 'Room clearer',
    desc: 'Fires 5 pellets in a cone. Point-blank deletes anything in front of you.',
    price: 2200, dmg: 11, rate: 1.4, mag: 5, reload: 2.2, heatPerShot: 9,
    pellets: 5, blast: 0, auto: false, color: '#fb923c', icon: '✦',
  },
  {
    id: 'rpg', name: 'RPG-90', role: 'Rocket launcher',
    desc: 'Slow rocket, enormous blast radius. Clears clusters and bosses.',
    price: 3800, dmg: 60, rate: 0.9, mag: 4, reload: 2.6, heatPerShot: 12,
    pellets: 1, blast: 16, auto: false, color: '#f87171', icon: '➤',
  },
];

export const weaponById = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];

// ---- Attachments (owned once, equipped per-gun, max 2 slots per gun) -------
export const ATTACHMENTS = [
  {
    id: 'optic', name: 'Holo Optic', price: 700, icon: '⊕',
    desc: '+25% hitbox size — your shots count over more of the target.',
    apply: (s) => { s.hitboxMult += 0.25; },
  },
  {
    id: 'stabilizer', name: 'Gyro Stabilizer', price: 900, icon: '≈',
    desc: '−50% crosshair sway — steadier aim while standing still.',
    apply: (s) => { s.swayMult *= 0.5; },
  },
  {
    id: 'extmag', name: 'Extended Mag', price: 650, icon: '▤',
    desc: '+50% magazine size on this gun.',
    apply: (s) => { s.magMult += 0.5; },
  },
  {
    id: 'overclock', name: 'Overclock Mod', price: 1100, icon: '↯',
    desc: '+25% fire rate, but +30% heat build-up.',
    apply: (s) => { s.rateMult *= 1.25; s.heatMult *= 1.3; },
  },
  {
    id: 'heavy', name: 'Heavy Caliber', price: 1200, icon: '⬟',
    desc: '+25% damage, −10% fire rate.',
    apply: (s) => { s.dmgMult *= 1.25; s.rateMult *= 0.9; },
  },
  {
    id: 'laser', name: 'Target Laser', price: 1000, icon: '✛',
    desc: 'Crosshair turns green the instant it is on a valid target.',
    apply: (s) => { s.laser = true; },
  },
];

export const attachmentById = (id) => ATTACHMENTS.find((a) => a.id === id);

// Effective combat stats for a gun given equipped attachments (+ fair rules).
export function weaponStats(weaponId, equippedIds = [], fairRules = false) {
  const w = weaponById(weaponId);
  const s = {
    dmg: w.dmg, rate: w.rate, mag: w.mag, reload: w.reload,
    heatPerShot: w.heatPerShot, pellets: w.pellets, blast: w.blast, auto: w.auto,
    hitboxMult: 1, swayMult: 1, magMult: 0, dmgMult: 1, rateMult: 1, heatMult: 1, laser: false,
  };
  if (!fairRules) {
    for (const id of equippedIds) attachmentById(id)?.apply(s);
  }
  s.dmg *= s.dmgMult;
  s.rate *= s.rateMult;
  s.mag = Math.round(s.mag * (1 + s.magMult));
  s.heatPerShot *= s.heatMult;
  return s;
}

// ---- Weapon tints (cosmetic; change gun/tracer colour in-game) -------------
export const TINTS = [
  { id: 'neon', name: 'Neon Violet', price: 0, color: '#8b5cf6', rarity: 'common' },
  { id: 'cyan', name: 'Pulse Cyan', price: 400, color: '#22d3ee', rarity: 'common' },
  { id: 'crimson', name: 'Crimson', price: 400, color: '#ef4444', rarity: 'rare' },
  { id: 'toxic', name: 'Toxic', price: 700, color: '#84cc16', rarity: 'rare' },
  { id: 'gold', name: '24K Gold', price: 2500, color: '#f59e0b', rarity: 'legendary' },
  { id: 'void', name: 'Void', price: 1500, color: '#e2e8f0', rarity: 'epic' },
];

// ---- Tacticals (equip any 2 before a match; counts refill every match) -----
export const TACTICALS = [
  {
    id: 'grenade', name: 'Frag Grenade', icon: '✸', count: 3,
    desc: 'lobbed blast at your crosshair — big AoE damage.',
  },
  {
    id: 'flash', name: 'Flashbang', icon: '✺', count: 2,
    desc: 'stuns every hostile for 3 seconds. (Reduced-flash setting softens it.)',
  },
  {
    id: 'smoke', name: 'Smoke Screen', icon: '☁', count: 2,
    desc: '8 seconds of cover — enemies shoot slower and miss more.',
  },
];

// ---- Bots ------------------------------------------------------------------
export const BOT_NAMES = ['Vex', 'Nova', 'Rau', 'Pixel', 'Juno', 'Kade', 'Sable', 'Orin', 'Tally', 'Rook'];

export const DIFFICULTIES = [
  { id: 'rookie', name: 'Rookie', desc: 'Relaxed bots and drones. ×1 rewards.', mult: 1, botSkill: 0.8, droneHp: 0.85, droneSpeed: 0.85 },
  { id: 'pro', name: 'Pro', desc: 'A fair fight. ×1.5 rewards.', mult: 1.5, botSkill: 1, droneHp: 1, droneSpeed: 1 },
  { id: 'elite', name: 'Elite', desc: 'Fast, tanky, accurate. ×2.5 rewards.', mult: 2.5, botSkill: 1.3, droneHp: 1.25, droneSpeed: 1.2 },
];

// ---- Solo bosses (every 5th wave) ------------------------------------------
// hpMult scales with wave. behaviour keys drive the tick logic in Game.js.
export const BOSSES = [
  { id: 'warden', name: 'WARDEN', hpMult: 16, speed: 0.55, behavior: 'shield', color: '#f59e0b', desc: 'Frontal shield — flank it by aiming wide.' },
  { id: 'barrage', name: 'BARRAGE', hpMult: 13, speed: 0.8, behavior: 'rapid', color: '#ef4444', desc: 'Non-stop fire. Strafe with ◀ ▶ buttons.' },
  { id: 'halo', name: 'HALO', hpMult: 12, speed: 1.1, behavior: 'blink', color: '#22d3ee', desc: 'Teleports around the arena. Track the flash.' },
  { id: 'hydra', name: 'HYDRA', hpMult: 18, speed: 0.5, behavior: 'split', color: '#84cc16', desc: 'Spawns mini-drones as it takes damage.' },
  { id: 'twins', name: 'THE TWINS', hpMult: 14, speed: 0.9, behavior: 'rapid', color: '#d946ef', desc: 'Two cores, one health pool. Focus one side.' },
  { id: 'shade', name: 'SHADE', hpMult: 15, speed: 1.2, behavior: 'stealth', color: '#a78bfa', desc: 'Flickers invisible. Laser Sight helps track it.' },
  { id: 'hoarder', name: 'HOARDER', hpMult: 11, speed: 0.7, behavior: 'loot', color: '#fbbf24', desc: 'Stuffed with credits. Kill it for a payday.' },
];

export function bossForWave(wave) {
  const bossIndex = Math.floor(wave / 5) - 1;
  return BOSSES[Math.max(0, bossIndex) % BOSSES.length];
}

// ---- Ranks (by lifetime XP) -------------------------------------------------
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

// ---- Daily missions (one per day, cycles by day-of-year) --------------------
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

// ---- Supply drops ------------------------------------------------------------
// Odds are shown to the player BEFORE opening (transparency improvement).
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
    { kind: 'tint', tintId: 'crimson', text: 'Crimson tint unlocked' },
    { kind: 'tint', tintId: 'cyan', text: 'Pulse Cyan tint unlocked' },
  ],
  epic: [
    { kind: 'credits', amount: 900, text: '+900 credits' },
    { kind: 'tint', tintId: 'toxic', text: 'Toxic tint unlocked' },
    { kind: 'tint', tintId: 'void', text: 'Void tint unlocked' },
  ],
  legendary: [
    { kind: 'credits', amount: 2000, text: '+2,000 credits' },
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
