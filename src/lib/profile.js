// Player profile: progression, unlocks, settings, stats. Versioned save (v2)
// with backward-compatible migration from the v1 LightStrike profile.
// Persisted locally with AsyncStorage — no account, no server, nothing fake.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { missionForToday, MAX_DROPS_PER_DAY, WEAPONS } from '../data/game.js';

const KEY = 'lightstrike-profile-v1'; // same key as v1 so existing saves migrate
export const PROFILE_VERSION = 2;

export const DEFAULT_SETTINGS = {
  sensitivity: 1,
  gyroAim: true,
  cameraDefault: true,
  haptics: true,
  reducedFlash: false,
  leftHanded: false,
  invertGyroY: false,
  recoil: 1,
  showFpsCounter: false,
  graphicsPreset: 'high', // high | medium | low (particle/floaters/tick rate)
};

const emptyWeaponMap = () => Object.fromEntries(WEAPONS.map((w) => [w.id, []]));
const emptyWeaponKills = () => Object.fromEntries(WEAPONS.map((w) => [w.id, 0]));

export const DEFAULT_PROFILE = {
  version: PROFILE_VERSION,
  callsign: 'Recruit',
  credits: 600,
  xp: 0,
  researchPoints: 0,
  components: 4, // crafting currency for the Weapon Lab (starter amount)
  unlockedGuns: ['onyx'],
  equippedAttachments: emptyWeaponMap(),
  ownedAttachments: [],
  equippedComponents: emptyWeaponMap(), // weaponId -> [componentId]
  ownedComponents: [],
  blueprints: [], // [{id,name,weaponId,attachments,components}]
  ownedTints: ['neon'],
  equippedTint: 'neon',
  primaryGun: 'onyx',
  secondaryGun: 'arx',
  tacticals: ['grenade', 'flash'],
  research: {}, // nodeId -> true
  ownedDrones: [], // support drone ids
  equippedDrone: null,
  ownedThemes: ['void'],
  equippedTheme: 'void',
  avatarColor: '#22d3ee',
  campaignCompleted: {}, // missionId -> true
  bossTrophies: {}, // bossId -> times defeated (Trophy Room)
  settings: { ...DEFAULT_SETTINGS },
  dropsToday: 0,
  dropDayKey: '',
  bonusTacticals: 0,
  missionDayKey: '',
  missionClaimed: false,
  missionSnapshot: null,
  missionSnapshotDay: '',
  stats: {
    matches: 0, wins: 0,
    soloKills: 0, botKills: 0, bossKills: 0, zombieKills: 0,
    waves: 0, bestWave: 0,
    shotsFired: 0, shotsHit: 0,
    creditsEarned: 0,
    playSeconds: 0,
  },
  weaponKills: emptyWeaponKills(), // weapon mastery source
  achievements: {},
};

export async function loadProfile() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return structuredCloneSafe(DEFAULT_PROFILE);
    const parsed = JSON.parse(raw);
    return migrateProfile(parsed);
  } catch {
    return structuredCloneSafe(DEFAULT_PROFILE);
  }
}

// v1 -> v2 migration: deep-merge defaults, keep every v1 field that exists.
// Idempotent and safe to run on a v2 save.
export function migrateProfile(parsed) {
  const base = structuredCloneSafe(DEFAULT_PROFILE);
  const merged = {
    ...base,
    ...parsed,
    version: PROFILE_VERSION,
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats || {}) },
    equippedAttachments: { ...emptyWeaponMap(), ...(parsed.equippedAttachments || {}) },
    equippedComponents: { ...emptyWeaponMap(), ...(parsed.equippedComponents || {}) },
    weaponKills: { ...emptyWeaponKills(), ...(parsed.weaponKills || {}) },
    unlockedGuns: Array.isArray(parsed.unlockedGuns) && parsed.unlockedGuns.length ? parsed.unlockedGuns : ['onyx'],
    ownedTints: Array.isArray(parsed.ownedTints) && parsed.ownedTints.length ? parsed.ownedTints : ['neon'],
    ownedThemes: Array.isArray(parsed.ownedThemes) && parsed.ownedThemes.length ? parsed.ownedThemes : ['void'],
    research: parsed.research || {},
    campaignCompleted: parsed.campaignCompleted || {},
    bossTrophies: parsed.bossTrophies || {},
    blueprints: Array.isArray(parsed.blueprints) ? parsed.blueprints : [],
    ownedComponents: Array.isArray(parsed.ownedComponents) ? parsed.ownedComponents : [],
    ownedDrones: Array.isArray(parsed.ownedDrones) ? parsed.ownedDrones : [],
  };
  // Guard against stale ids from older builds.
  merged.unlockedGuns = merged.unlockedGuns.filter((id) => WEAPONS.some((w) => w.id === id));
  if (!merged.unlockedGuns.includes('onyx')) merged.unlockedGuns.unshift('onyx');
  if (!merged.unlockedGuns.includes(merged.primaryGun)) merged.primaryGun = merged.unlockedGuns[0];
  if (!merged.unlockedGuns.includes(merged.secondaryGun)) {
    merged.secondaryGun = merged.unlockedGuns.find((id) => id !== merged.primaryGun) || merged.primaryGun;
  }
  return merged;
}

