// Лоадер: кинематографичный счётчик 0–100%, затем финальная вспышка и уход
const loader = document.querySelector('.loader');
const count = document.querySelector('.count');

const DELAY = 700;     // мс: ждём, пока лоадер «проявится»
const DURATION = 3200; // мс до 100%

// Неровный, «живой» темп: быстрый старт, замедление, рывок к финалу
const ease = t => {
  const s = 1 - Math.pow(1 - t, 3);                 // ease-out
  const wobble = Math.sin(t * Math.PI * 3) * 0.025 * (1 - t);
  return Math.min(Math.max(s + wobble, 0), 1);
};

let start = null;
let shown = 0;

function tick(now) {
  if (start === null) start = now;
  const t = Math.min((now - start) / DURATION, 1);
  const value = Math.max(shown, Math.round(ease(t) * 100)); // только вперёд
  shown = value;

  count.textContent = value;
  loader.style.setProperty('--p', value / 100);

  if (t < 1) {
    requestAnimationFrame(tick);
  } else {
    finish();
  }
}

// Фон LightRays (параметры как в присланном компоненте)
const rays = LightRays(document.querySelector('.light-rays'), {
  raysOrigin: 'top-center',
  raysColor: '#ffffff',
  raysSpeed: 1,
  lightSpread: 0.5,
  rayLength: 3,
  glow: 0.6,
  haze: 0.25,
  followMouse: true,
  mouseInfluence: 0.1
});

// Надпись TechText (параметры как в присланном компоненте)
function startTitle() {
  TechText(document.querySelector('.hero-title'), {
    text: 'Єва',
    fontWeight: 600,
    fontSize: 150,
    reveal: 'letter',
    dashLength: 4,
    dashGap: 2,
    specks: 15,
    intro: 'type',        // ввод надписи по буквам после загрузки
    introDuration: 2,
    clickKick: false,     // без интерактива: надпись только проигрывается
    draggable: false,
    sweep: false,
    guides: false
  });

  // После ввода надписи держим кадр и уходим на страницу
  setTimeout(enterSite, 2150 + 1400);
}

// Постоянный фон Galaxy (параметры как в присланном компоненте, без реакции на мышь)
// ---------- Качество графики: под устройство + автоподстройка ----------
// Ступени нагрузки для звёздного фона: чем ниже, тем легче видеокарте
const QUALITY = [
  { dpr: 0.75, maxFps: 30, layers: 4 },   // обычный компьютер
  { dpr: 0.6,  maxFps: 30, layers: 3 },
  { dpr: 0.5,  maxFps: 24, layers: 3 }    // слабое устройство: ещё и без зерна/бликов
];

function initialQuality() {
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  const saveData = navigator.connection && navigator.connection.saveData;
  const phone = window.matchMedia('(pointer: coarse)').matches;
  if (saveData || cores <= 4 || memory <= 4) return 2;
  if (phone) return 1;
  return 0;
}

let quality = initialQuality();
let galaxy = null;

function applyQuality() {
  const q = QUALITY[quality];
  galaxy?.set(q);
  document.body.classList.toggle('perf-low', quality === QUALITY.length - 1);
}

