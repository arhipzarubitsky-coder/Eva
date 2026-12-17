// Мова сайту: українська (основна, в розмітці) ↔ російська.
// Переводим готовые тексты на странице: текстовые узлы и атрибуты (placeholder, aria-label, title).
// Новые и изменённые тексты (карточки тарифов, окно оформления, статусы форм) ловит MutationObserver.
// Выбор запоминается в localStorage; можно открыть сразу по-русски: ?lang=ru
(function () {
  const I18N_RU_SRC = (document.currentScript && document.currentScript.dataset.ru) || 'i18n-ru.js';
  let RU = window.EVA_RU || {};   // словник у i18n-ru.js — підвантажуємо лише для RU


  const word = s => RU[s] || s;
  // Тексты с подстановками (имя тарифа, номер авто, сумма, область)
  const RULES = [
    [/^Підписка вигідніша на (.+) на рік\.$/, (m, x) => `Подписка выгоднее на ${x} в год.`],
    [/^Разові виклики дешевші на (.+?)\. Підписка — це ще запуск двигуна, запис на СТО і спокій: ціну не треба узгоджувати в момент поломки\.$/,
      (m, x) => `Разовые вызовы дешевле на ${x}. Подписка — это ещё запуск двигателя, запись на СТО и спокойствие: цену не нужно согласовывать в момент поломки.`],
    [/^Скільки разів на рік потрібна допомога: (\d+)$/, (m, n) => `Сколько раз в год нужна помощь: ${n}`],
    [/^Тариф «(.+)» для (.+)\. Завершіть оплату на сторінці платіжної системи, потім перевірте статус\.$/,
      (m, t, p) => `Тариф «${word(t)}» для ${p}. Завершите оплату на странице платёжной системы, затем проверьте статус.`],
    [/^Точку визначено: (.+)$/, (m, c) => `Точка определена: ${c}`],
    [/^Код надіслано на (.+)\.$/, (m, n) => `Код отправлен на ${n}.`],
    [/^Оформити «(.+)»$/, (m, t) => `Оформить «${word(t)}»`],
    [/^(\d+) послуг: що входить у Базовий, Розширений і Преміум$/, (m, n) => `${n} услуг: что входит в Базовый, Расширенный и Премиум`],
    [/^(.+) за перші 3 місяці$/, (m, s) => `${s} за первые 3 месяца`],
    [/^(.+) за рік$/, (m, s) => `${s} за год`],
    [/^Заповніть поле «(.*)»\.$/, (m, f) => `Заполните поле «${word(f)}».`],
    [/^(\S+) область: працюємо, але окремі громади біля зони бойових дій недоступні\. Диспетчер підтвердить вашу адресу під час заявки\.$/,
      (m, r) => `${word(r)} область: работаем, но отдельные громады возле зоны боевых действий недоступны. Диспетчер подтвердит ваш адрес во время заявки.`],
    [/^Тариф «(.+)» для (.+)\. Менеджер звʼяжеться з вами, щоб надіслати рахунок\. Захист почне діяти через 3 доби після оплати\.$/,
      (m, t, p) => `Тариф «${word(t)}» для ${p}. Менеджер свяжется с вами, чтобы отправить счёт. Защита начнёт действовать через 3 суток после оплаты.`],
    [/^Тариф «(.+)» для (.+)\. Менеджер звʼяжеться з вами, щоб узгодити оплату\. Захист почне діяти через 3 доби після оплати\.$/,
      (m, t, p) => `Тариф «${word(t)}» для ${p}. Менеджер свяжется с вами, чтобы согласовать оплату. Защита начнёт действовать через 3 суток после оплаты.`],
    [/^Тариф «(.+)» для (.+)\. Захист почне діяти через 3 доби\. Ми надішлемо SMS із датою активації\.$/,
      (m, t, p) => `Тариф «${word(t)}» для ${p}. Защита начнёт действовать через 3 суток. Мы отправим SMS с датой активации.`]
  ];

  function toRu(text) {
    const t = text.trim();
    if (!t) return null;
    let out = RU[t];
    if (out == null) {
      for (const [re, fn] of RULES) { const m = t.match(re); if (m) { out = fn(...m); break; } }
    }
    if (out == null) return null;
    return text.replace(t, out);   // сохраняем пробелы вокруг
  }

  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const origText = new WeakMap();   // узел → украинский оригинал
  const setText = new WeakMap();    // узел → что поставили мы (чтобы не переводить свой же перевод)
  const origAttr = new WeakMap();   // элемент → {attr: оригинал, 'ru:attr': перевод}
  let lang = 'uk';

  const own = el => el && el.closest && el.closest('.lang-toggle');
  const skip = n => { const p = n.parentNode; return !p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || own(p); };

  function translateText(node) {
    if (skip(node)) return;
    const cur = node.nodeValue;
    if (setText.get(node) === cur) return;
    const ru = toRu(cur);
    origText.set(node, cur);
    if (ru != null && ru !== cur) { setText.set(node, ru); node.nodeValue = ru; }
    else setText.delete(node);
  }
  function translateAttrs(el) {
    if (own(el) || !el.getAttribute) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const store = origAttr.get(el) || {};
      if (store['ru:' + a] === v) continue;
      const ru = toRu(v);
      store[a] = v;
      if (ru != null) { store['ru:' + a] = ru; el.setAttribute(a, ru); }
      origAttr.set(el, store);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return translateText(root);
    if (root.nodeType !== 1) return;
    translateAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) n.nodeType === 3 ? translateText(n) : translateAttrs(n);
  }
  function restore(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) {
        if (setText.has(n) && setText.get(n) === n.nodeValue && origText.has(n)) n.nodeValue = origText.get(n);
        setText.delete(n);
      } else {
        const store = origAttr.get(n);
        if (!store) continue;
        for (const a of ATTRS) if (store[a] != null && n.getAttribute(a) === store['ru:' + a]) n.setAttribute(a, store[a]);
        origAttr.delete(n);
      }
    }
  }

  const mo = new MutationObserver(list => {
    if (lang !== 'ru') return;
    for (const m of list) {
      if (m.type === 'characterData') translateText(m.target);
      else if (m.type === 'attributes') translateAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });

  const btn = document.querySelector('.lang-toggle');
  const titleUk = document.title;
  const LABEL = {
    uk: 'UA RU — мова сайту: українська. Перемкнути на російську',
    ru: 'UA RU — язык сайта: русский. Переключить на украинский'
  };

  let ruLoading = null;
  function loadRu() {
    if (window.EVA_RU) { RU = window.EVA_RU; return Promise.resolve(); }
    if (!ruLoading) ruLoading = new Promise(res => {
      const sc = document.createElement('script');
      sc.src = I18N_RU_SRC;
      sc.onload = () => { RU = window.EVA_RU || {}; res(); };
      sc.onerror = () => res();
      document.head.appendChild(sc);
    });
    return ruLoading;
  }

  function apply(next, animate) {
    if (next === 'ru' && !window.EVA_RU) return loadRu().then(() => apply(next, animate));
    lang = next;
    document.documentElement.lang = next;
    try { localStorage.setItem('eva-lang', next); } catch (e) {}
    if (next === 'ru') {
      walk(document.body);
      document.title = 'Єва — подписка на эвакуацию авто';
      mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    } else {
      mo.disconnect();
      restore(document.body);
      document.title = titleUk;
    }
    if (btn) btn.setAttribute('aria-label', LABEL[next]);
    window.dispatchEvent(new Event('resize'));   // меню пересчитывает ширину пунктов под новые слова
    if (animate) {
      document.body.classList.remove('lang-swap'); void document.body.offsetWidth;
      document.body.classList.add('lang-swap');
      setTimeout(() => document.body.classList.remove('lang-swap'), 500);
    }
    document.dispatchEvent(new CustomEvent('eva:lang', { detail: { lang: next } }));
  }

  btn?.addEventListener('click', () => apply(lang === 'ru' ? 'uk' : 'ru', true));

  const q = new URLSearchParams(location.search).get('lang');
  let saved = null;
  try { saved = localStorage.getItem('eva-lang'); } catch (e) {}
  const start = q === 'ru' || q === 'uk' ? q : saved;
  if (start === 'ru') apply('ru', false);
  window.evaLang = { get: () => lang, set: l => apply(l, true) };
})();
