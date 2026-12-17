// Недостающие по ТЗ элементы интерфейса: SOS, вход и кабинет, cookie-баннер.
// Сервера пока нет — всё работает на странице как макет, данные демо.
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE_RE = /^\+?3?8?0\d{9}$/;
  const norm = v => v.replace(/[\s()-]/g, '');

  // ---------- Диалоги ----------
  function open(d) {
    if (!d) return;
    $$('dialog[open]').forEach(x => x !== d && x.close());
    typeof d.showModal === 'function' ? d.showModal() : d.setAttribute('open', '');
    document.body.classList.add('order-open');
  }
  function close(d) { typeof d.close === 'function' ? d.close() : d.removeAttribute('open'); }
  function wire(d) {
    d.addEventListener('close', () => { if (!$('dialog[open]')) document.body.classList.remove('order-open'); });
    d.addEventListener('click', e => { if (e.target === d) close(d); });
    $$('[data-close]', d).forEach(b => b.addEventListener('click', () => close(d)));
    $$('.seg', d).forEach(seg => seg.addEventListener('click', e => {
      const b = e.target.closest('[role="radio"]');
      if (!b) return;
      $$('[role="radio"]', seg).forEach(x => x.setAttribute('aria-checked', String(x === b)));
    }));
  }
  $$('dialog.dlg').forEach(wire);
  // Вікна SOS, входу й кабінету лежать у <template> і зʼявляються в DOM лише при першому відкритті (менше вузлів на старті)
  function mount(name) {
    let d = $(`dialog.${name}`);
    if (d) return d;
    const t = document.getElementById(`tpl-${name}`);
    if (!t) return null;
    document.body.appendChild(t.content.cloneNode(true));
    d = $(`dialog.${name}`);
    wire(d);
    return d;
  }
  const step = (d, attr, n) => $$(`[${attr}]`, d).forEach(s => { s.hidden = s.getAttribute(attr) !== String(n); });
  function status(el, text, ok) { el.textContent = text; el.className = 'form__status' + (text ? (ok ? ' is-ok' : ' is-error') : ''); }


  // «Оформити підписку» в шапке — к тарифам (оформление через карточки)
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-to-pricing]');
    if (!a) return;
    e.preventDefault();
    document.body.classList.remove('nav-open');
    $('#pricing')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  // ---------- SOS ----------
  let sos = null;
  const fab = $('.sos-fab');
  const once = () => $('.sos-who [aria-checked="true"]', sos)?.dataset.value === 'once';
  function initSos() {
    if (sos) return sos;
    sos = mount('sos-dlg');
    if (!sos) return null;
    // Не-підписник: разовий виклик за повною ціною

    $('.sos-who', sos)?.addEventListener('click', () => setTimeout(() => { $('.sos-once', sos).hidden = !once(); }));
    $('[data-geo]', sos)?.addEventListener('click', () => {
      const out = $('[data-geo-out]', sos);
      if (!navigator.geolocation) { out.textContent = 'Геолокація недоступна. Вкажіть адресу або орієнтир.'; return; }
      out.textContent = 'Визначаємо…';
      navigator.geolocation.getCurrentPosition(
        p => { out.textContent = `Точку визначено: ${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`; },
        () => { out.textContent = 'Не вдалося визначити. Вкажіть адресу або орієнтир.'; },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
    $('[data-sos-send]', sos)?.addEventListener('click', () => {
      const f = $('form', sos);
      const st = $('[data-sos-step="1"] .form__status', sos);
      if (!PHONE_RE.test(norm(f.phone.value))) { status(st, 'Телефон у форматі +380 XX XXX XX XX.'); f.phone.focus(); return; }
      if (f.plate.value.trim().length < 4) { status(st, 'Перевірте держномер, наприклад AA 1234 BB.'); f.plate.focus(); return; }
      status(st, '');
      $('.sos-offer', sos).hidden = !once();   // разовий виклик → після нього пропонуємо підписку
      step(sos, 'data-sos-step', 2);
    });
    return sos;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-sos]') || !initSos()) return;
    e.preventDefault();   // плавающая SOS — ссылка tel: (звонит без JS); со скриптом открываем окно
    const f = $('form', sos);
    f.reset();
    $$('.form__status, [data-geo-out]', sos).forEach(x => { x.textContent = ''; });
    $$('.sos-who [role="radio"]', sos).forEach((b, i) => b.setAttribute('aria-checked', String(i === 0)));
    $('.sos-once', sos).hidden = true;
    step(sos, 'data-sos-step', 1);
    open(sos);
  });

  // Кнопка SOS появляется после интро; на время окон прячется
  if (fab) {
    const sync = () => fab.classList.toggle('is-hidden', !document.body.classList.contains('entered') || !!$('dialog[open]'));
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  // Макет застосунку в першому екрані: поза екраном і при reduced motion анімація стоїть
  const mock = $('.app-mock');
  if (mock) {
    const svg = $('.app-mock__route-svg', mock);
    const run = on => { mock.classList.toggle('is-paused', !on); try { on ? svg.unpauseAnimations() : svg.pauseAnimations(); } catch (e) {} };
    if (reduce) run(false);
    else if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => run(e.isIntersecting && !document.hidden)).observe(mock);
  }

  // ---------- Вход и кабинет ----------
  let login = null, cab = null;
  let logged = false;
  try { logged = localStorage.getItem('eva-demo-login') === '1'; } catch (e) {}
  function initAccount() {
    if (login) return;
    login = mount('login-dlg');
    cab = mount('cabinet');
    $('[data-send-code]', login)?.addEventListener('click', () => {
      const f = $('form', login);
      const st = $('[data-login-step="1"] .form__status', login);
      if (!PHONE_RE.test(norm(f.phone.value))) { status(st, 'Телефон у форматі +380 XX XXX XX XX.'); f.phone.focus(); return; }
      $('[data-code-to]', login).textContent = `Код надіслано на ${f.phone.value.trim()}.`;
      step(login, 'data-login-step', 2);
      $('[data-otp] input', login).focus();
    });
    // 4 поля кода: переход к следующему, вставка целого кода
    const otp = $$('[data-otp] input', login);
    otp.forEach((inp, i) => {
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '').slice(-1);
        if (inp.value && otp[i + 1]) otp[i + 1].focus();
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && otp[i - 1]) otp[i - 1].focus(); });
      inp.addEventListener('paste', e => {
        const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4);
        if (!d) return;
        e.preventDefault();
        d.split('').forEach((c, k) => { if (otp[k]) otp[k].value = c; });
        otp[Math.min(d.length, 3)].focus();
      });
    });
    $('[data-verify]', login)?.addEventListener('click', () => {
      const st = $('[data-login-step="2"] .form__status', login);
      if (otp.some(x => !x.value)) { status(st, 'Введіть усі 4 цифри коду.'); return; }
      logged = true;
      try { localStorage.setItem('eva-demo-login', '1'); } catch (e) {}
      close(login);
      open(cab);
    });
    $('[data-logout]', cab)?.addEventListener('click', () => {
      logged = false;
      try { localStorage.removeItem('eva-demo-login'); } catch (e) {}
      close(cab);
    });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-login]')) return;
    initAccount();
    document.body.classList.remove('nav-open');
    if (logged) return open(cab);
    $('form', login).reset();
    $$('.form__status', login).forEach(x => status(x, ''));
    step(login, 'data-login-step', 1);
    open(login);
  });

  // ---------- Cookie-баннер ----------
  const cookie = $('.cookie');
  if (cookie) {
    let choice = null;
    try { choice = localStorage.getItem('eva-cookie'); } catch (e) {}
    const show = () => { if (!choice) { cookie.hidden = false; document.body.classList.add('cookie-on'); } };
    if (document.body.classList.contains('entered')) setTimeout(show, 1500);
    else new MutationObserver((m, o) => {
      if (document.body.classList.contains('entered')) { o.disconnect(); setTimeout(show, 2500); }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    cookie.addEventListener('click', e => {
      const b = e.target.closest('[data-cookie]');
      if (!b) return;
      try { localStorage.setItem('eva-cookie', b.dataset.cookie); } catch (err) {}
      cookie.classList.add('is-leaving');
      document.body.classList.remove('cookie-on');
      setTimeout(() => { cookie.hidden = true; }, 350);
    });
  }
})();
