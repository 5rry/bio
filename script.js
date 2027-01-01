// ===== Настройки: всё, что захочется поменять, лежит здесь =====
const CONFIG = {
  startText: '(￣o￣) zzZZzzZZ',
  name: 'dont',
  bio: 'sleep',
  volume: 0.3,        // громкость при входе, от 0 до 1
  baseViews: 16466,   // с какого числа начинается счётчик
  maxTilt: 20,        // наклон карточки за мышкой, в градусах
};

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
  volumeControl.hidden = false;

  music.play().catch(console.error);
  typeText($('profile-name'), CONFIG.name, 150);
}

// ===== Звук =====
function setMuted(muted) {
  music.muted = muted;
  volumeIcon.setAttribute('aria-pressed', muted);
}

// ===== Счётчик: считает только в браузере посетителя (localStorage) =====
function countVisit() {
  let views = CONFIG.baseViews + 1;
  try {
    const saved = Number(localStorage.getItem('totalVisitorCount'));
    if (saved > CONFIG.baseViews) views = saved;
    localStorage.setItem('totalVisitorCount', views);
  } catch {
    // localStorage может быть запрещён, тогда просто показываем число
  }
  $('visitor-count').textContent = views.toLocaleString();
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
music.volume = CONFIG.volume;
volumeSlider.value = CONFIG.volume;
$('profile-bio').textContent = CONFIG.bio;
countVisit();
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
