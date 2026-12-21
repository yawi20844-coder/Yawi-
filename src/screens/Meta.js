import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C } from '../theme.js';
import {
  Screen, Card, PrimaryButton, GhostButton, SectionTitle, Toggle, StatCell, creditsText, Bar, Chip,
} from '../components/ui.js';
import { rankForXp, WEAPONS } from '../data/game.js';
import { ACHIEVEMENTS } from '../lib/profile.js';

/* ---------------- Stats & Achievements ---------------- */
export function StatsScreen({ profile, back }) {
  const s = profile.stats;
  const rank = rankForXp(profile.xp);
  const accuracy = s.shotsFired > 0 ? Math.min(100, Math.round((s.shotsHit / Math.max(1, s.shotsFired)) * 100)) : 0;
  const unlocked = ACHIEVEMENTS.filter((a) => a.test(s, profile));
  const totalEliminations = s.soloKills + s.botKills + (s.zombieKills || 0);

  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>Career Stats</SectionTitle>
      <Card>
        <Text style={styles.callsignLine}>
          “{profile.callsign}” · <Text style={{ color: C.cyan }}>{rank.name}</Text> · {creditsText(profile.credits)}
        </Text>
        <Bar value={rank.progress} color={C.accent2} height={8} />
        <Text style={styles.mutedSmall}>{profile.xp.toLocaleString()} XP lifetime</Text>
      </Card>
      <Card>
        <View style={styles.statRow}>
          <StatCell label="Matches" value={s.matches} />
          <StatCell label="Wins" value={s.wins} color={C.green} />
          <StatCell label="Eliminations" value={totalEliminations} />
        </View>
        <View style={styles.statRow}>
          <StatCell label="Solo kills" value={s.soloKills} />
          <StatCell label="Bot kills" value={s.botKills} />
          <StatCell label="Bosses" value={s.bossKills} color="#fb923c" />
        </View>
        <View style={styles.statRow}>
          <StatCell label="Zombies" value={s.zombieKills || 0} color="#65a30d" />
          <StatCell label="Research pts" value={`${profile.researchPoints || 0} RP`} color={C.cyan} />
          <StatCell label="Components" value={profile.components || 0} color={C.pink} />
        </View>
        <View style={styles.statRow}>
          <StatCell label="Best wave" value={s.bestWave} color={C.cyan} />
          <StatCell label="Accuracy" value={`${accuracy}%`} color={accuracy >= 50 ? C.green : C.text} />
          <StatCell label="Credits earned" value={s.creditsEarned.toLocaleString()} color={C.amber} />
        </View>
        <Text style={styles.mutedSmall}>
          Shots {s.shotsHit}/{s.shotsFired} · Total waves survived {s.waves}
        </Text>
      </Card>

      <SectionTitle>Achievements ({unlocked.length}/{ACHIEVEMENTS.length})</SectionTitle>
      {ACHIEVEMENTS.map((a) => {
        const got = a.test(s, profile);
        return (
          <Card key={a.id} style={[styles.achCard, !got && styles.achLocked]}>
            <Text style={styles.achName}>{got ? '🏆' : '○'} {a.name}</Text>
            <Text style={styles.achDesc}>{a.desc}</Text>
          </Card>
        );
      })}
      <Text style={styles.mutedSmall}>Achievements unlock automatically from your real match stats.</Text>
    </Screen>
  );
}

