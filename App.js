import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { C } from './src/theme.js';
import {
  loadProfile, saveProfile, refreshDaily, snapshotMissionIfNeeded,
  DEFAULT_PROFILE, dropsLeftToday,
} from './src/lib/profile.js';
import Home from './src/screens/Home.js';
import Gunsmith from './src/screens/Gunsmith.js';
import Setup from './src/screens/Setup.js';
import Game from './src/screens/Game.js';
import Results from './src/screens/Results.js';
import Supply from './src/screens/Supply.js';
import { StatsScreen, SettingsScreen, HowToScreen } from './src/screens/Meta.js';
import { CAMPAIGN_MISSIONS, evaluateCampaign } from './src/data/game.js';
import { CommandCenter, WeaponLab, ResearchLab, Hangar, CampaignScreen, TrophyRoom, PersonalRoom } from './src/screens/HQ.js';

export default function App() {
  const [profile, setProfile] = useState(null);
  const [screen, setScreen] = useState('home'); // home|gunsmith|setup|game|results|supply|meta|settings|howto
  const [setupMode, setSetupMode] = useState('solo');
  const [matchSetup, setMatchSetup] = useState(null);
  const [matchId, setMatchId] = useState(0);
  const [results, setResults] = useState(null);
  const profileRef = useRef(null);
  profileRef.current = profile;

  // Load (and daily-roll) the saved profile once.
  useEffect(() => {
    (async () => {
      let p = await loadProfile();
      p = refreshDaily(p);
      p = snapshotMissionIfNeeded(p);
      setProfile(p);
    })();
  }, []);

  const persist = useCallback((next) => {
    const stamped = snapshotMissionIfNeeded(refreshDaily(next));
    setProfile(stamped);
    saveProfile(stamped);
  }, []);

  const go = useCallback((s) => setScreen(s), []);

  const startMatch = useCallback((mode) => {
    setSetupMode(mode);
    setScreen('setup');
  }, []);

  const beginMatch = useCallback((setup) => {
    setMatchSetup(setup);
    setMatchId((id) => id + 1);
    setResults(null);
    setScreen('game');
  }, []);

  // Apply match rewards to the profile exactly once per match.
  const handleMatchEnd = useCallback((r) => {
    const baseNow = profileRef.current ? refreshDaily({ ...profileRef.current }) : null;
    const dropsEarned = baseNow ? Math.min(r.dropsEarned || 0, dropsLeftToday(baseNow)) : 0;
    r = { ...r, dropsEarned };
    // Sequential campaign: only the next incomplete operation can complete,
    // and only its own mode counts — evaluated here so rewards apply once.
    let campaignReward = null;
    const curP = profileRef.current;
    if (curP && !r.aborted) {
      const nextMission = CAMPAIGN_MISSIONS.find((m) => !(curP.campaignCompleted || {})[m.id]);
      if (nextMission && r.mode === nextMission.mode) {
        const ev = evaluateCampaign(nextMission, r);
        if (ev.done) {
          campaignReward = {
            title: nextMission.title,
            credits: nextMission.reward.credits || 0,
            rp: nextMission.reward.rp || 0,
            components: nextMission.reward.components || 0,
          };
          r = { ...r, campaignReward, campaignMissionId: nextMission.id };
        }
      }
    }
    setResults(r);
    setProfile((prev) => {
      if (!prev) return prev;
      const p = refreshDaily({ ...prev });
      const next = {
        ...p,
        credits: p.credits + r.credits + (campaignReward ? campaignReward.credits : 0),
        xp: p.xp + r.xp,
        researchPoints: (p.researchPoints || 0) + (r.rp || 0) + (campaignReward ? campaignReward.rp : 0),
        components: (p.components || 0) + (r.components || 0) + (campaignReward ? campaignReward.components : 0),
        campaignCompleted: campaignReward
          ? { ...(p.campaignCompleted || {}), [r.campaignMissionId]: true }
          : (p.campaignCompleted || {}),
        weaponKills: Object.entries(r.killsByWeapon || {}).reduce(
          (acc, [wid, n]) => { acc[wid] = (acc[wid] || 0) + n; return acc; },
          { ...(p.weaponKills || {}) },
        ),
        bossTrophies: (r.bossIds || []).reduce(
          (acc, bid) => { acc[bid] = (acc[bid] || 0) + 1; return acc; },
          { ...(p.bossTrophies || {}) },
        ),
        dropsToday: (p.dropsToday || 0) + dropsEarned,
        dropDayKey: p.dropDayKey,
        bonusTacticals: r.bonusTacticalConsumed ? 0 : p.bonusTacticals,
        stats: {
          ...p.stats,
          matches: p.stats.matches + 1,
          wins: p.stats.wins + (r.isWin ? 1 : 0),
          soloKills: p.stats.soloKills + (r.soloKills || 0),
          botKills: p.stats.botKills + (r.botKills || 0),
          bossKills: p.stats.bossKills + (r.bossKills || 0),
          zombieKills: (p.stats.zombieKills || 0) + (r.zombieKills || 0),
          waves: p.stats.waves + (r.waveReached || 0),
          bestWave: Math.max(p.stats.bestWave || 0, r.bestWave || 0),
          shotsFired: p.stats.shotsFired + r.shots,
          shotsHit: p.stats.shotsHit + r.hits,
          creditsEarned: p.stats.creditsEarned + r.credits,
          playSeconds: p.stats.playSeconds + r.seconds,
        },
      };
      const stamped = snapshotMissionIfNeeded(next);
      saveProfile(stamped);
      return stamped;
    });
    setScreen('results');
  }, []);

  const resetAll = useCallback(() => {
    Alert.alert(
      'Reset all progress?',
      'This erases your callsign, credits, unlocks, XP, stats and settings on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset everything',
          style: 'destructive',
          onPress: () => {
            const fresh = snapshotMissionIfNeeded(refreshDaily(JSON.parse(JSON.stringify(DEFAULT_PROFILE))));
            setProfile(fresh);
            saveProfile(fresh);
            setScreen('home');
          },
        },
      ],
    );
  }, []);

  if (!profile) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={C.accent2} />
        <Text style={styles.loadingTxt}>Loading your profile…</Text>
      </View>
    );
  }

  const backHome = () => setScreen('home');

  return (
    <View style={styles.root}>
      {screen === 'home' && (
        <Home profile={profile} onUpdate={persist} go={go} startMatch={startMatch} />
      )}
      {screen === 'gunsmith' && (
        <Gunsmith profile={profile} onUpdate={persist} back={backHome} go={go} />
      )}
      {screen === 'hq' && (
        <CommandCenter profile={profile} go={go} startMatch={startMatch} back={backHome} />
      )}
      {screen === 'lab' && (
        <WeaponLab profile={profile} onUpdate={persist} back={() => go('hq')} />
      )}
      {screen === 'research' && (
        <ResearchLab profile={profile} onUpdate={persist} back={() => go('hq')} />
      )}
      {screen === 'hangar' && (
        <Hangar profile={profile} onUpdate={persist} back={() => go('hq')} />
      )}
      {screen === 'campaign' && (
        <CampaignScreen profile={profile} back={() => go('hq')} startMatch={startMatch} />
      )}
      {screen === 'trophy' && (
        <TrophyRoom profile={profile} back={() => go('hq')} />
      )}
      {screen === 'personal' && (
        <PersonalRoom profile={profile} onUpdate={persist} back={() => go('hq')} go={go} />
      )}
      {screen === 'setup' && (
        <Setup
          profile={profile}
          onUpdate={persist}
          mode={setupMode}
          onStart={beginMatch}
          back={backHome}
          go={go}
        />
      )}
      {screen === 'game' && matchSetup && (
        <Game
          key={matchId}
          profile={profile}
          setup={matchSetup}
          onEnd={handleMatchEnd}
          onQuit={backHome}
        />
      )}
      {screen === 'results' && results && (
        <Results
          results={results}
          profile={profile}
          onHome={backHome}
          onRematch={() => setScreen('setup')}
          goSupply={() => setScreen('supply')}
        />
      )}
      {screen === 'supply' && (
        <Supply profile={profile} onUpdate={persist} back={backHome} />
      )}
      {screen === 'meta' && (
        <StatsScreen profile={profile} back={backHome} />
      )}
      {screen === 'settings' && (
        <SettingsScreen profile={profile} onUpdate={persist} back={backHome} onReset={resetAll} />
      )}
      {screen === 'howto' && (
        <HowToScreen back={backHome} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  loading: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingTxt: { color: C.muted, fontSize: 15 },
});
