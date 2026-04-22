// 9 aşamalı yolculuk akışı
// Section: morning (sabah) veya evening (akşam)

export const STAGES = [
  {
    id: 'homeExit',
    label: 'Evden Çıktım',
    icon: '🏠',
    section: 'morning',
    hint: 'Yola çıkış',
  },
  {
    id: 'firstStop',
    label: 'İlk Durağa Vardım',
    icon: '🚏',
    section: 'morning',
    hint: 'Otobüs bekliyorum',
  },
  {
    id: 'busBoard',
    label: 'Otobüse Bindim',
    icon: '🚌',
    section: 'morning',
    hint: 'Hareket halindeyim',
  },
  {
    id: 'shuttleStop',
    label: 'Servis Durağına Vardım',
    icon: '📍',
    section: 'morning',
    hint: 'Servisi bekliyorum',
  },
  {
    id: 'shuttleBoard',
    label: 'Servise Bindim',
    icon: '🚐',
    section: 'morning',
    hint: 'İşe doğru yoldayım',
  },
  {
    id: 'workArrival',
    label: 'İşe Vardım',
    icon: '🏢',
    section: 'morning',
    hint: 'Sabah tamamlandı',
  },
  {
    id: 'workExit',
    label: 'İşten Çıktım',
    icon: '🚪',
    section: 'evening',
    hint: 'Akşam yolculuğu başladı',
  },
  {
    id: 'dropOff',
    label: 'Durakta İndim',
    icon: '⬇️',
    section: 'evening',
    hint: 'Son mesafe',
  },
  {
    id: 'homeArrival',
    label: 'Eve Vardım',
    icon: '🛋️',
    section: 'evening',
    hint: 'Gün tamamlandı',
  },
];

export const SECTION_LABELS = {
  morning: 'SABAH YOLCULUĞU',
  evening: 'AKŞAM YOLCULUĞU',
};
