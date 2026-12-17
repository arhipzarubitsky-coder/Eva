// Аналітика й цілі (план 3.3). Легка: власного коду трекера немає, лише події.
// Щоб увімкнути, впишіть ID нижче:
//  - plausible: домен сайту в Plausible (без cookie, можна без згоди);
//  - ga4: ID вигляду G-XXXXXXX (вмикається лише після «Прийняти» в cookie-банері).
// Поки ID порожні, події лише складаються у window.dataLayer (видно в консолі: dataLayer).
(function () {
  const CONFIG = { plausible: '', ga4: '' };
  window.dataLayer = window.dataLayer || [];

  function load(src, attrs) {
    const s = document.createElement('script');
    s.async = true; s.defer = true; s.src = src;
    Object.entries(attrs || {}).forEach(([k, v]) => s.setAttribute(k, v));
    document.head.appendChild(s);
  }
  if (CONFIG.plausible) {
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    load('https://plausible.io/js/script.js', { 'data-domain': CONFIG.plausible });
  }
  let gaOn = false;
  function startGA() {
    if (!CONFIG.ga4 || gaOn) return;
    gaOn = true;
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.ga4, { anonymize_ip: true });
    load('https://www.googletagmanager.com/gtag/js?id=' + CONFIG.ga4);
  }
  const consent = () => { try { return localStorage.getItem('eva-cookie'); } catch (e) { return null; } };
  if (consent() === 'all') startGA();
  document.addEventListener('click', e => { if (e.target.closest('[data-cookie="all"]')) setTimeout(startGA, 0); });

  // Одна точка для всіх подій
  function track(name, props) {
    window.dataLayer.push({ event: name, ...(props || {}) });
    if (window.plausible && CONFIG.plausible) window.plausible(name, { props: props || {} });
    if (window.gtag && gaOn) window.gtag('event', name, props || {});
  }
  window.evaTrack = track;

  // Цілі за кліками: кожен заклик до дії окремо
  const CLICKS = [
    ['.sos-fab', 'sos_open', { from: 'fab' }],
    ['.cab-sos, .bento [data-sos]', 'sos_open', { from: 'page' }],
    ['.sos-call, .head-phone', 'call_dispatcher'],
    ['.tariffs__buy', 'order_open'],
    ['[data-to-pricing]', 'cta_pricing'],
    ['[data-pay-go]', 'pay_start'],
    ['[data-login]', 'login_open'],
    ['.who__card--fleet', 'fleet_open'],
    ['a[href^="https://t.me"], a[href^="https://wa.me"], a[href^="viber:"]', 'messenger_open']
  ];
  document.addEventListener('click', e => {
    for (const [sel, name, props] of CLICKS) {
      const el = e.target.closest(sel);
      if (el) { track(name, { ...(props || {}), label: (el.textContent || '').trim().slice(0, 40) }); break; }
    }
  }, true);

  // Цілі за результатом: успішні заявки (статус форми став «is-ok»)
  const LEADS = [
    ['.sos-offer', 'sos_sent'],
    ['[data-form="partner"]', 'lead_partner'],
    ['[data-form="contact"]', 'lead_contact'],
    ['.notify-city', 'lead_city_waitlist'],
    ['[data-form="waitlist"]', 'lead_app_waitlist'],
    ['[data-form="fleet"]', 'lead_fleet']
  ];
  new MutationObserver(ms => {
    for (const m of ms) {
      const t = m.target;
      if (!(t instanceof Element)) continue;
      if (t.matches('.form__status.is-ok, .check__result.is-ok')) {
        const hit = LEADS.find(([sel]) => t.closest(sel));
        if (hit && hit[0] !== '.sos-offer') track(hit[1]);
      }
      if (t.matches('[data-sos-step="2"]') && !t.hidden) track('sos_sent');
      if (t.matches('.order__done') && t.dataset.state === 'paid') track('pay_success');
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'data-state'] });
})();
