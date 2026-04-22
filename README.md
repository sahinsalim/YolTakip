# Yol Takip

Sabah ve akşam işe geliş-dönüş yolculuğunuzu aşama aşama kaydeden, günlük analizini yapan React Native (Expo) uygulaması.

## Özellikler

- **9 aşamalı günlük takip**: Evden çıkış → İlk durak → Otobüs → Servis durağı → Servis → İş → (akşam) İşten çıkış → Duraktan iniş → Eve varış
- **Tek dokunuşla kayıt**: Sıradaki aşamaya basarsınız, saat otomatik kaydedilir
- **Düzenleme**: Tamamlanmış bir aşamaya dokunursanız tarih/saat düzenleme modalı açılır
- **Geçmiş**: Tüm günlerin detayı, gün bazında CSV export
- **Analiz**: Ortalama süreler, en sorunlu gün, zaman serisi grafikleri, haftanın günlerine göre ortalamalar
- **Offline**: Tüm veri AsyncStorage ile cihazda tutulur

## Kurulum

### Gereksinimler
- Node.js 18+ ([nodejs.org](https://nodejs.org))
- Telefonunuzda **Expo Go** uygulaması ([App Store](https://apps.apple.com/app/expo-go/id982107779) / [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Adımlar

```bash
# 1. Proje klasörüne girin
cd YolTakip

# 2. Bağımlılıkları kurun
npm install

# 3. Uygulamayı başlatın
npx expo start
```

Komut çalıştıktan sonra terminalde bir QR kod belirir.
- **Android**: Expo Go uygulamasını açın, QR kodu tarayın
- **iOS**: Kamera uygulamasıyla QR kodu okutun, çıkan bildirime dokunun

Uygulama telefonunuzda anında çalışacaktır. Kod değişiklikleri otomatik yansır.

## Proje Yapısı

```
YolTakip/
├── App.js                       # Giriş + tab navigasyon
├── app.json                     # Expo yapılandırması
├── package.json
└── src/
    ├── constants/
    │   ├── stages.js            # 9 aşama tanımı (tek kaynak)
    │   └── theme.js             # Renkler, fontlar
    ├── storage/
    │   └── tripStorage.js       # ⭐ Firebase'e geçişte sadece bu dosya değişir
    ├── screens/
    │   ├── TrackScreen.js       # Ana takip ekranı
    │   ├── HistoryScreen.js     # Geçmiş kayıtlar
    │   └── AnalysisScreen.js    # Grafikler + istatistikler
    ├── components/
    │   ├── StageButton.js       # Aşama buton kartı
    │   ├── LiveClock.js         # Canlı saat
    │   ├── EditTimeModal.js     # Saat düzenleme (platform-aware)
    │   └── Toast.js             # Geçici bildirim
    └── utils/
        ├── time.js              # Tarih/saat yardımcıları
        └── analytics.js         # İstatistik hesaplamaları
```

## Firebase'e Geçiş (İleride)

`src/storage/tripStorage.js` dosyasındaki fonksiyonların içini Firestore çağrılarıyla
değiştirmek yeterlidir. Diğer hiçbir dosyada değişiklik gerekmez.

Gereken fonksiyonlar:
- `loadAllTrips()` → Firestore koleksiyonunu oku
- `setStageTime(dateKey, stageId, isoTime)` → Firestore'a yaz
- `clearStageTime(dateKey, stageId)` → Firestore'dan sil
- `deleteTrip(dateKey)` → Belgeyi sil
- `getTripByDate(dateKey)` → Tek belge oku

Auth için `expo-auth-session` veya `@react-native-firebase/auth` kullanılabilir.

## İpuçları

- **Ana ekrana kısayol**: Expo Go ile test ederken telefonun ana ekranına eklemek mümkün değil; native build yapmanız gerekir. Bunun için: `npx eas build` (Expo Application Services)
- **Örnek veri**: Analiz ekranında veri yokken "Örnek Veri Yükle" butonuyla test verisi oluşturabilirsiniz (üretim sürümünde kaldırın)
- **CSV**: Her CSV dosyasına UTF-8 BOM (`\uFEFF`) eklenmiştir, Excel'de Türkçe karakterler doğru görünür
