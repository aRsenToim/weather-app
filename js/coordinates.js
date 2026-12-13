const limits = { lat: 90, lon: 180 };
const names = { lat: 'широту', lon: 'долготу' };

export function parseCoordinate(input, axis) {
  const text = String(input).trim().replace(',', '.').replace('−', '-');
  if (!text) return { error: 'Введите ' + names[axis] };
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) {
    return { error: 'Введите число, например 55,75' };
  }

  const limit = limits[axis];
  if (Math.abs(Number(text)) > limit) return { error: 'Допустимо от −' + limit + ' до ' + limit };
  return { value: Number(Number(text).toFixed(6)) || 0 };
}

export function pointId({ lat, lon }) {
  const meridian = Math.abs(lat) === 90 ? 0 : (lon === -180 ? 180 : lon);
  return lat + ':' + meridian;
}

export function validPoint(point) {
  return ['lat', 'lon'].every(axis =>
    Number.isFinite(point?.[axis]) && Math.abs(point[axis]) <= limits[axis]
  );
}

export function coordinates({ lat, lon }) {
  const format = degrees => degrees.toFixed(6).replace(/0{1,2}$/, '').replace('-', '−') + '°';
  return format(lat) + ', ' + format(lon);
}
