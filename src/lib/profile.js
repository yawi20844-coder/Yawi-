// Player profile: progression, unlocks, settings, stats.
// Persisted locally with AsyncStorage — no account, no server, nothing fake.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { missionForToday, MAX_DROPS_PER_DAY } from '../data/game.js';

const KEY = 'lightstrike-profile-v1';

export const DEFAULT_SETTINGS = {
  sensitivity: 1,        // gyro/touch aim multiplier (0.4 - 2.2)
  gyroAim: true,         // use device motion in AR mode
  cameraDefault: true,   // prefer camera background when permission granted
  haptics: true,
  reducedFlash: false,   // photosensitivity: softens flashes/explosions
  leftHanded: false,     // swap FIRE/AIM button sides
  invertGyroY: false,
  recoil: 1,             // gun kick multiplier (0 - 2)
  showFpsCounter: false,
};

export const DEFAULT_PROFILE = {
  callsign: 'Recruit',
  credits: 600,
  xp: 0,
  unlockedGuns: ['onyx'],
  equippedAttachments: { onyx: [], arx: [], squall: [], scatter: [], rpg: [] },
  ownedAttachments: [],
  ownedTints: ['neon'],
  equippedTint: 'neon',
  primaryGun: 'onyx',
  secondaryGun: 'arx',
  tacticals: ['grenade', 'flash'],
  settings: { ...DEFAULT_SETTINGS },
  dropsToday: 0,
  dropDayKey: '',
  bonusTacticals: 0, // extra charges granted by supply drops
  missionDayKey: '',
  missionClaimed: false,
  missionSnapshot: null,
  missionSnapshotDay: '',
  stats: {
    matches: 0, wins: 0,
    soloKills: 0, botKills: 0, bossKills: 0,
    waves: 0, bestWave: 0,
    shotsFired: 0, shotsHit: 0,
    creditsEarned: 0,
    playSeconds: 0,
  },
  achievements: {}, // id -> true (computed from stats, kept for display)
};

export async function loadProfile() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return structuredCloneSafe(DEFAULT_PROFILE);
    const parsed = JSON.parse(raw);
    // Shallow-merge with defaults so new fields/older saves never break.
    return {
      ...structuredCloneSafe(DEFAULT_PROFILE),
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats || {}) },
      equippedAttachments: { ...DEFAULT_PROFILE.equippedAttachments, ...(parsed.equippedAttachments || {}) },
    };
  } catch {
    return structuredCloneSafe(DEFAULT_PROFILE);
  }
}

export async function saveProfile(profile) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* storage unavailable (e.g. web without quota) — game still runs */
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

// Mission progress is read straight from lifetime stat deltas recorded today.
// We store the stat snapshot at day rollover so progress = current - snapshot.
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

// Achievements computed from real stats (no fake unlocks).
export const ACHIEVEMENTS = [
  { id: 'first-tag', name: 'First Tag', desc: 'Eliminate your first target', test: (s) => s.soloKills + s.botKills >= 1 },
  { id: 'wave5', name: 'Drone Buster', desc: 'Reach wave 5 in Solo', test: (s) => s.bestWave >= 5 },
  { id: 'wave10', name: 'Untouchable', desc: 'Reach wave 10 in Solo', test: (s) => s.bestWave >= 10 },
  { id: 'boss1', name: 'Boss Slayer', desc: 'Destroy a boss', test: (s) => s.bossKills >= 1 },
  { id: 'boss5', name: 'Warden\'s Bane', desc: 'Destroy 5 bosses', test: (s) => s.bossKills >= 5 },
  { id: 'kills100', name: 'Centurion', desc: '100 eliminations total', test: (s) => s.soloKills + s.botKills >= 100 },
  { id: 'sharpshooter', name: 'Sharpshooter', desc: '60%+ accuracy over 500 shots', test: (s) => s.shotsFired >= 500 && s.shotsHit / Math.max(1, s.shotsFired) >= 0.6 },
  { id: 'winner', name: 'Top Fragger', desc: 'Win a FFA or Teams match', test: (s) => s.wins >= 1 },
  { id: 'rich', name: 'Supply Runner', desc: 'Earn 5,000 lifetime credits', test: (s) => s.creditsEarned >= 5000 },
  { id: 'veteran', name: '10-Match Veteran', desc: 'Play 10 matches', test: (s) => s.matches >= 10 },
];
