// Отдельные страницы (оферта, конфиденциальность, 404, «Застосунок скоро»)
(function () {
  // «Скоро» у ссылок без адреса (PDF оферты появится позже)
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

  // Изменить выбор cookie
  document.querySelector('[data-cookie-reset]')?.addEventListener('click', () => {
    try { localStorage.removeItem('eva-cookie'); } catch (e) {}
    const c = document.querySelector('.cookie');
    if (c) { c.classList.remove('is-leaving'); c.hidden = false; }
  });

  // Лист ожидания приложения (сохранение — вместе с сервером)
  const form = document.querySelector('[data-form="waitlist"]');
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const st = form.querySelector('.form__status');
    const email = form.email.value.trim();
    form.email.removeAttribute('aria-invalid');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      form.email.setAttribute('aria-invalid', 'true');
      st.textContent = 'Вкажіть email, наприклад you@example.com.'; st.className = 'form__status is-error'; form.email.focus(); return;
    }
    if (!form.consent.checked) { st.textContent = 'Потрібна ваша згода на обробку даних.'; st.className = 'form__status is-error'; return; }
    st.textContent = 'Готово. Напишемо, щойно застосунок зʼявиться.'; st.className = 'form__status is-ok';
    form.reset();
  });

  // Заявка автопарку (надсилання — разом із сервером)
  const fleet = document.querySelector('[data-form="fleet"]');
  fleet?.addEventListener('submit', e => {
    e.preventDefault();
    const st = fleet.querySelector('.form__status');
    const bad = (el, t) => { el?.setAttribute('aria-invalid', 'true'); st.textContent = t; st.className = 'form__status is-error'; el?.focus(); };
    [...fleet.elements].forEach(el => el.removeAttribute?.('aria-invalid'));
    if (fleet.company.value.trim().length < 2) return bad(fleet.company, 'Вкажіть назву компанії.');
    if (!(+fleet.cars.value >= 2)) return bad(fleet.cars, 'Вкажіть кількість авто, від 2.');
    if (!/^\+?3?8?0\d{9}$/.test(fleet.phone.value.replace(/[\s()-]/g, ''))) return bad(fleet.phone, 'Телефон у форматі +380 XX XXX XX XX.');
    if (!fleet.consent.checked) return bad(null, 'Потрібна ваша згода на обробку даних.');
    st.textContent = 'Заявку надіслано. Менеджер звʼяжеться з вами протягом робочого дня.'; st.className = 'form__status is-ok';
    fleet.reset();
  });
})();
