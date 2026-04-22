// Tarih/saat yardımcı fonksiyonları

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtTimeSec(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
    2,
    '0'
  )}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export function fmtDate(dateStr) {
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}.${d.getFullYear()}`;
}

export function diffMinutes(t1, t2) {
  if (!t1 || !t2) return null;
  return Math.round((new Date(t2) - new Date(t1)) / 60000);
}

export function fmtDuration(min) {
  if (min == null) return '-';
  if (min < 60) return `${min} dk`;
  return `${Math.floor(min / 60)}s ${min % 60}dk`;
}

const WEEKDAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export function weekdayName(dateStr) {
  return WEEKDAYS[new Date(dateStr).getDay()];
}

export function weekdayShort(dateStr) {
  return WEEKDAYS[new Date(dateStr).getDay()].slice(0, 3);
}

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function fmtFullDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} · ${WEEKDAYS[d.getDay()]}`;
}

/**
 * Bir tarih-saat string'ini (YYYY-MM-DD ve HH:MM:SS) ISO string'e çevirir.
 */
export function combineDateAndTime(dateKey, timeStr) {
  return new Date(`${dateKey}T${timeStr}`).toISOString();
}

/**
 * ISO string'den HH:MM:SS parçasını çıkarır (picker için).
 */
export function timePartOfISO(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
    2,
    '0'
  )}:${String(d.getSeconds()).padStart(2, '0')}`;
}
