import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WEAPONS } from '../data/game.js';

// Stylised first-person blaster drawn from Views (no image assets needed).
// `kick` = 0..1 recoil impulse, `tintColor` from equipped tint,
// `aimed` tightens the stance (AIM button held).
function GunView({ weaponId, tintColor, kick = 0, aimed = false }) {
  const w = WEAPONS.find((x) => x.id === weaponId) || WEAPONS[0];
  const body = tintColor || w.color;
  const barrelLen = w.id === 'rpg' ? 150 : w.id === 'scatter' ? 120 : w.id === 'squall' ? 110 : 130;
  const lift = -Math.round(kick * 16);
  const back = Math.round(kick * 10);

  return (
    <View style={[styles.wrap, { transform: [{ translateY: lift }, { translateX: back }] }]} pointerEvents="none">
      {/* barrel */}
      <View style={[styles.barrel, { width: barrelLen, backgroundColor: '#1e1e38' }]}>
        <View style={[styles.muzzle, { backgroundColor: body }]} />
        {w.id === 'rpg' && <View style={[styles.rocket, { backgroundColor: '#f87171' }]} />}
        {w.id === 'scatter' && (
          <>
            <View style={[styles.vent, { top: 2 }]} />
            <View style={[styles.vent, { top: 12 }]} />
          </>
        )}
      </View>
      {/* receiver */}
      <View style={[styles.receiver, { backgroundColor: body, opacity: aimed ? 0.92 : 1 }]}>
        <View style={styles.sightPost} />
        <View style={styles.rail} />
        <Text style={styles.gunIcon}>{w.icon}</Text>
      </View>
      {/* grip + hand guard */}
      <View style={[styles.grip, { transform: [{ rotate: '18deg' }] }]} />
      <View style={[styles.foregrip, { backgroundColor: body }]} />
      {/* tracer glow at muzzle when kicked */}
      {kick > 0.35 && <View style={[styles.flash, { backgroundColor: body }]} />}
    </View>
  );
}

// Re-rendered with the HUD every tick; only repaint when the visible
// state actually changes (kick bucketed to 1/16 steps of recoil).
export default React.memo(GunView, (p, n) =>
  p.weaponId === n.weaponId && p.tintColor === n.tintColor && p.aimed === n.aimed &&
  Math.round((p.kick || 0) * 16) === Math.round((n.kick || 0) * 16));

const styles = StyleSheet.create({
  wrap: { width: 280, height: 110, alignItems: 'center' },
  barrel: { height: 22, borderRadius: 10, marginTop: 6, alignSelf: 'center' },
  muzzle: { position: 'absolute', right: -6, top: 4, width: 14, height: 14, borderRadius: 7 },
  rocket: { position: 'absolute', right: 16, top: 5, width: 12, height: 12, borderRadius: 6 },
  vent: { position: 'absolute', right: 22, width: 18, height: 4, borderRadius: 2, backgroundColor: '#0b0b18' },
  receiver: {
    width: 190, height: 42, borderRadius: 12, marginTop: -4,
    alignItems: 'center', justifyContent: 'center',
  },
  sightPost: { position: 'absolute', top: -14, width: 8, height: 16, borderRadius: 3, backgroundColor: '#0b0b18' },
  rail: { position: 'absolute', top: 4, width: 120, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.35)' },
  gunIcon: { color: 'rgba(255,255,255,0.85)', fontSize: 18, fontWeight: '900' },
  grip: { position: 'absolute', bottom: -18, left: 86, width: 20, height: 44, borderRadius: 8, backgroundColor: '#14142a' },
  foregrip: { position: 'absolute', bottom: -8, right: 52, width: 16, height: 30, borderRadius: 7 },
  flash: { position: 'absolute', top: -8, width: 54, height: 54, borderRadius: 27, opacity: 0.55 },
});
