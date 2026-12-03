// Builds one self-contained index.html: fonts, styles and scripts are inlined so the app
// opens from a file, a home-screen icon or a restaurant with no signal. Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const src = new URL('./src/', import.meta.url);
const read = p => readFileSync(new URL(p, src), 'utf8');
const b64 = p => readFileSync(new URL(p, src)).toString('base64');

const fonts = [
  ['Inter', 'normal', '100 900', 'fonts/inter-latin-wght-normal.woff2'],
  ['Cinzel', 'normal', '400 900', 'fonts/cinzel-latin-wght-normal.woff2'],
  ['JetBrains Mono', 'normal', '100 800', 'fonts/jetbrains-mono-latin-wght-normal.woff2'],
  ['Cormorant Garamond', 'italic', '300 700', 'fonts/cormorant-garamond-latin-wght-italic.woff2'],
].map(([family, style, weight, file]) =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format('woff2')}`).join('\n');

const js = readdirSync(new URL('js/', src)).filter(f => f.endsWith('.js')).sort().map(f => read('js/' + f)).join('\n');
const html = read('index.html')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__CSS__*/', () => read('styles.css'))
  .replace('/*__JS__*/', () => js);

writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
