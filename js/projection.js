export const tileSize = 256;
export const maxLatitude = 85.05112878;

export function project({ lat, lon }, zoom) {
  const scale = 2 ** zoom;
  const radians = lat * Math.PI / 180;
  const x = (lon + 180) / 360;
  const y = (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2;
  return { x: x * scale, y: y * scale };
}

export function pointAt(center, zoom, dx, dy, padding = 0) {
  const origin = project(center, zoom);
  const size = 2 ** zoom * tileSize;
  const x = origin.x * tileSize + dx;
  const y = origin.y * tileSize + dy;
  if (!padding && (y < 0 || y > size)) return null;
  const clampedY = Math.min(size - padding, Math.max(padding, y));
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * clampedY / size))) * 180 / Math.PI;
  const lon = ((x % size + size) % size) / size * 360 - 180;
  return { lat, lon };
}

export function markerOffset(center, point, zoom) {
  const origin = project(center, zoom);
  const target = project(point, zoom);
  const world = 2 ** zoom;
  const dx = target.x - origin.x;
  const x = (dx - Math.round(dx / world) * world) * tileSize;
  return { x, y: (target.y - origin.y) * tileSize };
}

export function visibleTiles(point, zoom, width, height) {
  const count = 2 ** zoom;
  const center = project(point, zoom);
  const x0 = Math.round(center.x * tileSize - width / 2);
  const y0 = Math.round(center.y * tileSize - height / 2);
  const tiles = [];
  for (let x = Math.floor(x0 / tileSize); x * tileSize < x0 + width; x++) {
    for (let y = Math.max(0, Math.floor(y0 / tileSize)); y * tileSize < y0 + height && y < count; y++) {
      const wrappedX = (x % count + count) % count;
      const path = [zoom, wrappedX, y].join('/') + '.png';
      tiles.push({ path, left: x * tileSize - x0, top: y * tileSize - y0 });
    }
  }
  return tiles;
}
