import { coordinates } from './coordinates.js';
import { fetchWeather, temperature, weatherError } from './weather.js';
import { attachMap } from './map.js';

const decimal = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });
const cardTemplate = document.querySelector('#widget');
const renameDialog = document.querySelector('#rename-dialog');
renameDialog.querySelector('[type=button]').onclick = () => renameDialog.close('cancel');

function rename(title, onSave) {
  const field = renameDialog.querySelector('input');
  field.value = title;
  renameDialog.returnValue = '';
  renameDialog.onclose = () => {
    if (renameDialog.returnValue === 'save') onSave(field.value.trim());
  };
  renameDialog.showModal();
  field.select();
}

function showError(card, weather, error) {
  const message = weatherError(error);
  if (weather) {
    const date = new Date(weather.time).toLocaleString('ru', {
      timeZone: weather.zone, dateStyle: 'short', timeStyle: 'short'
    });
    card.querySelector('.stale').textContent = message + ' Данные за ' + date;
    card.querySelector('.stale').hidden = false;
  } else {
    card.querySelector('.status').textContent = message;
    card.querySelector('.retry').hidden = false;
  }
}

export class Widget {
  constructor(point, settings, actions) {
    this.point = point;
    this.settings = settings;
    this.card = cardTemplate.content.firstElementChild.cloneNode(true);
    this.card.querySelector('.position').textContent = coordinates(point);
    this.updateTitle();
    this.disposeMap = attachMap(this.card.querySelector('.map'), point);
    this.card.querySelector('.reload').onclick = () => this.refresh();
    this.card.querySelector('.retry').onclick = () => this.refresh();
    this.card.querySelector('.remove').onclick = () => actions.remove(this);
    this.card.querySelector('.rename').onclick = () => rename(this.title, title => {
      point.title = title;
      this.updateTitle();
      actions.save();
    });
  }

  updateTitle() {
    this.title = this.point.title || this.weather?.name || 'Новая локация';
    const heading = this.card.querySelector('.rename');
    heading.textContent = this.title;
    heading.title = 'Переименовать «' + this.title + '»';
    heading.setAttribute('aria-label', this.title + ' — переименовать');
    this.card.setAttribute('aria-label', this.title);
  }

  updateClock() {
    if (!this.weather) return;
    const time = this.card.querySelector('time');
    time.parentElement.hidden = false;
    time.title = new Date().toLocaleDateString('ru', { timeZone: this.weather.zone, dateStyle: 'full' });
    time.textContent = new Date().toLocaleTimeString('ru', {
      timeZone: this.weather.zone, hour: '2-digit', minute: '2-digit'
    });
  }

  updateTemperature() {
    if (!this.weather) return;
    const format = degrees => temperature(degrees, this.settings.unit);
    this.card.querySelector('.temp').textContent = format(this.weather.temperature);
    this.card.querySelector('.feels').textContent = 'Ощущается как ' + format(this.weather.feels);
  }

  render(weather) {
    this.weather = weather;
    this.card.dataset.weather = weather.icon;
    this.updateTitle();
    this.updateClock();
    this.updateTemperature();
    const find = selector => this.card.querySelector(selector);
    find('.condition').textContent = weather.description;
    find('.weather-icon use').setAttribute('href', 'assets/weather.svg#' + weather.icon);
    find('.wind').textContent = decimal.format(weather.wind) + ' м/с';
    find('.humidity').textContent = weather.humidity + ' %';
    find('.pressure').textContent = weather.pressure + ' мм рт. ст.';
    find('.reading').hidden = false;
    find('.status').hidden = true;
  }

  refresh() {
    this.pending ??= this.load().finally(() => { this.pending = null; });
    return this.pending;
  }

  async load() {
    this.controller = new AbortController();
    const timeout = setTimeout(() => this.controller.abort(new DOMException('', 'TimeoutError')), 10000);
    this.card.setAttribute('aria-busy', 'true');
    this.card.querySelector('.stale').hidden = true;
    this.card.querySelector('.retry').hidden = true;
    this.card.querySelector('.status').textContent = 'Загружаем погоду…';
    try {
      const weather = await fetchWeather(this.point, window.WEATHER_API_KEY, this.controller.signal);
      this.render(weather);
      return true;
    } catch (error) {
      if (error.name !== 'AbortError') showError(this.card, this.weather, error);
      return false;
    } finally {
      clearTimeout(timeout);
      this.card.setAttribute('aria-busy', 'false');
    }
  }

  destroy() {
    this.controller?.abort();
    this.disposeMap();
    this.card.remove();
  }
}
