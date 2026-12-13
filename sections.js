// Разделы «Єва» после тарифов: сравнение, шаги, покрытие, FAQ, формы, окно оформления.
// Бэкенда пока нет: формы проверяются на странице и показывают результат.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Тарифы (запасной список, если pricing.js не загрузился) ----------
  const PLANS = (window.evaPricing && window.evaPricing.tariffs) || [
    { name: 'Базовий', price: '299 ₴' }, { name: 'Розширений', price: '499 ₴' }, { name: 'Преміум', price: '799 ₴' }
  ];
  const monthly = t => parseInt(t.price, 10);
  const period = () => (window.evaPricing && window.evaPricing.period) || 'month';
  const money = n => `${n.toLocaleString('uk-UA')} ₴`;

  // ---------- Появление по прокрутке (только после интро) ----------
  function startReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    items.forEach(el => io.observe(el));
  }
  function whenEntered(fn) {
    if (document.body.classList.contains('entered')) return fn();
    const mo = new MutationObserver(() => {
      if (document.body.classList.contains('entered')) { mo.disconnect(); fn(); }
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  whenEntered(startReveal);

  // Формы и подвал — своё появление; разделы вне экрана ставят бесконечные анимации на паузу
  whenEntered(() => {
    if (!('IntersectionObserver' in window)) { $$('.form, .footer').forEach(el => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -10% 0px' });
    $$('.form, .footer').forEach(el => io.observe(el));
    const off = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-off', !e.isIntersecting)));
    $$('.sec').forEach(el => off.observe(el));
  });

  // Бегущий свет на шкале шагов — пауза, когда шаги не на экране
  const steps = $('.steps');
  if (steps && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => steps.classList.toggle('cine-paused', !e.isIntersecting)).observe(steps);
  }

  // ---------- Сравнение тарифов (ТЗ, раздел 5) ----------
  const YES = '<span class="yes">Так</span>';
  const NO = '<span class="no" aria-label="Ні">—</span>';
  const SERVICES = [
    ['Евакуація при поломці чи ДТП (до 4 т)', '1 на рік, до 30 км', '3 на рік, до 50 км', 'Без ліміту, до 100 км'],
    ['Вибір автосервісу', 'Зі списку партнерів', 'Будь-який у радіусі', 'Будь-який у радіусі'],
    ['Запуск двигуна', YES, YES, YES],
    ['Заміна або підкачка колеса', NO, YES, YES],
    ['Підвіз палива', NO, YES, YES],
    ['Розблокування авто', NO, NO, YES],
    ['Запис на СТО, шиномонтаж, мийку', YES, YES, YES],
    ['Пріоритетна подача', NO, YES, YES],
    ['Підмінне авто до 3 днів', NO, NO, YES],
    ['Юридична консультація по телефону', NO, NO, YES]
  ];
  const tbody = $('.compare__table tbody');
  if (tbody) tbody.innerHTML = SERVICES.map(([n, ...c], i) => `<tr style="--n:${i}"><th scope="row">${n}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('');
  const sub = $('.compare-toggle__sub');
  if (sub) sub.textContent = `${SERVICES.length} послуг: що входить у Базовий, Розширений і Преміум`;

  const cmpBtn = $('.compare-toggle');
  const cmp = $('#compare');
  cmpBtn?.addEventListener('click', () => {
    const open = cmpBtn.getAttribute('aria-expanded') !== 'true';
    cmpBtn.setAttribute('aria-expanded', String(open));
    cmp.hidden = !open;
  });

  // ---------- Покриття: області ----------
  // Окремі громади недоступні: зони бойових дій і тимчасово окуповані території
  const REGIONS = [
    ['Київ', 1], ['Київська', 1], ['Вінницька', 1], ['Волинська', 1], ['Дніпропетровська', 0],
    ['Донецька', 0], ['Житомирська', 1], ['Закарпатська', 1], ['Запорізька', 0], ['Івано-Франківська', 1],
    ['Кіровоградська', 1], ['Луганська', 0], ['Львівська', 1], ['Миколаївська', 0], ['Одеська', 1],
    ['Полтавська', 1], ['Рівненська', 1], ['Сумська', 0], ['Тернопільська', 1], ['Харківська', 0],
    ['Херсонська', 0], ['Хмельницька', 1], ['Черкаська', 1], ['Чернівецька', 1], ['Чернігівська', 0]
  ];
  const regionsBox = $('.regions');
  if (regionsBox) {
    regionsBox.innerHTML = REGIONS.map(([n, on]) =>
      `<span class="region"><i class="dot ${on ? 'dot--on' : 'dot--off'}"></i>${n}</span>`).join('');
    // маячки сами «отзываются» по очереди — как диспетчер, который видит машини по всій країні
    const chips = $$('.region', regionsBox);
    let k = 0, timer = 0, visible = false;
    const tick = () => {
      chips.forEach(c => c.classList.remove('is-ping'));
      for (let j = 0; j < 3; j++) chips[(k + j * 9) % chips.length].classList.add('is-ping');
      k = (k + 1) % chips.length;
    };
    const run = on => {
      clearInterval(timer);
      if (on && !reduce && !document.body.classList.contains('perf-low')) timer = setInterval(tick, 1400);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(visible); }).observe(regionsBox);
    }
    document.addEventListener('visibilitychange', () => run(visible && !document.hidden));
  }

  // Проверка адреса: точную зону подтверждает диспетчер (карта зон появится с бэкендом)
  const check = $('.check');
  check?.addEventListener('submit', e => {
    e.preventDefault();
    const input = check.address;
    const out = $('.check__result', check);
    const v = input.value.trim();
    out.className = 'check__result';
    if (v.length < 3) {
      input.setAttribute('aria-invalid', 'true');
      out.textContent = 'Вкажіть місто або вулицю.';
      out.classList.add('is-warn');
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    const low = v.toLowerCase();
    // берём область, которая упомянута первой (иначе «Харків, Сумська вул.» сработает как Сумська)
    const hit = REGIONS.filter(([, on]) => !on)
      .map(r => [r, low.indexOf(r[0].toLowerCase().slice(0, 5))])
      .filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (hit) {
      out.textContent = `${hit[0]} область: працюємо, але окремі громади біля зони бойових дій недоступні. Диспетчер підтвердить вашу адресу під час заявки.`;
      out.classList.add('is-warn');
    } else {
      out.textContent = 'Схоже, адреса в зоні обслуговування. Евакуація недоступна лише під час комендантської години.';
      out.classList.add('is-ok');
    }
  });

  // ---------- Часті питання (правила продукту, ТЗ раздел 4) ----------
  const FAQ = [
    ['Коли підписка почне діяти?', 'Через 3 доби після першої оплати. Ця витримка захищає сервіс від оформлення вже після поломки. Статус і дату активації видно в кабінеті.'],
    ['На який мінімальний термін оформлюється підписка?', 'Мінімум на 3 місяці. Далі вона продовжується щомісяця, поки ви її не скасуєте.'],
    ['Підписка привʼязана до мене чи до авто?', 'До автомобіля за держномером. Кермувати можуть будь-які водії, кількість не обмежена.'],
    ['Чи можна змінити авто в підписці?', 'Так, один раз на 12 місяців. Після заміни знову діє витримка 3 доби.'],
    ['Які авто ви евакуюєте?', 'Легкові авто, кросовери й мікроавтобуси масою до 4 тонн.'],
    ['Як швидко приїде евакуатор?', 'У місті зазвичай за 30–45 хвилин. Ви стежите за евакуатором на карті наживо, а диспетчер на звʼязку.'],
    ['Що буде, якщо я перевищу ліміт евакуацій чи відстань?', 'Додаткові послуги оплачуються окремо за тарифом підрядника. Перед підтвердженням ви бачите мінімальну суму й самі погоджуєте остаточну.'],
    ['Де евакуація недоступна?', 'У зонах бойових дій, на тимчасово окупованих територіях і під час комендантської години. Якщо адреса в такій зоні, застосунок одразу покаже причину.'],
    ['Як можна оплатити?', 'Карткою Visa чи Mastercard, через Apple Pay або Google Pay, частинами через Monobank, рахунком для юросіб або через менеджера.']
  ];
  const faqBox = $('.faq');
  if (faqBox) {
    faqBox.innerHTML = FAQ.map(([q, a], i) => `
      <div class="faq__item reveal" style="--d:${Math.min(i, 5)}">
        <button class="faq__q" type="button" aria-expanded="false" aria-controls="faq-a${i}" id="faq-q${i}">
          <span>${q}</span><span class="faq__plus" aria-hidden="true"></span>
        </button>
        <div class="faq__a" id="faq-a${i}" role="region" aria-labelledby="faq-q${i}"><div><p>${a}</p></div></div>
      </div>`).join('');
    faqBox.addEventListener('click', e => {
      const q = e.target.closest('.faq__q');
      if (!q) return;
      const item = q.parentElement;
      const open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
    });
  }

  // ---------- Радиогруппы (period, seg, pay, plans) ----------
  function radioGroup(group, onChange) {
    const items = () => $$('[role="radio"]', group);
    const select = btn => {
      items().forEach(b => { const on = b === btn; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      onChange && onChange(btn);
    };
    group.addEventListener('click', e => { const b = e.target.closest('[role="radio"]'); if (b) select(b); });
    group.addEventListener('keydown', e => {
      const list = items(); const i = list.indexOf(document.activeElement);
      if (i < 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const next = list[(i + d + list.length) % list.length];
      next.focus(); select(next);
    });
    items().forEach(b => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; });
    return { select, value: () => items().find(b => b.getAttribute('aria-checked') === 'true') };
  }

  // Месяц / год
  const periodBox = $('.period');
  if (periodBox) radioGroup(periodBox, b => {
    window.evaPricing?.setPeriod(b.dataset.period);
    const price = $('.intro-cta__price');
    if (price) price.innerHTML = b.dataset.period === 'year'
      ? `від <b>${money(monthly(PLANS[0]) * 12)}</b> на рік`
      : `від <b>${PLANS[0].price}</b> на місяць`;
  });

  // Кнопка под кругом следует за тарифом впереди
  const buy = $('.tariffs__buy');
  document.addEventListener('eva:front', e => {
    if (!buy) return;
    buy.textContent = `Оформити «${e.detail.tariff.name}»`;
    buy.dataset.plan = String(e.detail.index);
  });

  // Партнёры: тип компании
  $$('form .seg').forEach(seg => radioGroup(seg, b => {
    const hidden = seg.parentElement.querySelector('input[name="type"]');
    if (hidden) hidden.value = b.dataset.value;
  }));

  // «Скоро» у ссылок без адреса
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-soon]');
    if (!a) return;
    e.preventDefault();
    a.querySelector('.soon-tip')?.remove();
    const tip = document.createElement('span');
    tip.className = 'soon-tip';
    tip.textContent = 'Зʼявиться найближчим часом';
    a.appendChild(tip);
    setTimeout(() => tip.remove(), 1900);
  });

  // ---------- Проверка полей ----------
  const PHONE_RE = /^\+?3?8?0\d{9}$/;
  const normPhone = v => v.replace(/[\s()-]/g, '');
  function invalid(field, msg, status) {
    field.setAttribute('aria-invalid', 'true');
    if (status) { status.textContent = msg; status.className = 'form__status is-error'; }
    field.focus();
    return false;
  }
  function validate(scope, status) {
    $$('[aria-invalid]', scope).forEach(f => f.removeAttribute('aria-invalid'));
    $$('.consent', scope).forEach(c => c.classList.remove('is-invalid'));
    for (const f of $$('input, textarea', scope)) {
      if (f.type === 'hidden' || f.type === 'checkbox') continue;
      const v = f.value.trim();
      if (f.required && !v) return invalid(f, 'Заповніть поле «' + (f.closest('.field')?.querySelector('.field__label')?.textContent || '') + '».', status);
      if (f.type === 'tel' && v && !PHONE_RE.test(normPhone(v))) return invalid(f, 'Телефон у форматі +380 XX XXX XX XX.', status);
      if (f.name === 'plate' && v && !/^[A-ZА-ЯІЇЄ0-9 -]{4,10}$/i.test(v)) return invalid(f, 'Перевірте держномер, наприклад AA 1234 BB.', status);
      if (f.name === 'vin' && v && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(v)) return invalid(f, 'VIN має 17 символів (латиниця й цифри, без I, O, Q).', status);
      if (f.name === 'reach' && v && !(PHONE_RE.test(normPhone(v)) || /^\S+@\S+\.\S+$/.test(v))) return invalid(f, 'Вкажіть телефон або email.', status);
    }
    const consent = $('input[name="consent"]', scope);
    if (consent && !consent.checked) {
      consent.closest('.consent').classList.add('is-invalid');
      if (status) { status.textContent = 'Потрібна ваша згода на обробку даних.'; status.className = 'form__status is-error'; }
      consent.focus();
      return false;
    }
    if (status) { status.textContent = ''; status.className = 'form__status'; }
    return true;
  }
  document.addEventListener('input', e => e.target.removeAttribute?.('aria-invalid'));

  // Партнёры и контакты: отправка (сохранение появится вместе с бэкендом)
  $$('form[data-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const status = $('.form__status', form);
      if (!validate(form, status)) return;
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      setTimeout(() => {
        btn.disabled = false;
        status.className = 'form__status is-ok';
        status.textContent = form.dataset.form === 'partner'
          ? 'Заявку надіслано. Менеджер звʼяжеться з вами протягом робочого дня.'
          : 'Повідомлення надіслано. Відповімо найближчим часом.';
        form.reset();
        $$('.seg', form).forEach(seg => seg.querySelector('[role="radio"]')?.click());
      }, 600);
    });
  });

  // ---------- Окно оформления (ТЗ, раздел 7) ----------
  const dlg = $('dialog.order');
  if (!dlg) return;
  const box = $('.order__box', dlg);
  const plansBox = $('.order__plans', dlg);
  let plan = 0, pay = 'card';

  plansBox.innerHTML = PLANS.map((t, i) => `
    <button class="plan" type="button" role="radio" aria-checked="${i === 0}" data-plan="${i}">
      <span class="plan__name">${t.name}</span>
      <span class="plan__price" data-plan-price></span>
      <span class="plan__per" data-plan-per></span>
    </button>`).join('');
  const plans = radioGroup(plansBox, b => { plan = +b.dataset.plan; updateSum(); });
  const pays = radioGroup($('.pay', dlg), b => { pay = b.dataset.pay; updateSum(); });

  function updateSum() {
    const year = period() === 'year';
    $$('.plan', plansBox).forEach((b, i) => {
      const m = monthly(PLANS[i]);
      $('[data-plan-price]', b).textContent = money(year ? m * 12 : m);
      $('[data-plan-per]', b).textContent = year ? 'на рік' : 'на місяць';
    });
    const m = monthly(PLANS[plan]);
    // мінімальний термін 3 місяці: перша оплата — за 3 місяці або за рік
    const sum = year ? m * 12 : m * 3;
    $('[data-sum]', dlg).textContent = money(sum) + (year ? ' за рік' : ' за перші 3 місяці');
  }

  function goStep(n) {
    $$('.order__step', dlg).forEach(s => { s.hidden = s.dataset.step !== String(n); });
    $$('[data-step-dot]', dlg).forEach(li => {
      const k = +li.dataset.stepDot;
      li.classList.toggle('is-done', k < n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    const first = $(`.order__step[data-step="${n}"]`, dlg).querySelector('input, [role="radio"][aria-checked="true"], button.btn');
    first?.focus({ preventScroll: true });
  }

  function openOrder(i) {
    box.reset();
    $$('[aria-invalid]', box).forEach(f => f.removeAttribute('aria-invalid'));
    $$('.form__status', box).forEach(s => { s.textContent = ''; s.className = 'form__status'; });
    plan = Number.isFinite(i) ? i : 0;
    plans.select($$('.plan', plansBox)[plan]);
    $('.pay [data-pay="installment"]', dlg).hidden = period() !== 'year';
    pays.select($('.pay [data-pay="card"]', dlg));
    goStep(1);
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.body.classList.add('order-open');
  }
  function closeOrder() {
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  }
  dlg.addEventListener('close', () => document.body.classList.remove('order-open'));
  dlg.addEventListener('click', e => { if (e.target === dlg) closeOrder(); });   // клик по фону

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-order]');
    if (!t) return;
    e.preventDefault();
    openOrder(t.dataset.plan != null ? +t.dataset.plan : 0);
  });
  $$('[data-close]', dlg).forEach(b => b.addEventListener('click', closeOrder));

  $('[data-next]', dlg).addEventListener('click', () => {
    if (validate($('.order__step[data-step="1"]', dlg), $('.order__step[data-step="1"] .form__status', dlg))) goStep(2);
  });
  $('[data-back]', dlg).addEventListener('click', () => goStep(1));
  // Шаг 3 (ТЗ, разд. 7): «Оплачено», «Очікує оплату» или «Помилка» и кнопка «Перевірити оплату».
  // Сервера пока нет — статусы показываем для дизайна; ?pay=error покажет экран ошибки.
  const done = $('.order__done', dlg);
  function setState(state) {
    const t = PLANS[plan].name;
    const plate = box.plate.value.trim().toUpperCase();
    const manual = pay === 'manager' || pay === 'invoice';
    done.dataset.state = state;
    $('[data-done-title]', dlg).textContent = { paid: 'Оплачено', pending: 'Очікує оплату', error: 'Помилка оплати' }[state];
    $('[data-done-text]', dlg).textContent =
      state === 'paid' ? `Тариф «${t}» для ${plate}. Захист почне діяти через 3 доби. Ми надішлемо SMS із датою активації.`
      : state === 'error' ? 'Платіж не пройшов. Перевірте дані картки або оберіть інший спосіб оплати.'
      : manual ? `Тариф «${t}» для ${plate}. Менеджер звʼяжеться з вами, щоб ${pay === 'invoice' ? 'надіслати рахунок' : 'узгодити оплату'}. Захист почне діяти через 3 доби після оплати.`
      : `Тариф «${t}» для ${plate}. Завершіть оплату на сторінці платіжної системи, потім перевірте статус.`;
    $('[data-check]', dlg).hidden = state !== 'pending' || manual;
    $('[data-retry]', dlg).hidden = state !== 'error';
  }
  $('[data-pay-go]', dlg).addEventListener('click', e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Обробка…';
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'Оплатити';
      setState('pending');
      goStep(3);
    }, reduce ? 0 : 900);
  });
  $('[data-check]', dlg).addEventListener('click', e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Перевіряємо…';
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'Перевірити оплату';
      setState(new URLSearchParams(location.search).get('pay') === 'error' ? 'error' : 'paid');
    }, reduce ? 0 : 1100);
  });
  $('[data-retry]', dlg).addEventListener('click', () => goStep(2));
})();
