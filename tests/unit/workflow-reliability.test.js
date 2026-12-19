import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile(new URL('../../.github/workflows/playwright.yml', import.meta.url), 'utf8');
const unitWorkflow = await readFile(new URL('../../.github/workflows/unit-test.yml', import.meta.url), 'utf8');

test('Playwright workflow does not cancel an active browser run when a newer commit arrives', () => {
  assert.match(workflow, /cancel-in-progress:\s*false\b/);
});

test('Unit workflow does not cancel an active run when a newer commit arrives', () => {\n  assert.match(unitWorkflow, /cancel-in-progress:\\s*false\\b/);\n});\n\ntest('Playwright diagnostics are uploaded even when browser tests fail or are cancelled', () => {
  assert.match(workflow, /if:\s*(?:\$\{\{\s*)?always\(\)(?:\s*\}\})?/);
  assert.match(workflow, /path:\s*[\s\S]*?playwright-report\/[\s\S]*?test-results\//);
});
