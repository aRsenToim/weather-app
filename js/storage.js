import { validPoint, pointId } from './coordinates.js';

const storageKey = 'meteo-point:v1';
const initial = [
  { lat: 55.7558, lon: 37.6173, title: 'Москва' },
  { lat: 40.7128, lon: -74.006, title: 'Нью-Йорк' }
];

function uniquePoints(points) {
  const unique = new Map();
  for (const point of points.filter(validPoint)) {
    const title = typeof point.title === 'string' ? point.title.trim().slice(0, 45) : '';
    unique.set(pointId(point), { lat: point.lat, lon: point.lon, title });
  }
  return [...unique.values()];
}

export function loadSettings() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    saved = null;
  }
  return {
    points: Array.isArray(saved?.points) ? uniquePoints(saved.points) : initial.slice(),
    unit: saved?.unit === 'F' ? 'F' : 'C',
    dark: saved?.dark === true
  };
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
