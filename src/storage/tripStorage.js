import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage soyutlama katmanı - Firebase'e geçişte sadece bu dosya değişir.

const STORAGE_KEY = 'yoltakip_data_v1';

// Özel değer: bir aşamanın atlandığını gösterir
export const SKIPPED = '__SKIPPED__';

export async function loadAllTrips() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('loadAllTrips error', e);
    return {};
  }
}

async function saveAllTrips(data) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('saveAllTrips error', e);
  }
}

export async function getTripByDate(dateKey) {
  const all = await loadAllTrips();
  return all[dateKey] || {};
}

export async function setStageTime(dateKey, stageId, isoTime) {
  const all = await loadAllTrips();
  if (!all[dateKey]) all[dateKey] = {};
  all[dateKey][stageId] = isoTime;
  await saveAllTrips(all);
  return all[dateKey];
}

export async function skipStage(dateKey, stageId) {
  const all = await loadAllTrips();
  if (!all[dateKey]) all[dateKey] = {};
  all[dateKey][stageId] = SKIPPED;
  await saveAllTrips(all);
  return all[dateKey];
}

export async function clearStageTime(dateKey, stageId) {
  const all = await loadAllTrips();
  if (all[dateKey]) {
    delete all[dateKey][stageId];
    if (Object.keys(all[dateKey]).length === 0) {
      delete all[dateKey];
    }
    await saveAllTrips(all);
  }
}

export async function deleteTrip(dateKey) {
  const all = await loadAllTrips();
  delete all[dateKey];
  await saveAllTrips(all);
}

export async function wipeAllData() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

// Yardımcılar
export function isSkipped(value) {
  return value === SKIPPED;
}

export function isRecorded(value) {
  return value && value !== SKIPPED;
}

export function isDayOff(record) {
  return record?._dayOff === true;
}

export async function setDayOff(dateKey, isOff) {
  const all = await loadAllTrips();
  if (!all[dateKey]) all[dateKey] = {};
  if (isOff) {
    all[dateKey]._dayOff = true;
  } else {
    delete all[dateKey]._dayOff;
    if (Object.keys(all[dateKey]).length === 0) delete all[dateKey];
  }
  await saveAllTrips(all);
}

export async function setWeather(dateKey, weatherData) {
  const all = await loadAllTrips();
  if (!all[dateKey]) all[dateKey] = {};
  all[dateKey]._weather = weatherData;
  await saveAllTrips(all);
}

export async function saveTripRecord(dateKey, record) {
  const all = await loadAllTrips();
  if (!record || Object.keys(record).length === 0) {
    delete all[dateKey];
  } else {
    all[dateKey] = record;
  }
  await saveAllTrips(all);
}

export async function setTripNote(dateKey, field, value) {
  const all = await loadAllTrips();
  if (!all[dateKey]) all[dateKey] = {};
  if (value && value.trim()) {
    all[dateKey][field] = value.trim();
  } else {
    delete all[dateKey][field];
    if (Object.keys(all[dateKey]).length === 0) delete all[dateKey];
  }
  await saveAllTrips(all);
}

export async function seedDemoData() {
  const data = {};
  const today = new Date();
  for (let i = 1; i <= 10; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;

    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

    const base = new Date(d);
    base.setHours(7, 30, 0, 0);
    const addMin = (m) => {
      base.setMinutes(base.getMinutes() + m);
      return new Date(base).toISOString();
    };

    data[key] = {
      homeExit: addMin(0),
      firstStop: addMin(5 + Math.random() * 3),
      busBoard: addMin(4 + Math.random() * 6),
      shuttleStop: addMin(20 + Math.random() * 5),
      shuttleBoard: addMin(2 + Math.random() * 8),
      workArrival: addMin(15 + Math.random() * 4),
    };

    const ev = new Date(d);
    ev.setHours(18, 0, 0, 0);
    const addMinEv = (m) => {
      ev.setMinutes(ev.getMinutes() + m);
      return new Date(ev).toISOString();
    };
    data[key].workExit = addMinEv(0);
    data[key].dropOff = addMinEv(40 + Math.random() * 10);
    data[key].homeArrival = addMinEv(10 + Math.random() * 5);
  }
  await saveAllTrips(data);
}
