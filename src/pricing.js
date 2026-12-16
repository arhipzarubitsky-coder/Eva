// Тарифы «Єва» (ТЗ, раздел 4) — металлические карточки ReflectiveCard по кругу.
// Прокрутка вращает круг с инерцией; карточки гранями реагируют на курсор.
(function () {
  const check = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  const TARIFFS = [
    { name: 'Базовий', price: '299 ₴', items: ['1 евакуація на рік', 'Радіус 30 км', 'СТО зі списку партнерів'], tint: '#8f98ad' },
    { name: 'Розширений', tag: 'Популярний', price: '499 ₴', items: ['3 евакуації на рік', 'Радіус 50 км', 'Будь-який СТО', 'Пріоритетна подача'], tint: '#a4adc2' },
    { name: 'Преміум', price: '799 ₴', items: ['Евакуації без ліміту', 'Радіус 100 км', 'Підмінне авто'], tint: '#c99a5e' }
  ];

  // Месяц / год (переключатель в sections.js). Годовая скидка не задана в ТЗ — пока 12 × месяц.
  let period = 'month';
  const monthly = t => parseInt(t.price, 10);
  const priceHtml = t => period === 'year'
    ? `${(monthly(t) * 12).toLocaleString('uk-UA')} ₴<small>на рік</small>`
    : `${t.price}<small>на місяць</small>`;

  const content = t => `
    <div class="tariff">
      <div class="tariff__head">
        <span class="tariff__name">${t.name}</span>
        ${t.tag ? `<span class="tariff__tag">${t.tag}</span>` : ''}
      </div>
      <div class="tariff__price">${priceHtml(t)}</div>
      <ul class="tariff__list">${t.items.map(i => `<li>${check}${i}</li>`).join('')}</ul>
    </div>`;

  const section = document.querySelector('.tariffs');
  const spinner = document.querySelector('.tariffs__spinner');
  const dotsNav = document.querySelector('.tariffs__dots');
  if (!section || !spinner || !window.ReflectiveCard) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = TARIFFS.length;
  const STEP = 360 / N;
  const slots = [];
  const cards = [];

  // Слоты по кругу
  TARIFFS.forEach((t, i) => {
    const slot = document.createElement('div');
    slot.className = 'tariffs__slot';
    spinner.appendChild(slot);
    slots.push(slot);
  });

  // Точки-индикатор
  const dots = TARIFFS.map((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tariffs__dot';
    b.textContent = t.name;
    b.addEventListener('click', () => scrollToCard(i));
    dotsNav.appendChild(b);
    return b;
  });

  // ---- Прокрутка → угол круга ----
  // Весь путь секции = поворот от первого тарифа к последнему
  let target = 0;
  let angle = 0;
  let raf = 0;

  function progress() {
    const r = section.getBoundingClientRect();
    const travel = Math.max(1, r.height - window.innerHeight);
    return Math.min(1, Math.max(0, -r.top / travel));
  }

  function scrollToCard(i) {
    const travel = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + travel * (i / (N - 1)), behavior: reduce ? 'auto' : 'smooth' });
  }

  let lastFront = -1;
  const api = window.evaPricing = {
    tariffs: TARIFFS,
    front: 0,
    monthly,
    get period() { return period; },
    setPeriod(p) {
      period = p === 'year' ? 'year' : 'month';
      section.querySelectorAll('.tariff').forEach(el => {
        const t = TARIFFS.find(x => x.name === el.querySelector('.tariff__name')?.textContent);
        const price = el.querySelector('.tariff__price');
        if (t && price) price.innerHTML = priceHtml(t);
      });
    }
  };

  function render() {
    raf = 0;
    target = progress() * STEP * (N - 1);
    // инерция: круг догоняет прокрутку плавно
    angle += (target - angle) * (reduce ? 1 : 0.09);
    if (Math.abs(target - angle) < 0.01) angle = target;
    // Карточки едут по кругу (вид сверху — окружность): впереди крупная,
    // по бокам — уходят вглубь и разворачиваются к центру
    const w = spinner.offsetWidth;
    const R = w * (window.innerWidth < 640 ? 0.8 : 1.35); // на телефоне боковые карточки выглядывают из-за краёв

    let front = 0, best = -2;
    slots.forEach((slot, i) => {
      const rel = ((i * STEP - angle) * Math.PI) / 180;
      const facing = Math.cos(rel);               // 1 — карточка впереди
      const x = Math.sin(rel) * R;
      const z = (facing - 1) * R * 0.9;
      const turn = -Math.sin(rel) * 38;
      slot.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg)`;
      slot.style.opacity = (0.35 + 0.65 * (facing + 1) / 2).toFixed(3);
      slot.style.zIndex = String(Math.round(facing * 10) + 10);
      if (facing > best) { best = facing; front = i; }
      // металл «ловит свет» при повороте: отражения скользят вместе с кругом
      cards[i]?.aim(Math.sin(rel) * 0.9, -0.12, facing > 0.2);
    });
    dots.forEach((d, i) => d.setAttribute('aria-current', i === front ? 'true' : 'false'));
    if (front !== lastFront) {
      lastFront = front;
      api.front = front;
      document.dispatchEvent(new CustomEvent('eva:front', { detail: { index: front, tariff: TARIFFS[front] } }));
    }

    if (angle !== target) raf = requestAnimationFrame(render);
  }

  const kick = () => { if (!raf) raf = requestAnimationFrame(render); };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick, { passive: true });

  // ---- Карточки появляются после интро, по очереди ----
  function mountCards() {
    const low = document.body.classList.contains('perf-low');
    TARIFFS.forEach((t, i) => {
      setTimeout(() => {
        cards[i] = ReflectiveCard(slots[i], {
          content: content(t),
          tint: t.tint,           // сталь и золото чуть темнее белого — текст читается
          metalness: 1,           // остальное — из присланного компонента
          roughness: 0.3,
          blurStrength: 6,
          shine: 1,
          glare: 0.5,
          tiltStrength: 14,       // наклон гранями под курсором
          pointer: true,
          radius: 22,
          maxDpr: low ? 1 : 1.5
        });
        kick();
      }, 150 + i * 220);
    });
  }

  // Карточки создаём, когда круг подъезжает к экрану — тогда их появление видно
  const start = () => {
    if (!document.body.classList.contains('bento-ready')) { setTimeout(start, 200); return; }
    new IntersectionObserver((entries, io) => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      mountCards();
      kick();
    }, { rootMargin: '0px 0px -25% 0px' }).observe(section);
  };
  if (document.body.classList.contains('entered')) start();
  else new MutationObserver((_, mo) => {
    if (document.body.classList.contains('entered')) { mo.disconnect(); start(); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  kick();
})();

// Блоки проявляются, когда доезжают до экрана (и только после интро)
(function () {
  const reveal = el => {
    if (!el) return;
    new IntersectionObserver((entries, io) => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      el.classList.add('is-in');
    }, { threshold: 0.15 }).observe(el);
  };
  const go = () => {
    reveal(document.getElementById('home'));
    const later = () => document.body.classList.contains('bento-ready')
      ? setTimeout(() => reveal(document.querySelector('.tariffs')), 300)
      : setTimeout(later, 200);
    later();
  };
  if (document.body.classList.contains('entered')) go();
  else new MutationObserver((_, mo) => {
    if (document.body.classList.contains('entered')) { mo.disconnect(); go(); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
