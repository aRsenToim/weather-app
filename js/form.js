import { parseCoordinate, coordinates } from './coordinates.js';
import { attachPicker } from './map.js';

function validateField(field) {
  const { value, error } = parseCoordinate(field.value, field.name);
  document.getElementById(field.id + '-error').textContent = error || '';
  field.setAttribute('aria-invalid', String(Boolean(error)));
  return value;
}

function submitCoordinates(form, add) {
  const lat = validateField(form.elements.lat);
  const lon = validateField(form.elements.lon);
  const invalid = form.querySelector('[aria-invalid="true"]');
  if (invalid) return invalid.focus();
  if (add({ lat, lon })) form.reset();
}

function locate(button, add, notify) {
  if (!navigator.geolocation) return notify('Геолокация недоступна в этом браузере.');
  button.disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    button.disabled = false;
    add({ lat: Number(coords.latitude.toFixed(6)), lon: Number(coords.longitude.toFixed(6)) });
  }, error => {
    button.disabled = false;
    notify(error.code === 1 ? 'Нет разрешения на геолокацию.' : 'Не удалось определить координаты.');
  }, { timeout: 10000, maximumAge: 60000 });
}

function setupPicker(add) {
  const form = document.querySelector('#picker');
  const hint = form.querySelector('#map-hint');
  const submit = form.querySelector('[type=submit]');
  const picker = attachPicker(form.querySelector('.map'), point => {
    hint.textContent = 'Выбрана точка · ' + coordinates(point);
    submit.disabled = false;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (picker.point) add(picker.point);
  });
}

function setupModes(add) {
  const buttons = document.querySelectorAll('.modes button');
  const picker = document.querySelector('#picker');
  buttons.forEach(button => {
    button.onclick = () => {
      buttons.forEach(mode => {
        const active = mode === button;
        mode.setAttribute('aria-pressed', String(active));
        document.getElementById(mode.getAttribute('aria-controls')).hidden = !active;
      });
      if (!picker.hidden && !picker.querySelector('.tiles')) setupPicker(add);
    };
  });
}

export function setupForm(add, notify) {
  setupModes(add);
  const form = document.querySelector('#coordinates');
  const button = document.querySelector('#locate');
  form.addEventListener('submit', event => {
    event.preventDefault();
    submitCoordinates(form, add);
  });
  form.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') validateField(target);
  });
  button.addEventListener('click', () => locate(button, add, notify));
}
