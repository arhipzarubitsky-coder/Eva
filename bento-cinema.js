// «Єва» — кинематографичный слой для карточек: свет по кромке, блик, зерно
// и анимации, которые играют сами по кругу (без наведения курсора).
function startBentoCinema(root) {
  if (!root) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Акцент — янтарь маячка (переключатели, галочки, шкала шагов)
  [root, ...root.querySelectorAll('*')].filter(el => el.style && el.style.getPropertyValue('--mb-accent-rgb'))
    .forEach(el => {
      el.style.setProperty('--mb-accent-rgb', '255, 179, 92');
      el.style.setProperty('--mb-accent-ink', '#1d1206');
    });

  const cards = root.querySelectorAll('.magic-bento__card');
  cards.forEach((card, i) => {
    card.style.setProperty('--cine-i', i);
    ['cine-edge', 'cine-sweep', 'cine-grain', 'cine-scan'].forEach(cls => {
      const s = document.createElement('span');
      s.className = cls;
      s.setAttribute('aria-hidden', 'true');
      card.appendChild(s);
    });
    // Маячок в карточке «Що таке Єва»
    if (card.querySelector('.eva-about')) {
      const b = document.createElement('span');
      b.className = 'cine-beacon';
      b.setAttribute('aria-hidden', 'true');
      card.appendChild(b);
    }
  });

  if (reduce) return;

  // Блок вне экрана — анимации и таймеры на паузе
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    root.classList.toggle('cine-paused', !visible);
  }).observe(root);
  const every = (fn, ms) => setInterval(() => { if (visible && !document.hidden) fn(); }, ms);

  // «Як це працює»: перезапускаем шаги по кругу
  const flow = root.querySelector('.magic-bento__flow');
  if (flow) {
    const parts = '.magic-bento__pending, .magic-bento__spinner, .magic-bento__done, .magic-bento__step-time, .magic-bento__rail-fill';
    every(() => {
      const els = flow.querySelectorAll(parts);
      els.forEach(el => (el.style.animation = 'none'));
      void flow.offsetWidth;                       // перезапуск CSS-анимаций
      els.forEach(el => (el.style.animation = ''));
    }, 6500);
  }

  // «Що входить»: подсветка бежит по услугам
  const rows = root.querySelectorAll('.eva-services .magic-bento__setting');
  if (rows.length) {
    let k = 0;
    every(() => {
      rows.forEach(r => r.classList.remove('is-lit'));
      rows[k % rows.length].classList.add('is-lit');
      k++;
    }, 1300);
  }
}
