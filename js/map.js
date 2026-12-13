import { coordinates } from './coordinates.js';
import { visibleTiles, maxLatitude, markerOffset, pointAt } from './projection.js';
import { showAtlas } from './atlas.js';
import { enableSelection } from './map-input.js';

const tileHost = 'https://tile.openstreetmap.org/';

function tileImage(path, onError) {
  const img = new Image();
  img.alt = '';
  img.loading = 'lazy';
  img.dataset.path = path;
  img.onerror = () => {
    if (img.isConnected) onError();
  };
  img.src = tileHost + path;
  return img;
}

function drawTiles(view) {
  const { layer, center, zoom } = view;
  const tiles = visibleTiles(center, zoom, layer.clientWidth, layer.clientHeight);
  const old = new Map([...layer.children].map(node => [node.dataset.path, node]));
  for (const { path, left, top } of tiles) {
    const img = old.get(path) || tileImage(path, () => view.setAtlas(true));
    img.style.left = left + 'px';
    img.style.top = top + 'px';
    if (!img.parentNode) layer.append(img);
    old.delete(path);
  }
  old.forEach(node => node.remove());
}

class MapView {
  constructor(root, { point, center = point, zoom = 12, onSelect }) {
    this.root = root;
    this.center = center;
    this.point = point;
    this.zoom = zoom;
    this.onSelect = onSelect;
    root.replaceChildren(document.querySelector('#map-tools').content.cloneNode(true));
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', onSelect ? 'Выбор места на карте' : 'Карта ' + coordinates(point));
    this.layer = root.querySelector('.tiles');
    this.marker = root.querySelector('.marker');
    this.restore = root.querySelector('.restore');
    this.restore.onclick = () => this.setAtlas(false);
    this.bindZoom();
    if (onSelect) enableSelection(this);
    this.setAtlas(Math.abs(center.lat) >= maxLatitude);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(root);
  }

  resize() {
    if (!this.layer.clientWidth) return;
    if (this.onSelect && this.point && !this.atlas) {
      this.placeMarker();
      if (this.marker.hasAttribute('hidden')) this.center = this.point;
    }
    this.draw();
  }

  bindZoom() {
    this.zoomButtons = this.root.querySelectorAll('[data-zoom]');
    this.zoomButtons.forEach(button => {
      button.onclick = () => {
        if (this.point && !this.marker.hasAttribute('hidden')) this.center = this.point;
        this.zoom += Number(button.dataset.zoom);
        this.draw();
      };
    });
  }

  setAtlas(active) {
    this.atlas = active;
    this.root.classList.toggle('atlas', active);
    this.restore.hidden = !active || Math.abs(this.point?.lat) >= maxLatitude;
    const credit = this.root.querySelector('.credit');
    credit.textContent = active ? 'Natural Earth' : '© OpenStreetMap';
    credit.href = active ? 'https://www.naturalearthdata.com/' : 'https://www.openstreetmap.org/copyright';
    this.draw();
  }

  pan(center, dx, dy) {
    this.center = pointAt(center, this.zoom, dx, dy, this.layer.clientHeight / 2);
    this.draw();
  }

  placeMarker() {
    this.marker.toggleAttribute('hidden', !this.point);
    if (!this.point) return;
    const { x, y } = markerOffset(this.center, this.point, this.zoom);
    const outside = Math.abs(x) > this.layer.clientWidth / 2 || Math.abs(y) > this.layer.clientHeight / 2;
    this.marker.toggleAttribute('hidden', outside);
    this.marker.style.left = 'calc(50% + ' + x + 'px)';
    this.marker.style.top = 'calc(50% + ' + y + 'px)';
  }

  draw() {
    if (!this.layer.clientWidth) return;
    if (this.atlas) return showAtlas(this.layer, this.point);
    this.zoomButtons.forEach(button => {
      const next = this.zoom + Number(button.dataset.zoom);
      button.disabled = next < 2 || next > 18;
    });
    this.placeMarker();
    drawTiles(this);
  }

  destroy() {
    this.observer.disconnect();
    this.root.replaceChildren();
  }
}

export function attachMap(root, point) {
  const map = new MapView(root, { point });
  return () => map.destroy();
}

export function attachPicker(root, onSelect) {
  const center = { lat: 54, lon: 49 };
  return new MapView(root, { center, zoom: 4, onSelect });
}