/* ---------------- Settings ---------------- */
export function SettingsScreen({ profile, onUpdate, back, onReset }) {
  const s = profile.settings;
  const set = (patch) => onUpdate({ ...profile, settings: { ...s, ...patch } });

  const sensStep = (dir) => {
    const next = Math.round((Math.min(2.2, Math.max(0.4, s.sensitivity + dir * 0.2))) * 10) / 10;
    set({ sensitivity: next });
  };

  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>Settings</SectionTitle>

      <Card>
        <Text style={styles.groupTitle}>Aiming</Text>
        <Toggle
          value={s.gyroAim}
          onChange={(v) => set({ gyroAim: v })}
          label="Gyro aiming"
          desc="Tilt your phone to move the crosshair (AR mode). Touch-drag aiming always works too."
        />
        <Toggle
          value={s.invertGyroY}
          onChange={(v) => set({ invertGyroY: v })}
          label="Invert gyro vertical"
          desc="Flip tilt up/down if it feels backwards on your device."
        />
        <View style={styles.sensRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Aim sensitivity</Text>
            <Text style={styles.mutedSmall}>Higher = crosshair moves further for the same tilt/drag.</Text>
          </View>
          <GhostButton title="−" onPress={() => sensStep(-1)} style={styles.stepBtn} />
          <Text style={styles.sensVal}>{s.sensitivity.toFixed(1)}×</Text>
          <GhostButton title="+" onPress={() => sensStep(1)} style={styles.stepBtn} />
        </View>
        <Toggle
          value={s.cameraDefault}
          onChange={(v) => set({ cameraDefault: v })}
          label="AR camera background"
          desc="Show your room through the rear camera in matches. Off = simulated arena (still fully playable)."
        />
      </Card>

      <Card>
        <Text style={styles.groupTitle}>Comfort & Accessibility</Text>
        <Toggle
          value={s.reducedFlash}
          onChange={(v) => set({ reducedFlash: v })}
          label="Reduced flash"
          desc="Photosensitivity mode: flashbangs, explosions and damage flashes are softened."
        />
        <Toggle
          value={s.leftHanded}
          onChange={(v) => set({ leftHanded: v })}
          label="Left-handed controls"
          desc="Swaps the AIM and FIRE button sides."
        />
        <Toggle
          value={s.haptics}
          onChange={(v) => set({ haptics: v })}
          label="Haptics"
          desc="Vibration feedback for shots, hits and eliminations."
        />
        <View style={styles.sensRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowLabel}>Gun recoil</Text>
            <Text style={styles.mutedSmall}>How much the blaster kicks when firing.</Text>
          </View>
          <GhostButton title="−" onPress={() => set({ recoil: Math.max(0, Math.round((s.recoil - 0.25) * 100) / 100) })} style={styles.stepBtn} />
          <Text style={styles.sensVal}>{s.recoil.toFixed(2)}×</Text>
          <GhostButton title="+" onPress={() => set({ recoil: Math.min(2, Math.round((s.recoil + 0.25) * 100) / 100) })} style={styles.stepBtn} />
        </View>
      </Card>

      <Card>
        <Text style={styles.groupTitle}>Graphics & Performance</Text>
        <View style={styles.chipRow2}>
          {[['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].map(([id, label]) => (
            <Chip key={id} label={label} active={(s.graphicsPreset || 'high') === id} onPress={() => set({ graphicsPreset: id })} />
          ))}
        </View>
        <Text style={styles.mutedSmall}>
          High: full-rate simulation + full effects. Medium: slightly lower update rate, fewer effects.
          Low: lowest update rate, minimal effects, no screen shake — best for older phones and battery saving.
          Applies next match. If a device still struggles mid-match, effects step down automatically
          (announced in the killfeed) — gameplay, damage and hit chances never change.
        </Text>
        <Toggle
          value={s.showFpsCounter}
          onChange={(v) => set({ showFpsCounter: v })}
          label="Show FPS counter"
          desc="Live frames-per-second + active effects level, top-right in matches. Handy for checking the Graphics preset on your device."
        />
      </Card>

      <Card>
        <Text style={styles.groupTitle}>Danger Zone</Text>
        <Text style={styles.mutedSmall}>
          Resetting erases your callsign, credits, unlocks, rank XP, stats and settings on this device. This cannot be undone.
        </Text>
        <PrimaryButton
          title="RESET ALL PROGRESS"
          color="#b91c1c"
          onPress={onReset}
          style={{ marginTop: 12 }}
        />
      </Card>
    </Screen>
  );
}

