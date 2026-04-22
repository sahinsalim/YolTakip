import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { COLORS } from '../constants/theme';
import { STAGES } from '../constants/stages';
import { loadAllTrips, seedDemoData, isRecorded, isSkipped } from '../storage/tripStorage';
import { computeAnalytics } from '../utils/analytics';
import { weekdayName, fmtTimeSec, diffMinutes, todayKey } from '../utils/time';

const screenWidth = Dimensions.get('window').width - 40;

const chartConfig = {
  backgroundGradientFrom: COLORS.bgCard,
  backgroundGradientTo: COLORS.bgCard,
  decimalPlaces: 0,
  color: (o = 1) => `rgba(255,216,77,${o})`,
  labelColor: (o = 1) => `rgba(136,146,184,${o})`,
  propsForDots: { r: '4', strokeWidth: '2', stroke: COLORS.accent },
  propsForBackgroundLines: { stroke: 'rgba(255,255,255,0.05)' },
};

export default function AnalysisScreen() {
  const [analytics, setAnalytics] = useState(null);
  const [allData, setAllData] = useState({});

  const refresh = useCallback(async () => {
    const data = await loadAllTrips();
    setAllData(data);
    setAnalytics(computeAnalytics(data));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const exportAll = async () => {
    let csv = 'Tarih,Gun,' + STAGES.map((s) => s.label).join(',');
    csv += ',Sabah_Toplam_Dk,Aksam_Toplam_Dk,Servis_Bekleme_Dk\n';

    Object.keys(allData)
      .sort()
      .forEach((date) => {
        const r = allData[date];
        const times = STAGES.map((s) => {
          if (isRecorded(r[s.id])) return fmtTimeSec(r[s.id]);
          if (isSkipped(r[s.id])) return 'ATLANDI';
          return '';
        }).join(',');

        const mt = isRecorded(r.homeExit) && isRecorded(r.workArrival)
          ? diffMinutes(r.homeExit, r.workArrival)
          : '';
        const et = isRecorded(r.workExit) && isRecorded(r.homeArrival)
          ? diffMinutes(r.workExit, r.homeArrival)
          : '';
        const sw = isRecorded(r.shuttleStop) && isRecorded(r.shuttleBoard)
          ? diffMinutes(r.shuttleStop, r.shuttleBoard)
          : '';
        csv += `${date},${weekdayName(date)},${times},${mt},${et},${sw}\n`;
      });

    const uri = FileSystem.documentDirectory + `yoltakip-${todayKey()}.csv`;
    await FileSystem.writeAsStringAsync(uri, '\uFEFF' + csv);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    }
  };

  const handleSeed = async () => {
    await seedDemoData();
    await refresh();
  };

  if (!analytics || analytics.totalDays === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Analiz</Text>
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyText}>Analiz için veri yok</Text>
          <Text style={styles.emptyHint}>Birkaç gün kayıt yapın</Text>

          <Pressable style={[styles.btn, { marginTop: 20 }]} onPress={handleSeed}>
            <Text style={styles.btnText}>Örnek Veri Yükle (Test)</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const { stats, series } = analytics;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Analiz</Text>
        <Text style={styles.subtitle}>{analytics.totalDays} gün incelendi</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statGrid}>
          <StatCard label="Ort. Servis Bek." value={stats.avgShuttleWait} unit="dk" />
          <StatCard label="En Uzun Bek." value={stats.maxShuttleWait} unit="dk" />
          <StatCard label="Ort. Sabah Yolu" value={stats.avgMorningTotal} unit="dk" />
          <StatCard label="Ort. Akşam Yolu" value={stats.avgEveningTotal} unit="dk" />
        </View>

        <View style={[styles.statCard, { marginBottom: 16 }]}>
          <Text style={styles.statLabel}>EN SORUNLU GÜN (SERVİS)</Text>
          <Text style={[styles.statValue, { fontSize: 20 }]}>
            {stats.worstDay}
            {stats.worstDayAvg > 0 && (
              <Text style={styles.statUnit}>  ort. {stats.worstDayAvg} dk</Text>
            )}
          </Text>
        </View>

        {series.dates.length > 1 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Servis Bekleme Süresi (dk)</Text>
            <LineChart
              data={{
                labels: series.dates.map((d) => d.slice(5)),
                datasets: [{ data: series.shuttleWaits }],
              }}
              width={screenWidth}
              height={180}
              chartConfig={chartConfig}
              bezier
              withInnerLines={true}
              style={styles.chart}
            />
          </View>
        )}

        {series.dates.length > 1 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Günlük Sabah Yolu (dk)</Text>
            <BarChart
              data={{
                labels: series.dates.map((d) => d.slice(5)),
                datasets: [{ data: series.morningTotals }],
              }}
              width={screenWidth}
              height={180}
              chartConfig={chartConfig}
              fromZero
              style={styles.chart}
              withInnerLines={false}
            />
          </View>
        )}

        {series.weekdayAverages.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Haftanın Günlerine Göre Servis Bekleme</Text>
            <BarChart
              data={{
                labels: series.weekdayAverages.map((w) => w.day.slice(0, 3)),
                datasets: [{ data: series.weekdayAverages.map((w) => w.avg) }],
              }}
              width={screenWidth}
              height={180}
              chartConfig={chartConfig}
              fromZero
              style={styles.chart}
              withInnerLines={false}
            />
          </View>
        )}

        <Pressable style={[styles.btn, styles.btnPrimary]} onPress={exportAll}>
          <Text style={[styles.btnText, { color: COLORS.bg }]}>Tüm Veriyi CSV İndir</Text>
        </Pressable>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, unit }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={styles.statValue}>{value ?? '-'}</Text>
        {unit && value != null && <Text style={styles.statUnit}> {unit}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: 20, paddingTop: 8 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: COLORS.textDim, fontSize: 12, marginTop: 4, fontFamily: 'monospace' },
  scroll: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12, opacity: 0.5 },
  emptyText: { color: COLORS.textDim, fontSize: 14 },
  emptyHint: { color: COLORS.textDim, fontSize: 12, marginTop: 6, opacity: 0.7 },

  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
  },
  statLabel: {
    color: COLORS.textDim,
    fontSize: 10,
    letterSpacing: 1,
    fontFamily: 'monospace',
    marginBottom: 6,
  },
  statValue: { color: COLORS.accent, fontSize: 22, fontWeight: '800', fontFamily: 'monospace' },
  statUnit: { color: COLORS.textDim, fontSize: 11 },

  chartCard: {
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  chartTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
  },
  chart: { borderRadius: 12, marginLeft: -8 },

  btn: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.bgElev,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginTop: 8,
  },
  btnPrimary: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  btnText: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
});
