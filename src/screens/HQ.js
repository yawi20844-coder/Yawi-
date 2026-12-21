// NEIGHBORHOOD WARS AR: INFINITY — interactive virtual HQ.
// Command Center hub + Weapon Lab, Research Lab, Hangar, Trophy Room,
// Personal Room and Campaign operations. (Armory = Gunsmith screen,
// Training Room = training match; there is intentionally no AI Lab room.)
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C } from '../theme.js';
import { Screen, Card, PrimaryButton, GhostButton, SectionTitle, Chip, Bar, creditsText } from '../components/ui.js';
import {
  WEAPONS, weaponById, weaponStats, COMPONENTS, COMPONENT_SLOTS, componentById, canEquipComponent,
  RESEARCH_NODES, researchById, SUPPORT_DRONES, ARENA_THEMES, BOSSES, CAMPAIGN_MISSIONS, rankForXp,
} from '../data/game.js';

const buzz = (profile) => {
  if (profile.settings?.haptics) Haptics.selectionAsync().catch(() => {});
};

function BackBar({ back, title }) {
  return (
    <>
      <GhostButton title="‹ Back to Command Center" onPress={back} style={styles.backBtn} />
      <SectionTitle>{title}</SectionTitle>
    </>
  );
}

function WalletLine({ profile }) {
  return (
    <Text style={styles.walletLine}>
      Balance: {creditsText(profile.credits)} · <Text style={{ color: C.cyan }}>{profile.researchPoints || 0} RP</Text> ·{' '}
      <Text style={{ color: C.pink }}>{profile.components || 0} Components</Text> · {rankForXp(profile.xp).name}
    </Text>
  );
}

/* ---------------- Command Center ---------------- */
export function CommandCenter({ profile, go, startMatch, back }) {
  const doneCount = Object.keys(profile.campaignCompleted || {}).length;
  const nextMission = CAMPAIGN_MISSIONS.find((m) => !(profile.campaignCompleted || {})[m.id]);
  const rooms = [
    ['sa1', '🔫 Armory', 'gunsmith'],
    ['sa2', '🧪 Weapon Lab', 'lab'],
    ['sa3', '🔬 Research Lab', 'research'],
    ['sa4', '🚁 Hangar', 'hangar'],
    ['sa5', '📜 Campaign', 'campaign'],
    ['sa6', '🏆 Trophy Room', 'trophy'],
    ['sa7', '🛋 Personal Room', 'personal'],
    ['sa8', '📦 Supply Drops', 'supply'],
  ];
  return (
    <Screen>
      <GhostButton title="‹ Home" onPress={back} style={styles.backBtn} />
      <SectionTitle>🏛 Command Center</SectionTitle>
      <Card>
        <Text style={styles.heroName}>“{profile.callsign}” <Text style={{ color: C.cyan }}>{rankForXp(profile.xp).name}</Text></Text>
        <WalletLine profile={profile} />
        <Text style={styles.muted}>
          Campaign: {doneCount}/12 operations complete · Bosses destroyed: {profile.stats.bossKills} ·
          Zombies tagged: {profile.stats.zombieKills || 0}
        </Text>
        <Bar value={doneCount / CAMPAIGN_MISSIONS.length} color={C.green} height={8} />
      </Card>

      <SectionTitle>HQ Rooms</SectionTitle>
      <View style={styles.roomGrid}>
        {rooms.map(([k, label, route]) => (
          <GhostButton key={k} title={label} style={styles.roomBtn} onPress={() => go(route)} />
        ))}
        <GhostButton title="🎯 Training Room" style={styles.roomBtn} onPress={() => startMatch('training')} />
      </View>
      <Text style={styles.hint}>
        The Armory holds your 18 launch weapons (of the 155-weapon long-term target). The Weapon Lab builds
        component loadouts, Research spends earned RP on permanent passives, and the Hangar maintains your
        support drone. AI enemies and the Game Director run independently of this HQ — there is no AI room to babysit.
      </Text>

      {nextMission && (
        <>
          <SectionTitle>Next Operation</SectionTitle>
          <Card>
            <Text style={styles.cardTitle}>📜 {nextMission.title} <Text style={styles.mutedSmall}>· Chapter {nextMission.chapter}</Text></Text>
            <Text style={styles.muted}>{nextMission.desc}</Text>
            <Text style={styles.rewardLine}>
              Reward: {nextMission.reward.credits} LC · +{nextMission.reward.rp} RP · +{nextMission.reward.components} Components
            </Text>
            <PrimaryButton title="▶  DEPLOY" onPress={() => startMatch(nextMission.mode)} style={{ marginTop: 10 }} />
          </Card>
        </>
      )}
      {!nextMission && (
        <Card>
          <Text style={styles.cardTitle}>🏆 Campaign complete!</Text>
          <Text style={styles.muted}>All 12 operations cleared. The Infinity arsenal is yours to master — Boss Rush and deep Solo waves await.</Text>
        </Card>
      )}

      <SectionTitle>Intel</SectionTitle>
      <Card>
        <Text style={styles.muted}>
          • Bosses drop +2 RP and +2 Components each.{'\n'}
          • Zombie wave clears pay +1 RP.{'\n'}
          • Components craft Weapon Lab parts (credits + Components).{'\n'}
          • RP buys permanent Research passives.{'\n'}
          • Fair Rules (Base Stats) in match setup switch all of it off for everyone.
        </Text>
      </Card>
    </Screen>
  );
}

