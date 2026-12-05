// Builds each app as one self-contained HTML file: fonts, styles, brand files and scripts are inlined so an app
// opens from a file, a home-screen icon or a kitchen with no signal. Run: node build.mjs
//
// src/platform/   the LiQUID front-end platform every app shares: the design system (styles.css), fonts, brand
//                 files, the page shell, and js/ (utilities, ledger, UI kit, door, house, runtime)
// src/<app>/      one app: js/ and css/ of its own
//
// An app's scripts are merged with the platform's and read in file-name order across both folders, so a number
// says where a file sits: 00 to 09 the platform's foundations, 10 to 89 the app, 99 the platform's runtime.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const src = new URL('./src/', import.meta.url);
const read = p => readFileSync(new URL(p, src), 'utf8');
const b64 = p => readFileSync(new URL(p, src)).toString('base64');
const list = (dir, ext) => existsSync(new URL(dir, src)) ? readdirSync(new URL(dir, src)).filter(f => f.endsWith(ext)).map(f => [f, dir + f]) : [];

const APPS = [
  { dir: 'tableside', title: 'TABLESIDE', out: 'index.html' },
  { dir: 'ouichef', title: 'OUI CHEF', out: 'ouichef.html' },
  { dir: 'command', title: 'F&BI COMMAND', out: 'command.html' },
  { dir: 'pocketops', title: 'POCKET OPS', out: 'pocketops.html' },
];

// Lilli Lab Design System v0.1 typefaces, plus Cormorant Garamond for the Black Pearl (low light) register.
const fonts = [
  ['Noto Serif Display', 'normal', '100 900', 'noto-serif-display-latin-wght-normal'],
  ['Noto Serif Display', 'italic', '100 900', 'noto-serif-display-latin-wght-italic'],
  ['Source Sans 3', 'normal', '200 900', 'source-sans-3-latin-wght-normal'],
  ['IBM Plex Mono', 'normal', '400', 'ibm-plex-mono-latin-400-normal'],
  ['IBM Plex Mono', 'normal', '500', 'ibm-plex-mono-latin-500-normal'],
  ['Nothing You Could Do', 'normal', '400', 'nothing-you-could-do-latin-400-normal'],
  ['Cormorant Garamond', 'normal', '300 700', 'cormorant-garamond-latin-wght-normal'],
].map(([family, style, weight, file]) =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(`platform/fonts/${file}.woff2`)}) format('woff2')}`).join('\n');

// Approved mark files, embedded byte for byte. Nothing here is redrawn, recolored or cropped.
const brand = {
  leaf: ['image/png', 'brand/lilli-leaf.png'],
  poweredLight: ['image/svg+xml', 'brand/powered-by-liquid_capsule_light.svg'],
  poweredPearl: ['image/svg+xml', 'brand/powered-by-liquid_capsule_black-pearl.svg'],
  labInk: ['image/svg+xml', 'brand/lilli-lab-wordmark_ink.svg'],
  labNacre: ['image/svg+xml', 'brand/lilli-lab-wordmark_nacre_on-dark.svg'],
};
const brandJs = 'const BRAND = ' + JSON.stringify(Object.fromEntries(
  Object.entries(brand).map(([k, [mime, file]]) => [k, `data:${mime};base64,${b64('platform/' + file)}`]))) + ';';

for (const a of APPS) {
  if (!existsSync(new URL(a.dir + '/', src))) continue;
  // styles.css holds the system. An app adds its own sheets under src/<app>/css/, read in file-name order.
  // The low-light tokens are written once, for [data-look=pearl], and repeated here for the system setting.
  let css = read('platform/styles.css') + '\n' + list(`${a.dir}/css/`, '.css').sort((x, y) => x[0] < y[0] ? -1 : 1).map(([, p]) => read(p)).join('\n');
  const pearl = css.match(/:root\[data-look=pearl\]\{([^}]*)\}/);
  if (!pearl) throw new Error('low-light token block not found in styles.css');
  css += `\n@media (prefers-color-scheme:dark){:root:not([data-look]){${pearl[1]}}}`;

  // platform and app scripts in one file-name order; on a tie the platform's file is read first
  const files = [...list('platform/js/', '.js').map(x => [...x, 0]), ...list(`${a.dir}/js/`, '.js').map(x => [...x, 1])]
    .sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[2] - y[2]);
  const js = files.map(([, p]) => read(p)).join('\n');
  const html = read('platform/shell.html')
    .replaceAll('__TITLE__', a.title.replaceAll('&', '&amp;'))
    .replace('/*__FONTS__*/', () => fonts)
    .replace('/*__CSS__*/', () => css)
    .replace('/*__JS__*/', () => brandJs + '\n' + js);

  writeFileSync(new URL('./' + a.out, import.meta.url), html);
  console.log(`${a.out.padEnd(13)} ${(html.length / 1024).toFixed(0)} KB  ${files.length} scripts`);
}

// The touch samples (src/touch/): one frame shared by each. frame.html holds the page and the frame's styles; feel.js
// (preferences, haptics, sound), the app's own script, then frame.js (home, keys, fans, sheets, gestures) are read
// in that order into one block. Each borrows the platform's base tokens and the five Lilli styles from styles.css,
// its fonts, and the approved marks.
{
  const base = read('platform/styles.css');
  const block = sel => {
    const at = base.indexOf(sel + '{');
    if (at < 0) throw new Error(`token block ${sel} not found in styles.css`);
    return base.slice(at, base.indexOf('}', at) + 1);
  };
  const looks = [':root', ':root[data-look=pearl]', ':root[data-look=beyond]', ':root[data-look=mariana]', ':root[data-look=oldmoney]', ':root[data-look=ivory]'].map(block).join('\n');
  const tfonts = fonts.split('\n').filter(f => !/Nothing You Could Do|font-style:italic/.test(f)).join('\n');
  const touch = [
    { out: 'fingertip.html', title: 'Fingertip Home', short: 'Fingertip', app: 'fingertip', note: 'touch sample' },
    { out: 'objects.html', title: 'Object Library', short: 'Objects', app: 'objects', note: 'object library' },
  ];
  for (const t of touch) {
    if (!existsSync(new URL(`./src/touch/${t.app}.js`, import.meta.url))) continue;
    const img = n => 'data:image/jpeg;base64,' + readFileSync(new URL(`./src/touch/img/${n}.jpg`, import.meta.url)).toString('base64');
    const js = `{\n${read('touch/feel.js')}\n${read(`touch/${t.app}.js`).replace(/__IMG_(\w+)__/g, (m, n) => img(n))}\n${read('touch/frame.js')}\n}`;
    const html = read('touch/frame.html')
      .replaceAll('__TITLE__', t.title.replaceAll('&', '&amp;'))
      .replaceAll('__SHORT__', t.short)
      .replace('/*__FONTS__*/', () => tfonts)
      .replace('/*__LOOKS__*/', () => looks)
      .replace('/*__APPCSS__*/', () => read(`touch/${t.app}.css`))
      .replace('/*__BRAND__*/', () => brandJs)
      .replace('/*__JS__*/', () => js);
    writeFileSync(new URL('./' + t.out, import.meta.url), html);
    console.log(`${t.out.padEnd(13)} ${(html.length / 1024).toFixed(0)} KB  ${t.note}`);
  }
}
