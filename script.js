// Логика сайта. Настройки лежат в config.js, сюда лезть не нужно

const $ = (id) => document.getElementById(id);

// Редактор (editor.html) открывает сайт внутри себя и передаёт свои настройки
const previewConfig = window.frameElement?.previewConfig;
let config = previewConfig ?? CONFIG;

const startScreen = $('start-screen');
const card = $('profile-block');
const music = $('background-music');
const volumeControl = $('volume-control');
const volumeIcon = $('volume-icon');
const volumeSlider = $('volume-slider');

// Печатает текст по буквам. Мигающий курсор сделан в CSS (.typing)
const typingTimers = new Map();

function typeText(element, text, delay) {
  clearInterval(typingTimers.get(element));
  let length = 0;
  const timer = setInterval(() => {
    element.textContent = text.slice(0, ++length);
    if (length >= text.length) clearInterval(timer);
  }, delay);
  typingTimers.set(element, timer);
}

function setText(element, text) {
  clearInterval(typingTimers.get(element));
  element.textContent = text;
}

// ===== Вход на сайт =====
function enterSite() {
  startScreen.hidden = true;
  card.hidden = false;

  if (config.music) {
    volumeControl.hidden = false;
    music.play().catch(console.error);
  }
  typeText($('profile-name'), config.name, 150);
}

// ===== Звук =====
function setMuted(muted) {
  music.muted = muted;
  volumeIcon.setAttribute('aria-pressed', muted);
}

// ===== Фон: видео или картинка, смотря какой файл указан =====
function setBackground() {
  const isVideo = /\.(mp4|webm|mov|m4v)$/i.test(config.background);
  const media = document.createElement(isVideo ? 'video' : 'img');

  if (isVideo) {
    Object.assign(media, { muted: true, loop: true, autoplay: true, playsInline: true });
    if (config.backgroundPreview) media.poster = config.backgroundPreview;
  } else {
    media.alt = '';
  }
  if (config.backgroundBlur > 0) {
    media.style.filter = `blur(${config.backgroundBlur}px)`;
    media.style.transform = 'scale(1.05)'; // прячет светлые края размытия
  }

  media.src = config.background;
  $('background').replaceChildren(media);
}

// ===== Ссылки: пустая ссылка прячет иконку =====
function setLinks() {
  for (const site of ['github', 'discord', 'telegram']) {
    const link = $(`link-${site}`);
    link.hidden = !config[site];
    if (config[site]) link.href = config[site];
  }
}

// ===== Счётчик просмотров =====
// Общее число хранит бесплатный сервис Abacus (abacus.jasoncameron.dev).
// Один человек прибавляет не больше одного просмотра в день.
const COUNTER_API = 'https://abacus.jasoncameron.dev';
const COUNTER_ID = '5rry.github.io/bio-views';

// localStorage бывает запрещён, поэтому ошибки просто пропускаем
const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* не страшно */ }
  },
};

async function updateViews() {
  const show = (views) => {
    $('visitor-count').textContent = (config.viewsStart + views).toLocaleString();
  };
  show(Number(storage.get('views')) || 0); // последнее известное число, пока ждём ответ

  // Редактор и просмотр на своём компьютере в счётчик не идут
  const isLive = location.hostname.endsWith('github.io') && !previewConfig;
  const today = new Date().toDateString();
  const isNewVisit = isLive && storage.get('lastVisit') !== today;

  try {
    const response = await fetch(`${COUNTER_API}/${isNewVisit ? 'hit' : 'get'}/${COUNTER_ID}`);
    if (!response.ok) return;
    const { value } = await response.json();
    show(value);
    storage.set('views', value);
    if (isNewVisit) storage.set('lastVisit', today);
  } catch (error) {
    console.warn('Счётчик просмотров недоступен', error);
  }
}

// ===== Наклон карточки за мышкой =====
function setTilt(x, y) {
  card.style.setProperty('--tilt-x', `${x}deg`);
  card.style.setProperty('--tilt-y', `${y}deg`);
}

function tiltCard(event) {
  // Карточка всегда по центру окна
  const x = (event.clientX - innerWidth / 2) / card.offsetWidth;
  const y = (event.clientY - innerHeight / 2) / card.offsetHeight;
  setTilt(y * config.maxTilt, -x * config.maxTilt);
}

// ===== Применение настроек =====
function applySettings() {
  document.title = config.title;
  $('profile-bio').textContent = config.bio;
  $('avatar').src = config.avatar;
  setBackground();
  setLinks();

  if (config.music) music.src = config.music;
  music.volume = config.volume;
  volumeSlider.value = config.volume;
}

// Редактор вызывает это при каждом изменении
function updatePreview(next) {
  const changed = (...keys) => keys.some((key) => next[key] !== config[key]);
  const newBackground = changed('background', 'backgroundPreview', 'backgroundBlur');
  const newMusic = changed('music');
  const newViews = changed('viewsStart');
  config = { ...next };

  setText($('start-text'), config.startText);
  setText($('profile-name'), config.name);
  $('profile-bio').textContent = config.bio;
  if ($('avatar').getAttribute('src') !== config.avatar) $('avatar').src = config.avatar;
  if (newBackground) setBackground();
  if (newViews) updateViews();
  setLinks();

  music.volume = config.volume;
  volumeSlider.value = config.volume;
  if (newMusic) {
    const wasPlaying = !music.paused;
    volumeControl.hidden = !config.music || card.hidden;
    if (config.music) {
      music.src = config.music;
      if (wasPlaying) music.play().catch(console.error);
    } else {
      music.removeAttribute('src');
      music.load();
    }
  }
}

// ===== Запуск =====
applySettings();
updateViews();
typeText($('start-text'), config.startText, 100);

startScreen.addEventListener('click', enterSite, { once: true });
volumeIcon.addEventListener('click', () => setMuted(!music.muted));
volumeSlider.addEventListener('input', () => {
  music.volume = volumeSlider.value;
  setMuted(false);
});

if (matchMedia('(hover: hover)').matches) {
  card.addEventListener('mousemove', tiltCard);
  card.addEventListener('mouseleave', () => setTilt(0, 0));
}
