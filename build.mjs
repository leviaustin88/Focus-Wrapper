// Builds one self-contained index.html: fonts, styles, brand files and scripts are inlined so the app
// opens from a file, a home-screen icon or a restaurant with no signal. Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const src = new URL('./src/', import.meta.url);
const read = p => readFileSync(new URL(p, src), 'utf8');
const b64 = p => readFileSync(new URL(p, src)).toString('base64');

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
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(`fonts/${file}.woff2`)}) format('woff2')}`).join('\n');

// Approved mark files, embedded byte for byte. Nothing here is redrawn, recolored or cropped.
const brand = {
  leaf: ['image/png', 'brand/lilli-leaf.png'],
  poweredLight: ['image/svg+xml', 'brand/powered-by-liquid_capsule_light.svg'],
  poweredPearl: ['image/svg+xml', 'brand/powered-by-liquid_capsule_black-pearl.svg'],
  labInk: ['image/svg+xml', 'brand/lilli-lab-wordmark_ink.svg'],
  labNacre: ['image/svg+xml', 'brand/lilli-lab-wordmark_nacre_on-dark.svg'],
};
const brandJs = 'const BRAND = ' + JSON.stringify(Object.fromEntries(
  Object.entries(brand).map(([k, [mime, file]]) => [k, `data:${mime};base64,${b64(file)}`]))) + ';';

// styles.css holds the system. A module may add its own sheet under src/css/, read in file-name order.
// The low-light tokens are written once, for [data-look=pearl], and repeated here for the system setting.
let css = read('styles.css') + '\n' + readdirSync(new URL('css/', src)).filter(f => f.endsWith('.css')).sort().map(f => read('css/' + f)).join('\n');
const pearl = css.match(/:root\[data-look=pearl\]\{([^}]*)\}/);
if (!pearl) throw new Error('low-light token block not found in styles.css');
css += `\n@media (prefers-color-scheme:dark){:root:not([data-look]){${pearl[1]}}}`;

const js = readdirSync(new URL('js/', src)).filter(f => f.endsWith('.js')).sort().map(f => read('js/' + f)).join('\n');
const html = read('index.html')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => brandJs + '\n' + js);

writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
