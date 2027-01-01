// Логика сайта. Настройки лежат в config.js, сюда лезть не нужно

const $ = (id) => document.getElementById(id);

const startScreen = $('start-screen');
const card = $('profile-block');
const music = $('background-music');
const volumeControl = $('volume-control');
const volumeIcon = $('volume-icon');
const volumeSlider = $('volume-slider');

// Печатает текст по буквам. Мигающий курсор сделан в CSS (.typing)
function typeText(element, text, delay) {
  let length = 0;
  const timer = setInterval(() => {
    element.textContent = text.slice(0, ++length);
    if (length >= text.length) clearInterval(timer);
  }, delay);
}

// ===== Вход на сайт =====
function enterSite() {
  startScreen.hidden = true;
  card.hidden = false;

  if (CONFIG.music) {
    volumeControl.hidden = false;
    music.play().catch(console.error);
  }
  typeText($('profile-name'), CONFIG.name, 150);
}

// ===== Звук =====
function setMuted(muted) {
  music.muted = muted;
  volumeIcon.setAttribute('aria-pressed', muted);
}

// ===== Фон: видео или картинка, смотря какой файл указан =====
function setBackground() {
  const isVideo = /\.(mp4|webm|mov|m4v)$/i.test(CONFIG.background);
  const media = document.createElement(isVideo ? 'video' : 'img');

  if (isVideo) {
    Object.assign(media, { muted: true, loop: true, autoplay: true, playsInline: true });
    if (CONFIG.backgroundPreview) media.poster = CONFIG.backgroundPreview;
  } else {
    media.alt = '';
  }
  if (CONFIG.backgroundBlur > 0) {
    media.style.filter = `blur(${CONFIG.backgroundBlur}px)`;
    media.style.transform = 'scale(1.05)'; // прячет светлые края размытия
  }

  media.src = CONFIG.background;
  $('background').append(media);
}

// ===== Ссылки: пустая ссылка прячет иконку =====
function setLinks() {
  for (const site of ['github', 'discord', 'telegram']) {
    const link = $(`link-${site}`);
    link.hidden = !CONFIG[site];
    if (CONFIG[site]) link.href = CONFIG[site];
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
    $('visitor-count').textContent = (CONFIG.viewsStart + views).toLocaleString();
  };
  show(Number(storage.get('views')) || 0); // последнее известное число, пока ждём ответ

  // Локальный просмотр на своём компьютере в счётчик не идёт
  const isLive = location.hostname.endsWith('github.io');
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
  setTilt(y * CONFIG.maxTilt, -x * CONFIG.maxTilt);
}

// ===== Запуск =====
document.title = CONFIG.title;
$('avatar').src = CONFIG.avatar;
$('profile-bio').textContent = CONFIG.bio;
setBackground();
setLinks();
updateViews();

if (CONFIG.music) music.src = CONFIG.music;
music.volume = CONFIG.volume;
volumeSlider.value = CONFIG.volume;

typeText($('start-text'), CONFIG.startText, 100);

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
