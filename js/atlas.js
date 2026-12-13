let landRequest;
const width = 1488;
const height = 768;
const pixelsPerDegree = 4;

export function atlasPoint(bounds, dx, dy) {
  const scale = Math.min(bounds.width / width, bounds.height / height) * pixelsPerDegree;
  const lon = dx / scale;
  const lat = -dy / scale;
  if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return null;
  return { lat, lon };
}

async function getLand() {
  landRequest ??= fetch('assets/land.geojson').then(response => response.json());
  return (await landRequest).coordinates;
}

function drawLand(context, polygons) {
  context.beginPath();
  for (const polygon of polygons) {
    for (const ring of polygon) {
      context.moveTo(...ring[0]);
      for (const [lon, lat] of ring) context.lineTo(lon, lat);
      context.closePath();
    }
  }
  context.fillStyle = '#e2eddc';
  context.fill('evenodd');
  context.strokeStyle = '#a1beb9';
  context.lineWidth = 0.28;
  context.stroke();
}

function drawGrid(context) {
  context.beginPath();
  for (let lat = -90; lat <= 90; lat += 30) {
    context.moveTo(-180, lat);
    context.lineTo(180, lat);
  }
  for (let lon = -180; lon <= 180; lon += 30) {
    context.moveTo(lon, -90);
    context.lineTo(lon, 90);
  }
  context.strokeStyle = '#7197b942';
  context.lineWidth = 0.22;
  context.stroke();
}

export async function showAtlas(layer, point) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  layer.replaceChildren(canvas);
  const context = canvas.getContext('2d');
  context.setTransform(pixelsPerDegree, 0, 0, -pixelsPerDegree, width / 2, height / 2);
  try {
    drawLand(context, await getLand());
  } catch {
    landRequest = null;
  }
  drawGrid(context);
  if (!point) return;
  context.beginPath();
  context.arc(point.lon, point.lat, 3.5, 0, Math.PI * 2);
  context.fillStyle = '#2366ff';
  context.fill();
  context.lineWidth = 1.5;
  context.strokeStyle = 'white';
  context.stroke();
}
