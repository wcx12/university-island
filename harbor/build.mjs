import { cp, mkdir, writeFile } from 'node:fs/promises';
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
  entryPoints: { play: path.join(source, 'main.js'), university: path.join(source, 'university/main.js') },
  outdir: assets,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'eof',
});

// Keep links that opened the older local preview with ?v=archipelago working.
const legacyMap = "<script>if(new URLSearchParams(location.search).get('v')==='archipelago')location.replace('./archipelago.html'+location.hash)</script>";
for (const lang of ['en', 'zh']) {
  const folder = lang === 'zh' ? path.join(output, 'zh') : output;
  await writeFile(path.join(folder, 'index.html'), university(lang).replace('</head>', legacyMap + '</head>'));
  await writeFile(path.join(folder, 'archipelago.html'), archipelago(lang, { archive: true }));
}
console.log('Built both maps and languages in dist/.');
