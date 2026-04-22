import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { COLORS } from '../constants/theme';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5; // 2 üst + seçili + 2 alt
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

/**
 * Dijital wheel picker - bir sayı aralığı içinde scroll ile seçim.
 * Kullanıcı manuel girmek isterse dokunup yazabilir.
 */
function WheelPicker({ values, selectedValue, onChange, label }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const idx = values.indexOf(selectedValue);
    if (idx >= 0) {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: false });
      }, 50);
    }
  }, [selectedValue]);

  const handleMomentumScrollEnd = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(values.length - 1, idx));
    const newVal = values[clamped];
    if (newVal !== selectedValue) onChange(newVal);
    scrollRef.current?.scrollTo({ y: clamped * ITEM_HEIGHT, animated: true });
  };

  return (
    <View style={styles.wheelWrap}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <View style={styles.wheelContainer}>
        <View pointerEvents="none" style={styles.selectionBand} />
        <ScrollView
          ref={scrollRef}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 2 }}
        >
          {values.map((val) => {
            const isSelected = val === selectedValue;
            return (
              <View key={val} style={styles.wheelItem}>
                <Text style={[styles.wheelText, isSelected && styles.wheelTextSelected]}>
                  {String(val).padStart(2, '0')}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

export default function EditTimeModal({ visible, title, initialISO, onSave, onCancel, onDelete }) {
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);
  const [originalISO, setOriginalISO] = useState(null);

  useEffect(() => {
    if (visible) {
      const d = initialISO ? new Date(initialISO) : new Date();
      setHour(d.getHours());
      setMinute(d.getMinutes());
      setOriginalISO(initialISO);
    }
  }, [visible, initialISO]);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  const handleSave = () => {
    // Eğer initialISO varsa günü ondan al, yoksa bugünü kullan
    const d = originalISO ? new Date(originalISO) : new Date();
    d.setHours(hour, minute, 0, 0);
    onSave(d.toISOString());
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>Saati seçin</Text>

          <View style={styles.pickers}>
            <WheelPicker values={hours} selectedValue={hour} onChange={setHour} label="SAAT" />
            <Text style={styles.separator}>:</Text>
            <WheelPicker
              values={minutes}
              selectedValue={minute}
              onChange={setMinute}
              label="DAKİKA"
            />
          </View>

          <View style={styles.actions}>
            <Pressable style={styles.btn} onPress={onCancel}>
              <Text style={styles.btnText}>İptal</Text>
            </Pressable>
            {onDelete && (
              <Pressable style={[styles.btn, styles.btnDanger]} onPress={onDelete}>
                <Text style={[styles.btnText, { color: COLORS.danger }]}>Sil</Text>
              </Pressable>
            )}
            <Pressable style={[styles.btn, styles.btnPrimary]} onPress={handleSave}>
              <Text style={[styles.btnText, { color: COLORS.bg }]}>Kaydet</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: COLORS.bgElev,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  title: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
  subtitle: {
    color: COLORS.textDim,
    fontSize: 11,
    marginTop: 4,
    fontFamily: 'monospace',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  pickers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    gap: 12,
  },
  separator: {
    color: COLORS.accent,
    fontSize: 42,
    fontWeight: '700',
    fontFamily: 'monospace',
    marginTop: 16,
  },
  wheelWrap: { alignItems: 'center' },
  wheelLabel: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: 'monospace',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  wheelContainer: {
    height: PICKER_HEIGHT,
    width: 90,
    backgroundColor: COLORS.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  selectionBand: {
    position: 'absolute',
    top: ITEM_HEIGHT * 2,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(255,216,77,0.08)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,216,77,0.3)',
    zIndex: 1,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    fontSize: 24,
    fontFamily: 'monospace',
    color: COLORS.textDim,
    fontWeight: '600',
    opacity: 0.5,
  },
  wheelTextSelected: {
    color: COLORS.accent,
    opacity: 1,
    fontSize: 28,
    fontWeight: '700',
  },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  btn: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  btnDanger: { borderColor: 'rgba(248,113,113,0.4)' },
  btnText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
});
