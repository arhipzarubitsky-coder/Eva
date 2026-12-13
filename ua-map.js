// Карта покрытия «Єва» — перенос Map из Eldora UI на чистый JS.
// Вместо картинки мира и аватаров: точечная карта Украины (ua-map-data.js) и маячки-эвакуаторы в городах.
// Маячки «падают» на карту сами, когда блок попадает на экран (в оригинале — по наведению),
// дальше по очереди подпрыгивают, а от Киева по точкам расходится волна. Вне экрана всё на паузе.
(function () {
  const box = document.querySelector('.ua-map');
  const data = window.EVA_UA_MAP;
  if (!box || !data) return;

  const NS = 'http://www.w3.org/2000/svg';
  const { w, h, dots, cities } = data;
  const R = 3.6;

  // Точки: рисуем одним path на каждый статус — 3 элемента вместо ~1500 кругов (легче для телефона)
  const paths = ['', '', ''];
  for (let i = 0; i < dots.length; i += 3) {
    const x = dots[i], y = dots[i + 1];
    paths[dots[i + 2]] += `M${x - R} ${y}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0`;
  }
  const kyiv = cities['Київ'];

  // Маршруты эвакуаторов: дуга между городами, по ней сам бежит огонёк
  const ROUTES = [['Львів', 'Київ', -0.18], ['Одеса', 'Вінниця', 0.2], ['Дніпро', 'Київ', 0.22], ['Харків', 'Дніпро', -0.25]];
  function curve(a, b, bend) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const cx = mx - dy * bend, cy = my + dx * bend;
    return `M${a[0]} ${a[1]}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0]} ${b[1]}`;
  }

  // Три слоя: статичные точки, маршруты, волна. Анимируются только верхние лёгкие слои,
  // тяжёлый слой с ~1700 точками не перерисовывается ни разу после появления.
  const vb = `viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"`;
  box.innerHTML = `
    <svg class="ua-map__svg" ${vb}>
      <path class="ua-map__dots ua-map__dots--off" d="${paths[2]}"/>
      <path class="ua-map__dots ua-map__dots--front" d="${paths[1]}"/>
      <path class="ua-map__dots ua-map__dots--on" d="${paths[0]}"/>
    </svg>
    <svg class="ua-map__layer ua-map__wave-layer" ${vb}>
      <defs>
        <mask id="ua-dots" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">
          <path d="${paths[0]}" fill="#fff"/>
        </mask>
        <radialGradient id="ua-wave">
          <stop offset="0.62" stop-color="#ffb35c" stop-opacity="0"/>
          <stop offset="0.86" stop-color="#ffd29a" stop-opacity="0.95"/>
          <stop offset="1" stop-color="#ffb35c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g mask="url(#ua-dots)">
        <circle class="ua-map__wave" cx="${kyiv[0]}" cy="${kyiv[1]}" r="${w * 0.75}" fill="url(#ua-wave)"/>
      </g>
    </svg>
    <svg class="ua-map__layer ua-map__routes" ${vb}>${ROUTES.map(([a, b, bend], i) => {
      const d = curve(cities[a], cities[b], bend);
      return `<path class="ua-route" d="${d}"/><path class="ua-route__run" d="${d}" pathLength="100" style="--r:${i}"/>`;
    }).join('')}</svg>
    <div class="ua-map__pins"></div>`;

  // Маячок: форма пина из оригинала, внутри — эвакуатор (Lucide truck)
  const truck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
  const PINS = [
    ['Київ', 0.15], ['Львів', 0.4], ['Одеса', 0.3], ['Дніпро', 0.6], ['Харків', 0.8], ['Вінниця', 0.5]
  ];
  const pinsBox = box.querySelector('.ua-map__pins');
  pinsBox.innerHTML = PINS.map(([name, delay], i) => {
    const [x, y] = cities[name];
    return `
      <div class="ua-pin" style="left:${(x / w * 100).toFixed(2)}%;top:${(y / h * 100).toFixed(2)}%;--delay:${delay}s;--i:${i}">
        <span class="ua-pin__pulse"></span>
        <span class="ua-pin__body">
          <svg class="ua-pin__shape" viewBox="0 0 38 38" fill="none">
            <path class="ua-pin__shadow" d="M29.607 5.193c5.858 5.857 5.858 15.355 0 21.213l-9.9 9.9-.707.706-.708-.708-9.899-9.898c-5.857-5.858-5.857-15.356 0-21.213 5.858-5.858 15.356-5.858 21.214 0Z"/>
            <path class="ua-pin__fill" d="m28.9 25.698-9.9 9.9-9.9-9.9C3.634 20.232 3.634 11.367 9.1 5.9 14.569.432 23.433.432 28.9 5.9c5.467 5.468 5.467 14.332 0 19.8Z"/>
          </svg>
          <span class="ua-pin__ico">${truck}</span>
        </span>
        <span class="ua-pin__label">${name}</span>
      </div>`;
  }).join('');

  // Запуск по появлению на экране, пауза вне экрана
  if (!('IntersectionObserver' in window)) { box.classList.add('is-live'); return; }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && document.body.classList.contains('entered')) box.classList.add('is-live');
    box.classList.toggle('is-paused', !e.isIntersecting);
  }, { threshold: 0.25 }).observe(box);
})();
