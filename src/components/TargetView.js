import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C } from '../theme.js';

const DTYPE_LABELS = {
  scout: 'SCOUT', gunner: 'GUNNER', weaver: 'WEAVER', tank: 'TANK', swarm: 'SWARM',
  guardian: 'GUARDIAN', support: 'SUPPORT', elite: 'ELITE',
};

// Renders one target (drone / bot soldier / boss) at %-based coordinates.
// Rotation for rotors uses `now` so the loop animation is driven by game frames.
export default function TargetView({ e, now }) {
  const left = `${e.x}%`;
  const top = `${e.y}%`;
  const size = e.size || 64;
  const flash = now < (e.flashUntil || 0);
  const stunned = now < (e.stunUntil || 0);
  const invisible = e.stealth && Math.sin(now / 260) > 0.45;

  const bodyColor = flash ? '#ffffff' : e.color || '#f87171';

  if (e.kind === 'bot') {
    return (
      <View style={[styles.botWrap, { left, top, width: size, height: size * 1.45, marginLeft: -size / 2, opacity: invisible ? 0.25 : 1 }]} pointerEvents="none">
        <Bar value={e.hp / e.maxHp} color={bodyColor} />
        <View style={[styles.botHead, { backgroundColor: bodyColor }]} />
        <View style={[styles.botBody, { backgroundColor: bodyColor }]}>
          <Text style={styles.botGlyph}>{stunned ? '✦' : '⬢'}</Text>
          <View style={styles.botGun} />
        </View>
        <Text style={styles.botName} numberOfLines={1}>{e.name}</Text>
        {stunned && <Text style={styles.stunTag}>STUNNED</Text>}
      </View>
    );
  }

  if (e.kind === 'zombie') {
    // Shambler: head hitbox is the top band — headshots deal bonus damage.
    return (
      <View style={[styles.botWrap, { left, top, width: size, height: size * 1.4, marginLeft: -size / 2, transform: [{ rotate: stunned ? '0deg' : `${Math.sin(now / 300 + (e.phase || 0)) * 7}deg` }] }]} pointerEvents="none">
        <Bar value={e.hp / e.maxHp} color={bodyColor} />
        <View style={[styles.botHead, { backgroundColor: flash ? '#ffffff' : '#a3e635' }]} />
        <View style={[styles.botBody, { backgroundColor: bodyColor }]}>
          <Text style={styles.botGlyph}>{stunned ? '✦' : '☠'}</Text>
        </View>
        <Text style={styles.botName} numberOfLines={1}>ZOMBIE</Text>
        {stunned && <Text style={styles.stunTag}>STUNNED</Text>}
      </View>
    );
  }

  // Drone / boss
  const rotorDeg = `${(now / 18) % 360}deg`;
  const isBoss = e.kind === 'boss';
  return (
    <View
      style={[
        styles.droneWrap,
        {
          left, top, width: size, height: size * (isBoss ? 0.8 : 0.72),
          opacity: invisible ? 0.22 : 1,
          transform: [{ rotate: e.tilt ? `${e.tilt}deg` : '0deg' }],
        },
      ]}
      pointerEvents="none"
    >
      {(e.hp < e.maxHp || isBoss) && <Bar value={e.hp / e.maxHp} color={bodyColor} />}
      {/* rotors */}
      <View style={[styles.rotor, { transform: [{ rotate: rotorDeg }] }]} />
      <View style={[styles.rotor, { transform: [{ rotate: rotorDeg }], right: 0, left: undefined }]} />
      {/* body */}
      <View style={[styles.droneBody, { backgroundColor: bodyColor, borderRadius: isBoss ? 18 : 14 }]}>
        <View style={styles.droneEye} />
        {isBoss && <Text style={styles.bossCrown}>♛</Text>}
      </View>
      <Text style={styles.droneLabel} numberOfLines={1}>
        {isBoss ? e.name : stunned ? 'STUNNED' : DTYPE_LABELS[e.dtype] || ''}
      </Text>
    </View>
  );
}

function Bar({ value, color }) {
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={styles.hpTrack}>
      <View style={[styles.hpFill, { width: `${pct * 100}%`, backgroundColor: pct > 0.35 ? color : '#ef4444' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  hpTrack: {
    height: 6, borderRadius: 99, backgroundColor: 'rgba(0,0,0,0.55)',
    overflow: 'hidden', marginBottom: 4, alignSelf: 'stretch',
  },
  hpFill: { height: '100%', borderRadius: 99 },
  botWrap: { position: 'absolute', alignItems: 'center', marginLeft: -30 },
  botHead: { width: 22, height: 22, borderRadius: 11, marginTop: 4 },
  botBody: {
    width: 44, height: 52, borderRadius: 12, marginTop: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  botGlyph: { color: 'rgba(0,0,0,0.55)', fontSize: 18, fontWeight: '900' },
  botGun: { position: 'absolute', right: -16, top: 16, width: 26, height: 7, borderRadius: 3, backgroundColor: '#0b0b18' },
  botName: { color: '#fff', fontSize: 11, fontWeight: '800', marginTop: 3, textShadowColor: '#000', textShadowRadius: 4 },
  stunTag: { color: '#fde68a', fontSize: 10, fontWeight: '900' },
  droneWrap: { position: 'absolute', alignItems: 'center', marginLeft: -40 },
  rotor: {
    position: 'absolute', top: -6, left: 2, width: 26, height: 5, borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  droneBody: {
    flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(0,0,0,0.3)',
  },
  droneEye: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#0b0b18', borderWidth: 3, borderColor: '#fff' },
  bossCrown: { position: 'absolute', top: -4, color: '#fff', fontSize: 18 },
  droneLabel: {
    color: '#fff', fontSize: 10, fontWeight: '800', marginTop: 2,
    textShadowColor: '#000', textShadowRadius: 4,
  },
});
