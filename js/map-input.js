import { pointAt } from './projection.js';
import { atlasPoint } from './atlas.js';

function selectAt(view, dx, dy) {
  const point = view.atlas
    ? atlasPoint(view.layer.getBoundingClientRect(), dx, dy)
    : pointAt(view.center, view.zoom, dx, dy);
  if (!point) return;
  view.point = { lat: Number(point.lat.toFixed(6)), lon: Number(point.lon.toFixed(6)) };
  if (view.atlas) view.setAtlas(true);
  else view.placeMarker();
  view.onSelect(view.point);
}

function bindKeyboard(view) {
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  view.layer.onkeydown = event => {
    const { key } = event;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      selectAt(view, 0, 0);
    } else if (Object.hasOwn(directions, key) && !view.atlas) {
      event.preventDefault();
      const [x, y] = directions[key];
      const step = event.shiftKey ? 10 : 80;
      view.pan(view.center, x * step, y * step);
    }
  };
}

function movePointer(view, start, event) {
  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  if (!start.moved && Math.hypot(dx, dy) < 5) return;
  start.moved = true;
  if (view.atlas) return;
  view.layer.classList.add('dragging');
  view.pan(start.center, -dx, -dy);
}

function bindPointer(view) {
  const { layer } = view;
  let start;
  layer.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY, center: view.center };
    layer.setPointerCapture(event.pointerId);
  };
  layer.onpointermove = event => {
    if (start && event.isPrimary) movePointer(view, start, event);
  };
  layer.onpointerup = event => {
    if (!start || !event.isPrimary || start.moved) return;
    const rect = layer.getBoundingClientRect();
    selectAt(view, event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
  };
  layer.onlostpointercapture = () => {
    start = null;
    layer.classList.remove('dragging');
  };
}

export function enableSelection(view) {
  const { layer } = view;
  layer.removeAttribute('aria-hidden');
  layer.tabIndex = 0;
  layer.setAttribute('role', 'group');
  layer.setAttribute('aria-label', 'Перемещение стрелками, Enter выбирает точку в центре');
  bindKeyboard(view);
  bindPointer(view);
}
