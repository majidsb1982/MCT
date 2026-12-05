import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import playwrightConfig from '../../playwright.config.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const lockfile = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));

test('package.json dependencies match the npm lockfile exactly', () => {
  assert.deepEqual(
    packageJson.devDependencies,
    lockfile.packages[''].devDependencies,
    'Run npm install to regenerate package-lock.json after changing dependencies'
  );
});

test('Playwright config loads as an ES module with desktop and mobile projects', () => {
  assert.equal(typeof playwrightConfig, 'object');
  assert.deepEqual(
    playwrightConfig.projects.map(project => project.name),
    ['desktop-chromium', 'mobile-chromium']
  );
});
