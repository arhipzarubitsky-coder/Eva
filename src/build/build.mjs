// Збірка сайту «Єва» (правки 1.1–1.2): 1 CSS + 2 JS на головній, мініфікація, хеші в іменах.
// Запуск: node build/build.mjs [папка-з-кодом] [папка-результату]   (потрібен esbuild: npm i)
// Код сайту лишається звичайними файлами — їх можна відкривати й правити без збірки.
import { transform } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(process.argv[2] || '.');
const OUT = path.resolve(process.argv[3] || 'dist');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 8);

// Перший екран: шапка, меню, фон, карточки, SOS, вхід, мова
const CORE_JS = ['galaxy.js', 'gooey-nav.js', 'magic-bento.js', 'bento-content.js', 'bento-cinema.js', 'bell-toggle.js', 'extras.js', 'analytics.js', 'script.js', 'i18n.js'];
// Решта сторінки: тарифи, карта, розділи, форми — вантажиться після першого кадру
const LAZY_JS = ['reflective-card.js', 'pricing.js', 'ua-map-data.js', 'ua-map.js', 'sections.js'];
const PAGE_JS = ['extras.js', 'analytics.js', 'page.js', 'i18n.js'];
const APP_CSS = ['fonts.css', 'magic-bento.css', 'style.css', 'bento-cinema.css', 'reflective-card.css', 'pricing.css', 'bell-toggle.css', 'sections.css', 'ua-map.css', 'extras.css'];
const PAGE_CSS = ['fonts.css', 'sections.css', 'extras.css', 'page.css'];
const PAGES = ['offer.html', 'privacy.html', '404.html', 'soon.html', 'fleets.html'];
const COPY = ['fonts', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'og.jpg', 'bg-stars.webp', 'sitemap.xml', 'robots.txt'];

async function js(files) {
  // Класичні скрипти, як і раніше, ділять одну глобальну область — просто склеюємо по порядку
  const src = files.map(f => `/* ${f} */\n${read(f)}\n;`).join('\n');
  return (await transform(src, { loader: 'js', minify: true, target: 'es2020', legalComments: 'none', charset: 'utf8' })).code;
}
async function css(files) {
  const src = files.map(f => read(f)).join('\n');
  return (await transform(src, { loader: 'css', minify: true, charset: 'utf8', target: ['chrome100', 'safari15', 'firefox100'] })).code;
}
function emit(name, ext, code) {
  const file = `${name}.${hash(code)}.${ext}`;
  fs.writeFileSync(path.join(OUT, file), code);
  return file;
}
function copy(rel) {
  const from = path.join(SRC, rel), to = path.join(OUT, rel);
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true });
}
// Прибираємо з HTML старі <link>/<script> і ставимо зібрані
function rewrite(html, cssFiles, jsFiles, cssOut, scripts) {
  for (const f of cssFiles) html = html.replace(new RegExp(`\\s*<link rel="stylesheet" href="${f}">`), '');
  for (const f of jsFiles) html = html.replace(new RegExp(`\\s*<script src="${f}"></script>`), '');
  html = html.replace('</head>', `  <link rel="stylesheet" href="${cssOut}">\n</head>`);
  html = html.replace('</body>', `${scripts}\n</body>`);
  return html;
}

// 2.5: однакові вбудовані іконки → зовнішній спрайт icons.svg + <use> (менше вузлів DOM).
// Іконки з класами чи анімацією всередині лишаються як є.
function sprite(html) {
  const symbols = new Map();
  html = html.replace(/<svg([^>]*)>((?:(?!<svg)[\s\S])*?)<\/svg>/g, (all, attrs, inner) => {
    if (/class=|<animate|<defs|id=/.test(inner) || /aria-label|role=/.test(attrs) || !/viewBox="([^"]+)"/.test(attrs)) return all;
    const vb = attrs.match(/viewBox="([^"]+)"/)[1];
    const key = vb + '|' + inner.trim();
    if (!symbols.has(key)) symbols.set(key, { id: 'i' + symbols.size, vb, inner: inner.trim() });
    const hidden = /aria-hidden/.test(attrs) ? '' : ' aria-hidden="true"';
    return `<svg${attrs}${hidden}><use href="ICONS#${symbols.get(key).id}"/></svg>`;
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg">' +
    [...symbols.values()].map(x => `<symbol id="${x.id}" viewBox="${x.vb}">${x.inner}</symbol>`).join('') + '</svg>';
  return { html, svg, count: symbols.size };
}

fs.mkdirSync(OUT, { recursive: true });
// Прибираємо лише старі зібрані файли (можна збирати прямо в корінь репозиторію поруч із src/)
for (const f of fs.readdirSync(OUT)) if (/^(app|app-more|page|i18n-ru|icons)\.[0-9a-f]{8}\.(js|css|svg)$/.test(f)) fs.rmSync(path.join(OUT, f));
const ru = emit('i18n-ru', 'js', (await transform(read('i18n-ru.js'), { loader: 'js', minify: true, charset: 'utf8' })).code);
const appCss = emit('app', 'css', await css(APP_CSS));
const pageCss = emit('page', 'css', await css(PAGE_CSS));
const core = emit('app', 'js', await js(CORE_JS));
const lazy = emit('app-more', 'js', await js(LAZY_JS));
const pageJs = emit('page', 'js', await js(PAGE_JS));

// Другий бандл — у простою браузера після першого кадру (або максимум через 1,2 с)
const lazyLoader = `  <script>(function(){function go(){var s=document.createElement('script');s.src='${lazy}';document.body.appendChild(s)}` +
  `if('requestIdleCallback' in window)requestIdleCallback(go,{timeout:1200});else setTimeout(go,300)})()</script>`;
const sp = sprite(read('index.html'));
const icons = emit('icons', 'svg', sp.svg);
fs.writeFileSync(path.join(OUT, 'index.html'),
  rewrite(sp.html.replaceAll('ICONS#', icons + '#'), APP_CSS, [...CORE_JS, ...LAZY_JS], appCss,
    `  <script src="${core}" data-ru="${ru}" defer></script>\n${lazyLoader}`));
for (const p of PAGES) {
  fs.writeFileSync(path.join(OUT, p), rewrite(read(p), PAGE_CSS, PAGE_JS, pageCss, `  <script src="${pageJs}" data-ru="${ru}" defer></script>`));
}
COPY.forEach(copy);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1) + ' КБ';
console.log({ icons: sp.count, appCss: kb(appCss), core: kb(core), lazy: kb(lazy), ru: kb(ru), pageCss: kb(pageCss), pageJs: kb(pageJs) });
