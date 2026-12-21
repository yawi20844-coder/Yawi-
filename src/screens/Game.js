import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { DeviceMotion } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { C } from '../theme.js';
import GunView from '../components/GunView.js';
import TargetView from '../components/TargetView.js';
import {
  WEAPONS, weaponById, weaponStats, TACTICALS, BOT_NAMES, DIFFICULTIES, bossForWave, TINTS,
} from '../data/game.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const STANCE_X = [22, 50, 78];
const MATCH_SECONDS = 180;
const FFA_LIMIT = 10;
const TEAM_LIMIT = 15;

let uidCounter = 1;
const uid = () => uidCounter++;

function makeDrone(type, wave, diff) {
  const base = {
    scout: { hp: 30, speed: 13, dmg: 6, size: 56, shotInt: 2400, color: '#f87171', credit: 25 },
    gunner: { hp: 58, speed: 8, dmg: 9, size: 66, shotInt: 1800, color: '#fb923c', credit: 35 },
    weaver: { hp: 42, speed: 10, dmg: 7, size: 60, shotInt: 2100, color: '#facc15', credit: 35 },
    tank: { hp: 120, speed: 4.5, dmg: 12, size: 88, shotInt: 2600, color: '#ef4444', credit: 50 },
  }[type] || {};
  const hp = Math.round(base.hp * (1 + (wave - 1) * 0.12) * diff.droneHp);
  return {
    id: uid(), kind: 'drone', dtype: type, name: type.toUpperCase(), team: 'hostile',
    x: rand(12, 88), y: rand(16, 55),
    vx: rand(-1, 1) < 0 ? -base.speed * rand(0.7, 1.2) : base.speed * rand(0.7, 1.2),
    vy: rand(-3, 3), phase: rand(0, 6.28),
    hp, maxHp: hp, size: base.size, color: base.color,
    dmg: base.dmg, shotInt: base.shotInt * rand(0.9, 1.25), nextShotAt: Date.now() + rand(1200, 3200),
    credit: base.credit, xp: type === 'tank' ? 18 : 10,
    flashUntil: 0, stunUntil: 0, tilt: 0, dead: false,
  };
}

function droneTypeForWave(wave) {
  const pool = ['scout', 'scout', 'weaver'];
  if (wave >= 2) pool.push('gunner');
  if (wave >= 3) pool.push('gunner', 'weaver');
  if (wave >= 4) pool.push('tank');
  if (wave >= 6) pool.push('tank', 'gunner');
  return pick(pool);
}

function makeBoss(wave, diff) {
  const def = bossForWave(wave);
  const hp = Math.round(220 * (1 + (Math.floor(wave / 5) - 1) * 0.6) * diff.droneHp * def.hpMult / 14);
  return {
    id: uid(), kind: 'boss', dtype: def.id, behavior: def.behavior, name: def.name,
    team: 'hostile', x: 50, y: 30, vx: def.speed * 6 * diff.droneSpeed, vy: 2, phase: 0,
    hp, maxHp: hp, size: 118, color: def.color,
    dmg: def.behavior === 'rapid' ? 6 : 11, shotInt: def.behavior === 'rapid' ? 650 : 1500,
    nextShotAt: Date.now() + 1500, blinkAt: Date.now() + 2200, splitStage: 0,
    credit: Math.round(400 * diff.mult), xp: 150,
    flashUntil: 0, stunUntil: 0, tilt: 0, dead: false, bossDef: def,
    stealth: def.behavior === 'stealth',
  };
}

function makeBot(name, team, diff, idx) {
  const hp = 100;
  return {
    id: uid(), kind: 'bot', dtype: 'bot', name, team,
    x: rand(15, 85), y: rand(25, 55), vx: 0, vy: 0,
    tx: rand(12, 88), ty: rand(22, 58), movePauseUntil: 0, jumpPhase: rand(0, 6),
    hp, maxHp: hp, size: 62, color: team === 'ally' ? '#60a5fa' : '#f87171',
    dmg: Math.round(12 * diff.botSkill), shotInt: 1700 / diff.botSkill * rand(0.85, 1.2),
    nextShotAt: Date.now() + rand(1500, 3500),
    kills: 0, credit: Math.round(40 * diff.mult), xp: 25,
    flashUntil: 0, stunUntil: 0, tilt: 0, dead: false, botIndex: idx,
  };
}

function initGame(profile, setup) {
  const diff = DIFFICULTIES.find((d) => d.id === setup.difficulty) || DIFFICULTIES[1];
  const mkWeapon = (id) => {
    const stats = weaponStats(id, profile.equippedAttachments[id] || [], setup.fairRules);
    return { id, stats, ammo: stats.mag, reloadUntil: 0, heat: 0, overheated: false, lastShotAt: 0 };
  };
  const tacticalCounts = {};
  setup.tacticals.forEach((tid, i) => {
    const def = TACTICALS.find((t) => t.id === tid);
    tacticalCounts[tid] = (def ? def.count : 1) + (i === 0 ? (profile.bonusTacticals || 0) : 0);
  });

  const now = Date.now();
  const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
  const entities = [];
  if (setup.mode === 'ffa') {
    for (let i = 0; i < 3; i++) entities.push(makeBot(names[i], `bot${i}`, diff, i));
  } else if (setup.mode === 'teams') {
    for (let i = 0; i < 2; i++) entities.push(makeBot(names[i], 'ally', diff, i));
    for (let i = 0; i < 3; i++) entities.push(makeBot(names[2 + i], 'enemy', diff, 2 + i));
  }

  return {
    mode: setup.mode, diff, fairRules: setup.fairRules,
    tacCounts: tacticalCounts, bonusConsumed: profile.bonusTacticals > 0,
    startedAt: now, ended: false, endSent: false, paused: false, pauseAt: 0,
    player: { hp: 100, maxHp: 100, stance: 1, alive: true, respawnAt: 0, kills: 0, deaths: 0, flashUntil: 0 },
    weapons: { primary: mkWeapon(profile.primaryGun), secondary: mkWeapon(profile.secondaryGun) },
    activeSlot: 'primary',
    entities, projectiles: [], rockets: [], pending: [], tracers: [], floaters: [], feed: [],
    aim: { x: 50, y: 42 }, aiming: false, firing: false, touchAim: false,
    gyroBase: null, lastFireAt: 0, lastHapticAt: 0,
    hitmarkerUntil: 0, hitmarkerOk: true, overTarget: false,
    smokeUntil: 0, flashOverlayUntil: 0, shakeUntil: 0,
    wave: 1, wavePhase: 'fighting', waveSpawned: 0, waveTotal: 0, nextSpawnAt: now + 800, clearUntil: 0, bossAlive: false,
    session: { shots: 0, hits: 0, shotsHitCounted: new Set(), kills: 0, soloKills: 0, botKills: 0, bossKills: 0, credits: 0, xp: 0, drops: 0 },
    matchEndsAt: setup.mode === 'solo' ? 0 : now + MATCH_SECONDS * 1000,
    banner: null, stanceWarnText: '',
  };
}