// Первые 30 секунд следим за плавностью: если кадры «тяжёлые» —
// снижаем качество на ступень (обратно не повышаем, чтобы не мигало)
function watchPerformance() {
  let frames = 0, slow = 0, last = performance.now();
  const t0 = last, windowStart = { t: last };
  function tick(now) {
    const dt = now - last;
    last = now;
    if (!document.hidden) { frames++; if (dt > 28) slow++; }
    if (now - windowStart.t > 2000) {
      if (frames > 10 && slow / frames > 0.25 && quality < QUALITY.length - 1) {
        quality++;
        applyQuality();
      }
      frames = 0; slow = 0; windowStart.t = now;
    }
    if (now - t0 < 30000) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function startGalaxy() {
  const q = QUALITY[quality];
  galaxy = Galaxy(document.querySelector('.galaxy-bg'), {
    density: 1,
    glowIntensity: 0.3,
    flareIntensity: 1,
    starSpeed: 0.5,
    // Фон рисуется в пониженном разрешении и растягивается — звёзды мягкие,
    // разницы не видно, а пикселей в 2–8 раз меньше; 30 кадров для медленных звёзд хватает
    dpr: q.dpr,
    maxFps: q.maxFps,
    layers: q.layers,
    mouseInteraction: false,
    mouseRepulsion: false,
    clickWarp: false
  });
  applyQuality();
  setTimeout(watchPerformance, 2500);   // после «влёта» звёзд
}

// Кнопка уведомлений (BellToggle) — параметры из присланного компонента
let bell = null;
function startBell() {
  bell = BellToggle(document.querySelector('.bell-slot'), {
    offLabel: 'Сповіщати мене',
    onLabel: 'Ви отримаєте сповіщення',
    color: '#f5f5f5',
    background: '#27272a',
    onColor: '#18181b',
    onBackground: '#f5f5f5',
    size: window.matchMedia('(max-width: 420px)').matches ? 'sm' : 'md', // на телефоне компактнее, чтобы не наезжать на «Єва»
    radius: 22,
    ringAmplitude: 17,
    ringPasses: 5,
    ringDecay: 1,
    ringDuration: 820,
    ringPivot: 16,
    crossfadeMs: 200,
    revealBounce: 0,
    count: 0,                 // непрочитанных пока нет — число задаётся через bell.setCount(n)
    badge: true,
    badgeColor: '#ef4444',
    waves: true,
    clapper: false,
    defaultPressed: false,
    onChange: pressed => console.log(pressed)
  });
}

// Меню GooeyNav: разделы сайта из ТЗ (раздел 6 «Структура сайту»)
function startNav() {
  const items = [
    { label: 'Головна',      href: '#home' },
    { label: 'Тарифи',       href: '#pricing' },
    { label: 'Як це працює', href: '#how-it-works' },
    { label: 'Покриття',     href: '#coverage' },
    { label: 'Питання',      href: '#faq' },
    { label: 'Партнерам',    href: '#partners' },
    { label: 'Контакти',     href: '#contact' }
  ];

  GooeyNav(document.querySelector('.nav-panel'), {
    items,
    initialActiveIndex: 0,
    theme: 'dark',
    size: 'md',
    frame: true,
    particleCount: 15,
    spread: 56,
    animationTime: 600,
    timeVariance: 300,
    gooeyness: 0.5,
    wobble: 0.5,
    hoverEffect: true,
    // Цвета под звёздный фон: холодное «стекло», приглушённо-белая капля
    color: '#dfe4f0',
    activeTextColor: '#10131c',
    themeVars: {
      '--gn-frame': '#0d0f18',   // почти непрозрачная — не сливается с карточками под ней
      '--gn-frame-edge': 'rgba(210, 220, 255, 0.16)',
      '--gn-frame-highlight': 'rgba(255, 255, 255, 0.06)',
      '--gn-frame-shadow': '0 18px 40px -20px rgba(0, 0, 0, 0.9), 0 0 30px -10px rgba(140, 160, 255, 0.12)',
      '--gn-ink': '#eef1f8',
      '--gn-muted': 'rgba(222, 228, 242, 0.6)',
      hover: 'rgba(200, 212, 255, 0.10)'
    },
    // меню остаётся открытым, но затемнение с размытием снимаем — иначе выбранный раздел виден «мыльным»
    onChange: () => document.body.classList.remove('nav-open')
  });
}

// Свёрнутое меню: кнопка → раскрытие с анимацией
const navWrap = document.querySelector('.nav-wrap');
const navToggle = document.querySelector('.nav-toggle');

function toggleNav(open) {
  navWrap.classList.toggle('open', open);
  document.body.classList.toggle('nav-open', open);   // затемнение страницы под меню
  if (open) navScrollY = window.scrollY;
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
}

navToggle.addEventListener('click', () => toggleNav(!navWrap.classList.contains('open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleNav(false); });
document.addEventListener('click', e => {
  if (navWrap.classList.contains('open') && !navWrap.contains(e.target)) toggleNav(false);
});
// Затемнение только пока меню на экране: при прокрутке страницы оно снимается
let navScrollY = 0;
window.addEventListener('scroll', () => {
  if (!document.body.classList.contains('nav-open')) { navScrollY = window.scrollY; return; }
  if (Math.abs(window.scrollY - navScrollY) > 40) document.body.classList.remove('nav-open');
}, { passive: true });

// Карточки MagicBento (параметры как в присланном компоненте, цвета под фон)
// Заголовок «Підписка на евакуацію авто»: разбиваем на слова для появления
(function splitIntroTitle() {
  const t = document.querySelector('.intro-title');
  if (!t) return;
  const words = t.textContent.trim().split(/\s+/);
  t.setAttribute('aria-label', t.textContent.trim());
  t.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--wi:${i}">${w}</span></span>`).join(' ');
})();

function startBento() {
  document.body.classList.add('bento-ready');   // теперь видно и тарифы ниже
  MagicBento(document.querySelector('.bento'), {
    items: window.EVA_BENTO_ITEMS,
    columns: 2,
    rowHeight: window.innerWidth <= 480 ? 168 : 150, // на телефоне карточкам нужно чуть больше высоты
    gap: 8,
    radius: 16,
    enableBorderGlow: false,   // свет больше не ходит за курсором —
    enableSpotlight: false,    // вместо него свой «кино»-слой, играет сам
    spotlightRadius: 300,
    clickEffect: false,
    glowColor: '#c8d4ff',
    themeVars: {
      '--mb-surface': 'linear-gradient(180deg, rgba(24, 28, 44, 0.78) 0%, rgba(13, 15, 25, 0.78) 100%)',
      '--mb-edge': 'rgba(200, 212, 255, 0.10)',
      '--mb-highlight': 'rgba(255, 255, 255, 0.06)',
      '--mb-tile': 'linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.018) 100%)',
      '--mb-tile-edge': 'rgba(255, 255, 255, 0.07)',
      '--mb-well': 'rgba(0, 0, 0, 0.28)',
      '--mb-accent-rgb': '255, 179, 92',     // янтарь маячка
      '--mb-accent-ink': '#1d1206',
      '--mb-ink': '#eef1f8',
      '--mb-muted': 'rgba(222, 228, 242, 0.62)',
      '--mb-faint': 'rgba(222, 228, 242, 0.3)',
      '--mb-line': 'rgba(222, 228, 242, 0.12)'
    }
  });
  startBentoCinema(document.querySelector('.bento'));
  // Пункт меню «Як це працює» ведёт на одноимённую карточку в #home (отдельный раздел ниже убран как повтор)
  const how = [...document.querySelectorAll('.bento .magic-bento__card')]
    .find(c => c.textContent.includes('Від поломки до СТО'));
  if (how) { how.id = 'how-it-works'; how.style.scrollMarginTop = '90px'; }
}

function enterSite() {
  startGalaxy();
  startNav();
  startBell();
  setTimeout(startBento, 700);                                // звёзды «влетают», пока интро растворяется
  document.body.classList.add('entered');
  const hero = document.querySelector('.hero');
  setTimeout(() => (hero.style.display = 'none'), 1400);
}

// Открываем фон и запускаем надпись
function reveal() {
  document.body.classList.add('loaded');
  rays.reveal();
  setTimeout(startTitle, 900); // ждём, пока лучи начнут раскрываться
}

function finish() {
  loader.classList.add('done');                       // точки схлопываются
  setTimeout(() => {
    loader.classList.add('hidden');                     // вспышка и уход
    setTimeout(reveal, 350);                            // фон открывается под ней
  }, 700);
  loader.addEventListener('animationend', e => {
    if (e.animationName === 'loader-out') loader.style.display = 'none';
  });
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) {
  count.textContent = 100;
  loader.style.setProperty('--p', 1);
  setTimeout(() => { loader.style.display = 'none'; reveal(); }, 400);
} else {
  setTimeout(() => requestAnimationFrame(tick), DELAY);
}
