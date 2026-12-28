import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('HTML assets, service-worker cache and internal module imports use one cache version', async () => {
  const [html, worker, core, store] = await Promise.all([
    readFile(path.join(root, 'index.html'), 'utf8'),
    readFile(path.join(root, 'sw.js'), 'utf8'),
    readFile(path.join(root, 'js/core.js'), 'utf8'),
    readFile(path.join(root, 'js/modules/store.js'), 'utf8'),
  ]);

  const htmlVersions = [...html.matchAll(/(?:src|href)="[^"]+\\?v=(\\d+)"/g)].map(match => match[1]);
  const workerVersions = [...worker.matchAll(/\\?v=(\\d+)/g)].map(match => match[1]);
  const internalVersions = [...(core + '\\n' + store).matchAll(/from\\s+['"][^'"]+\\?v=(\\d+)['"]/g)].map(match => match[1]);
  const versions = [...htmlVersions, ...workerVersions, ...internalVersions];

  assert.ok(htmlVersions.length > 0, 'HTML must declare versioned assets');
  assert.ok(workerVersions.length > 0, 'service worker must cache versioned assets');
  assert.ok(internalVersions.length > 0, 'internal imports must be included in cache-version checks');
  assert.equal(new Set(versions).size, 1, `asset cache versions diverged: ${[...new Set(versions)].join(', ')}`);
});