/* ---------------- Weapon Lab ---------------- */
export function WeaponLab({ profile, onUpdate, back }) {
  const [selectedGun, setSelectedGun] = useState(profile.primaryGun || 'onyx');
  const [bpName, setBpName] = useState('');
  const gun = weaponById(selectedGun);
  const ownedGun = profile.unlockedGuns.includes(selectedGun);
  const equipped = profile.equippedComponents?.[selectedGun] || [];
  const equippedAtt = profile.equippedAttachments?.[selectedGun] || [];
  const stats = weaponStats(selectedGun, equippedAtt, false, equipped);
  const myBlueprints = (profile.blueprints || []).filter((b) => b.weaponId === selectedGun);

  const setEquipped = (nextIds) => onUpdate({
    ...profile,
    equippedComponents: { ...(profile.equippedComponents || {}), [selectedGun]: nextIds },
  });

  const tapComponent = (comp) => {
    buzz(profile);
    if (equipped.includes(comp.id)) {
      setEquipped(equipped.filter((x) => x !== comp.id));
      return;
    }
    const check = canEquipComponent(comp, gun, equipped);
    if (!check.ok || !ownedGun) return;
    const owns = (profile.ownedComponents || []).includes(comp.id);
    if (!owns) {
      if (profile.credits < comp.price || (profile.components || 0) < comp.components) return;
      onUpdate({
        ...profile,
        credits: profile.credits - comp.price,
        components: (profile.components || 0) - comp.components,
        ownedComponents: [...(profile.ownedComponents || []), comp.id],
        equippedComponents: { ...(profile.equippedComponents || {}), [selectedGun]: [...equipped, comp.id] },
      });
    } else {
      setEquipped([...equipped, comp.id]);
    }
  };

  const saveBlueprint = () => {
    const name = bpName.trim().slice(0, 24) || `${gun.name} Build ${(profile.blueprints || []).length + 1}`;
    buzz(profile);
    onUpdate({
      ...profile,
      blueprints: [
        ...(profile.blueprints || []),
        { id: `bp-${Date.now()}`, name, weaponId: selectedGun, attachments: [...equippedAtt], components: [...equipped] },
      ],
    });
    setBpName('');
  };

  const applyBlueprint = (bp) => {
    buzz(profile);
    onUpdate({
      ...profile,
      equippedAttachments: {
        ...(profile.equippedAttachments || {}),
        [selectedGun]: (bp.attachments || []).filter((id) => profile.ownedAttachments.includes(id)).slice(0, 2),
      },
      equippedComponents: {
        ...(profile.equippedComponents || {}),
        [selectedGun]: (bp.components || []).filter((id) => (profile.ownedComponents || []).includes(id)),
      },
    });
  };

  return (
    <Screen>
      <BackBar back={back} title="🧪 Weapon Lab" />
      <WalletLine profile={profile} />
      <Text style={styles.hint}>
        Ten component slots per build — one part per slot, with category fits and conflicts (the Lab tells you
        why a part won't fit). Crafting costs credits + Components earned from bosses, campaign and Supply Drops.
      </Text>

      <View style={styles.chipWrap}>
        {WEAPONS.map((w) => (
          <Chip
            key={w.id}
            label={`${w.icon} ${w.name.split(' ')[0]}${profile.unlockedGuns.includes(w.id) ? '' : ' 🔒'}`}
            active={selectedGun === w.id}
            onPress={() => { setSelectedGun(w.id); buzz(profile); }}
          />
        ))}
      </View>

      <Card>
        <Text style={styles.cardTitle}>{gun.name} <Text style={styles.mutedSmall}>· {gun.category}</Text></Text>
        {!ownedGun && <Text style={styles.lockNote}>🔒 Not unlocked yet — buy it in the Armory to equip components.</Text>}
        <Text style={styles.statLine}>
          DMG {stats.dmg.toFixed(1)} · RATE {stats.rate.toFixed(1)}/s · MAG {stats.mag} · RELOAD {stats.reload.toFixed(1)}s · HEAT {stats.heatPerShot.toFixed(1)}
          {stats.energy ? ' · ENERGY CELL' : ''}{stats.pierce ? ' · PIERCE' : ''}{stats.blast > 0 ? ` · BLAST ${stats.blast}` : ''}
        </Text>
        <SectionTitle>Slots</SectionTitle>
        {COMPONENT_SLOTS.map((slot) => {
          const eq = equipped.map((id) => componentById(id)).find((c) => c?.slot === slot);
          return (
            <View key={slot} style={styles.slotRow}>
              <Text style={styles.slotName}>{slot}</Text>
              <Text style={[styles.slotVal, eq && { color: C.green }]}>{eq ? `${eq.icon} ${eq.name}` : '— empty —'}</Text>
            </View>
          );
        })}
      </Card>

      <SectionTitle>Components</SectionTitle>
      {COMPONENTS.map((c) => {
        const isEq = equipped.includes(c.id);
        const owns = (profile.ownedComponents || []).includes(c.id);
        const check = isEq ? { ok: true, reason: '' } : canEquipComponent(c, gun, equipped);
        const affordable = profile.credits >= c.price && (profile.components || 0) >= c.components;
        const title = isEq
          ? 'EQUIPPED — tap to remove'
          : !ownedGun
            ? 'WEAPON LOCKED'
            : !check.ok
              ? `BLOCKED: ${check.reason}`
              : owns
                ? 'EQUIP'
                : affordable
                  ? `CRAFT — ${c.price} LC + ${c.components} Comp`
                  : `NEED ${Math.max(0, c.price - profile.credits)} LC / ${Math.max(0, c.components - (profile.components || 0))} Comp`;
        return (
          <Card key={c.id} style={styles.compCard}>
            <View style={styles.attTop}>
              <Text style={styles.attIcon}>{c.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.attName}>{c.name} <Text style={styles.mutedSmall}>· {c.slot}</Text></Text>
                <Text style={styles.attDesc}>{c.desc}</Text>
                <Text style={styles.attMeta}>
                  {c.requires ? `Fits: ${c.requires.join(', ')}` : 'Fits all frames'}
                  {c.conflicts?.length ? ` · Conflicts: ${c.conflicts.map((x) => componentById(x)?.name).filter(Boolean).join(', ')}` : ''}
                </Text>
              </View>
            </View>
            <PrimaryButton
              title={title}
              disabled={!isEq && (!check.ok || !ownedGun || (!owns && !affordable))}
              color={isEq ? '#16a34a' : C.accent}
              onPress={() => tapComponent(c)}
              style={{ marginTop: 10 }}
            />
          </Card>
        );
      })}

      <SectionTitle>Blueprints — {gun.name}</SectionTitle>
      <View style={styles.bpRow}>
        <TextInput
          style={styles.bpInput}
          value={bpName}
          onChangeText={setBpName}
          placeholder="Blueprint name (optional)"
          placeholderTextColor={C.muted}
          maxLength={24}
          returnKeyType="done"
          onSubmitEditing={saveBlueprint}
        />
        <GhostButton title="SAVE" onPress={saveBlueprint} style={styles.bpBtn} />
      </View>
      {myBlueprints.length === 0 && <Text style={styles.muted}>No blueprints saved for this weapon yet. Build something nasty, then save it here.</Text>}
      {myBlueprints.map((bp) => (
        <Card key={bp.id} style={styles.compCard}>
          <Text style={styles.attName}>{bp.name}</Text>
          <Text style={styles.attDesc}>
            Attachments: {(bp.attachments || []).map((id) => id).join(', ') || 'none'} · Components:{' '}
            {(bp.components || []).map((id) => componentById(id)?.name || id).join(', ') || 'none'}
          </Text>
          <View style={styles.bpActions}>
            <GhostButton title="APPLY" onPress={() => applyBlueprint(bp)} style={styles.bpAction} />
            <GhostButton
              title="DELETE"
              onPress={() => onUpdate({ ...profile, blueprints: (profile.blueprints || []).filter((x) => x.id !== bp.id) })}
              style={styles.bpAction}
            />
          </View>
        </Card>
      ))}
      <Text style={styles.hint}>Applying a blueprint equips only parts you own (attachments max 2), so nothing appears from thin air.</Text>
    </Screen>
  );
}

/* ---------------- Research Lab ---------------- */
export function ResearchLab({ profile, onUpdate, back }) {
  const research = profile.research || {};
  const buy = (node) => {
    if (research[node.id] || (profile.researchPoints || 0) < node.cost) return;
    if (node.requires && !research[node.requires]) return;
    buzz(profile);
    onUpdate({
      ...profile,
      researchPoints: (profile.researchPoints || 0) - node.cost,
      research: { ...research, [node.id]: true },
    });
  };
  return (
    <Screen>
      <BackBar back={back} title="🔬 Research Lab" />
      <WalletLine profile={profile} />
      <Text style={styles.hint}>
        Research Points come from boss kills, campaign operations and zombie wave clears. Each node is a permanent,
        real passive (damage, crits, HP, regen, shield, heat, reload, salvage). Fair Rules matches switch them off.
      </Text>
      {['Weapons', 'Defense', 'Efficiency'].map((branch) => (
        <React.Fragment key={branch}>
          <SectionTitle>{branch}</SectionTitle>
          {RESEARCH_NODES.filter((n) => n.branch === branch).map((n) => {
            const owned = !!research[n.id];
            const lockedBy = n.requires && !research[n.requires] ? researchById(n.requires) : null;
            const affordable = (profile.researchPoints || 0) >= n.cost;
            return (
              <Card key={n.id} style={styles.compCard}>
                <Text style={styles.attName}>
                  {owned ? '✓' : lockedBy ? '🔒' : '○'} {n.name} <Text style={styles.mutedSmall}>· Tier {n.tier}</Text>
                </Text>
                <Text style={styles.attDesc}>{n.desc}</Text>
                {lockedBy ? (
                  <Text style={styles.lockNote}>Requires: {lockedBy.name}</Text>
                ) : owned ? (
                  <Text style={[styles.attMeta, { color: C.green }]}>Researched — passive active in every match.</Text>
                ) : (
                  <PrimaryButton
                    title={affordable ? `RESEARCH — ${n.cost} RP` : `NEED ${n.cost - (profile.researchPoints || 0)} MORE RP`}
                    disabled={!affordable}
                    onPress={() => buy(n)}
                    style={{ marginTop: 8 }}
                  />
                )}
              </Card>
            );
          })}
        </React.Fragment>
      ))}
    </Screen>
  );
}

/* ---------------- Hangar (support drones) ---------------- */
export function Hangar({ profile, onUpdate, back }) {
  const owned = profile.ownedDrones || [];
  const tap = (d) => {
    buzz(profile);
    if (profile.equippedDrone === d.id) {
      onUpdate({ ...profile, equippedDrone: null });
      return;
    }
    if (owned.includes(d.id)) {
      onUpdate({ ...profile, equippedDrone: d.id });
      return;
    }
    if (profile.credits < d.price) return;
    onUpdate({
      ...profile,
      credits: profile.credits - d.price,
      ownedDrones: [...owned, d.id],
      equippedDrone: d.id,
    });
  };
  return (
    <Screen>
      <BackBar back={back} title="🚁 Hangar — Support Drones" />
      <WalletLine profile={profile} />
      <Text style={styles.hint}>One support drone flies with you per match. Their effects are real: marking, zapping, mending and shielding — see each card.</Text>
      {SUPPORT_DRONES.map((d) => {
        const isOwned = owned.includes(d.id);
        const isEq = profile.equippedDrone === d.id;
        const affordable = profile.credits >= d.price;
        return (
          <Card key={d.id} style={styles.compCard}>
            <View style={styles.attTop}>
              <Text style={styles.attIcon}>{d.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.attName}>{d.name}</Text>
                <Text style={styles.attDesc}>{d.desc}</Text>
              </View>
            </View>
            <PrimaryButton
              title={isEq ? 'EQUIPPED — tap to stand down' : isOwned ? 'EQUIP DRONE' : affordable ? `BUY — ${d.price} LC` : `NEED ${d.price - profile.credits} MORE LC`}
              disabled={!isEq && !isOwned && !affordable}
              color={isEq ? '#16a34a' : C.accent}
              onPress={() => tap(d)}
              style={{ marginTop: 10 }}
            />
          </Card>
        );
      })}
      <Text style={styles.hint}>Enemy support drones (green ✚ SUPPORT) repair their allies — kill them first. Guardians (🛡) shield-cycle like the Warden.</Text>
    </Screen>
  );
}

/* ---------------- Trophy Room ---------------- */
export function TrophyRoom({ profile, back }) {
  const trophies = profile.bossTrophies || {};
  const unique = BOSSES.filter((b) => (trophies[b.id] || 0) > 0).length;
  return (
    <Screen>
      <BackBar back={back} title="🏆 Trophy Room" />
      <Card>
        <Text style={styles.cardTitle}>{unique}/10 bosses defeated</Text>
        <Text style={styles.muted}>
          Lifetime boss destroys: {profile.stats.bossKills} · Campaign: {Object.keys(profile.campaignCompleted || {}).length}/12 done
        </Text>
        <Bar value={unique / BOSSES.length} color="#f59e0b" height={8} />
      </Card>
      {BOSSES.map((b) => {
        const n = trophies[b.id] || 0;
        return (
          <Card key={b.id} style={styles.compCard}>
            <View style={styles.attTop}>
              <View style={[styles.bossDot, { backgroundColor: b.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.attName}>{b.name}</Text>
                <Text style={styles.attDesc}>{b.desc}</Text>
              </View>
              <Text style={[styles.trophyCount, n > 0 && { color: '#fbbf24' }]}>{n > 0 ? `×${n}` : '—'}</Text>
            </View>
          </Card>
        );
      })}
      <Text style={styles.hint}>Bosses rotate every 5 Solo waves, headline Boss Rush, and return as zombie-wave bosses. Every destroy pays a Supply Drop + 2 RP + 2 Components.</Text>
    </Screen>
  );
}

/* ---------------- Personal Room ---------------- */
const AVATAR_COLORS = ['#22d3ee', '#f472b6', '#4ade80', '#fbbf24', '#f87171', '#8b5cf6', '#60a5fa', '#e2e8f0'];

export function PersonalRoom({ profile, onUpdate, back, go }) {
  const ownedThemes = profile.ownedThemes || ['void'];
  const theme = ARENA_THEMES.find((t) => t.id === (profile.equippedTheme || 'void')) || ARENA_THEMES[0];
  const tapTheme = (t) => {
    buzz(profile);
    if (profile.equippedTheme === t.id) return;
    if (ownedThemes.includes(t.id)) {
      onUpdate({ ...profile, equippedTheme: t.id });
      return;
    }
    if (profile.credits < t.price) return;
    onUpdate({
      ...profile,
      credits: profile.credits - t.price,
      ownedThemes: [...ownedThemes, t.id],
      equippedTheme: t.id,
    });
  };
  return (
    <Screen>
      <BackBar back={back} title="🛋 Personal Room" />
      <Card>
        <Text style={styles.cardTitle}>“{profile.callsign}”</Text>
        <Text style={styles.muted}>Rename your callsign any time from Home (tap your name).</Text>
        <SectionTitle>Accent colour</SectionTitle>
        <View style={styles.swatchRow}>
          {AVATAR_COLORS.map((col) => (
            <TouchableOpacity
              key={col}
              style={[styles.swatch, { backgroundColor: col }, profile.avatarColor === col && styles.swatchOn]}
              onPress={() => { buzz(profile); onUpdate({ ...profile, avatarColor: col }); }}
            />
          ))}
        </View>
      </Card>

      <SectionTitle>Arena Theme</SectionTitle>
      <Card>
        <View style={[styles.themePreview, { backgroundColor: theme.wall, borderColor: theme.accent }]}>
          <Text style={[styles.themePreviewTxt, { color: theme.accent }]}>{theme.name}</Text>
        </View>
        <Text style={styles.hint}>Used as the simulated-arena colours in matches (camera AR shows your real room, of course).</Text>
      </Card>
      {ARENA_THEMES.map((t) => {
        const isOwned = ownedThemes.includes(t.id);
        const isEq = profile.equippedTheme === t.id;
        const affordable = profile.credits >= t.price;
        return (
          <Card key={t.id} style={styles.compCard}>
            <View style={styles.attTop}>
              <View style={[styles.bossDot, { backgroundColor: t.accent }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.attName}>{t.name}</Text>
                <Text style={styles.attDesc}>{isEq ? 'Now showing in your arena.' : isOwned ? 'Owned — equip it.' : `Cosmetic only — ${t.price} LC. No stats, ever.`}</Text>
              </View>
            </View>
            <PrimaryButton
              title={isEq ? 'EQUIPPED ✓' : isOwned ? 'EQUIP THEME' : affordable ? `BUY — ${t.price} LC` : `NEED ${t.price - profile.credits} MORE LC`}
              disabled={isEq || (!isOwned && !affordable)}
              color={isEq ? '#16a34a' : C.accent}
              onPress={() => tapTheme(t)}
              style={{ marginTop: 10 }}
            />
          </Card>
        );
      })}
      <GhostButton title="🎨 Gun tints live in the Armory" onPress={() => go && go('gunsmith')} style={{ marginTop: 4 }} />
    </Screen>
  );
}

/* ---------------- Campaign ---------------- */
export function CampaignScreen({ profile, back, startMatch }) {
  const completed = profile.campaignCompleted || {};
  const nextIdx = CAMPAIGN_MISSIONS.findIndex((m) => !completed[m.id]);
  return (
    <Screen>
      <BackBar back={back} title="📜 Campaign Operations" />
      <WalletLine profile={profile} />
      <Text style={styles.hint}>
        Twelve sequential operations across Solo, Boss Rush, Zombie Horde and Core Defense. Completing the next
        operation in its listed mode pays its reward on top of your match earnings (once — no farming the same op).
      </Text>
      {CAMPAIGN_MISSIONS.map((m, i) => {
        const done = !!completed[m.id];
        const isNext = i === nextIdx;
        return (
          <Card key={m.id} style={[styles.compCard, !done && !isNext && styles.lockedCard]}>
            <Text style={styles.attName}>
              {done ? '✓' : isNext ? '▸' : '🔒'} Chapter {m.chapter} — {m.title}
            </Text>
            <Text style={styles.attDesc}>{m.desc}</Text>
            <Text style={styles.rewardLine}>
              Reward: {m.reward.credits} LC · +{m.reward.rp} RP · +{m.reward.components} Components · Mode: {m.mode}
            </Text>
            {done ? (
              <Text style={[styles.attMeta, { color: C.green }]}>Operation complete ✓</Text>
            ) : isNext ? (
              <PrimaryButton title="▶  DEPLOY" onPress={() => startMatch(m.mode)} style={{ marginTop: 8 }} />
            ) : (
              <Text style={styles.attMeta}>Complete the previous operation to unlock.</Text>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backBtn: { alignSelf: 'flex-start', marginBottom: 8, paddingVertical: 8 },
  walletLine: { color: C.text, fontSize: 14, fontWeight: '800', marginBottom: 10 },
  hint: { color: C.muted, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  muted: { color: C.muted, fontSize: 14, lineHeight: 20 },
  mutedSmall: { color: C.muted, fontSize: 12.5, fontWeight: '700' },
  heroName: { color: C.text, fontSize: 20, fontWeight: '900', marginBottom: 6 },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '900', marginBottom: 4 },
  rewardLine: { color: C.amber, fontSize: 13, fontWeight: '800', marginTop: 6 },
  roomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roomBtn: { flexBasis: '47%', flexGrow: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginBottom: 12 },
  statLine: { color: C.cyan, fontSize: 12.5, fontWeight: '800', marginTop: 4, marginBottom: 8 },
  lockNote: { color: '#fca5a5', fontSize: 13, fontWeight: '700', marginTop: 4 },
  slotRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  slotName: { color: C.muted, fontSize: 13.5, fontWeight: '700' },
  slotVal: { color: C.text, fontSize: 13.5, fontWeight: '800' },
  compCard: { paddingVertical: 14 },
  lockedCard: { opacity: 0.55 },
  attTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  attIcon: { color: C.cyan, fontSize: 26, width: 34, textAlign: 'center' },
  attName: { color: C.text, fontSize: 16, fontWeight: '800' },
  attDesc: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  attMeta: { color: C.muted, fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  bpRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 },
  bpInput: {
    flex: 1, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, borderRadius: 10,
    color: C.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15,
  },
  bpBtn: { paddingVertical: 10 },
  bpActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  bpAction: { flex: 1 },
  bossDot: { width: 22, height: 22, borderRadius: 11, marginTop: 2 },
  trophyCount: { color: C.muted, fontSize: 17, fontWeight: '900' },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: '#fff' },
  themePreview: { borderRadius: 12, borderWidth: 2, paddingVertical: 22, alignItems: 'center', marginBottom: 6 },
  themePreviewTxt: { fontSize: 18, fontWeight: '900', letterSpacing: 1 },
});
