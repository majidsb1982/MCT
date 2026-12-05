import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const staticPaths = [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.svg',
  'icon-512.svg',
  'css',
  'fonts',
  'icons',
  'js',
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const item of staticPaths) {
  const source = path.join(root, item);
  const target = path.join(out, item);
  await stat(source);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target, { recursive: true });
}

const sw = await readFile(path.join(out, 'sw.js'), 'utf8');
const cacheMatch = sw.match(/const\s+A\s*=\s*(\[[\s\S]*?\])\s*;/);
if (!cacheMatch) throw new Error('Could not read the service-worker offline asset list');
const cacheAssets = JSON.parse(cacheMatch[1]);
for (const asset of cacheAssets) {
  const clean = String(asset).replace(/^\.\//, '').split('?')[0];
  const target = path.join(out, clean);
  try {
    await stat(target);
  } catch {
    throw new Error('Missing offline asset in production build: ' + asset);
  }
}

const html = await readFile(path.join(out, 'index.html'), 'utf8');
for (const asset of ['js/modules/ui.js', 'js/core.js', 'js/pages.js', 'js/features.js', 'js/app.js']) {
  if (!html.includes(asset)) throw new Error('Missing runtime script reference in index.html: ' + asset);
}
const coreSource = await readFile(path.join(out, 'js/core.js'), 'utf8');
if (!coreSource.includes("./modules/schedule.js")) throw new Error('Core does not import the schedule helper');
const manifest = JSON.parse(await readFile(path.join(out, 'manifest.webmanifest'), 'utf8'));
for (const icon of manifest.icons || []) {
  const clean = String(icon.src || '').replace(/^\.\//, '').split('?')[0];
  if (!clean) continue;
  try {
    await stat(path.join(out, clean));
  } catch {
    throw new Error('Missing manifest icon in production build: ' + icon.src);
  }
}
console.log('Static PWA build verified:', cacheAssets.length, 'offline assets; output:', out);
