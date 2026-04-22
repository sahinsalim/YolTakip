import * as Location from 'expo-location';

const WMO = {
  0: 'Açık', 1: 'Çoğunlukla açık', 2: 'Parçalı bulutlu', 3: 'Kapalı',
  45: 'Sisli', 48: 'Yoğun sis',
  51: 'Hafif çisenti', 53: 'Çisenti', 55: 'Yoğun çisenti',
  61: 'Hafif yağmur', 63: 'Yağmur', 65: 'Şiddetli yağmur',
  71: 'Hafif kar', 73: 'Kar', 75: 'Yoğun kar',
  77: 'Kar tanesi',
  80: 'Sağanak', 81: 'Kuvvetli sağanak', 82: 'Şiddetli sağanak',
  85: 'Kar sağanağı', 86: 'Yoğun kar sağanağı',
  95: 'Gök gürültülü fırtına',
  96: 'Dolulu fırtına', 99: 'Yoğun dolulu fırtına',
};

export async function fetchTodayWeather() {
  let lat = 41.0082;
  let lon = 28.9784; // İstanbul varsayılan

  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
        timeInterval: 10000,
      });
      lat = loc.coords.latitude;
      lon = loc.coords.longitude;
    }
  } catch (_) {}

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m,weather_code,wind_speed_10m` +
    `&wind_speed_unit=kmh`;

  const res = await fetch(url);
  const json = await res.json();
  const c = json.current;

  return {
    temp: Math.round(c.temperature_2m),
    code: c.weather_code,
    wind: Math.round(c.wind_speed_10m),
    desc: WMO[c.weather_code] ?? 'Belirsiz',
  };
}