/* ---------------- How to Play ---------------- */
export function HowToScreen({ back }) {
  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>How to Play</SectionTitle>

      {[
        ['1 · Set up safely', 'Play only in a private indoor space or enclosed yard. Clear trip hazards, stay in one spot, and keep good light. Never point your phone at people who are not playing.'],
        ['2 · Aim', 'AR mode: tilt your phone (gyro) or drag on screen. Simulated mode: drag anywhere. Hold AIM to steady your sway and recalibrate tilt. The crosshair turns green over a target with the Laser Sight attachment.'],
        ['3 · Fire', 'Tap or hold FIRE. Watch ammo, reload with ↻, and mind the heat bar on auto weapons — overheat and you cannot fire until it cools. Swap guns with the 1 / 2 buttons.'],
        ['4 · Dodge', 'Enemy orbs travel toward the stance (◀ ● ▶) you were standing in when they fired. Change stance before impact to dodge. Smoke makes enemies slower and far less accurate.'],
        ['5 · Tacticals', 'Frag Grenade blasts a cluster at your crosshair. Flashbang stuns all hostiles for 3s. Smoke Screen covers you for 8s. Equip any 2 before a match.'],
        ['6 · Modes', 'Solo: survive drone waves, boss every 5 waves. Co-op: ally bots fight beside you (if you fall, the run ends). Zombie Horde: headshots deal ×2. Core Defense: protect the 300 HP Core for 90s. Boss Rush: 5 bosses back-to-back. Time Attack: 15+ tags in 60s. Training: endless no-reward practice. Free For All & Teams 3v3 are vs bots (first to 10 / 15).'],
        ['7 · Earn & upgrade', 'Eliminations, wave clears, bosses, wins and the Daily Mission pay LC credits + XP. Spend LC in the Armory on guns and attachments. Bosses also pay +2 Research Points and +2 Components; zombie wave clears pay +1 RP. Fair (Base Stats) rules turn upgrades off for everyone.'],
        ['8 · Supply Drops', 'Bosses and wins drop crates (max 10/day). Odds are shown before opening: Common 60% · Rare 25% · Epic 11% · Legendary 4%. Dupes become credits. Drops can also pay Components for the Weapon Lab.'],
        ['9 · Weapon Lab & blueprints', '18 weapons at launch (155 long-term target). Each build has 10 component slots with fits/conflicts — e.g. Cryo Cooling clashes with the Overclocked Processor. Craft parts with credits + Components, stack them with your 2 attachments, and save the whole build as a reusable blueprint.'],
        ['10 · Research, drones & HQ', 'Spend RP in the Research Lab on permanent passives (damage, crits, HP, regen, shield, salvage…). Buy one support drone in the Hangar: Scout marks targets (+damage/hitbox), Wasp zaps the weakest hostile, Mender repairs you, Aegis adds a recharging shield. The Command Center ties the HQ rooms together; the Trophy Room tracks your 10 bosses.'],
        ['11 · Special weapons', 'Hold CHARGE and release to loose charged shots (Rail Pistol pierces a line). Burst weapons fire 3 rounds per tap. Energy weapons run on regenerating cells — no reloads. The Arcweaver X9 cycles AUTO/BURST/SEMI with its MODE button, and blast weapons like the Gravity Cannon stun what they hit.'],


      ].map(([title, body]) => (
        <Card key={title}>
          <Text style={styles.howTitle}>{title}</Text>
          <Text style={styles.howBody}>{body}</Text>
        </Card>
      ))}

      <Card>
        <Text style={styles.howTitle}>⚠ Safety & health</Text>
        <Text style={styles.howBody}>
          Stay aware of your surroundings and stop if the space or people around you change. Flashing visuals can
          trigger seizures in susceptible people — if you are sensitive, enable Reduced Flash in Settings or do not play.
          If you feel dizzy or unwell, stop and sit down.
        </Text>
        <Text style={[styles.howBody, { marginTop: 8 }]}>
          Progress is saved only on this device (no account). Built with Expo Go / EAS — no ARCore-only lock-in:
          camera is used as a plain background and aiming works over it with gyro + touch.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 8 },
  chipRow2: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginBottom: 8 },
  callsignLine: { color: C.text, fontSize: 17, fontWeight: '900', marginBottom: 10 },
  mutedSmall: { color: C.muted, fontSize: 13, marginTop: 8, lineHeight: 18 },
  statRow: { flexDirection: 'row', marginVertical: 4 },
  achCard: { paddingVertical: 12 },
  achLocked: { opacity: 0.55 },
  achName: { color: C.text, fontSize: 16, fontWeight: '800' },
  achDesc: { color: C.muted, fontSize: 13, marginTop: 2 },
  groupTitle: { color: C.text, fontSize: 17, fontWeight: '900', marginBottom: 6 },
  rowLabel: { color: C.text, fontSize: 16, fontWeight: '700' },
  sensRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  stepBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  sensVal: { color: C.cyan, fontSize: 17, fontWeight: '900', minWidth: 52, textAlign: 'center' },
  howTitle: { color: C.text, fontSize: 17, fontWeight: '900', marginBottom: 6 },
  howBody: { color: C.muted, fontSize: 14, lineHeight: 21 },
});
