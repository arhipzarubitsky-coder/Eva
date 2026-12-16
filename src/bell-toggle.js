// BellToggle (React Bits) — порт на чистый JS без React и motion.
// Использование: const bell = BellToggle(контейнер, { offLabel, onLabel, ... }); bell.setCount(n)
(function () {
const SEG_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
const WARP = 0.6;
const SIZES = { sm: [36, 12.5, 14, 15, 8], md: [44, 13.5, 16, 19, 9], lg: [52, 15, 18, 23, 10] };
const WOBBLE = { amplitude: 0.4, passes: 3, duration: 420 };
const BELL_BODY = 'M6 16.5V10a6 6 0 0 1 12 0v6.5l1.6 2.3H4.4L6 16.5z';
// Колокольчик в контурном стиле (вместо Hugeicons Notification03)
const BELL_ICON = s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/></svg>`;

const passOffset = (k, passes) => 1 - Math.pow(1 - (k + 2 / 3) / (passes + 1), WARP);
const ringKeyframes = (from, amplitude, passes, decay) => {
  const frames = [{ transform: `rotate(${from}deg)`, offset: 0, easing: SEG_EASE }];
  for (let k = 0; k < passes; k++) {
    const angle = amplitude * Math.pow(1 - k / passes, decay) * (k % 2 ? 1 : -1);
    frames.push({ transform: `rotate(${angle.toFixed(2)}deg)`, offset: passOffset(k, passes), easing: SEG_EASE });
  }
  frames.push({ transform: 'rotate(0deg)', offset: 1 });
  return frames;
};
const liveAngle = el => {
  const tf = getComputedStyle(el).transform;
  if (!tf || tf === 'none') return 0;
  const m = new DOMMatrix(tf);
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
};

function BellToggle(mount, props = {}) {
  const o = Object.assign({
    offLabel: 'Notify me',
    onLabel: "You'll be notified",
    icon: null,
    label: null,
    color: '#f5f5f5',
    background: '#27272a',
    onColor: '#18181b',
    onBackground: '#f5f5f5',
    size: 'md',
    radius: 22,
    ringAmplitude: 17,
    ringPasses: 5,
    ringDecay: 1,
    ringDuration: 820,
    ringPivot: 16,
    crossfadeMs: 200,
    revealBounce: 0,
    count: 0,
    badge: true,
    badgeColor: '#ef4444',
    badgeTextColor: '#ffffff',
    waves: true,
    clapper: false,
    defaultPressed: false,
    onChange: null,
    disabled: false,
    className: ''
  }, props);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [h, fs, iconSize, px, gap] = SIZES[o.size] ?? SIZES.md;
  let on = !!o.defaultPressed;
  let count = o.count;
  let lastInput = 'pointer';

  const root = document.createElement('span');
  root.className = `bell-toggle${o.className ? ` ${o.className}` : ''}`;
  const vars = {
    '--bt-color': o.color, '--bt-bg': o.background,
    '--bt-on-color': o.onColor, '--bt-on-bg': o.onBackground,
    '--bt-badge': o.badgeColor, '--bt-badge-ink': o.badgeTextColor,
    '--bt-radius': `${o.radius}px`, '--bt-fade': `${o.crossfadeMs}ms`,
    '--bt-pivot': `${o.ringPivot}%`, '--bt-h': `${h}px`, '--bt-fs': `${fs}px`,
    '--bt-icon': `${iconSize}px`, '--bt-px': `${px}px`, '--bt-gap': `${gap}px`
  };
  for (const k in vars) root.style.setProperty(k, vars[k]);
  if (o.disabled) root.dataset.disabled = '';

  const glyph = o.clapper
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${BELL_BODY}"/><path d="M12 2.5V4"/></svg>`
    : (o.icon ?? BELL_ICON(iconSize));

  root.innerHTML = `
    <button type="button" class="bell-toggle__button" aria-label="${o.label ?? o.offLabel}"${o.disabled ? ' disabled' : ''}>
      <span class="bell-toggle__bell" aria-hidden="true">
        <span class="bell-toggle__glyph">${glyph}</span>
        ${o.clapper ? '<span class="bell-toggle__clapper"><svg viewBox="0 0 24 24"><circle cx="12" cy="20.4" r="1.7" fill="currentColor"/></svg></span>' : ''}
        ${o.waves ? `
          <svg class="bell-toggle__wave bell-toggle__wave--left" viewBox="0 0 14 14"><path d="M14 8a6 6 0 0 0-6 6"/><path d="M14 4A10 10 0 0 0 4 14"/></svg>
          <svg class="bell-toggle__wave bell-toggle__wave--right" viewBox="0 0 14 14"><path d="M0 8a6 6 0 0 1 6 6"/><path d="M0 4a10 10 0 0 1 10 10"/></svg>` : ''}
        ${o.badge ? '<span class="bell-toggle__badge"><span class="bell-toggle__digit"></span></span>' : ''}
      </span>
      <span class="bell-toggle__say" aria-hidden="true">
        <span class="bell-toggle__face bell-toggle__face--off"></span>
        <span class="bell-toggle__face bell-toggle__face--on"></span>
      </span>
    </button>`;
  mount.appendChild(root);

  const button = root.querySelector('.bell-toggle__button');
  const glyphEl = root.querySelector('.bell-toggle__glyph');
  const clapperEl = root.querySelector('.bell-toggle__clapper');
  const waveLeft = root.querySelector('.bell-toggle__wave--left');
  const waveRight = root.querySelector('.bell-toggle__wave--right');
  const badgeEl = root.querySelector('.bell-toggle__badge');
  const offEl = root.querySelector('.bell-toggle__face--off');
  const onEl = root.querySelector('.bell-toggle__face--on');
  offEl.textContent = o.offLabel;
  onEl.textContent = o.onLabel;

  // ---- Ширина кнопки «перетекает» между двумя подписями (clip-path) ----
  let t = on ? 1 : 0, wOff = 0, wOn = 0, anim = 0;
  const writeClip = () => {
    const clip = Math.max(wOff, wOn) - (wOff + (wOn - wOff) * t);
    root.style.setProperty('--bt-clip', `${clip}px`);
  };
  const measure = () => { wOff = offEl.offsetWidth; wOn = onEl.offsetWidth; writeClip(); };
  const ro = new ResizeObserver(measure);
  ro.observe(offEl); ro.observe(onEl);
  document.fonts?.ready.then(measure);
  measure();

  // пружина без отскока ~0.3 с (как SPRING_UI в оригинале)
  const tweenTo = to => {
    cancelAnimationFrame(anim);
    const from = t, start = performance.now(), dur = 300;
    const bounce = Math.max(0, o.revealBounce);
    const step = now => {
      const k = Math.min(1, (now - start) / dur);
      let e = 1 - Math.pow(1 - k, 3);
      if (bounce) e += Math.sin(k * Math.PI) * bounce * 0.15;
      t = from + (to - from) * e;
      writeClip();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };

  const swing = (amplitude, passes, duration) => {
    glyphEl.getAnimations().forEach(a => a.cancel());
    glyphEl.animate(ringKeyframes(liveAngle(glyphEl), amplitude, passes, o.ringDecay), { duration, easing: 'linear' });
    if (clapperEl) {
      clapperEl.getAnimations().forEach(a => a.cancel());
      clapperEl.animate(ringKeyframes(liveAngle(clapperEl), amplitude * 1.6, passes, o.ringDecay), { duration, delay: 70, easing: 'linear' });
    }
    if (!o.waves) return;
    for (let k = 0; k < passes; k++) {
      const side = k % 2 ? waveRight : waveLeft;
      if (!side) continue;
      const strength = Math.pow(1 - k / passes, o.ringDecay);
      side.animate(
        [{ opacity: 0, transform: 'scale(0.55)' }, { opacity: 0.9 * strength, offset: 0.3 }, { opacity: 0, transform: 'scale(1.25)' }],
        { duration: 380, delay: passOffset(k, passes) * duration, easing: 'ease-out' }
      );
    }
  };

  const renderBadge = () => {
    if (!badgeEl) return;
    const show = o.badge && on && count > 0;
    badgeEl.toggleAttribute('data-show', show);
    const digit = badgeEl.firstElementChild;
    const text = count > 9 ? '9+' : String(count);
    if (digit.textContent !== text) {
      // новый элемент — чтобы цифра «въехала» заново (@starting-style)
      const d = document.createElement('span');
      d.className = 'bell-toggle__digit';
      d.textContent = text;
      digit.replaceWith(d);
    }
  };

  const apply = animated => {
    root.dataset.on = on ? 'true' : 'false';
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (animated && !reduce) tweenTo(on ? 1 : 0);
    else { t = on ? 1 : 0; writeClip(); }
    if (on && animated && !reduce) swing(o.ringAmplitude, o.ringPasses, o.ringDuration);
    renderBadge();
  };

  button.addEventListener('pointerdown', e => {
    lastInput = 'pointer';
    if (e.button === 0 && !o.disabled) root.dataset.pressed = '';
  });
  const release = () => { delete root.dataset.pressed; };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('pointerleave', release);
  button.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') lastInput = 'keyboard'; });
  button.addEventListener('click', () => {
    on = !on;
    apply(lastInput === 'pointer');
    o.onChange?.(on);
  });

  apply(false);

  return {
    root,
    get pressed() { return on; },
    // Новое количество непрочитанных: при росте колокольчик слегка качнётся
    setCount(n) {
      const was = count;
      count = Math.max(0, n | 0);
      if (count > was && on && !reduce) swing(o.ringAmplitude * WOBBLE.amplitude, WOBBLE.passes, WOBBLE.duration);
      renderBadge();
    }
  };
}

window.BellToggle = BellToggle;
})();
