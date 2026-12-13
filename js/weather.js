const endpoint = 'https://api.weatherapi.com/v1/current.json';
const errors = {
  1006: 'Для этой точки нет данных о погоде.',
  2006: 'Неверный ключ WeatherAPI. Проверьте config.js.',
  2007: 'Лимит запросов WeatherAPI исчерпан.',
  2008: 'Ключ WeatherAPI отключён.',
  2009: 'У ключа нет доступа к текущей погоде.'
};

const conditions = {
  cloudy: [1006],
  fog: [1012, 1030, 1033, 1036, 1039, 1042, 1135, 1147],
  dust: [1015, 1018, 1021, 1024, 1027, 1045, 1048],
  drizzle: [1150, 1153],
  rain: [1063, 1180, 1183, 1186, 1189, 1240],
  downpour: [1192, 1195, 1243, 1246],
  storm: [1087, 1273, 1276],
  snowstorm: [1279, 1282],
  snow: [1066, 1210, 1213, 1216, 1219, 1255],
  blizzard: [1114, 1117, 1222, 1225, 1258],
  sleet: [1069, 1072, 1168, 1171, 1198, 1201, 1204, 1207, 1249, 1252],
  ice: [1237, 1261, 1264]
};

export function iconName(code, isDay) {
  if (code === 1000) return isDay ? 'sun' : 'moon';
  if (code === 1003) return isDay ? 'partly' : 'night';
  if (isDay && (code === 1063 || code === 1180)) return 'shower';
  return Object.keys(conditions).find(key => conditions[key].includes(code)) || 'cloud';
}

export function readWeather({ current, location }) {
  const values = [current?.temp_c, current?.feelslike_c, current?.wind_kph,
    current?.humidity, current?.pressure_mb, current?.condition?.code, current?.last_updated_epoch];
  if (!values.every(Number.isFinite) || !location?.tz_id || !current.condition.text) {
    throw new Error('Сервис вернул неполные данные.');
  }
  new Intl.DateTimeFormat('ru', { timeZone: location.tz_id });
  return {
    name: location.name, zone: location.tz_id,
    time: current.last_updated_epoch * 1000,
    temperature: current.temp_c, feels: current.feelslike_c,
    wind: current.wind_kph / 3.6, humidity: current.humidity,
    pressure: Math.round(current.pressure_mb * 0.750062),
    description: current.condition.text.trim(),
    icon: iconName(current.condition.code, current.is_day)
  };
}

export async function fetchWeather({ lat, lon }, key, signal) {
  if (!key) throw new Error('Добавьте ключ WeatherAPI в config.js.');
  const params = new URLSearchParams({ key, q: lat + ',' + lon, lang: 'ru', aqi: 'no' });
  const response = await fetch(endpoint + '?' + params, { signal, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(errors[data.error?.code] || 'Сервис погоды временно недоступен.');
  }
  return readWeather(data);
}

export function temperature(value, unit) {
  const degrees = unit === 'F' ? value * 1.8 + 32 : value;
  return String(Math.round(degrees)).replace('-', '−') + '°';
}

export function weatherError(error) {
  if (error.name === 'TimeoutError') return 'Сервис погоды долго не отвечает.';
  if (error.name === 'Error') return error.message;
  return 'Не удалось получить погоду. Проверьте подключение к сети.';
}
