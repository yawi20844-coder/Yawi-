import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle, Chip, Toggle } from '../components/ui.js';
import { DIFFICULTIES, TACTICALS, weaponById } from '../data/game.js';

const MODE_INFO = {
  solo: {
    title: 'Solo — Drone Waves',
    desc: 'Fight escalating drone waves in your space. Boss every 5 waves. Survive as deep as you can — death ends the run, wave bonuses stack up.',
    players: '1 player',
  },
  ffa: {
    title: 'Free For All — vs Bots',
    desc: 'You + 3 bot rivals in one arena. Everyone targets everyone. First to 10 eliminations wins; most eliminations at the 3:00 timer wins.',
    players: '4 players (you + 3 bots)',
  },
  teams: {
    title: 'Teams 3v3 — vs Enemy Bots',
    desc: 'You + 2 ally bots vs 3 enemy bots. Ally bots fight beside you and can score for the team. First team to 15 eliminations, or higher at time, wins.',
    players: '6 players (3v3)',
  },
  coop: {
    title: 'Co-op — Squad vs the Swarm',
    desc: 'You + 2 ally bots against escalating drone waves (boss every 5 waves). Tagged-out fighters respawn after 3s — the swarm never stops, so co-op runs end when you choose. Friendly fire off.',
    players: '3 players (you + 2 ally bots)',
  },
  zombie: {
    title: 'Zombie Horde',
    desc: 'Shamblers rise from the edges and walk you down. Headshots (top of the head) deal double damage. Survive the waves — a corrupted boss lumbers in every 5 waves. Wave clears pay bonus RP.',
    players: '1 player',
  },
  core: {
    title: 'Core Defense',
    desc: 'A virtual Core (300 HP) sits in your arena. Drone raiders and zombies attack it directly — defend it for 90 seconds. If the Core falls (or you are tagged out), the run ends.',
    players: '1 player',
  },
  bossrush: {
    title: 'Boss Rush',
    desc: 'Five bosses back-to-back, each with two escort drones. Destroy all five to clear Boss Rush. Every boss pays a Supply Drop, +2 RP and +2 Components.',
    players: '1 player',
  },
  timeattack: {
    title: 'Time Attack — 60 Seconds',
    desc: 'One minute, endless drones. Tag 15+ to win. Pure speed — bring a high-rate weapon and keep moving your aim, not your body.',
    players: '1 player',
  },
  training: {
    title: 'Training Room',
    desc: 'Endless practice targets with unlimited respawns. No credits, XP or drops — just reps. Perfect for testing burst/charge/energy weapons and new components.',
    players: '1 player',
  },
  campaign: {
    title: 'Campaign Mission',
    desc: 'Story operations with sequential objectives and real rewards (credits, Research Points, Components).',
    players: '1 player',
  },
};

export default function Setup({ profile, onUpdate, mode, onStart, back, go }) {
  const info = MODE_INFO[mode] || MODE_INFO.solo;
  const [difficulty, setDifficulty] = useState('pro');
  const [fairRules, setFairRules] = useState(false);
  const [tacticals, setTacticals] = useState(profile.tacticals || ['grenade', 'flash']);
  const [safe1, setSafe1] = useState(false);
  const [safe2, setSafe2] = useState(false);
  const [safe3, setSafe3] = useState(false);
  const ready =
    safe1 && safe2 && safe3 && tacticals.length > 0 &&
    profile.unlockedGuns.includes(profile.primaryGun);

  const toggleTactical = (id) => {
    setTacticals((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= 2) return [cur[1], id];
      return [...cur, id];
    });
  };

  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>{info.title}</SectionTitle>

      <Card>
        <Text style={styles.desc}>{info.desc}</Text>
        <Text style={styles.meta}>Players: {info.players}</Text>
        <Text style={styles.meta}>
          Loadout: Primary {weaponById(profile.primaryGun).icon} {weaponById(profile.primaryGun).name} · Secondary{' '}
          {weaponById(profile.secondaryGun).icon} {weaponById(profile.secondaryGun).name}
        </Text>
        <GhostButton
          title="Change loadout in Gunsmith"
          onPress={() => onUpdate({ ...profile, _goGunsmithAfterSetup: true })}
          style={{ marginTop: 10 }}
        />
      </Card>

      <SectionTitle>Difficulty</SectionTitle>
      <View style={styles.chipRow}>
        {DIFFICULTIES.map((d) => (
          <Chip key={d.id} label={d.name} active={difficulty === d.id} onPress={() => setDifficulty(d.id)} />
        ))}
      </View>
      <Text style={styles.hint}>{DIFFICULTIES.find((d) => d.id === difficulty)?.desc}</Text>

      <SectionTitle>Armory Rules</SectionTitle>
      <Card>
        <Toggle
          value={fairRules}
          onChange={setFairRules}
          label="Base Stats — Fair Play"
          desc="OFF: your attachments, Weapon Lab components, mastery and research count. ON: everyone (including bots) uses base gun stats, so a new player is never outgunned by upgrades."
        />
      </Card>

      <SectionTitle>Tacticals (pick 2)</SectionTitle>
      {TACTICALS.map((t) => {
        const active = tacticals.includes(t.id);
        return (
          <Card key={t.id} style={styles.tactCard}>
            <View style={styles.tactRow}>
              <Text style={styles.tactIcon}>{t.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.tactName}>{t.name} <Text style={{ color: C.muted }}>×{t.count} / match</Text></Text>
                <Text style={styles.tactDesc}>Throws a {t.desc}</Text>
              </View>
              <Chip label={active ? 'Equipped ✓' : 'Equip'} active={active} onPress={() => toggleTactical(t.id)} />
            </View>
          </Card>
        );
      })}
      {!!profile.bonusTacticals && (
        <Text style={styles.hint}>+{profile.bonusTacticals} bonus tactical charge(s) from Supply Drops will apply this match.</Text>
      )}

      <SectionTitle>Safety Check</SectionTitle>
      <Card>
        <Toggle
          value={safe1}
          onChange={setSafe1}
          label="Play area cleared"
          desc="Private indoor space or enclosed yard. No stairs, traffic, water, or fragile objects nearby."
        />
        <Toggle
          value={safe2}
          onChange={setSafe2}
          label="I will stay in one spot"
          desc="Turn to aim — do not walk, run, or jump while looking through the camera."
        />
        <Toggle
          value={safe3}
          onChange={setSafe3}
          label="Good light, clear view"
          desc="Well-lit space so the camera and targets stay visible. Stop if anything changes around you."
        />
      </Card>

      <PrimaryButton
        title={ready ? '▶  ENTER ARENA' : 'Complete the safety check to start'}
        disabled={!ready}
        onPress={() => onStart({ mode, difficulty, fairRules, tacticals })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 8 },
  desc: { color: C.text, fontSize: 15, lineHeight: 22 },
  meta: { color: C.muted, fontSize: 13.5, marginTop: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginBottom: 8 },
  hint: { color: C.muted, fontSize: 13, lineHeight: 18, marginBottom: 6 },
  tactCard: { paddingVertical: 12 },
  tactRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tactIcon: { color: C.amber, fontSize: 24, width: 32, textAlign: 'center' },
  tactName: { color: C.text, fontSize: 16, fontWeight: '800' },
  tactDesc: { color: C.muted, fontSize: 13, marginTop: 2 },
});
