import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { STAGES } from '../constants/stages';
import { SKIPPED } from '../storage/tripStorage';
import EditTimeModal from './EditTimeModal';
import { fmtDate, fmtTime, weekdayShort, weekdayName } from '../utils/time';

function generatePastDates(count = 90) {
  const dates = [];
  const today = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    dates.push(key);
  }
  return dates;
}

export default function AddPastDayModal({ visible, existingData, onClose, onSave }) {
  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);
  const [stageData, setStageData] = useState({});
  const [dayOff, setDayOff] = useState(false);
  const [editingStage, setEditingStage] = useState(null);

  const dates = useMemo(() => generatePastDates(90), []);

  const handleSelectDate = (date) => {
    const existing = existingData[date] || {};
    const preData = {};
    STAGES.forEach((s) => {
      if (existing[s.id]) preData[s.id] = existing[s.id];
    });
    if (existing._busLine) preData._busLine = existing._busLine;
    if (existing._shuttlePlate) preData._shuttlePlate = existing._shuttlePlate;
    setStageData(preData);
    setDayOff(existing._dayOff === true);
    setSelectedDate(date);
    setStep(1);
  };

  const handleSkipToggle = (stageId) => {
    setStageData((prev) => {
      if (prev[stageId] === SKIPPED) {
        const next = { ...prev };
        delete next[stageId];
        return next;
      }
      return { ...prev, [stageId]: SKIPPED };
    });
  };

  const handleTimeSave = (newISO) => {
    setStageData((prev) => ({ ...prev, [editingStage.stageId]: newISO }));
    setEditingStage(null);
  };

  const handleSave = () => {
    const record = { ...stageData };
    if (dayOff) record._dayOff = true;
    onSave(selectedDate, record);
    handleClose();
  };

  const handleClose = () => {
    setStep(0);
    setSelectedDate(null);
    setStageData({});
    setDayOff(false);
    setEditingStage(null);
    onClose();
  };

  const defaultTimeForDate = (date) =>
    new Date(date + 'T08:00:00').toISOString();

  const morningStages = STAGES.filter((s) => s.section === 'morning');
  const eveningStages = STAGES.filter((s) => s.section === 'evening');

  const renderStageRow = (stage) => {
    const val = stageData[stage.id];
    const isStageSkipped = val === SKIPPED;
    const hasTime = val && val !== SKIPPED;

    return (
      <View style={styles.stageRow} key={stage.id}>
        <Text style={styles.stageIcon}>{stage.icon}</Text>
        <Text style={styles.stageLabel} numberOfLines={1}>
          {stage.label}
        </Text>
        <View style={styles.stageActions}>
          <Pressable
            style={[styles.skipBtn, isStageSkipped && styles.skipBtnActive]}
            onPress={() => handleSkipToggle(stage.id)}
          >
            <Text style={[styles.skipBtnText, isStageSkipped && styles.skipBtnTextActive]}>
              {isStageSkipped ? 'Atlandı' : 'Atla'}
            </Text>
          </Pressable>
          {!isStageSkipped && (
            <Pressable
              style={[styles.timeBtn, hasTime && styles.timeBtnActive]}
              onPress={() =>
                setEditingStage({
                  stageId: stage.id,
                  label: stage.label,
                  currentISO: val || null,
                })
              }
            >
              <Text style={[styles.timeBtnText, hasTime && styles.timeBtnTextActive]}>
                {hasTime ? fmtTime(val) : '+ Saat'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  const stageListItems = [
    { type: 'section', label: '☀️  SABAH YOLCULUĞU', key: 'sec_morning' },
    ...morningStages.map((s) => ({ type: 'stage', stage: s, key: s.id })),
    { type: 'section', label: '🌙  AKŞAM YOLCULUĞU', key: 'sec_evening' },
    ...eveningStages.map((s) => ({ type: 'stage', stage: s, key: s.id })),
    { type: 'save', key: 'save' },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <SafeAreaView style={styles.container}>
        {step === 0 ? (
          <>
            <View style={styles.header}>
              <Text style={styles.title}>Geçmiş Gün Ekle</Text>
              <Pressable onPress={handleClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>
            <Text style={styles.listHint}>Son 90 gün · Nokta = kayıt var</Text>
            <FlatList
              data={dates}
              keyExtractor={(d) => d}
              contentContainerStyle={styles.dateList}
              renderItem={({ item: date }) => {
                const hasData = !!existingData[date];
                const isOff = existingData[date]?._dayOff === true;
                return (
                  <Pressable style={styles.dateRow} onPress={() => handleSelectDate(date)}>
                    <Text style={styles.dateWeekday}>{weekdayShort(date)}</Text>
                    <Text style={styles.dateText}>{fmtDate(date)}</Text>
                    {hasData && (
                      <View style={[styles.dateDot, isOff && styles.dateDotOff]} />
                    )}
                  </Pressable>
                );
              }}
            />
          </>
        ) : (
          <>
            <View style={styles.header}>
              <Pressable onPress={() => setStep(0)}>
                <Text style={styles.backBtn}>← Geri</Text>
              </Pressable>
              <Text style={styles.title}>{fmtDate(selectedDate)}</Text>
              <Pressable onPress={handleClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            <Pressable
              style={[styles.dayOffToggle, dayOff && styles.dayOffToggleActive]}
              onPress={() => setDayOff(!dayOff)}
            >
              <Text style={[styles.dayOffText, dayOff && styles.dayOffTextActive]}>
                {dayOff ? '☀️ İzin Günü  ·  kaldırmak için dokun' : '☀️ İzin Günü Olarak İşaretle'}
              </Text>
            </Pressable>

            {dayOff ? (
              <View style={styles.dayOffConfirm}>
                <Text style={styles.dayOffConfirmText}>
                  Bu gün izin günü olarak kaydedilecek.
                </Text>
                <Pressable style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>Kaydet</Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={stageListItems}
                keyExtractor={(item) => item.key}
                contentContainerStyle={styles.stageList}
                renderItem={({ item }) => {
                  if (item.type === 'section') {
                    return <Text style={styles.sectionLabel}>{item.label}</Text>;
                  }
                  if (item.type === 'save') {
                    return (
                      <Pressable style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveBtnText}>Kaydet</Text>
                      </Pressable>
                    );
                  }
                  return renderStageRow(item.stage);
                }}
              />
            )}

            {editingStage && (
              <EditTimeModal
                visible={!!editingStage}
                title={editingStage.label}
                initialISO={editingStage.currentISO || defaultTimeForDate(selectedDate)}
                onSave={handleTimeSave}
                onCancel={() => setEditingStage(null)}
              />
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 12,
  },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  closeBtnText: { color: COLORS.textDim, fontSize: 20 },
  backBtn: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },

  listHint: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: 'monospace',
    letterSpacing: 1,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  dateList: { paddingHorizontal: 20 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  dateWeekday: {
    color: COLORS.accent,
    fontSize: 11,
    fontFamily: 'monospace',
    letterSpacing: 1,
    width: 32,
  },
  dateText: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: '600' },
  dateDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.textDim },
  dateDotOff: { backgroundColor: COLORS.accent },

  dayOffToggle: {
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElev,
    alignItems: 'center',
  },
  dayOffToggleActive: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255,216,77,0.1)',
  },
  dayOffText: { color: COLORS.textDim, fontSize: 13, fontWeight: '600' },
  dayOffTextActive: { color: COLORS.accent },

  dayOffConfirm: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    gap: 20,
  },
  dayOffConfirmText: {
    color: COLORS.textDim,
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'monospace',
  },

  stageList: { paddingHorizontal: 20, paddingBottom: 20 },
  sectionLabel: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: 'monospace',
    letterSpacing: 2,
    paddingTop: 16,
    paddingBottom: 8,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 6,
    gap: 8,
  },
  stageIcon: { fontSize: 18 },
  stageLabel: { flex: 1, color: COLORS.text, fontSize: 13, fontWeight: '600' },
  stageActions: { flexDirection: 'row', gap: 6 },

  skipBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElev,
  },
  skipBtnActive: {
    borderColor: 'rgba(255,216,77,0.3)',
    backgroundColor: 'rgba(255,216,77,0.08)',
  },
  skipBtnText: { color: COLORS.textDim, fontSize: 11, fontWeight: '600' },
  skipBtnTextActive: { color: COLORS.accent },

  timeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElev,
    minWidth: 56,
    alignItems: 'center',
  },
  timeBtnActive: {
    borderColor: 'rgba(255,216,77,0.4)',
    backgroundColor: 'rgba(255,216,77,0.08)',
  },
  timeBtnText: { color: COLORS.textDim, fontSize: 11, fontFamily: 'monospace', fontWeight: '600' },
  timeBtnTextActive: { color: COLORS.accent },

  saveBtn: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
  },
  saveBtnText: { color: COLORS.bg, fontWeight: '700', fontSize: 15 },
});
