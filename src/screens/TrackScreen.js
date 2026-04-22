import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { STAGES } from '../constants/stages';
import { COLORS } from '../constants/theme';
import {
  getTripByDate,
  setStageTime,
  skipStage,
  clearStageTime,
  deleteTrip,
  isRecorded,
  isSkipped,
  isDayOff,
  setDayOff,
  setTripNote,
} from '../storage/tripStorage';
import { todayKey, fmtFullDate, fmtDuration } from '../utils/time';
import { computeTodaySummary } from '../utils/analytics';
import StageButton from '../components/StageButton';
import LiveClock from '../components/LiveClock';
import EditTimeModal from '../components/EditTimeModal';
import Toast from '../components/Toast';
import { updateLiveNotification } from '../services/notifications';
import { fetchTodayWeather } from '../services/weather';
import { setWeather } from '../storage/tripStorage';

export default function TrackScreen() {
  const [record, setRecord] = useState({});
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState({ visible: false, message: '' });
  const [busLine, setBusLine] = useState('');
  const [shuttlePlate, setShuttlePlate] = useState('');

  const refresh = useCallback(async () => {
    const r = await getTripByDate(todayKey());
    setRecord(r);
  }, []);

  useEffect(() => {
    setBusLine(record._busLine || '');
    setShuttlePlate(record._shuttlePlate || '');
  }, [record._busLine, record._shuttlePlate]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  // Bir sonraki yapılmamış aşamayı bulur (recorded veya skipped değilse)
  const getCurrentIndex = () => {
    for (let i = 0; i < STAGES.length; i++) {
      if (!record[STAGES[i].id]) return i;
    }
    return -1;
  };

  const currentIdx = getCurrentIndex();

  const showToast = (msg) => setToast({ visible: true, message: msg });

  const maybeRecordWeather = () => {
    if (record._weather) return;
    fetchTodayWeather()
      .then((w) => w && setWeather(todayKey(), w))
      .catch(() => {});
  };

  const handleStagePress = async (stage) => {
    const val = record[stage.id];

    if (isRecorded(val)) {
      setEditing({ stageId: stage.id, isoTime: val });
      return;
    }

    if (isSkipped(val)) {
      await clearStageTime(todayKey(), stage.id);
      await refresh();
      showToast('Geri alındı');
      updateLiveNotification();
      return;
    }

    const now = new Date().toISOString();
    await setStageTime(todayKey(), stage.id, now);
    await refresh();
    showToast(`${stage.label} kaydedildi`);
    updateLiveNotification();
    maybeRecordWeather();
  };

  const handleSkip = async (stage) => {
    await skipStage(todayKey(), stage.id);
    await refresh();
    showToast(`${stage.label} atlandı`);
    updateLiveNotification();
  };

  const handleEditSave = async (newISO) => {
    await setStageTime(todayKey(), editing.stageId, newISO);
    setEditing(null);
    await refresh();
    showToast('Güncellendi');
    updateLiveNotification();
  };

  const handleEditDelete = async () => {
    await clearStageTime(todayKey(), editing.stageId);
    setEditing(null);
    await refresh();
    showToast('Silindi');
    updateLiveNotification();
  };

  const handleToggleDayOff = async () => {
    const off = isDayOff(record);
    if (!off) {
      Alert.alert('İzin Günü', 'Bugün izinli olarak işaretlensin mi?', [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'İzinliyim',
          onPress: async () => {
            await setDayOff(todayKey(), true);
            await refresh();
            updateLiveNotification();
          },
        },
      ]);
    } else {
      await setDayOff(todayKey(), false);
      await refresh();
      updateLiveNotification();
    }
  };

  const handleNoteSave = async (field, value) => {
    await setTripNote(todayKey(), field, value);
  };

  const handleResetToday = () => {
    Alert.alert('Bugünü Sıfırla', 'Bugünün tüm kayıtları silinsin mi?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: async () => {
          await deleteTrip(todayKey());
          await refresh();
          showToast('Bugün sıfırlandı');
        },
      },
    ]);
  };

  const summary = computeTodaySummary(record);
  const dayOff = isDayOff(record);

  const morningStages = STAGES.map((s, i) => ({ ...s, originalIndex: i })).filter(
    (s) => s.section === 'morning'
  );
  const eveningStages = STAGES.map((s, i) => ({ ...s, originalIndex: i })).filter(
    (s) => s.section === 'evening'
  );

  const renderStage = (stage) => {
    const val = record[stage.id];
    const done = isRecorded(val);
    const skipped = isSkipped(val);
    const isCurrent = stage.originalIndex === currentIdx;
    const locked = !done && !skipped && !isCurrent;

    return (
      <StageButton
        key={stage.id}
        stage={stage}
        index={stage.originalIndex}
        isoTime={val}
        isCurrent={isCurrent}
        isDone={done}
        isSkipped={skipped}
        isLocked={locked}
        onPress={() => handleStagePress(stage)}
        onSkip={isCurrent ? () => handleSkip(stage) : null}
      />
    );
  };

  const morningDone = morningStages.every((s) => record[s.id]);
  const eveningStarted = eveningStages.some((s) => record[s.id]);
  const hasData = Object.keys(record).length > 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Yol<Text style={{ color: COLORS.accent }}>.</Text>Takip
          </Text>
          <Text style={styles.date}>{fmtFullDate()}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 8 }}>
          <LiveClock />
          <Pressable
            style={[styles.dayOffPill, dayOff && styles.dayOffPillActive]}
            onPress={handleToggleDayOff}
          >
            <Text style={[styles.dayOffPillText, dayOff && styles.dayOffPillTextActive]}>
              {dayOff ? '☀️ İzinliyim' : 'İzin Al'}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {dayOff ? (
          <View style={styles.dayOffBanner}>
            <Text style={styles.dayOffBannerIcon}>☀️</Text>
            <Text style={styles.dayOffBannerTitle}>İzin Günü</Text>
            <Text style={styles.dayOffBannerSub}>Bugün için takip yapılmıyor</Text>
          </View>
        ) : (
          <>
            <SectionHeader
              label="SABAH YOLCULUĞU"
              icon="☀️"
              active={!morningDone}
              done={morningDone}
            />
            {morningStages.map(renderStage)}

            <View style={{ height: 12 }} />
            <SectionHeader
              label="AKŞAM YOLCULUĞU"
              icon="🌙"
              active={morningDone && !eveningStarted}
              done={eveningStages.every((s) => record[s.id])}
            />
            {eveningStages.map(renderStage)}

            {/* Notlar */}
            <View style={styles.notesCard}>
              <Text style={styles.notesTitle}>NOTLAR</Text>
              <View style={styles.noteRow}>
                <Text style={styles.noteLabel}>🚌 Otobüs Hattı</Text>
                <TextInput
                  style={styles.noteInput}
                  value={busLine}
                  onChangeText={setBusLine}
                  onEndEditing={() => handleNoteSave('_busLine', busLine)}
                  placeholder="örn. 34, 58T"
                  placeholderTextColor={COLORS.textDim}
                />
              </View>
              <View style={[styles.noteRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.noteLabel}>🚐 Servis Plakası</Text>
                <TextInput
                  style={styles.noteInput}
                  value={shuttlePlate}
                  onChangeText={setShuttlePlate}
                  onEndEditing={() => handleNoteSave('_shuttlePlate', shuttlePlate)}
                  placeholder="örn. 34 ABC 123"
                  placeholderTextColor={COLORS.textDim}
                />
              </View>
            </View>

            {summary.length > 0 && (
              <View style={styles.summary}>
                <Text style={styles.summaryTitle}>BUGÜNÜN ÖZETİ</Text>
                {summary.map(([k, v]) => (
                  <View style={styles.summaryRow} key={k}>
                    <Text style={styles.summaryK}>{k}</Text>
                    <Text style={styles.summaryV}>{fmtDuration(v)}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {hasData && (
          <Pressable style={styles.resetBtn} onPress={handleResetToday}>
            <Text style={styles.resetText}>Bugünü Sıfırla</Text>
          </Pressable>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <EditTimeModal
        visible={!!editing}
        title={editing ? STAGES.find((s) => s.id === editing.stageId)?.label : ''}
        initialISO={editing?.isoTime}
        onSave={handleEditSave}
        onCancel={() => setEditing(null)}
        onDelete={handleEditDelete}
      />

      <Toast
        visible={toast.visible}
        message={toast.message}
        onHide={() => setToast({ visible: false, message: '' })}
      />
    </SafeAreaView>
  );
}

// Sabah/Akşam bölüm başlığı
function SectionHeader({ label, icon, active, done }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIcon, active && styles.sectionIconActive]}>
        <Text style={styles.sectionIconEmoji}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionLabel, active && { color: COLORS.accent }]}>{label}</Text>
        <Text style={styles.sectionStatus}>
          {done ? '✓ tamamlandı' : active ? '· devam ediyor' : '· bekliyor'}
        </Text>
      </View>
      <View style={[styles.sectionLine, active && { backgroundColor: COLORS.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingTop: 8,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  date: { color: COLORS.textDim, fontSize: 12, marginTop: 4, fontFamily: 'monospace' },
  scroll: { paddingHorizontal: 20, paddingBottom: 20 },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
    gap: 10,
  },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIconActive: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255,216,77,0.1)',
  },
  sectionIconEmoji: { fontSize: 16 },
  sectionLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  sectionStatus: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: 'monospace',
    marginTop: 2,
    letterSpacing: 1,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },

  dayOffPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElev,
  },
  dayOffPillActive: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255,216,77,0.12)',
  },
  dayOffPillText: { color: COLORS.textDim, fontSize: 11, fontWeight: '600' },
  dayOffPillTextActive: { color: COLORS.accent },

  dayOffBanner: {
    alignItems: 'center',
    paddingVertical: 48,
    backgroundColor: COLORS.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,216,77,0.2)',
    marginBottom: 16,
  },
  dayOffBannerIcon: { fontSize: 48, marginBottom: 12 },
  dayOffBannerTitle: { color: COLORS.accent, fontSize: 20, fontWeight: '800' },
  dayOffBannerSub: { color: COLORS.textDim, fontSize: 12, marginTop: 6, fontFamily: 'monospace' },

  notesCard: {
    marginTop: 16,
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  notesTitle: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: 'monospace',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  noteLabel: { color: COLORS.textDim, fontSize: 12, width: 120 },
  noteInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontFamily: 'monospace',
    padding: 0,
  },

  resetBtn: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgElev,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  resetText: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
  summary: {
    marginTop: 20,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
  },
  summaryTitle: {
    color: COLORS.textDim,
    fontSize: 11,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryK: { color: COLORS.textDim, fontSize: 13 },
  summaryV: { color: COLORS.text, fontSize: 13, fontWeight: '600', fontFamily: 'monospace' },
});
