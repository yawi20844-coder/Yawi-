import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle, Bar, StatCell, creditsText } from '../components/ui.js';
import { rankForXp } from '../data/game.js';

export default function Results({ results, profile, onHome, onRematch, goSupply }) {
  if (!results) return null;
  const accuracy = results.shots > 0 ? Math.min(100, Math.round((results.hits / results.shots) * 100)) : 0;
  const rank = rankForXp(profile.xp);
  const mins = Math.floor(results.seconds / 60);
  const secs = results.seconds % 60;

  const headline = results.aborted
    ? 'MATCH ENDED'
    : results.mode === 'solo'
      ? `SURVIVED TO WAVE ${results.waveReached}`
      : results.isWin ? '🏆 VICTORY!' : 'MATCH OVER';

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.headline}>{headline}</Text>
        <Text style={styles.reason}>{results.reason}</Text>
        <View style={styles.rewardRow}>
          <Text style={styles.rewardCredits}>+{creditsText(results.credits)}</Text>
          <Text style={styles.rewardXp}>+{results.xp} XP</Text>
          {results.dropsEarned > 0 && (
            <Text style={styles.rewardDrop}>📦 +{results.dropsEarned} Supply Drop{results.dropsEarned > 1 ? 's' : ''}!</Text>
          )}
        </View>
        <Text style={styles.rankLine}>
          Rank: {rank.name} · Balance: {creditsText(profile.credits)}
        </Text>
        <View style={{ marginTop: 8 }}>
          <Bar value={rank.progress} color={C.accent2} height={8} />
        </View>
      </View>

      {results.podium && (
        <>
          <SectionTitle>{results.mode === 'teams' ? 'Team Score' : 'Podium'}</SectionTitle>
          <Card>
            {results.podium.map((p, i) => (
              <View key={`${p.name}-${i}`} style={styles.podiumRow}>
                <Text style={styles.podiumRank}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</Text>
                <Text style={[styles.podiumName, p.you && { color: C.cyan }]} numberOfLines={1}>
                  {p.name}{p.you ? ' (you)' : ''}
                </Text>
                <Text style={styles.podiumKills}>{p.kills} eliminations</Text>
              </View>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>Match Stats</SectionTitle>
      <Card>
        <View style={styles.statGrid}>
          <StatCell label="Eliminations" value={results.kills} />
          <StatCell label="Tagged out" value={results.deaths} />
          <StatCell label="Accuracy" value={`${accuracy}%`} color={accuracy >= 50 ? C.green : C.amber} />
        </View>
        <View style={styles.statGrid}>
          <StatCell label="Shots hit / fired" value={`${results.hits}/${results.shots}`} />
          <StatCell label="Bosses destroyed" value={results.bossKills} />
          <StatCell label="Time" value={`${mins}:${String(secs).padStart(2, '0')}`} />
        </View>
        {results.mode === 'solo' && (
          <View style={styles.statGrid}>
            <StatCell label="Best wave" value={results.waveReached} color={C.cyan} />
            <StatCell label="Drones tagged" value={results.soloKills} />
            <StatCell label="Bots tagged" value={results.botKills} />
          </View>
        )}
      </Card>

      {results.dropsEarned > 0 && (
        <PrimaryButton title="📦 OPEN SUPPLY DROP" color="#b45309" onPress={goSupply} style={{ marginBottom: 12 }} />
      )}
      <PrimaryButton title="↻ REMATCH" onPress={onRematch} style={{ marginBottom: 12 }} />
      <GhostButton title="Back to Home" onPress={onHome} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: C.panel, borderWidth: 1, borderColor: C.line,
    borderRadius: 18, padding: 22, alignItems: 'center', marginBottom: 6,
  },
  headline: { color: C.text, fontSize: 26, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 },
  reason: { color: C.muted, fontSize: 14, marginTop: 6, textAlign: 'center' },
  rewardRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginTop: 16 },
  rewardCredits: { color: C.amber, fontSize: 19, fontWeight: '900' },
  rewardXp: { color: C.cyan, fontSize: 19, fontWeight: '900' },
  rewardDrop: { color: '#fb923c', fontSize: 16, fontWeight: '900' },
  rankLine: { color: C.muted, fontSize: 13, marginTop: 12 },
  podiumRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  podiumRank: { fontSize: 20, width: 34, textAlign: 'center' },
  podiumName: { flex: 1, color: C.text, fontSize: 16, fontWeight: '800' },
  podiumKills: { color: C.muted, fontSize: 13.5, fontWeight: '700' },
  statGrid: { flexDirection: 'row' },
});
