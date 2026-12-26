import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { home as archipelago } from './home.mjs';
import { home as university } from './university/home.mjs';

const source = fileURLToPath(new URL('./', import.meta.url));
const root = path.resolve(source, '..');
const output = path.join(root, 'dist');
const assets = path.join(output, 'assets', 'harbor');
await mkdir(path.join(output, 'zh'), { recursive: true });
await cp(path.join(root, 'assets'), path.join(output, 'assets'), { recursive: true });
await cp(path.join(root, 'favicon.svg'), path.join(output, 'favicon.svg'));
await cp(path.join(source, 'node_modules', 'three', 'LICENSE'), path.join(assets, 'three-license.txt'));
await build({
  entryPoints: { play: path.join(source, 'main.js') },
  outdir: assets,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'eof',
});

await build({
  entryPoints: {
    'campus-boot': path.join(source,'university/boot.js'),
    illustrated: path.join(source,'university/illustrated.js'),
    university: path.join(source,'university/main.js'),
  },
  outdir:assets, bundle:true, format:'esm', platform:'browser', target:'es2020',
  minify:true, legalComments:'eof',
});

// Keep the cascade in gameplay order. Shipping it as one file also lets the
// map, interaction dock and touch controls become visible in the same paint.
const campusStyles = ['coast', 'exhibits', 'university', 'university-exhibits', 'university-rooms',
  'university-guidance', 'photo-hunt', 'wolf-dialogue', 'mobility', 'lake-observation',
  'discussion-table', 'field-activities', 'grill-ticket', 'sun-resident', 'hero-view', 'eleven-resident', 'eleven-pendulum',
  'after-class','island-polish','campus-memory','campus-post','hy-postcard','last-roll'];
const styles = await Promise.all(campusStyles.map(name => readFile(path.join(assets,name+'.css'),'utf8')));
await writeFile(path.join(assets,'campus.css'),styles.join('\n'));
const versionedAssets = ['campus-boot.js', 'illustrated.js', 'university.js', 'campus.css', 'hero-preview.webp', 'hero-portrait.webp', 'hero-sheet.png', 'wolf-turntable.webp', 'eleven-portrait.webp',
  'rock-live.webp','rock-rhythm.webp','rock-encore.webp',
  'thumb-hero.webp','thumb-wolf.webp','thumb-sun.webp','thumb-eleven.webp',
  'friends/together.webp','friends/wave.webp','friends/late.webp',
  'roll/gate-dawn.webp','roll/books-blue.webp','roll/science-day.webp','roll/residence-sunset.webp','roll/gate-blue.webp',
  'university-view.webp', 'north-lake.webp', 'hillside-terrace.webp', 'hillside-living.webp',
  'hillside-dining.webp', 'hillside-suite.webp', 'hillside-suite-open.webp', 'hillside-cinema.webp', 'hillside-clustering.mp4',
  'hillside-arrival.webp', 'hillside-probe-day.webp', 'hillside-probe-dusk.webp', 'hillside-probe-deck.webp', 'hillside-probe-facade.webp',
  'photo-hunt/library.webp', 'photo-hunt/grill.webp', 'photo-hunt/center.webp'];
const version = createHash('sha256');
for (const content of await Promise.all(versionedAssets.map(name => readFile(path.join(assets, name))))) version.update(content);
const chatVersion = version.digest('hex').slice(0, 12);

// Keep links that opened the older local preview with ?v=archipelago working.
const legacyMap = "<script>if(new URLSearchParams(location.search).get('v')==='archipelago')location.replace('./archipelago.html'+location.hash)</script>";
// This is the public address of our chat server. Its MiniMax key stays on the server.
const wolfApi = process.env.WOLF_CHAT_ENDPOINT?.trim() || '';
if (wolfApi) {
  const url = new URL(wolfApi);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))) {
    throw new Error('WOLF_CHAT_ENDPOINT must be an HTTPS URL or a local HTTP development URL without credentials or query parameters.');
  }
}
for (const lang of ['en', 'zh']) {
  const folder = lang === 'zh' ? path.join(output, 'zh') : output;
  await writeFile(path.join(folder, 'index.html'), university(lang, { wolfApi, chatVersion }).replace('</head>', legacyMap + '</head>'));
  await writeFile(path.join(folder, 'archipelago.html'), archipelago(lang, { archive: true }));
}
console.log('Built both maps and languages in dist/.');
