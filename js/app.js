import { pointId } from './coordinates.js';
import { loadSettings, saveSettings } from './storage.js';
import { setupForm } from './form.js';
import { Widget } from './widget.js';

const settings = loadSettings();
const widgets = new Map();
const cards = document.querySelector('#cards');
const refresh = document.querySelector('#refresh');
const theme = document.querySelector('#theme');
let toastTimeout;

function notify(message) {
  const toast = document.querySelector('#toast');
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 3500);
}

function save() {
  if (!saveSettings(settings)) notify('Браузер не смог сохранить изменения.');
}

function updateList() {
  document.querySelector('.empty').hidden = widgets.size > 0;
  refresh.hidden = !widgets.size;
}

function remove(widget) {
  const next = widget.card.nextElementSibling || widget.card.previousElementSibling;
  widgets.delete(pointId(widget.point));
  settings.points = settings.points.filter(point => point !== widget.point);
  widget.destroy();
  updateList();
  save();
  (next || document.querySelector('#lat')).focus({ preventScroll: true });
}

function mount(point, first = false) {
  const widget = new Widget(point, settings, { save, remove });
  widgets.set(pointId(point), widget);
  if (first) cards.prepend(widget.card);
  else cards.append(widget.card);
  return widget;
}

function add(point) {
  const existing = widgets.get(pointId(point));
  if (existing) {
    notify('Эта локация уже добавлена');
    existing.card.focus();
    return false;
  }
  settings.points.unshift(point);
  const widget = mount(point, true);
  updateList();
  save();
  widget.card.focus({ preventScroll: true });
  widget.card.scrollIntoView({ block: 'nearest' });
  widget.refresh();
  return true;
}

async function refreshAll(manual = false) {
  if (refresh.disabled) return;
  refresh.disabled = true;
  const results = await Promise.all([...widgets.values()].map(widget => widget.refresh()));
  refresh.disabled = false;
  if (manual && results.length && results.every(Boolean)) notify('Погода обновлена');
}

function updateTime() {
  widgets.forEach(widget => widget.updateClock());
  setTimeout(updateTime, 60000 - Date.now() % 60000);
}

function applySettings() {
  document.documentElement.dataset.theme = settings.dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(settings.dark));
  theme.querySelector('use').setAttribute('href', 'assets/icons.svg#' + (settings.dark ? 'sun' : 'moon'));
  document.querySelectorAll('[data-unit]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.unit === settings.unit));
  });
  widgets.forEach(widget => widget.updateTemperature());
}

function bindSettings() {
  theme.onclick = () => {
    settings.dark = !settings.dark;
    applySettings();
    save();
  };
  document.querySelectorAll('[data-unit]').forEach(button => {
    button.onclick = () => {
      settings.unit = button.dataset.unit;
      applySettings();
      save();
    };
  });
}

function start() {
  setupForm(add, notify);
  bindSettings();
  applySettings();
  settings.points.forEach(point => mount(point));
  updateList();
  updateTime();
  refresh.onclick = () => refreshAll(true);
  refreshAll();
  setInterval(() => { if (!document.hidden) refreshAll(); }, 15 * 60 * 1000);
  window.addEventListener('online', () => refreshAll());
}

start();
