import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getTripByDate } from '../storage/tripStorage';
import { STAGES } from '../constants/stages';
import { todayKey } from '../utils/time';

// Bildirim davranışı: uygulama öndeyken de göster
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const LIVE_ID = 'yoltakip-live';
const MORNING_7_ID = 'yoltakip-morning-7';
const MORNING_8_ID = 'yoltakip-morning-8';

export async function setupNotifications() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('live', {
      name: 'Aktif Yolculuk',
      importance: Notifications.AndroidImportance.LOW,
      vibrationPattern: null,
      enableVibrate: false,
    });
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Sabah Hatırlatmaları',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  await Notifications.setNotificationCategoryAsync('TRIP_ACTIONS', [
    {
      identifier: 'RECORD',
      buttonTitle: '✓ Kaydettim',
      options: { opensAppToForeground: true },
    },
    {
      identifier: 'SKIP',
      buttonTitle: '→ Atla',
      options: { opensAppToForeground: true },
    },
  ]);

  return true;
}

export async function scheduleMorningReminders() {
  await Notifications.cancelScheduledNotificationAsync(MORNING_7_ID).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(MORNING_8_ID).catch(() => {});

  const base = {
    sound: true,
    ...(Platform.OS === 'android' ? { android: { channelId: 'reminders' } } : {}),
  };

  await Notifications.scheduleNotificationAsync({
    identifier: MORNING_7_ID,
    content: {
      ...base,
      title: '🚌 Yol Takip',
      body: 'Günaydın! Yolculuk kaydını başlatmayı unutma.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 7,
      minute: 0,
    },
  });

  await Notifications.scheduleNotificationAsync({
    identifier: MORNING_8_ID,
    content: {
      ...base,
      title: '🚌 Yol Takip',
      body: 'Kayıt başladı mı? Aşamaları takip etmeyi unutma!',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 8,
      minute: 0,
    },
  });
}

function getNextStageIndex(record) {
  for (let i = 0; i < STAGES.length; i++) {
    if (!record[STAGES[i].id]) return i;
  }
  return -1;
}

export async function updateLiveNotification() {
  const record = await getTripByDate(todayKey());

  if (record?._dayOff) {
    await Notifications.dismissNotificationAsync(LIVE_ID).catch(() => {});
    return;
  }

  const hasAnyStage = STAGES.some((s) => record[s.id]);
  if (!hasAnyStage) {
    await Notifications.dismissNotificationAsync(LIVE_ID).catch(() => {});
    return;
  }

  const idx = getNextStageIndex(record);

  if (idx === -1) {
    await Notifications.scheduleNotificationAsync({
      identifier: LIVE_ID,
      content: {
        title: '✅ Yolculuk Tamamlandı',
        body: 'Bugünün tüm aşamaları kaydedildi.',
        ...(Platform.OS === 'android'
          ? { android: { channelId: 'live', sticky: false } }
          : {}),
      },
      trigger: null,
    });
    return;
  }

  const stage = STAGES[idx];

  await Notifications.scheduleNotificationAsync({
    identifier: LIVE_ID,
    content: {
      title: `${stage.icon} ${stage.label}`,
      body: `Sıradaki aşama · ${idx + 1}/${STAGES.length}  ·  ${stage.hint}`,
      categoryIdentifier: 'TRIP_ACTIONS',
      data: { stageId: stage.id, dateKey: todayKey() },
      ...(Platform.OS === 'android'
        ? { android: { channelId: 'live', sticky: true } }
        : {}),
    },
    trigger: null,
  });
}
