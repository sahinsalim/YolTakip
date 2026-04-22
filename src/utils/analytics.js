import { diffMinutes, weekdayName } from './time';
import { isRecorded } from '../storage/tripStorage';

/**
 * İki aşama arasındaki süreyi hesaplar.
 * Eğer herhangi biri SKIPPED veya yoksa null döner.
 */
function safeDiff(t1, t2) {
  if (!isRecorded(t1) || !isRecorded(t2)) return null;
  return diffMinutes(t1, t2);
}

export function computeAnalytics(allData) {
  const dates = Object.keys(allData).sort();

  const busWaits = [];
  const shuttleWaits = [];
  const morningTotals = [];
  const eveningTotals = [];
  const weekdayShuttleWaits = {};

  dates.forEach((date) => {
    const r = allData[date];
    const wd = weekdayName(date);

    const bw = safeDiff(r.firstStop, r.busBoard);
    if (bw != null) busWaits.push({ date, value: bw });

    const sw = safeDiff(r.shuttleStop, r.shuttleBoard);
    if (sw != null) {
      shuttleWaits.push({ date, value: sw });
      if (!weekdayShuttleWaits[wd]) weekdayShuttleWaits[wd] = [];
      weekdayShuttleWaits[wd].push(sw);
    }

    const mt = safeDiff(r.homeExit, r.workArrival);
    if (mt != null) morningTotals.push({ date, value: mt });

    const et = safeDiff(r.workExit, r.homeArrival);
    if (et != null) eveningTotals.push({ date, value: et });
  });

  const avg = (arr) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b.value, 0) / arr.length) : null;
  const max = (arr) => (arr.length ? Math.max(...arr.map((x) => x.value)) : null);

  let worstDay = '-';
  let worstAvg = 0;
  Object.keys(weekdayShuttleWaits).forEach((day) => {
    const arr = weekdayShuttleWaits[day];
    const a = arr.reduce((x, y) => x + y, 0) / arr.length;
    if (a > worstAvg) {
      worstAvg = a;
      worstDay = day;
    }
  });

  const weekdayOrder = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
  const weekdayAverages = [];
  weekdayOrder.forEach((day) => {
    if (weekdayShuttleWaits[day]) {
      const arr = weekdayShuttleWaits[day];
      weekdayAverages.push({
        day,
        avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
      });
    }
  });

  return {
    totalDays: dates.length,
    stats: {
      avgShuttleWait: avg(shuttleWaits),
      maxShuttleWait: max(shuttleWaits),
      avgMorningTotal: avg(morningTotals),
      avgEveningTotal: avg(eveningTotals),
      worstDay,
      worstDayAvg: Math.round(worstAvg),
    },
    series: {
      dates,
      shuttleWaits: dates.map((d) => {
        const r = allData[d];
        return safeDiff(r.shuttleStop, r.shuttleBoard) || 0;
      }),
      morningTotals: dates.map((d) => safeDiff(allData[d].homeExit, allData[d].workArrival) || 0),
      eveningTotals: dates.map((d) => safeDiff(allData[d].workExit, allData[d].homeArrival) || 0),
      weekdayAverages,
    },
  };
}

export function computeTodaySummary(record) {
  if (!record || Object.keys(record).length < 2) return [];

  const metrics = [];

  const m1 = safeDiff(record.homeExit, record.firstStop);
  if (m1 != null) metrics.push(['Eve → 1. Durak', m1]);

  const m2 = safeDiff(record.firstStop, record.busBoard);
  if (m2 != null) metrics.push(['Otobüs Bekleme', m2]);

  const m3 = safeDiff(record.busBoard, record.shuttleStop);
  if (m3 != null) metrics.push(['Otobüste', m3]);

  const m4 = safeDiff(record.shuttleStop, record.shuttleBoard);
  if (m4 != null) metrics.push(['Servis Bekleme', m4]);

  const m5 = safeDiff(record.shuttleBoard, record.workArrival);
  if (m5 != null) metrics.push(['Serviste', m5]);

  const morningTotal = safeDiff(record.homeExit, record.workArrival);
  if (morningTotal != null) metrics.push(['SABAH TOPLAM', morningTotal]);

  const eveningTotal = safeDiff(record.workExit, record.homeArrival);
  if (eveningTotal != null) metrics.push(['AKŞAM TOPLAM', eveningTotal]);

  return metrics;
}