export async function saveProfile(profile) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...profile, version: PROFILE_VERSION }));
  } catch {
    /* storage unavailable — game still runs */
  }
}

function structuredCloneSafe(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Roll daily counters over at midnight.
export function refreshDaily(profile, now = new Date()) {
  const todayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  let p = profile;
  if (p.dropDayKey !== todayKey) {
    p = { ...p, dropsToday: 0, dropDayKey: todayKey };
  }
  if (p.missionDayKey !== todayKey) {
    p = { ...p, missionDayKey: todayKey, missionClaimed: false };
  }
  return p;
}

export function missionProgress(profile, date = new Date()) {
  const mission = missionForToday(date);
  const snap = profile.missionSnapshot || {};
  const current = profile.stats[mission.counter] || 0;
  const base = snap[mission.counter] ?? current;
  const value = Math.max(0, current - base);
  return { mission, value, done: value >= mission.target };
}

export function snapshotMissionIfNeeded(profile, date = new Date()) {
  const mission = missionForToday(date);
  if (profile.missionSnapshotDay !== mission.dayKey || !profile.missionSnapshot) {
    return {
      ...profile,
      missionDayKey: mission.dayKey,
      missionClaimed: false,
      missionSnapshot: { ...profile.stats },
      missionSnapshotDay: mission.dayKey,
    };
  }
  return profile;
}

export function dropsLeftToday(profile) {
  const p = refreshDaily(profile);
  return Math.max(0, MAX_DROPS_PER_DAY - (p.dropsToday || 0));
}

export const ACHIEVEMENTS = [
  { id: 'first-tag', name: 'First Tag', desc: 'Eliminate your first target', test: (s) => s.soloKills + s.botKills >= 1 },
  { id: 'wave5', name: 'Drone Buster', desc: 'Reach wave 5 in Solo', test: (s) => s.bestWave >= 5 },
  { id: 'wave10', name: 'Untouchable', desc: 'Reach wave 10 in Solo', test: (s) => s.bestWave >= 10 },
  { id: 'boss1', name: 'Boss Slayer', desc: 'Destroy a boss', test: (s) => s.bossKills >= 1 },
  { id: 'boss5', name: 'Warden\'s Bane', desc: 'Destroy 5 bosses', test: (s) => s.bossKills >= 5 },
  { id: 'kills100', name: 'Centurion', desc: '100 eliminations total', test: (s) => s.soloKills + s.botKills + (s.zombieKills || 0) >= 100 },
  { id: 'sharpshooter', name: 'Sharpshooter', desc: '60%+ accuracy over 500 shots', test: (s) => s.shotsFired >= 500 && s.shotsHit / Math.max(1, s.shotsFired) >= 0.6 },
  { id: 'winner', name: 'Top Fragger', desc: 'Win a FFA or Teams match', test: (s) => s.wins >= 1 },
  { id: 'rich', name: 'Supply Runner', desc: 'Earn 5,000 lifetime credits', test: (s) => s.creditsEarned >= 5000 },
  { id: 'veteran', name: '10-Match Veteran', desc: 'Play 10 matches', test: (s) => s.matches >= 10 },
  { id: 'zombie1', name: 'Zombie Sweeper', desc: 'Tag 50 zombies', test: (s) => (s.zombieKills || 0) >= 50 },
  { id: 'campaign1', name: 'Campaign Runner', desc: 'Complete any campaign mission', test: (_s, p) => Object.keys((p && p.campaignCompleted) || {}).length >= 1 },
];
