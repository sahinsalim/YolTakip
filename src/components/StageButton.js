import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { COLORS } from '../constants/theme';
import { fmtTime } from '../utils/time';

export default function StageButton({
  stage,
  index,
  isoTime,
  isCurrent,
  isDone,
  isSkipped,
  isLocked,
  onPress,
  onSkip,
}) {
  const locked = isLocked && !isDone && !isSkipped;

  return (
    <Pressable
      onPress={locked ? null : onPress}
      style={({ pressed }) => [
        styles.card,
        isCurrent && styles.cardActive,
        isDone && styles.cardDone,
        isSkipped && styles.cardSkipped,
        locked && styles.cardLocked,
        pressed && !locked && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View
        style={[
          styles.leftBar,
          isCurrent && styles.leftBarActive,
          isDone && styles.leftBarDone,
          isSkipped && styles.leftBarSkipped,
        ]}
      />
      <Text
        style={[
          styles.num,
          isCurrent && { color: COLORS.accent },
          isDone && { color: COLORS.success },
          isSkipped && { color: COLORS.textDim },
        ]}
      >
        {String(index + 1).padStart(2, '0')}
      </Text>
      <View style={[styles.iconBox, isCurrent && { backgroundColor: COLORS.accent }]}>
        <Text style={[styles.icon, isSkipped && { opacity: 0.4 }]}>{stage.icon}</Text>
      </View>
      <View style={styles.body}>
        <Text style={[styles.label, isSkipped && styles.textMuted]}>{stage.label}</Text>
        <Text style={styles.hint}>
          {isDone
            ? 'Kaydedildi · düzenlemek için dokun'
            : isSkipped
            ? 'Atlandı · dokunarak geri al'
            : stage.hint}
        </Text>
      </View>

      {isDone && <Text style={styles.time}>{fmtTime(isoTime)}</Text>}
      {isSkipped && <Text style={styles.skippedLabel}>—</Text>}

      {isCurrent && (
        <View style={styles.currentActions}>
          <Text style={styles.tapCue}>Dokun</Text>
          {onSkip && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onSkip();
              }}
              style={styles.skipBtn}
              hitSlop={8}
            >
              <Text style={styles.skipBtnText}>Atla</Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    paddingLeft: 18,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardActive: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255,216,77,0.08)',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cardDone: { opacity: 0.85 },
  cardSkipped: { opacity: 0.55 },
  cardLocked: { opacity: 0.4 },
  leftBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: COLORS.textDim,
    opacity: 0.3,
  },
  leftBarActive: { backgroundColor: COLORS.accent, opacity: 1 },
  leftBarDone: { backgroundColor: COLORS.success, opacity: 1 },
  leftBarSkipped: { backgroundColor: COLORS.textDim, opacity: 0.6 },
  num: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textDim,
    width: 26,
    letterSpacing: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.bgElev,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: { fontSize: 20 },
  body: { flex: 1 },
  label: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  textMuted: { color: COLORS.textDim, textDecorationLine: 'line-through' },
  hint: { color: COLORS.textDim, fontSize: 12 },
  time: {
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.success,
    marginLeft: 8,
  },
  skippedLabel: {
    fontFamily: 'monospace',
    fontSize: 18,
    color: COLORS.textDim,
    marginLeft: 8,
  },
  currentActions: {
    alignItems: 'flex-end',
    marginLeft: 8,
    gap: 6,
  },
  tapCue: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: COLORS.accent,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElev,
  },
  skipBtnText: {
    color: COLORS.textDim,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
