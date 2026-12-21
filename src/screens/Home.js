import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle, Bar, creditsText } from '../components/ui.js';
import { rankForXp } from '../data/game.js';
import { missionProgress, dropsLeftToday } from '../lib/profile.js';

export default function Home({ profile, onUpdate, go, startMatch }) {
  const rank = rankForXp(profile.xp);
  const { mission, value, done } = missionProgress(profile);
  const drops = dropsLeftToday(profile);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.callsign);

  const saveName = () => {
    const name = nameDraft.trim().slice(0, 16) || 'Recruit';
    onUpdate({ ...profile, callsign: name });
    setEditingName(false);
  };

  return (
    <Screen>
      {/* Header / identity */}
      <View style={styles.hero}>
        <Text style={styles.logo}>NEIGHBORHOOD WARS <Text style={styles.logoAccent}>AR: INFINITY</Text></Text>
        <Text style={styles.tagline}>Your phone is the blaster. Your space is the arena. Virtual combat only — play privately and stay put.</Text>
        {editingName ? (
          <View style={styles.nameRow}>
            <TextInput
              style={styles.nameInput}
              value={nameDraft}
              onChangeText={setNameDraft}
              autoFocus
              maxLength={16}
              placeholder="Callsign"
              placeholderTextColor={C.muted}
              returnKeyType="done"
              onSubmitEditing={saveName}
            />
            <GhostButton title="Save" onPress={saveName} style={styles.nameBtn} />
          </View>
        ) : (
          <Text style={styles.callsign} onPress={() => { setNameDraft(profile.callsign); setEditingName(true); }}>
            “{profile.callsign}” <Text style={styles.tapHint}>✎ tap to edit</Text>
          </Text>
        )}
        <View style={styles.walletRow}>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>CREDITS</Text>
            <Text style={styles.walletValue}>{creditsText(profile.credits)}</Text>
          </View>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>RANK</Text>
            <Text style={styles.walletValue}>{rank.name}</Text>
          </View>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>SUPPLY DROPS</Text>
            <Text style={[styles.walletValue, drops > 0 && { color: C.amber }]}>
              {drops} left today
            </Text>
          </View>
        </View>
        <View style={styles.walletRow}>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>RESEARCH PTS</Text>
            <Text style={[styles.walletValue, { color: C.cyan }]}>{profile.researchPoints || 0} RP</Text>
          </View>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>COMPONENTS</Text>
            <Text style={[styles.walletValue, { color: C.pink }]}>{profile.components || 0}</Text>
          </View>
          <View style={styles.walletChip}>
            <Text style={styles.walletLabel}>CAMPAIGN</Text>
            <Text style={styles.walletValue}>{Object.keys(profile.campaignCompleted || {}).length}/12 done</Text>
          </View>
        </View>
        <View style={{ marginTop: 12 }}>
          <Bar value={rank.progress} color={C.accent2} height={9} />
          <Text style={styles.xpText}>
            {profile.xp.toLocaleString()} XP{rank.next ? ` · next rank at ${rank.next.xp.toLocaleString()} XP (${rank.next.name})` : ' · max rank'}
          </Text>
        </View>
      </View>

      {/* Modes */}
      <SectionTitle>Play</SectionTitle>
      <Card>
        <Text style={styles.modeTitle}>🛸 Solo — Drone Waves</Text>
        <Text style={styles.modeDesc}>
          Waves of drones invade your space. A boss arrives every 5 waves. How deep can you go?
        </Text>
        <PrimaryButton title="▶  START SOLO" onPress={() => startMatch('solo')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>⚔ Free For All <Text style={styles.modeSub}>4 players · vs bots</Text></Text>
        <Text style={styles.modeDesc}>
          Everyone against everyone, face to face. First to the score limit (or highest at time) wins the podium.
        </Text>
        <PrimaryButton title="▶  START FREE FOR ALL" color="#0ea5e9" onPress={() => startMatch('ffa')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>🛡 Teams 3v3 <Text style={styles.modeSub}>6 players · you + 2 ally bots vs 3 enemy bots</Text></Text>
        <Text style={styles.modeDesc}>
          Work with your squad. Ally bots fight beside you — friendly fire is off by default.
        </Text>
        <PrimaryButton title="▶  START TEAMS" color="#22c55e" onPress={() => startMatch('teams')} />
      </Card>

      <Card>
        <Text style={styles.modeTitle}>🧟 Zombie Horde</Text>
        <Text style={styles.modeDesc}>
          Shamblers walk you down — aim high for double-damage headshots. Wave clears pay bonus RP.
        </Text>
        <PrimaryButton title="▶  SURVIVE THE HORDE" color="#65a30d" onPress={() => startMatch('zombie')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>⬢ Core Defense</Text>
        <Text style={styles.modeDesc}>
          Defend the Core (300 HP) for 90 seconds. Raiders and zombies attack it directly — hold the line.
        </Text>
        <PrimaryButton title="▶  DEFEND THE CORE" color="#0284c7" onPress={() => startMatch('core')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>♛ Boss Rush</Text>
        <Text style={styles.modeDesc}>
          Five bosses back-to-back with escorts. Each kill drops a Supply Drop + RP + Components.
        </Text>
        <PrimaryButton title="▶  START BOSS RUSH" color="#9333ea" onPress={() => startMatch('bossrush')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>🤝 Co-op vs Swarm <Text style={styles.modeSub}>you + 2 ally bots</Text></Text>
        <Text style={styles.modeDesc}>
          Ally bots fight beside you through drone waves and boss fights. Tagged-out fighters respawn — the run only ends when you call it.
        </Text>
        <PrimaryButton title="▶  START CO-OP" color="#059669" onPress={() => startMatch('coop')} />
      </Card>
      <Card>
        <Text style={styles.modeTitle}>⏱ Time Attack &amp; Training</Text>
        <Text style={styles.modeDesc}>
          60-second speed run (15+ tags to win), or the Training Room: endless targets, no rewards, unlimited respawns — perfect for testing new builds.
        </Text>
        <View style={styles.menuGrid}>
          <GhostButton title="⏱ Time Attack" style={styles.menuBtn} onPress={() => startMatch('timeattack')} />
          <GhostButton title="🎯 Training Room" style={styles.menuBtn} onPress={() => startMatch('training')} />
        </View>
      </Card>

      {/* Daily mission */}
      <SectionTitle>Daily Mission</SectionTitle>
      <Card>
        <Text style={styles.modeTitle}>🎯 {mission.text.replace('{n}', mission.target)}</Text>
        <View style={{ marginVertical: 10 }}>
          <Bar value={value / mission.target} color={done ? C.green : C.cyan} height={10} />
        </View>
        <Text style={styles.modeDesc}>
          Progress {Math.min(value, mission.target)} / {mission.target} · Reward {mission.reward} LC + Supply Drop
          {done ? (profile.missionClaimed ? ' · Claimed ✓' : ' · Complete! Claim it below.') : ''}
        </Text>
        {done && !profile.missionClaimed && (
          <GhostButton
            title={`CLAIM ${mission.reward} LC + DROP`}
            onPress={() => onUpdate({
              ...profile,
              credits: profile.credits + mission.reward,
              stats: { ...profile.stats, creditsEarned: profile.stats.creditsEarned + mission.reward },
              missionClaimed: true,
              dropsToday: Math.min(10, (profile.dropsToday || 0) + 1),
              dropDayKey: profile.dropDayKey,
            })}
          />
        )}
      </Card>

      {/* Menu grid */}
      <SectionTitle>Base</SectionTitle>
      <View style={styles.menuGrid}>
        <GhostButton title="🏛 Command Center" style={styles.menuBtn} onPress={() => go('hq')} />
        <GhostButton title="🔫 Armory (Gunsmith)" style={styles.menuBtn} onPress={() => go('gunsmith')} />
        <GhostButton title="🧪 Weapon Lab" style={styles.menuBtn} onPress={() => go('lab')} />
        <GhostButton title="🔬 Research Lab" style={styles.menuBtn} onPress={() => go('research')} />
        <GhostButton title="🚁 Hangar" style={styles.menuBtn} onPress={() => go('hangar')} />
        <GhostButton title="📜 Campaign" style={styles.menuBtn} onPress={() => go('campaign')} />
        <GhostButton title="📦 Supply Drops" style={styles.menuBtn} onPress={() => go('supply')} />
        <GhostButton title="🏆 Stats & Awards" style={styles.menuBtn} onPress={() => go('meta')} />
        <GhostButton title="⚙ Settings" style={styles.menuBtn} onPress={() => go('settings')} />
        <GhostButton title="❓ How to Play" style={styles.menuBtn} onPress={() => go('howto')} />
      </View>

      <Text style={styles.footerNote}>
        INFINITY build: campaign operations, Weapon Lab components & blueprints, a Research tree, support drones,
        zombie horde, core defense, boss rush and an interactive HQ. All progression is earned by playing.
        Online private rooms still need a backend — every bot match here is labelled honestly as vs bots.
        Combat is entirely virtual: no physical weapons, nothing leaves your device.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: C.panel, borderWidth: 1, borderColor: C.line,
    borderRadius: 18, padding: 20, marginBottom: 6,
  },
  logo: { color: C.text, fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  logoAccent: { color: C.accent2 },
  tagline: { color: C.muted, fontSize: 14, marginTop: 4, marginBottom: 10 },
  callsign: { color: C.cyan, fontSize: 17, fontWeight: '800' },
  tapHint: { color: C.muted, fontSize: 12, fontWeight: '600' },
  nameRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  nameInput: {
    flex: 1, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line,
    borderRadius: 10, color: C.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16,
  },
  nameBtn: { paddingVertical: 10 },
  walletRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  walletChip: {
    flex: 1, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line,
    borderRadius: 12, padding: 10, alignItems: 'center',
  },
  walletLabel: { color: C.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  walletValue: { color: C.text, fontSize: 15, fontWeight: '900', marginTop: 3 },
  xpText: { color: C.muted, fontSize: 12, marginTop: 6 },
  modeTitle: { color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 4 },
  modeSub: { color: C.muted, fontSize: 12, fontWeight: '700' },
  modeDesc: { color: C.muted, fontSize: 14, lineHeight: 20, marginBottom: 14 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  menuBtn: { flexBasis: '47%', flexGrow: 1 },
  footerNote: { color: C.muted, fontSize: 12, lineHeight: 17, marginTop: 22 },
});
