// Карточки MagicBento для «Єва» — тексты из ТЗ (разделы 1, 3, 4, 5, 8)
(function () {
  // Аккуратные контурные иконки (стиль Lucide, ISC)
  const icon = (d, size = 16) =>
    `<svg class="eva-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  const I = {
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pin: '<path d="M20 10c0 5-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    headset: '<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    battery: '<path d="M15 7h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><path d="M6 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h1"/><path d="m11 7-3 5h4l-3 5"/><path d="M22 11v2"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    fuel: '<path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    list: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    network: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1"/><path d="m18.5 4.5-.5.5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.9 4.9.7.7"/><path d="M12 12v6"/>'
  };

  // SOS (ТЗ, раздел 8: кнопка SOS на сайте, в кабинете и в приложении)
  const sosVisual = `
    <div class="eva-sos">
      <span class="eva-sos__btn"><span class="eva-sos__ring"></span><span class="eva-sos__ring"></span>SOS</span>
      <span class="eva-sos__meta"><b>24/7</b><span>один дотик</span></span>
    </div>`;

  // Покрытие: вся Украина, кроме зон, где эвакуация недоступна (ТЗ, раздел 4)
  const coverageVisual = `
    <div class="magic-bento__shield">
      <div class="magic-bento__setting magic-bento__tile">${icon(I.pin, 14)}<span class="magic-bento__setting-label">Україна</span><span class="magic-bento__switch" style="--i:0"></span></div>
      <div class="magic-bento__setting magic-bento__tile">${icon(I.ban, 14)}<span class="magic-bento__setting-label">Зони бойових дій</span><span class="magic-bento__switch" data-off style="--i:1"></span></div>
    </div>`;

  // Суть бизнеса (ТЗ, раздел 1) — на месте карточки «Покриття»
  const aboutVisual = `
    <div class="eva-about">
      <p class="eva-about__text"><b>Підписка на евакуацію.</b> Платите щомісяця, а при поломці чи ДТП евакуатор безкоштовно везе авто на СТО, яке ви обрали.</p>
    </div>`;

  // Как это работает: от поломки до СТО
  const steps = [
    { label: 'Заявка диспетчеру', time: '1 хв' },
    { label: 'Евакуатор призначено', time: '' },
    { label: 'Подача на місце', time: '30–45 хв' },
    { label: 'Доставка на обране СТО', time: '' }
  ];
  const flowVisual = `
    <div class="magic-bento__flow" style="--n:${steps.length}">
      <div class="magic-bento__flow-trigger magic-bento__tile">
        <span class="magic-bento__flow-glyph">${icon(I.alert, 15)}</span>
        <span class="magic-bento__flow-copy">
          <span class="magic-bento__flow-name">Поломка або ДТП</span>
          <span class="magic-bento__flow-meta">Кнопка SOS на сайті чи в застосунку</span>
        </span>
      </div>
      <ol class="magic-bento__steps magic-bento__well">
        <span class="magic-bento__rail" aria-hidden="true"><span class="magic-bento__rail-fill"></span></span>
        ${steps.map((s, i) => `
          <li class="magic-bento__step" style="--i:${i}">
            <span class="magic-bento__status">
              <span class="magic-bento__pending"></span>
              <span class="magic-bento__spinner"></span>
              <span class="magic-bento__done">${icon(I.check, 10)}</span>
            </span>
            ${s.label}
            <span class="magic-bento__step-time">${s.time}</span>
          </li>`).join('')}
      </ol>
    </div>`;

  // Что входит в подписку (ТЗ, раздел 5)
  const services = [
    [I.truck, 'Евакуація до 4 т'],
    [I.battery, 'Запуск двигуна'],
    [I.wheel, 'Заміна колеса'],
    [I.fuel, 'Підвіз палива'],
    [I.car, 'Підмінне авто до 3 днів'],
    [I.zap, 'Пріоритетна подача']
  ];
  const servicesVisual = `
    <div class="magic-bento__shield eva-services">
      ${services.map(([d, name], i) => `
        <div class="magic-bento__setting magic-bento__tile">${icon(d, 14)}<span class="magic-bento__setting-label">${name}</span><span class="magic-bento__switch" style="--i:${i}"></span></div>`).join('')}
    </div>`;

  // Одна система: клиент, диспетчер, водитель, СТО вокруг «Єва»
  const roles = [
    { d: I.user, name: 'Клієнт', x: 17, y: 22 },
    { d: I.headset, name: 'Диспетчер', x: 83, y: 22 },
    { d: I.truck, name: 'Водій', x: 17, y: 80 },
    { d: I.wrench, name: 'СТО', x: 83, y: 80 }
  ];
  const netVisual = `
    <div class="eva-net">
      <svg class="eva-net__links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${roles.map(r => `<path d="M${r.x} ${r.y} C ${(r.x + 50) / 2} ${r.y}, ${(r.x + 50) / 2} 52, 50 52" pathLength="1"/>`).join('')}
      </svg>
      ${roles.map((r, i) => `<span class="eva-net__packet" style="--x:${r.x}%;--y:${r.y}%;--i:${i}"></span>`).join('')}
      ${roles.map(r => `<span class="eva-net__node magic-bento__tile" style="--x:${r.x}%;--y:${r.y}%">${icon(r.d, 13)}${r.name}</span>`).join('')}
      <span class="eva-net__core">Єва</span>
    </div>`;

  window.EVA_BENTO_ITEMS = [
    { label: 'Допомога', icon: icon(I.siren, 15), title: 'Кнопка SOS', description: 'Сайт і застосунок.', visual: sosVisual },
    { label: 'Що таке Єва', icon: icon(I.info, 15), visual: aboutVisual },
    { label: 'Як це працює', icon: icon(I.truck, 15), title: 'Від поломки до СТО', description: 'Евакуатор безкоштовно відвезе авто на СТО, яке ви обрали.', visual: flowVisual, colSpan: 2, rowSpan: 2 },
    { label: 'Що входить', icon: icon(I.list, 15), title: 'Допомога на дорозі', description: 'Підписка привʼязана до авто, кількість водіїв не обмежена.', visual: servicesVisual, colSpan: 2, rowSpan: 2 },
    { label: 'Одна система', icon: icon(I.network, 15), title: 'Усі бачать заявку наживо', visual: netVisual, colSpan: 2 }
  ];
})();