export default function Game({ profile, setup, onEnd, onQuit }) {
  const G = useRef(null);
  if (!G.current) G.current = initGame(profile, setup);
  const [, setTick] = useState(0);
  const arenaSize = useRef({ w: Dimensions.get('window').width, h: Dimensions.get('window').height });
  const touchHeld = useRef(false);
  const [cameraPerm, requestCameraPerm] = useCameraPermissions();
  const settings = profile.settings;
  const tint = TINTS.find((t) => t.id === profile.equippedTint) || TINTS[0];
  const useCamera = settings.cameraDefault && cameraPerm?.granted;

  const g = G.current;
  const nowSnap = Date.now();
  const activeWeapon = g.weapons[g.activeSlot];
  const wDef = weaponById(activeWeapon.id);

  const buzz = (kind) => {
    if (!settings.haptics) return;
    try {
      if (kind === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      else if (kind === 'hit') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      else if (kind === 'light') {
        const t = Date.now();
        if (t - g.lastHapticAt > 140) { g.lastHapticAt = t; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); }
      } else if (kind === 'kill') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch { /* haptics unavailable */ }
  };

  /* ---------------- geometry helpers ---------------- */
  const curWeapon = () => G.current.weapons[G.current.activeSlot];
  const hitRadius = (e) => {
    const { w, h } = arenaSize.current;
    const base = e.size / 2;
    const mult = curWeapon().stats.hitboxMult;
    return {
      rx: (base / w) * 100 * mult,
      ry: (base / h) * 100 * mult,
    };
  };
  const aimPoint = (t = Date.now()) => {
    const cw = curWeapon();
    const st = cw.stats;
    const swayBase = (cw.id === 'squall' ? 1.5 : cw.id === 'rpg' ? 1.9 : cw.id === 'onyx' ? 0.7 : 1.1)
      * 1.5 * st.swayMult * (g.aiming ? 0.3 : 1);
    return {
      x: g.aim.x + Math.sin(t / 430) * swayBase,
      y: g.aim.y + Math.cos(t / 540) * swayBase * 0.7,
    };
  };
  const distTo = (e, ax, ay) => {
    const { rx, ry } = hitRadius(e);
    const dx = (e.x - ax) / rx;
    const dy = (e.y - ay) / ry;
    return Math.sqrt(dx * dx + dy * dy);
  };
  const hostilesOfPlayer = () => g.entities.filter((e) => !e.dead && canPlayerHit(e));
  function canPlayerHit(e) {
    if (g.mode === 'teams') return e.team === 'enemy';
    return true; // solo hostiles + ffa bots
  }
  const nearestAt = (ax, ay, pelletsActive) => {
    let best = null; let bestD = Infinity;
    for (const e of g.entities) {
      if (e.dead) continue;
      const d = distTo(e, ax, ay);
      if (d <= 1 && d < bestD) { bestD = d; best = e; }
    }
    return best;
  };

  /* ---------------- fx helpers ---------------- */
  const addFloater = (x, y, text, color) => {
    g.floaters.push({ id: uid(), x, y, text, color: color || '#fff', until: Date.now() + 800 });
    if (g.floaters.length > 14) g.floaters.splice(0, g.floaters.length - 14);
  };
  const addTracer = (x1, y1, x2, y2, color) => {
    g.tracers.push({ id: uid(), x1, y1, x2, y2, color: color || tint.color, until: Date.now() + 75 });
    if (g.tracers.length > 10) g.tracers.splice(0, g.tracers.length - 10);
  };
  const addFeed = (text) => {
    g.feed.unshift({ id: uid(), text, until: Date.now() + 3800 });
    g.feed = g.feed.slice(0, 3);
  };
  const setBanner = (title, sub, dur = 2400) => {
    g.banner = { title, sub: sub || '', until: Date.now() + dur };
  };

  /* ---------------- damage / kills ---------------- */
  const damageEntity = (e, rawDmg, killer) => {
    if (e.dead) return;
    const now = Date.now();
    let dmg = rawDmg;
    let note = '';
    if (e.behavior === 'shield') {
      const cycle = (now / 1000) % 6;
      if (cycle < 4) { dmg *= 0.22; note = 'SHIELDED'; }
      else { dmg *= 1.6; note = 'WEAK POINT!'; }
    }
    e.hp -= dmg;
    e.flashUntil = now + 110;
    if (killer === 'player') addFloater(e.x, e.y - 6, note ? `${note} ${Math.round(dmg)}` : `${Math.round(dmg)}`, note ? '#fbbf24' : '#fff');
    if (e.behavior === 'split' && e.kind === 'boss') {
      const stage = e.hp < e.maxHp * 0.66 ? 2 : e.hp < e.maxHp * 0.99 ? 1 : 0;
      if (stage > e.splitStage) {
        e.splitStage = stage;
        for (let i = 0; i < 2; i++) {
          const m = makeDrone('scout', g.wave, g.diff);
          m.x = clamp(e.x + rand(-14, 14), 8, 92); m.y = clamp(e.y + rand(-8, 14), 12, 70);
          g.entities.push(m);
        }
        addFloater(e.x, e.y - 10, 'HYDRA SPLITS!', '#84cc16');
      }
    }
    if (e.hp <= 0) killEntity(e, killer);
  };

  const killEntity = (e, killer) => {
    if (e.dead) return;
    e.dead = true;
    const now = Date.now();
    const byPlayer = killer === 'player';
    if (byPlayer) {
      const credits = Math.round((e.credit || 25) * (e.kind === 'bot' ? 1 : 1));
      g.session.credits += credits;
      g.session.xp += e.xp || 10;
      g.player.kills += 1;
      if (e.kind === 'drone') g.session.soloKills += 1;
      if (e.kind === 'bot') g.session.botKills += 1;
      if (e.kind === 'boss') {
        g.session.bossKills += 1;
        g.session.drops += 1;
        g.bossAlive = false;
        setBanner(`${e.name} DESTROYED`, `+${credits} LC · Supply Drop earned`, 2800);
      }
      buzz('kill');
    } else if (killer && typeof killer === 'object') {
      killer.kills = (killer.kills || 0) + 1;
    }
    const killerName = byPlayer ? profile.callsign : killer?.name;
    if (g.mode === 'solo') {
      if (e.kind === 'boss') addFeed(`💥 You destroyed ${e.name}!`);
      else addFeed(`Tagged ${e.name}`);
    } else if (e.kind === 'bot') {
      addFeed(`${killerName || 'Someone'} ▸ eliminated ${e.name}`);
    }
    g.entities = g.entities.filter((x) => x.id !== e.id);
    // explode fx
    for (let i = 0; i < 3; i++) {
      g.floaters.push({ id: uid(), x: e.x + rand(-5, 5), y: e.y + rand(-4, 4), text: '✦', color: e.color, until: now + 350 });
    }
    checkScoreLimit();
  };

  const damagePlayer = (dmg, fromName) => {
    if (!g.player.alive || g.ended || g.paused) return;
    const now = Date.now();
    g.player.hp -= dmg;
    g.player.flashUntil = now + 280;
    g.shakeUntil = now + 220;
    buzz('heavy');
    if (g.player.hp <= 0) {
      g.player.hp = 0;
      g.player.deaths += 1;
      addFeed(`💀 ${fromName || 'Hostile'} tagged you out`);
      if (g.mode === 'solo') {
        endMatch(false, `You were tagged out on wave ${g.wave}`);
      } else {
        g.player.alive = false;
        g.player.respawnAt = now + 3000;
      }
    }
  };

  const checkScoreLimit = () => {
    if (g.ended) return;
    if (g.mode === 'ffa') {
      const all = [{ name: profile.callsign, kills: g.player.kills, you: true },
        ...(g.allBots || []).map((b) => ({ name: b.name, kills: b.kills || 0, you: false }))];
      const top = all.sort((a, b) => b.kills - a.kills)[0];
      if (top && top.kills >= FFA_LIMIT) endMatch(top.you, top.you ? 'You reached the score limit!' : `${top.name} reached the score limit`);
    } else if (g.mode === 'teams') {
      const allyScore = g.player.kills + (g.allBots || []).filter((b) => b.team === 'ally').reduce((s, b) => s + (b.kills || 0), 0);
      const enemyScore = (g.allBots || []).filter((b) => b.team === 'enemy').reduce((s, b) => s + (b.kills || 0), 0);
      if (allyScore >= TEAM_LIMIT) endMatch(true, 'Your team reached the score limit!');
      else if (enemyScore >= TEAM_LIMIT) endMatch(false, 'Enemy team reached the score limit');
    }
  };

  /* ---------------- player weapons ---------------- */
  const startReload = (slot) => {
    const w = g.weapons[slot];
    if (w.ammo >= w.stats.mag || Date.now() < w.reloadUntil) return;
    w.reloadUntil = Date.now() + w.stats.reload * 1000;
  };

  const swapWeapon = (slot) => {
    if (g.activeSlot === slot || g.ended || g.paused) return;
    g.activeSlot = slot;
    buzz('light');
  };

  const fire = () => {
    if (g.ended || g.paused || !g.player.alive) return;
    const now = Date.now();
    const w = curWeapon();
    if (now < w.reloadUntil) return;
    if (w.overheated) return;
    if (w.ammo <= 0) { startReload(g.activeSlot); return; }
    const rateMs = 1000 / w.stats.rate;
    if (now - w.lastShotAt < rateMs) return;
    w.lastShotAt = now;
    g.lastFireAt = now;
    w.ammo -= 1;
    w.heat += w.stats.heatPerShot;
    if (w.heat >= 100) { w.heat = 100; w.overheated = true; }
    g.session.shots += 1;

    const a = aimPoint(now);
    const hitSomethingIds = new Set();

    if (w.stats.blast > 0) {
      // Rocket: travels to the aim point, then explodes.
      const dist = Math.hypot(a.x - 50, a.y - 92);
      g.rockets.push({
        id: uid(), kind: 'rocket', x0: 50, y0: 92, x1: a.x, y1: a.y,
        t0: now, dur: Math.max(180, dist * 3.2), blast: w.stats.blast, dmg: w.stats.dmg,
      });
      buzz('light');
    } else {
      for (let p = 0; p < w.stats.pellets; p++) {
        const cone = w.stats.pellets > 1 ? 6.5 : 0;
        const px = a.x + (cone ? rand(-cone, cone) : 0);
        const py = a.y + (cone ? rand(-cone * 0.7, cone * 0.7) : 0);
        const target = nearestAt(px, py);
        addTracer(50, 92, target ? target.x : px, target ? target.y : py, tint.color);
        if (target && !target.dead) {
          if (g.mode === 'teams' && target.team === 'ally') {
            addFloater(target.x, target.y - 6, 'FRIENDLY!', '#60a5fa');
            g.hitmarkerUntil = now + 160; g.hitmarkerOk = false;
          } else {
            damageEntity(target, w.stats.dmg, 'player');
            if (!hitSomethingIds.has(target.id)) { g.session.hits += 1; hitSomethingIds.add(target.id); }
            g.hitmarkerUntil = now + 180; g.hitmarkerOk = true;
            buzz('hit');
          }
        }
      }
    }
    if (w.ammo <= 0) startReload(g.activeSlot);
  };

  const useTactical = (tid) => {
    if (g.ended || g.paused || !g.player.alive) return;
    if ((g.tacCounts[tid] || 0) <= 0) return;
    const now = Date.now();
    const a = aimPoint(now);
    if (tid === 'grenade') {
      g.tacCounts[tid] -= 1;
      g.rockets.push({
        id: uid(), kind: 'grenade', x0: 50, y0: 95, x1: a.x, y1: a.y,
        t0: now, dur: 480, blast: 20, dmg: 75,
      });
      buzz('light');
    } else if (tid === 'flash') {
      g.tacCounts[tid] -= 1;
      g.flashOverlayUntil = now + (settings.reducedFlash ? 350 : 650);
      for (const e of g.entities) {
        if (!e.dead && canPlayerHit(e)) e.stunUntil = Math.max(e.stunUntil || 0, now + 3000);
      }
      addFeed('✺ Flashbang! Hostiles stunned');
      buzz('heavy');
    } else if (tid === 'smoke') {
      g.tacCounts[tid] -= 1;
      g.smokeUntil = now + 8000;
      addFeed('☁ Smoke screen up');
      buzz('light');
    }
  };

  /* ---------------- enemy fire ---------------- */
  const enemyShootAtPlayer = (e) => {
    const now = Date.now();
    const tx = STANCE_X[g.player.stance];
    const ty = 84;
    const dist = Math.hypot(tx - e.x, ty - e.y);
    const speed = 62; // %/s — dodgeable
    g.projectiles.push({
      id: uid(), x: e.x, y: e.y,
      vx: ((tx - e.x) / dist) * speed, vy: ((ty - e.y) / dist) * speed,
      targetStance: g.player.stance, dmg: e.dmg, from: e.name, color: '#ff5d5d',
      bornAt: now,
    });
    addTracer(e.x, e.y, tx, ty, '#ff5d5d');
  };

  const botShootBot = (attacker, target) => {
    const hitChance = clamp(0.38 + (g.diff.botSkill - 1) * 0.25, 0.15, 0.75);
    g.pending.push({
      at: Date.now() + 380, type: 'botHit', attackerId: attacker.id, targetId: target.id,
      dmg: attacker.dmg, willHit: Math.random() < hitChance,
    });
  };

  /* ---------------- spawning (solo) ---------------- */
  const soloWaveConfig = (wave) => {
    if (wave % 5 === 0) return { total: 3, boss: true };
    return { total: 4 + wave, boss: false };
  };

  const spawnSolo = (wave) => {
    const cfg = soloWaveConfig(wave);
    g.waveTotal = cfg.total;
    g.waveSpawned = 0;
    if (cfg.boss) {
      const boss = makeBoss(wave, g.diff);
      g.entities.push(boss);
      g.bossAlive = true;
      g.waveSpawned += 1;
      setBanner(`⚠ ${boss.name} INCOMING`, boss.bossDef.desc, 2800);
      buzz('heavy');
    }
  };

  /* ---------------- end match ---------------- */
  const endMatch = (isWin, reason) => {
    if (g.ended) return;
    g.ended = true;
    const now = Date.now();
    const seconds = Math.max(1, Math.round((now - g.startedAt) / 1000));
    let winBonusCredits = 0;
    let winBonusXp = 0;
    if (isWin && !g.aborted) {
      winBonusCredits = Math.round(150 * g.diff.mult);
      winBonusXp = 100;
    }
    const credits = g.session.credits + winBonusCredits;
    const xp = g.session.xp + winBonusXp;

    let podium = null;
    if (g.mode === 'ffa') {
      podium = [
        { name: profile.callsign, kills: g.player.kills, you: true },
        ...(g.allBots || []).map((b) => ({ name: b.name, kills: b.kills || 0, you: false })),
      ].sort((a, b2) => b2.kills - a.kills);
    } else if (g.mode === 'teams') {
      const ally = g.player.kills + (g.allBots || []).filter((b) => b.team === 'ally').reduce((s, b) => s + (b.kills || 0), 0);
      const enemy = (g.allBots || []).filter((b) => b.team === 'enemy').reduce((s, b) => s + (b.kills || 0), 0);
      podium = [
        { name: `${profile.callsign} + ally bots`, kills: ally, you: true },
        { name: 'Enemy team', kills: enemy, you: false },
      ];
    }

    const results = {
      mode: g.mode, difficulty: g.diff.id, fairRules: g.fairRules,
      isWin: !!isWin && !g.aborted, aborted: !!g.aborted, reason: reason || '',
      kills: g.session.soloKills + g.session.botKills,
      soloKills: g.session.soloKills, botKills: g.session.botKills, bossKills: g.session.bossKills,
      deaths: g.player.deaths,
      waveReached: g.mode === 'solo' ? g.wave : 0,
      bestWave: g.mode === 'solo' ? g.wave : 0,
      shots: g.session.shots, hits: g.session.hits,
      seconds, credits, xp, dropsEarned: g.session.drops,
      podium,
      bonusTacticalConsumed: g.bonusConsumed,
    };
    if (!g.endSent) {
      g.endSent = true;
      onEnd(results);
    }
  };

  /* ---------------- game tick ---------------- */
  const tick = () => {
    if (g.paused || g.ended) return;
    const now = Date.now();
    const dt = 0.04;

    // weapons: reload completion + heat cooling
    for (const slot of ['primary', 'secondary']) {
      const w = g.weapons[slot];
      if (w.reloadUntil && now >= w.reloadUntil) {
        w.ammo = w.stats.mag;
        w.reloadUntil = 0;
      }
      if (now - w.lastShotAt > 350) w.heat = Math.max(0, w.heat - 26 * dt * 2.2);
      if (w.overheated && w.heat <= 30) w.overheated = false;
    }
    // auto fire
    if (g.firing && curWeapon().stats.auto) fire();

    // solo wave flow
    if (g.mode === 'solo') {
      if (g.wavePhase === 'fighting') {
        if (g.waveSpawned === 0 && g.waveTotal === 0) {
          spawnSolo(g.wave);
          if (!g.bossAlive) setBanner(`WAVE ${g.wave}`, `${g.waveTotal} drones inbound`, 1600);
        } else if (g.waveSpawned < g.waveTotal && now >= g.nextSpawnAt && g.entities.length < 9) {
          g.entities.push(makeDrone(droneTypeForWave(g.wave), g.wave, g.diff));
          g.waveSpawned += 1;
          g.nextSpawnAt = now + 650;
        }
        const hostilesAlive = g.entities.some((e) => !e.dead);
        if (g.waveSpawned >= g.waveTotal && !hostilesAlive) {
          const bonus = Math.round((40 + g.wave * 10) * g.diff.mult);
          g.session.credits += bonus;
          g.session.xp += 20 + g.wave * 2;
          setBanner(`WAVE ${g.wave} CLEARED`, `+${bonus} LC bonus`, 2200);
          g.wavePhase = 'clearing';
          g.clearUntil = now + 2400;
          buzz('kill');
        }
      } else if (g.wavePhase === 'clearing' && now >= g.clearUntil) {
        g.wave += 1;
        g.wavePhase = 'fighting';
        g.waveSpawned = 0;
        g.waveTotal = 0;
      }
    }

    // entities movement + behaviours
    const smoking = now < g.smokeUntil;
    for (const e of [...g.entities]) {
      if (e.dead) continue;
      const stunned = now < (e.stunUntil || 0);
      if (e.kind === 'drone' || e.kind === 'boss') {
        if (!stunned) {
          if (e.dtype === 'weaver') e.y += Math.sin(now / 300 + e.phase) * 9 * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          e.tilt = clamp(e.vx * 0.9, -22, 22);
          if (e.x < 8 || e.x > 92) e.vx *= -1;
          if (e.y < 12) e.vy = Math.abs(e.vy);
          if (e.y > 64) e.vy = -Math.abs(e.vy);
          e.x = clamp(e.x, 6, 94); e.y = clamp(e.y, 10, 68);
          if (e.behavior === 'blink' && now >= e.blinkAt) {
            addFloater(e.x, e.y, '✦', '#22d3ee');
            e.x = rand(14, 86); e.y = rand(16, 58);
            e.blinkAt = now + rand(1800, 2600);
          }
          if (e.behavior === 'loot') {
            if (Math.random() < 0.02) { e.vx = rand(-14, 14); e.vy = rand(-6, 6); }
          }
        }
        // drone/boss shooting (solo: only at player; also during boss waves)
        if (!stunned && g.player.alive && now >= e.nextShotAt) {
          if (e.behavior === 'rapid') {
            enemyShootAtPlayer(e);
            e.nextShotAt = now + e.shotInt * (smoking ? 1.7 : 1);
          } else if (Math.random() < (smoking ? 0.45 : 0.72)) {
            enemyShootAtPlayer(e);
            e.nextShotAt = now + e.shotInt * rand(0.9, 1.3) * (smoking ? 1.6 : 1);
          } else {
            e.nextShotAt = now + 700;
          }
        }
      } else if (e.kind === 'bot') {
        // bots respawn handled at death; movement between cover points
        if (!stunned) {
          const dx = e.tx - e.x; const dy = e.ty - e.y;
          const dist = Math.hypot(dx, dy);
          if (now < e.movePauseUntil) {
            e.idleUntil = e.idleUntil || 0;
          } else if (dist > 1.5) {
            const sp = 13 * g.diff.droneSpeed;
            e.x += (dx / dist) * sp * dt;
            e.y += (dy / dist) * sp * dt * 0.6;
          } else {
            e.movePauseUntil = now + rand(600, 2200);
            e.tx = rand(10, 90); e.ty = rand(20, 58);
          }
          e.jumpPhase += dt * 2;
        }
        // bot shooting
        if (!stunned && g.player.alive && now >= e.nextShotAt) {
          e.nextShotAt = now + e.shotInt * rand(0.85, 1.2);
          const targets = [];
          if (g.mode === 'teams') {
            const foes = g.entities.filter((x) => x.kind === 'bot' && !x.dead && x.team !== e.team);
            if (e.team === 'enemy' && Math.random() < 0.55) targets.push('player');
            else if (foes.length) targets.push(pick(foes));
            if (!targets.length && e.team === 'enemy') targets.push('player');
          } else {
            // ffa: player or another bot
            const others = g.entities.filter((x) => x.kind === 'bot' && !x.dead && x.id !== e.id);
            if (Math.random() < 0.5 || !others.length) targets.push('player');
            else targets.push(pick(others));
          }
          const t = targets[0];
          if (t === 'player') {
            if (Math.random() < (smoking ? 0.5 : 0.8)) enemyShootAtPlayer(e);
          } else if (t && typeof t === 'object') {
            botShootBot(e, t);
          }
        }
      }
    }

    // pending bot-vs-bot hits
    for (const p of [...g.pending]) {
      if (now < p.at) continue;
      g.pending = g.pending.filter((x) => x !== p);
      const attacker = g.entities.find((e) => e.id === p.attackerId);
      const target = g.entities.find((e) => e.id === p.targetId);
      if (!attacker || !target || target.dead) continue;
      addTracer(attacker.x, attacker.y, target.x, target.y, attacker.color);
      if (p.willHit) damageEntity(target, p.dmg, attacker);
    }

    // enemy orbs
    for (const pr of [...g.projectiles]) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      const travelled = Math.hypot(pr.x - STANCE_X[pr.targetStance], pr.y - 84) < 4 || pr.y >= 84;
      if (travelled) {
        g.projectiles = g.projectiles.filter((x) => x !== pr);
        if (g.player.alive && g.player.stance === pr.targetStance) {
          const missBySmoke = smoking && Math.random() < 0.5;
          if (!missBySmoke) damagePlayer(pr.dmg, pr.from);
          else addFloater(50, 78, 'DODGED!', '#4ade80');
        }
      } else if (pr.y > 98 || pr.x < -5 || pr.x > 105) {
        g.projectiles = g.projectiles.filter((x) => x !== pr);
      }
    }

    // rockets / grenades
    for (const r of [...g.rockets]) {
      const p = clamp((now - r.t0) / r.dur, 0, 1);
      r.cx = r.x0 + (r.x1 - r.x0) * p;
      r.cy = r.y0 + (r.y1 - r.y0) * p - Math.sin(p * Math.PI) * (r.kind === 'grenade' ? 10 : 2);
      if (p >= 1) {
        g.rockets = g.rockets.filter((x) => x !== r);
        explode(r.x1, r.y1, r.blast, r.dmg);
      }
    }

    // bot respawns (ffa/teams): dead bots come back after 2.5s at a fresh spot
    for (const b of (g.allBots || [])) {
      if (b.dead && b.respawnAt && now >= b.respawnAt && !g.entities.includes(b)) {
        b.dead = false; b.hp = b.maxHp; b.x = rand(15, 85); b.y = rand(25, 55);
        b.respawnAt = 0;
        g.entities.push(b);
      }
    }

    // match timer (ffa/teams)
    if (g.mode !== 'solo' && now >= g.matchEndsAt) {
      let playerWins = false;
      if (g.mode === 'ffa') {
        const scores = [{ name: 'you', kills: g.player.kills }, ...(g.allBots || []).map((b) => ({ name: b.name, kills: b.kills || 0 }))];
        scores.sort((a, b) => b.kills - a.kills);
        playerWins = scores[0].name === 'you';
        endMatch(playerWins, playerWins ? 'You topped the podium at time!' : `${scores[0].name} topped the podium`);
      } else {
        const ally = g.player.kills + (g.allBots || []).filter((b) => b.team === 'ally').reduce((s, b) => s + (b.kills || 0), 0);
        const enemy = (g.allBots || []).filter((b) => b.team === 'enemy').reduce((s, b) => s + (b.kills || 0), 0);
        playerWins = ally > enemy;
        endMatch(playerWins, playerWins ? 'Your team wins on eliminations!' : 'Enemy team wins on eliminations');
      }
      return;
    }

    // player respawn
    if (!g.player.alive && g.mode !== 'solo' && now >= g.player.respawnAt) {
      g.player.alive = true;
      g.player.hp = 100;
      addFeed('Back in the fight!');
    }

    // cleanup fx
    g.tracers = g.tracers.filter((t) => t.until > now);
    g.floaters = g.floaters.filter((f) => f.until > now);
    g.feed = g.feed.filter((f) => f.until > now);
    if (g.banner && g.banner.until < now) g.banner = null;

    // laser-sight target detection (for crosshair colour)
    const ap = aimPoint(now);
    g.overTarget = !!nearestAt(ap.x, ap.y);
  };

  const explode = (x, y, blastPct, dmg) => {
    const now = Date.now();
    g.shakeUntil = now + 260;
    if (!settings.reducedFlash) g.flashOverlayUntil = Math.max(g.flashOverlayUntil, now + 180);
    addFloater(x, y - 4, '💥', '#fb923c');
    const { w } = arenaSize.current;
    for (const e of [...g.entities]) {
      if (e.dead) continue;
      const dxPct = Math.abs(e.x - x);
      if (dxPct <= blastPct) {
        const falloff = 1 - (dxPct / blastPct) * 0.5;
        if (g.mode === 'teams' && e.team === 'ally') continue;
        damageEntity(e, dmg * falloff, 'player');
        g.session.hits += 1;
      }
    }
    buzz('heavy');
  };

  // Track bot objects for scoring/respawn even while off-screen dead.
  // killEntity removes dead bots from `entities`; allBots keeps the refs so
  // the tick loop can respawn them and the scoreboard keeps their kills.
  if (!g.allBots) {
    g.allBots = g.entities.filter((e) => e.kind === 'bot');
  }

  // Post-tick bookkeeping effect: ensure dead bots have respawn timers.
  // (Runs every render; cheap.)
  processingBots(g, Date.now());

  /* ---------------- loop + sensors ---------------- */
  useEffect(() => {
    const iv = setInterval(() => {
      tick();
      setTick((t) => t + 1);
    }, 40);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!settings.gyroAim) return undefined;
    let sub = null;
    let cancelled = false;
    (async () => {
      try {
        if (typeof DeviceMotion.requestPermissionAsync === 'function') {
          await DeviceMotion.requestPermissionAsync().catch(() => {});
        }
        if (cancelled) return;
        DeviceMotion.setUpdateInterval(50);
        sub = DeviceMotion.addListener((data) => {
          if (cancelled || touchHeld.current || !data?.rotation) return;
          const { gamma, beta } = data.rotation;
          const gg = gRefSafe().gyroBase;
          if (!gg) {
            gRefSafe().gyroBase = { gamma, beta };
            return;
          }
          const invY = settings.invertGyroY ? -1 : 1;
          const sens = settings.sensitivity;
          gRefSafe().aim.x = clamp(50 + (gamma - gg.gamma) * 0.85 * sens, 6, 94);
          gRefSafe().aim.y = clamp(44 + (beta - gg.beta) * 0.7 * sens * invY, 10, 82);
        });
      } catch { /* sensors unavailable (simulator/web) — touch aim still works */ }
    })();
    return () => { cancelled = true; sub?.remove?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.gyroAim]);

  function gRefSafe() { return G.current; }

  /* ---------------- pause handling ---------------- */
  const shiftTimes = (delta) => {
    const adj = (obj, key) => { if (obj && typeof obj[key] === 'number') obj[key] += delta; };
    adj(g, 'matchEndsAt'); adj(g, 'nextSpawnAt'); adj(g, 'clearUntil'); adj(g, 'smokeUntil'); adj(g, 'flashOverlayUntil');
    adj(g.player, 'respawnAt'); adj(g.player, 'flashUntil');
    for (const s of ['primary', 'secondary']) { adj(g.weapons[s], 'reloadUntil'); adj(g.weapons[s], 'lastShotAt'); }
    for (const e of g.entities.concat(g.allBots || [])) {
      ['nextShotAt', 'flashUntil', 'stunUntil', 'movePauseUntil', 'blinkAt', 'respawnAt'].forEach((k) => adj(e, k));
    }
    for (const p of g.pending) adj(p, 'at');
    for (const r of g.rockets) adj(r, 't0');
    for (const pr of g.projectiles) adj(pr, 'bornAt');
    g.startedAt += delta;
    g.lastFireAt += delta;
  };

  const pauseGame = () => {
    if (g.ended) return;
    g.paused = true;
    g.pauseAt = Date.now();
    g.firing = false;
  };
  const resumeGame = () => {
    if (!g.paused) return;
    const delta = Date.now() - g.pauseAt;
    shiftTimes(delta);
    g.paused = false;
  };
  const restartGame = () => {
    // Mutate the SAME state object so the running interval (which captured
    // `g` from the first render) keeps driving the fresh match.
    const fresh = initGame(profile, setup);
    fresh.allBots = fresh.entities.filter((e) => e.kind === 'bot');
    for (const k of Object.keys(g)) delete g[k];
    Object.assign(g, fresh);
    setTick((t) => t + 1);
  };
  const quitToResults = () => {
    g.aborted = true;
    endMatch(false, 'Match ended by player');
  };

  /* ---------------- touch aiming ---------------- */
  const onArenaTouch = (e) => {
    const loc = e.nativeEvent.locationX ?? e.nativeEvent.changedTouches?.[0]?.locationX;
    const locY = e.nativeEvent.locationY ?? e.nativeEvent.changedTouches?.[0]?.locationY;
    if (loc == null) return;
    const { w, h } = arenaSize.current;
    g.aim.x = clamp((loc / w) * 100, 4, 96);
    g.aim.y = clamp((locY / h) * 100, 6, 88);
    g.touchAim = true;
  };

  /* ---------------- render ---------------- */
  const now = nowSnap;
  const ap = aimPoint(now);
  const smoking = now < g.smokeUntil;
  const boss = g.entities.find((e) => e.kind === 'boss' && !e.dead);
  const reloadPct = activeWeapon.reloadUntil > now
    ? 1 - (activeWeapon.reloadUntil - now) / (activeWeapon.stats.reload * 1000)
    : 0;
  const timeLeft = g.mode === 'solo' ? null : Math.max(0, Math.ceil((g.matchEndsAt - now) / 1000));
  const mmss = timeLeft == null ? '' : `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`;
  const allyScore = g.mode === 'teams'
    ? g.player.kills + (g.allBots || []).filter((b) => b.team === 'ally').reduce((s, b) => s + (b.kills || 0), 0)
    : 0;
  const enemyScore = g.mode === 'teams'
    ? (g.allBots || []).filter((b) => b.team === 'enemy').reduce((s, b) => s + (b.kills || 0), 0)
    : 0;

  const crossColor = activeWeapon.overheated ? '#ef4444' : (activeWeapon.stats.laser && g.overTarget ? '#4ade80' : '#ffffff');
  const leftHanded = settings.leftHanded;
  const kickAmount = clamp(1 - (now - g.lastFireAt) / 140, 0, 1) * (wDef.id === 'rpg' ? 1.4 : 1) * settings.recoil;

  return (
    <View style={styles.root}>
      {/* Background: camera AR or simulated arena */}
      {useCamera ? (
        <CameraView style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.simWall} />
          <View style={styles.simFloor} />
          <View style={styles.simPanel} />
          <View style={[styles.simPanel, { right: 40, top: 120, width: 80 }]} />
          <Text style={styles.simLabel}>
            {cameraPerm && !cameraPerm.granted ? 'Simulated arena — camera is off' : 'Simulated arena'}
          </Text>
        </View>
      )}

      {/* Touch aiming surface */}
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => { arenaSize.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; }}
        onTouchStart={(e) => { touchHeld.current = true; onArenaTouch(e); }}
        onTouchMove={(e) => { touchHeld.current = true; onArenaTouch(e); }}
        onTouchEnd={() => { touchHeld.current = false; }}
      >
        {/* entities */}
        {g.entities.map((e) => <TargetView key={e.id} e={e} now={now} />)}

        {/* bot name plates are inside TargetView; enemy orbs */}
        {g.projectiles.map((pr) => (
          <View key={pr.id} style={[styles.orb, { left: `${pr.x}%`, top: `${pr.y}%` }]} />
        ))}
        {/* rockets / grenades */}
        {g.rockets.map((r) => (
          <Text key={r.id} style={[styles.rocketTxt, { left: `${r.cx ?? r.x0}%`, top: `${r.cy ?? r.y0}%` }]}>
            {r.kind === 'grenade' ? '⬤' : '➤'}
          </Text>
        ))}
        {/* tracers */}
        {g.tracers.map((t) => <TracerLine key={t.id} t={t} size={arenaSize.current} />)}
        {/* floaters */}
        {g.floaters.map((f) => (
          <Text key={f.id} style={[styles.floater, { left: `${f.x}%`, top: `${f.y}%`, color: f.color }]}>{f.text}</Text>
        ))}

        {/* smoke */}
        {smoking && (
          <View style={styles.smokeWrap} pointerEvents="none">
            <View style={styles.smokePuff} /><View style={[styles.smokePuff, { left: 90 }]} /><View style={[styles.smokePuff, { left: 190 }]} />
          </View>
        )}

        {/* crosshair */}
        <View style={[styles.crosshair, { left: `${ap.x}%`, top: `${ap.y}%` }]} pointerEvents="none">
          <View style={[styles.chDot, { backgroundColor: crossColor }]} />
          <View style={[styles.chTick, styles.chUp, { backgroundColor: crossColor }]} />
          <View style={[styles.chTick, styles.chDown, { backgroundColor: crossColor }]} />
          <View style={[styles.chTickH, styles.chLeft, { backgroundColor: crossColor }]} />
          <View style={[styles.chTickH, styles.chRight, { backgroundColor: crossColor }]} />
          {now < g.hitmarkerUntil && (
            <Text style={[styles.hitmarker, { color: g.hitmarkerOk ? '#fbbf24' : '#60a5fa' }]}>✕</Text>
          )}
        </View>
      </View>

      {/* flash / damage overlays */}
      {now < g.flashOverlayUntil && (
        <View style={[styles.flashOverlay, { opacity: settings.reducedFlash ? 0.25 : 0.85 }]} pointerEvents="none" />
      )}
      {now < g.player.flashUntil && (
        <View style={styles.damageVignette} pointerEvents="none" />
      )}
      {(now < g.shakeUntil || g.player.hp < 30) && g.player.alive && (
        <View style={styles.lowHp} pointerEvents="none" />
      )}

      {/* HUD top */}
      <View style={styles.hudTop}>
        <View style={styles.hudLeft}>
          <View style={styles.hpTrack}>
            <View style={[styles.hpFill, { width: `${Math.max(0, (g.player.hp / 100) * 100)}%`, backgroundColor: g.player.hp > 35 ? '#4ade80' : '#ef4444' }]} />
          </View>
          <Text style={styles.hpText}>HP {Math.ceil(g.player.hp)}</Text>
          <View style={styles.stanceRow}>
            <TouchableOpacity style={[styles.stanceBtn, g.player.stance === 0 && styles.stanceOn]} onPress={() => { g.player.stance = 0; }}><Text style={styles.stanceTxt}>◀</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.stanceBtn, g.player.stance === 1 && styles.stanceOn]} onPress={() => { g.player.stance = 1; }}><Text style={{ color: '#fff', fontSize: 12 }}>●</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.stanceBtn, g.player.stance === 2 && styles.stanceOn]} onPress={() => { g.player.stance = 2; }}><Text style={styles.stanceTxt}>▶</Text></TouchableOpacity>
          </View>
        </View>

        <View style={styles.hudCenter}>
          {g.mode === 'solo' ? (
            <>
              <Text style={styles.hudBig}>WAVE {g.wave}</Text>
              <Text style={styles.hudSmall}>{g.entities.length} hostiles · +{g.session.credits} LC</Text>
            </>
          ) : (
            <>
              <Text style={styles.hudBig}>{mmss}</Text>
              <Text style={styles.hudSmall}>
                {g.mode === 'ffa'
                  ? `Kills ${g.player.kills}/${FFA_LIMIT} · +${g.session.credits} LC`
                  : `Ally ${allyScore} — ${enemyScore} Enemy · to ${TEAM_LIMIT}`}
              </Text>
            </>
          )}
        </View>

        <TouchableOpacity style={styles.pauseBtn} onPress={pauseGame}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>❚❚</Text></TouchableOpacity>
      </View>

      {/* boss bar */}
      {boss && (
        <View style={styles.bossBarWrap}>
          <Text style={styles.bossName}>{boss.name} <Text style={{ color: C.muted, fontSize: 11 }}>{boss.bossDef?.desc}</Text></Text>
          <View style={styles.bossTrack}>
            <View style={[styles.bossFill, { width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`, backgroundColor: boss.color }]} />
          </View>
        </View>
      )}

      {/* killfeed */}
      <View style={styles.feedWrap} pointerEvents="none">
        {g.feed.map((f) => <Text key={f.id} style={styles.feedTxt}>{f.text}</Text>)}
      </View>

      {/* wave banner */}
      {g.banner && (
        <View style={styles.bannerWrap} pointerEvents="none">
          <Text style={styles.bannerTitle}>{g.banner.title}</Text>
          {!!g.banner.sub && <Text style={styles.bannerSub}>{g.banner.sub}</Text>}
        </View>
      )}

      {/* camera enable chip */}
      {!useCamera && settings.cameraDefault && (
        <TouchableOpacity style={styles.camChip} onPress={() => requestCameraPerm()}>
          <Text style={styles.camChipTxt}>
            📷 {cameraPerm?.canAskAgain === false ? 'Camera blocked — enable in settings' : 'Enable AR camera'}
          </Text>
        </TouchableOpacity>
      )}

      {/* dead / respawn */}
      {!g.player.alive && g.mode !== 'solo' && (
        <View style={styles.deadOverlay} pointerEvents="none">
          <Text style={styles.deadTitle}>TAGGED OUT</Text>
          <Text style={styles.deadSub}>Respawn in {Math.max(0, Math.ceil((g.player.respawnAt - now) / 1000))}s…</Text>
        </View>
      )}

      {/* heat / reload */}
      {(activeWeapon.heat > 4 || activeWeapon.reloadUntil > now) && (
        <View style={styles.heatWrap}>
          {activeWeapon.reloadUntil > now ? (
            <>
              <Text style={styles.heatTxt}>RELOADING…</Text>
              <View style={styles.heatTrack}><View style={[styles.reloadFill, { width: `${reloadPct * 100}%` }]} /></View>
            </>
          ) : (
            <>
              <Text style={[styles.heatTxt, activeWeapon.overheated && { color: '#ef4444' }]}>
                {activeWeapon.overheated ? 'OVERHEATED!' : 'HEAT'}
              </Text>
              <View style={styles.heatTrack}>
                <View style={[styles.heatFill, { width: `${activeWeapon.heat}%`, backgroundColor: activeWeapon.overheated ? '#ef4444' : '#fb923c' }]} />
              </View>
            </>
          )}
        </View>
      )}

      {/* bottom controls */}
      <View style={styles.bottomHud}>
        <View style={styles.weaponCol}>
          {['primary', 'secondary'].map((slot, i) => {
            const w = g.weapons[slot];
            const def = weaponById(w.id);
            const active = g.activeSlot === slot;
            return (
              <TouchableOpacity
                key={slot}
                style={[styles.weaponBtn, active && styles.weaponBtnOn]}
                onPress={() => swapWeapon(slot)}
              >
                <Text style={styles.weaponBtnTxt}>
                  {i + 1} {def.icon} {def.name.split(' ')[0]} · {w.reloadUntil > now ? '…' : `${w.ammo}/${w.stats.mag}`}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.reloadBtn} onPress={() => startReload(g.activeSlot)}>
            <Text style={styles.reloadTxt}>↻ RELOAD</Text>
          </TouchableOpacity>
          {/* tacticals */}
          <View style={styles.tacRow}>
            {(setup.tacticals || []).map((tid) => {
              const def = TACTICALS.find((t) => t.id === tid);
              const count = g.tacCounts[tid] || 0;
              return (
                <TouchableOpacity key={tid} style={[styles.tacBtn, count <= 0 && styles.tacBtnEmpty]} onPress={() => useTactical(tid)}>
                  <Text style={styles.tacTxt}>{def?.icon} ×{count}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.creditsSession}>+{g.session.credits} LC this match</Text>
        </View>

        <View style={styles.gunCol} pointerEvents="none">
          <GunView weaponId={activeWeapon.id} tintColor={tint.color} kick={kickAmount} aimed={g.aiming} />
        </View>

        <View style={[styles.fireCol, leftHanded && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity
            style={[styles.aimBtn, g.aiming && styles.aimBtnOn]}
            onPressIn={() => { g.aiming = true; g.gyroBase = null; }}
            onPressOut={() => { g.aiming = false; }}
          >
            <Text style={styles.aimTxt}>AIM</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.fireBtn}
            onPressIn={() => { g.firing = true; if (!activeWeapon.stats.auto) fire(); }}
            onPressOut={() => { g.firing = false; }}
          >
            <Text style={styles.fireTxt}>FIRE</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* tactical hint for new players */}
      <Text style={styles.hintLine} pointerEvents="none">
        Drag / tilt to aim · hold FIRE · ◀ ▶ buttons dodge enemy orbs · AIM steadies your sight
      </Text>

      {/* pause overlay */}
      {g.paused && (
        <View style={styles.pauseOverlay}>
          <Text style={styles.pauseTitle}>PAUSED</Text>
          <TouchableOpacity style={styles.pauseMenuBtn} onPress={resumeGame}><Text style={styles.pauseMenuTxt}>▶ Resume</Text></TouchableOpacity>
          <TouchableOpacity style={styles.pauseMenuBtn} onPress={restartGame}><Text style={styles.pauseMenuTxt}>↻ Restart match</Text></TouchableOpacity>
          <TouchableOpacity style={styles.pauseMenuBtn} onPress={() => { resumeGame(); setTimeout(quitToResults, 60); }}>
            <Text style={[styles.pauseMenuTxt, { color: '#fca5a5' }]}>End match (keep your kills' rewards)</Text>
          </TouchableOpacity>
          <Text style={styles.pauseNote}>Sensitivity: {settings.sensitivity.toFixed(1)}× — change it in Settings between matches.</Text>
        </View>
      )}
    </View>
  );
}

/* Bots removed by killEntity are tracked in g.allBots; give them respawn timers,
   and reinsert them via the tick loop's respawn step. */
function processingBots(g, now) {
  if (!g.allBots) return;
  for (const b of g.allBots) {
    if (b.dead && !b.respawnAt) b.respawnAt = now + 2500;
  }
}

function TracerLine({ t, size }) {
  const { w, h } = size;
  const x1 = (t.x1 / 100) * w; const y1 = (t.y1 / 100) * h;
  const x2 = (t.x2 / 100) * w; const y2 = (t.y2 / 100) * h;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', left: x1, top: y1, width: len, height: 3, borderRadius: 2,
        backgroundColor: t.color, opacity: 0.85,
        transform: [{ rotate: `${ang}deg` }], transformOrigin: '0% 50%',
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  simWall: { position: 'absolute', left: 0, right: 0, top: 0, height: '68%', backgroundColor: '#151530' },
  simFloor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '32%', backgroundColor: '#0a0a1e', borderTopWidth: 3, borderTopColor: '#8b5cf6' },
  simPanel: {
    position: 'absolute', left: 30, top: 90, width: 90, height: 150, borderRadius: 12,
    backgroundColor: 'rgba(139,92,246,0.13)', borderWidth: 1.5, borderColor: 'rgba(139,92,246,0.45)',
  },
  simLabel: { position: 'absolute', top: 120, alignSelf: 'center', color: 'rgba(255,255,255,0.35)', fontWeight: '800', fontSize: 13, letterSpacing: 1 },
  orb: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: '#ff5d5d', marginLeft: -8, marginTop: -8, borderWidth: 2, borderColor: '#fff' },
  rocketTxt: { position: 'absolute', color: '#fb923c', fontSize: 22, marginLeft: -10, marginTop: -12 },
  floater: { position: 'absolute', fontSize: 15, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 4, marginLeft: -14 },
  smokeWrap: { position: 'absolute', bottom: 90, left: 0, right: 0, alignItems: 'center' },
  smokePuff: { position: 'absolute', width: 130, height: 60, borderRadius: 40, backgroundColor: 'rgba(180,180,200,0.28)' },
  crosshair: { position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22 },
  chDot: { position: 'absolute', left: 20, top: 20, width: 4, height: 4, borderRadius: 2 },
  chTick: { position: 'absolute', left: 20, width: 4, height: 12, borderRadius: 2 },
  chUp: { top: 0 }, chDown: { bottom: 0 },
  chTickH: { position: 'absolute', top: 20, width: 12, height: 4, borderRadius: 2 },
  chLeft: { left: 0 }, chRight: { right: 0 },
  hitmarker: { position: 'absolute', left: 8, top: 4, fontSize: 26, fontWeight: '900' },
  flashOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#fff' },
  damageVignette: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: 10, borderColor: 'rgba(239,68,68,0.55)' },
  lowHp: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: 16, borderColor: 'rgba(239,68,68,0.28)' },
  hudTop: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', padding: 12, paddingTop: 44, alignItems: 'flex-start' },
  hudLeft: { width: 128 },
  hpTrack: { height: 14, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.6)', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  hpFill: { height: '100%', borderRadius: 8 },
  hpText: { color: '#fff', fontWeight: '900', fontSize: 13, marginTop: 3, textShadowColor: '#000', textShadowRadius: 4 },
  stanceRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  stanceBtn: { width: 36, height: 32, borderRadius: 9, backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  stanceOn: { backgroundColor: '#8b5cf6', borderColor: '#8b5cf6' },
  stanceTxt: { color: '#fff', fontSize: 14, fontWeight: '900' },
  hudCenter: { flex: 1, alignItems: 'center' },
  hudBig: { color: '#fff', fontSize: 22, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 6, letterSpacing: 1 },
  hudSmall: { color: '#d8b4fe', fontSize: 12.5, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 4 },
  pauseBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  bossBarWrap: { position: 'absolute', top: 118, left: 30, right: 30, alignItems: 'center' },
  bossName: { color: '#fff', fontWeight: '900', fontSize: 15, textShadowColor: '#000', textShadowRadius: 5, marginBottom: 4, textAlign: 'center' },
  bossTrack: { width: '100%', height: 12, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.6)', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  bossFill: { height: '100%' },
  feedWrap: { position: 'absolute', top: 150, right: 12, alignItems: 'flex-end' },
  feedTxt: { color: '#fde68a', fontSize: 12, fontWeight: '800', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginBottom: 4, overflow: 'hidden' },
  bannerWrap: { position: 'absolute', top: '34%', left: 0, right: 0, alignItems: 'center' },
  bannerTitle: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 2, textShadowColor: '#8b5cf6', textShadowRadius: 12, textAlign: 'center' },
  bannerSub: { color: '#fde68a', fontSize: 14, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 5, marginTop: 4, textAlign: 'center' },
  camChip: { position: 'absolute', top: 118, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.65)', borderWidth: 1, borderColor: '#8b5cf6', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 },
  camChipTxt: { color: '#d8b4fe', fontWeight: '800', fontSize: 13 },
  deadOverlay: { position: 'absolute', top: '38%', left: 0, right: 0, alignItems: 'center' },
  deadTitle: { color: '#f87171', fontSize: 34, fontWeight: '900', letterSpacing: 3, textShadowColor: '#000', textShadowRadius: 8 },
  deadSub: { color: '#fff', fontSize: 15, fontWeight: '800', textShadowColor: '#000', textShadowRadius: 5 },
  heatWrap: { position: 'absolute', bottom: 238, alignSelf: 'center', alignItems: 'center', width: 180 },
  heatTxt: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 3, textShadowColor: '#000', textShadowRadius: 4 },
  heatTrack: { width: '100%', height: 8, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.6)', overflow: 'hidden' },
  heatFill: { height: '100%' },
  reloadFill: { height: '100%', backgroundColor: '#22d3ee' },
  bottomHud: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'flex-end', padding: 12, paddingBottom: 26 },
  weaponCol: { width: 132, gap: 6 },
  weaponBtn: { backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 8 },
  weaponBtnOn: { borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.45)' },
  weaponBtnTxt: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  reloadBtn: { backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', borderRadius: 10, paddingVertical: 7, alignItems: 'center' },
  reloadTxt: { color: '#fff', fontSize: 12, fontWeight: '900' },
  tacRow: { flexDirection: 'row', gap: 6 },
  tacBtn: { backgroundColor: 'rgba(120,53,15,0.75)', borderWidth: 1, borderColor: '#f59e0b', borderRadius: 10, paddingVertical: 7, paddingHorizontal: 10 },
  tacBtnEmpty: { opacity: 0.35 },
  tacTxt: { color: '#fff', fontSize: 12, fontWeight: '900' },
  creditsSession: { color: '#fbbf24', fontSize: 11.5, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 4 },
  gunCol: { flex: 1, alignItems: 'center', marginBottom: -18 },
  fireCol: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  aimBtn: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(34,211,238,0.25)', borderWidth: 2, borderColor: '#22d3ee', alignItems: 'center', justifyContent: 'center' },
  aimBtnOn: { backgroundColor: 'rgba(34,211,238,0.6)' },
  aimTxt: { color: '#fff', fontWeight: '900', fontSize: 15 },
  fireBtn: { width: 94, height: 94, borderRadius: 47, backgroundColor: 'rgba(217,70,239,0.35)', borderWidth: 3, borderColor: '#d946ef', alignItems: 'center', justifyContent: 'center' },
  fireTxt: { color: '#fff', fontWeight: '900', fontSize: 19, letterSpacing: 1 },
  hintLine: { position: 'absolute', bottom: 4, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.55)', fontSize: 10.5, fontWeight: '700' },
  pauseOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(4,4,12,0.88)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  pauseTitle: { color: '#fff', fontSize: 32, fontWeight: '900', letterSpacing: 4, marginBottom: 22 },
  pauseMenuBtn: { width: '85%', backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginBottom: 12 },
  pauseMenuTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  pauseNote: { color: '#9a9ac4', fontSize: 13, marginTop: 10, textAlign: 'center' },
});
