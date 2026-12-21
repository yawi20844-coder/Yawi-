import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { C, radius } from '../theme.js';

export function Screen({ children, scroll = true }) {
  const inner = scroll ? (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={styles.flex}>{children}</View>
  );
  return <View style={styles.screen}>{inner}</View>;
}

export function PrimaryButton({ title, onPress, disabled, color, style }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.primaryBtn,
        { backgroundColor: disabled ? '#2a2a4d' : color || C.accent },
        style,
      ]}
    >
      <Text style={[styles.primaryBtnText, disabled && styles.disabledText]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function GhostButton({ title, onPress, disabled, style, textStyle }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[styles.ghostBtn, disabled && styles.disabledBtn, style]}
    >
      <Text style={[styles.ghostBtnText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Bar({ value, color, height = 8, bg = '#232340' }) {
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={[styles.barTrack, { height, backgroundColor: bg }]}>
      <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: color || C.accent }]} />
    </View>
  );
}

export function Toggle({ value, onChange, label, desc }) {
  return (
    <TouchableOpacity activeOpacity={0.8} style={styles.toggleRow} onPress={() => onChange(!value)}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {desc ? <Text style={styles.rowDesc}>{desc}</Text> : null}
      </View>
      <View style={[styles.toggleTrack, value && styles.toggleTrackOn]}>
        <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
      </View>
    </TouchableOpacity>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function StatCell({ label, value, color }) {
  return (
    <View style={styles.statCell}>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function creditsText(n) {
  return `${(n || 0).toLocaleString()} LC`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scrollContent: { padding: 18, paddingBottom: 40 },
  primaryBtn: {
    borderRadius: radius, paddingVertical: 15, paddingHorizontal: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 0.4 },
  disabledText: { color: C.muted },
  ghostBtn: {
    borderRadius: radius, paddingVertical: 12, paddingHorizontal: 16,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.panel, borderWidth: 1, borderColor: C.line,
  },
  disabledBtn: { opacity: 0.45 },
  ghostBtnText: { color: C.text, fontSize: 15, fontWeight: '700' },
  card: {
    backgroundColor: C.panel, borderWidth: 1, borderColor: C.line,
    borderRadius: radius, padding: 16, marginBottom: 14,
  },
  sectionTitle: {
    color: C.text, fontSize: 20, fontWeight: '900', marginTop: 8, marginBottom: 12,
  },
  barTrack: { borderRadius: 99, overflow: 'hidden', width: '100%' },
  barFill: { height: '100%', borderRadius: 99 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  rowLabel: { color: C.text, fontSize: 16, fontWeight: '700' },
  rowDesc: { color: C.muted, fontSize: 13, marginTop: 2, lineHeight: 18 },
  toggleTrack: {
    width: 52, height: 30, borderRadius: 99, backgroundColor: '#2a2a4d',
    justifyContent: 'center', paddingHorizontal: 3,
  },
  toggleTrackOn: { backgroundColor: C.accent },
  toggleThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#cbd5e1' },
  toggleThumbOn: { alignSelf: 'flex-end', backgroundColor: '#fff' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99,
    backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, marginRight: 8,
  },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.muted, fontWeight: '700', fontSize: 14 },
  chipTextActive: { color: '#fff' },
  statCell: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  statValue: { color: C.text, fontSize: 20, fontWeight: '900' },
  statLabel: { color: C.muted, fontSize: 12, marginTop: 2, textAlign: 'center' },
});
