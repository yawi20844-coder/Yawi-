import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle } from '../components/ui.js';
import { DROP_ODDS, rollDrop, MAX_DROPS_PER_DAY } from '../data/game.js';
import { dropsLeftToday, refreshDaily } from '../lib/profile.js';

export default function Supply({ profile, onUpdate, back }) {
  const [lastRoll, setLastRoll] = useState(null); // {rarity, reward}
  const [opening, setOpening] = useState(false);
  const left = dropsLeftToday(profile);

  const openDrop = () => {
    if (left <= 0 || opening) return;
    setOpening(true);
    setLastRoll(null);
    if (profile.settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    // brief suspense, then reveal
    setTimeout(() => {
      const roll = rollDrop();
      setLastRoll(roll);
      setOpening(false);
      if (profile.settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

      const p = refreshDaily({ ...profile });
      const next = {
        ...p,
        dropsToday: (p.dropsToday || 0) + 1,
        dropDayKey: p.dropDayKey,
      };
      const r = roll.reward;
      if (r.kind === 'credits') {
        next.credits = p.credits + r.amount;
        next.stats = { ...p.stats, creditsEarned: p.stats.creditsEarned + r.amount };
      } else if (r.kind === 'components') {
        next.components = (p.components || 0) + r.amount;
      } else if (r.kind === 'tint') {
        if (!p.ownedTints.includes(r.tintId)) next.ownedTints = [...p.ownedTints, r.tintId];
        else {
          // duplicate tint converts to credits
          next.credits = p.credits + 300;
          next.stats = { ...p.stats, creditsEarned: p.stats.creditsEarned + 300 };
          roll.reward = { ...r, text: `${r.text} (already owned → +300 LC)` };
        }
      } else if (r.kind === 'tactical') {
        next.bonusTacticals = (p.bonusTacticals || 0) + r.amount;
      }
      onUpdate(next);
    }, 900);
  };

  const rarityColor = (rarity) => DROP_ODDS.find((o) => o.rarity === rarity)?.color || C.muted;

  return (
    <Screen>
      <GhostButton title="‹ Back" onPress={back} style={styles.backBtn} />
      <SectionTitle>Supply Drops</SectionTitle>
      <Text style={styles.intro}>
        Earned by playing — boss kills, wins and missions. Up to {MAX_DROPS_PER_DAY} per day.
        You have <Text style={{ color: C.amber, fontWeight: '900' }}>{left} available</Text> right now.
      </Text>

      <Card style={styles.dropCard}>
        <Text style={styles.dropBox}>{opening ? '⏳' : lastRoll ? '🎁' : '📦'}</Text>
        {opening ? (
          <Text style={styles.dropStatus}>Opening…</Text>
        ) : lastRoll ? (
          <>
            <Text style={[styles.dropRarity, { color: rarityColor(lastRoll.rarity) }]}>
              {lastRoll.rarity.toUpperCase()}
            </Text>
            <Text style={styles.dropReward}>{lastRoll.reward.text}</Text>
            <Text style={styles.dropHint}>Applied to your profile automatically.</Text>
          </>
        ) : (
          <Text style={styles.dropStatus}>Tap below — odds are listed before you open it. No payment, ever.</Text>
        )}
        <PrimaryButton
          title={left > 0 ? `OPEN DROP (${left} left)` : 'NO DROPS LEFT TODAY'}
          disabled={left <= 0 || opening}
          color="#b45309"
          onPress={openDrop}
          style={{ marginTop: 16 }}
        />
      </Card>

      <SectionTitle>Odds (shown before opening)</SectionTitle>
      <Card>
        {DROP_ODDS.map((tier) => (
          <View key={tier.rarity} style={styles.oddsRow}>
            <View style={[styles.oddsDot, { backgroundColor: tier.color }]} />
            <Text style={styles.oddsLabel}>{tier.label}</Text>
            <Text style={styles.oddsPct}>{Math.round(tier.odds * 100)}%</Text>
          </View>
        ))}
        <Text style={styles.oddsNote}>
          Duplicate tints convert to +300 LC. Drops are earned in-game only — money never buys random rewards here.
        </Text>
      </Card>

      <Text style={styles.intro}>How to earn more: destroy bosses in Solo (+1 drop each), win FFA/Teams matches, and finish the Daily Mission.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 8 },
  intro: { color: C.muted, fontSize: 14, lineHeight: 20, marginBottom: 14 },
  dropCard: { alignItems: 'center', paddingVertical: 28 },
  dropBox: { fontSize: 74 },
  dropStatus: { color: C.muted, fontSize: 15, marginTop: 10, textAlign: 'center', paddingHorizontal: 12 },
  dropRarity: { fontSize: 22, fontWeight: '900', letterSpacing: 2, marginTop: 6 },
  dropReward: { color: C.text, fontSize: 17, fontWeight: '800', marginTop: 6, textAlign: 'center', paddingHorizontal: 10 },
  dropHint: { color: C.muted, fontSize: 12.5, marginTop: 4 },
  oddsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  oddsDot: { width: 14, height: 14, borderRadius: 7, marginRight: 12 },
  oddsLabel: { flex: 1, color: C.text, fontSize: 16, fontWeight: '700' },
  oddsPct: { color: C.text, fontSize: 16, fontWeight: '900' },
  oddsNote: { color: C.muted, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
});
