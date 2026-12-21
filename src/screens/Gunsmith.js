import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle, Chip, Bar, creditsText } from '../components/ui.js';
import { WEAPONS, ATTACHMENTS, TINTS, weaponById, weaponStats } from '../data/game.js';
import GunView from '../components/GunView.js';

export default function Gunsmith({ profile, onUpdate, back }) {
  const [selectedGun, setSelectedGun] = useState(profile.primaryGun || 'onyx');
  const gun = weaponById(selectedGun);
  const owned = profile.unlockedGuns.includes(selectedGun);
  const equipped = profile.equippedAttachments[selectedGun] || [];
  const isPrimary = profile.primaryGun === selectedGun;
  const isSecondary = profile.secondaryGun === selectedGun;
  const fairNote = 'Note: “Base Stats (Fair)” Armory Rules in match setup disables attachment advantages for everyone.';

  const buzz = () => { if (profile.settings.haptics) Haptics.selectionAsync().catch(() => {}); };

  const setLoadoutSlot = (slot) => {
    buzz();
    const other = slot === 'primaryGun' ? profile.secondaryGun : profile.primaryGun;
    // Don't allow the same gun in both slots without a swap.
    const next = { ...profile, [slot]: selectedGun };
    if (other === selectedGun) {
      next[slot === 'primaryGun' ? 'secondaryGun' : 'primaryGun'] = profile[slot];
    }
    onUpdate(next);
  };

  const buyGun = () => {
    if (profile.credits < gun.price) return;
    buzz();
    onUpdate({
      ...profile,
      credits: profile.credits - gun.price,
      unlockedGuns: [...profile.unlockedGuns, gun.id],
      secondaryGun: profile.secondaryGun === gun.id ? profile.secondaryGun : gun.id,
    });
  };

  const toggleAttachment = (att) => {
    const owns = profile.ownedAttachments.includes(att.id);
    const isEquipped = equipped.includes(att.id);
    buzz();
    if (isEquipped) {
      onUpdate({
        ...profile,
        equippedAttachments: {
          ...profile.equippedAttachments,
          [selectedGun]: equipped.filter((x) => x !== att.id),
        },
      });
      return;
    }
    if (equipped.length >= 2) return; // 2 slots max — unequip one first
    if (!owns) {
      if (profile.credits < att.price) return;
      onUpdate({
        ...profile,
        credits: profile.credits - att.price,
        ownedAttachments: [...profile.ownedAttachments, att.id],
        equippedAttachments: {
          ...profile.equippedAttachments,
          [selectedGun]: [...equipped, att.id],
        },
      });
    } else {
      onUpdate({
        ...profile,
        equippedAttachments: {
          ...profile.equippedAttachments,
          [selectedGun]: [...equipped, att.id],
        },
      });
    }
  };

  const stats = weaponStats(selectedGun, equipped, false);
  const baseStats = weaponStats(selectedGun, [], false);
  const tint = TINTS.find((t) => t.id === profile.equippedTint) || TINTS[0];

  const statRow = (label, value, base, format) => {
    const changed = value !== base;
    return (
      <View key={label} style={styles.statRow}>
        <Text style={styles.statName}>{label}</Text>
        <Text style={[styles.statVal, changed && { color: C.green }]}>
          {format ? format(value) : value}{changed ? ` (base ${format ? format(base) : base})` : ''}
        </Text>
      </View>
    );
  };

  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>Gunsmith</SectionTitle>
      <Text style={styles.walletLine}>Balance: {creditsText(profile.credits)} · Earn LC by playing — no purchases needed.</Text>

      <View style={styles.gunChips}>
        {WEAPONS.map((w) => (
          <Chip
            key={w.id}
            label={`${w.icon} ${w.name}${profile.unlockedGuns.includes(w.id) ? '' : ` · ${w.price} LC`}`}
            active={selectedGun === w.id}
            onPress={() => { setSelectedGun(w.id); buzz(); }}
          />
        ))}
      </View>

      <Card>
        <View style={styles.gunPreview}>
          <GunView weaponId={gun.id} tintColor={tint.color} kick={0} />
        </View>
        <Text style={styles.gunName}>{gun.name} <Text style={styles.gunRole}>· {gun.role}</Text></Text>
        <Text style={styles.gunDesc}>{gun.desc}</Text>

        <View style={styles.statsBox}>
          {statRow('Damage', Math.round(stats.dmg * 10) / 10, baseStats.dmg)}
          {statRow('Fire rate', `${stats.rate.toFixed(1)}/s`, baseStats.rate, (v) => `${v.toFixed(1)}/s`)}
          {statRow('Magazine', stats.mag, baseStats.mag)}
          {statRow('Reload', `${stats.reload.toFixed(1)}s`, baseStats.reload, (v) => `${v.toFixed(1)}s`)}
          {statRow('Heat/shot', Math.round(stats.heatPerShot * 10) / 10, baseStats.heatPerShot)}
          {statRow('Pellets', stats.pellets, baseStats.pellets)}
          {stats.blast > 0 && statRow('Blast radius', `${stats.blast}%`, stats.blast)}
        </View>
        <Bar value={Math.min(1, gun.dmg / 40)} color={gun.color} height={6} />
        <Text style={styles.barCaption}>Relative damage</Text>

        {!owned ? (
          <PrimaryButton
            title={profile.credits >= gun.price ? `UNLOCK — ${gun.price} LC` : `NEED ${gun.price - profile.credits} MORE LC`}
            disabled={profile.credits < gun.price}
            onPress={buyGun}
            style={{ marginTop: 14 }}
          />
        ) : (
          <View style={styles.slotRow}>
            <GhostButton
              title={isPrimary ? '✓ PRIMARY' : 'Set as Primary'}
              onPress={() => setLoadoutSlot('primaryGun')}
              style={styles.slotBtn}
              textStyle={isPrimary ? { color: C.green } : null}
            />
            <GhostButton
              title={isSecondary ? '✓ SECONDARY' : 'Set as Secondary'}
              onPress={() => setLoadoutSlot('secondaryGun')}
              style={styles.slotBtn}
              textStyle={isSecondary ? { color: C.green } : null}
            />
          </View>
        )}
        <Text style={styles.hint}>In-match: tap 1/2 (or the gun buttons) to swap weapons instantly.</Text>
      </Card>

      <SectionTitle>Attachments — {gun.name} ({equipped.length}/2 slots)</SectionTitle>
      {ATTACHMENTS.map((att) => {
        const owns = profile.ownedAttachments.includes(att.id);
        const isEquipped = equipped.includes(att.id);
        const affordable = profile.credits >= att.price;
        return (
          <Card key={att.id} style={styles.attCard}>
            <View style={styles.attTop}>
              <Text style={styles.attIcon}>{att.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.attName}>{att.name}</Text>
                <Text style={styles.attDesc}>{att.desc}</Text>
              </View>
            </View>
            <PrimaryButton
              title={
                isEquipped ? 'EQUIPPED — tap to remove'
                : owns ? (equipped.length >= 2 ? 'SLOTS FULL (2/2)' : 'EQUIP')
                : affordable ? `BUY — ${att.price} LC` : `NEED ${att.price - profile.credits} MORE LC`
              }
              disabled={!isEquipped && ((owns && equipped.length >= 2) || (!owns && !affordable))}
              color={isEquipped ? '#16a34a' : C.accent}
              onPress={() => toggleAttachment(att)}
              style={{ marginTop: 10 }}
            />
          </Card>
        );
      })}
      <Text style={styles.hint}>{fairNote}</Text>

      <SectionTitle>Weapon Tint</SectionTitle>
      <View style={styles.tintRow}>
        {TINTS.map((t) => {
          const owns = profile.ownedTints.includes(t.id);
          const active = profile.equippedTint === t.id;
          return (
            <Chip
              key={t.id}
              label={`${owns ? '' : `${t.price} LC · `}${t.name}`}
              active={active}
              onPress={() => {
                buzz();
                if (owns) {
                  onUpdate({ ...profile, equippedTint: t.id });
                } else if (profile.credits >= t.price) {
                  onUpdate({
                    ...profile,
                    credits: profile.credits - t.price,
                    ownedTints: [...profile.ownedTints, t.id],
                    equippedTint: t.id,
                  });
                }
              }}
            />
          );
        })}
      </View>
      <Text style={styles.hint}>Tints also drop from Supply Drops (odds shown before opening).</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 8 },
  walletLine: { color: C.muted, fontSize: 14, marginBottom: 14 },
  gunChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginBottom: 14 },
  gunPreview: { alignItems: 'center', backgroundColor: C.bg2, borderRadius: 12, paddingVertical: 18, marginBottom: 14 },
  gunName: { color: C.text, fontSize: 20, fontWeight: '900' },
  gunRole: { color: C.muted, fontSize: 14, fontWeight: '700' },
  gunDesc: { color: C.muted, fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 12 },
  statsBox: { backgroundColor: C.bg2, borderRadius: 10, padding: 12, marginBottom: 10 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  statName: { color: C.muted, fontSize: 14 },
  statVal: { color: C.text, fontSize: 14, fontWeight: '800' },
  barCaption: { color: C.muted, fontSize: 11, marginTop: 4 },
  slotRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  slotBtn: { flex: 1 },
  hint: { color: C.muted, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  attCard: { paddingVertical: 14 },
  attTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  attIcon: { color: C.cyan, fontSize: 26, width: 34, textAlign: 'center' },
  attName: { color: C.text, fontSize: 16, fontWeight: '800' },
  attDesc: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  tintRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
});
