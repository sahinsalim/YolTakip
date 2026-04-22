import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { COLORS } from '../constants/theme';
import { STAGES } from '../constants/stages';
import { loadAllTrips, deleteTrip, isSkipped, isRecorded, isDayOff, setDayOff, saveTripRecord } from '../storage/tripStorage';
import AddPastDayModal from '../components/AddPastDayModal';
import { fmtDate, fmtTime, fmtTimeSec, weekdayShort } from '../utils/time';

export default function HistoryScreen() {
  const [data, setData] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);

  const refresh = useCallback(async () => {
    const d = await loadAllTrips();
    setData(d);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const dates = Object.keys(data).sort().reverse();

  const handleDelete = (date) => {
    Alert.alert('Sil', `${fmtDate(date)} tarihi silinsin mi?`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteTrip(date);
          refresh();
        },
      },
    ]);
  };

  const handleToggleDayOff = async (date, currentlyOff) => {
    await setDayOff(date, !currentlyOff);
    refresh();
  };

  const handleSavePastDay = async (dateKey, record) => {
    await saveTripRecord(dateKey, record);
    refresh();
  };

  const exportCSV = async (date) => {
    const r = data[date];
    let csv = 'Asama,Saat\n';
    STAGES.forEach((s) => {
      if (isRecorded(r[s.id])) csv += `${s.label},${fmtTimeSec(r[s.id])}\n`;
      else if (isSkipped(r[s.id])) csv += `${s.label},ATLANDI\n`;
    });
    const uri = FileSystem.documentDirectory + `yol-${date}.csv`;
    await FileSystem.writeAsStringAsync(uri, '\uFEFF' + csv);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Geçmiş</Text>
          <Text style={styles.subtitle}>{dates.length} günlük kayıt</Text>
        </View>
        <Pressable style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addBtnText}>+ Gün Ekle</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {dates.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>Henüz kayıt yok</Text>
            <Text style={styles.emptyHint}>Takip sekmesinden başlayın</Text>
          </View>
        ) : (
          dates.map((date) => {
            const rec = data[date];
            const off = isDayOff(rec);
            const stageEntries = STAGES.filter((s) => rec[s.id]);
            return (
              <View style={styles.dayCard} key={date}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayDate}>{fmtDate(date)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {off && (
                      <View style={styles.offBadge}>
                        <Text style={styles.offBadgeText}>İZİN</Text>
                      </View>
                    )}
                    <Text style={styles.dayWeekday}>{weekdayShort(date)}</Text>
                  </View>
                </View>

                {off ? (
                  <View style={styles.offRow}>
                    <Text style={styles.offRowText}>☀️ Bu gün izin günü olarak işaretlendi</Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.grid}>
                      {stageEntries.map((s) => {
                        const val = rec[s.id];
                        const skipped = isSkipped(val);
                        return (
                          <View style={styles.gridItem} key={s.id}>
                            <Text style={styles.gridLabel} numberOfLines={1}>
                              {s.icon} {s.label}
                            </Text>
                            <Text style={[styles.gridTime, skipped && styles.gridTimeSkipped]}>
                              {skipped ? '—' : fmtTime(val)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    {(rec._busLine || rec._shuttlePlate) && (
                      <View style={styles.notesBadges}>
                        {rec._busLine ? (
                          <View style={styles.notesBadge}>
                            <Text style={styles.notesBadgeText}>🚌 {rec._busLine}</Text>
                          </View>
                        ) : null}
                        {rec._shuttlePlate ? (
                          <View style={styles.notesBadge}>
                            <Text style={styles.notesBadgeText}>🚐 {rec._shuttlePlate}</Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </>
                )}

                <View style={styles.actions}>
                  <Pressable
                    style={[styles.btn, off && styles.btnOffActive]}
                    onPress={() => handleToggleDayOff(date, off)}
                  >
                    <Text style={[styles.btnText, off && { color: COLORS.accent }]}>
                      {off ? '☀️ İzin' : 'İzin Al'}
                    </Text>
                  </Pressable>
                  {!off && (
                    <Pressable style={styles.btn} onPress={() => exportCSV(date)}>
                      <Text style={styles.btnText}>CSV</Text>
                    </Pressable>
                  )}
                  <Pressable
                    style={[styles.btn, styles.btnDanger]}
                    onPress={() => handleDelete(date)}
                  >
                    <Text style={[styles.btnText, { color: COLORS.danger }]}>Sil</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      <AddPastDayModal
        visible={showAddModal}
        existingData={data}
        onClose={() => setShowAddModal(false)}
        onSave={handleSavePastDay}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: COLORS.textDim, fontSize: 12, marginTop: 4, fontFamily: 'monospace' },
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(255,216,77,0.1)',
  },
  addBtnText: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  scroll: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12, opacity: 0.5 },
  emptyText: { color: COLORS.textDim, fontSize: 14 },
  emptyHint: { color: COLORS.textDim, fontSize: 12, marginTop: 6, opacity: 0.7 },
  dayCard: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dayDate: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  dayWeekday: {
    color: COLORS.accent,
    fontSize: 11,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridItem: {
    width: '48%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bgElev,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  gridLabel: { color: COLORS.textDim, fontSize: 11, flex: 1, marginRight: 4 },
  gridTime: { color: COLORS.text, fontSize: 11, fontFamily: 'monospace', fontWeight: '600' },
  gridTimeSkipped: { color: COLORS.textDim, opacity: 0.6 },
  offBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(255,216,77,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,216,77,0.4)',
  },
  offBadgeText: { color: COLORS.accent, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  offRow: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  offRowText: { color: COLORS.textDim, fontSize: 12, fontFamily: 'monospace' },
  notesBadges: { flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  notesBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: COLORS.bgElev,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notesBadgeText: { color: COLORS.textDim, fontSize: 11, fontFamily: 'monospace' },
  actions: { flexDirection: 'row', gap: 6, marginTop: 12 },
  btn: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bgElev,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  btnDanger: { borderColor: 'rgba(248,113,113,0.3)' },
  btnOffActive: { borderColor: 'rgba(255,216,77,0.4)', backgroundColor: 'rgba(255,216,77,0.08)' },
  btnText: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
});
