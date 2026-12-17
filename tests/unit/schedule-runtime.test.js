import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextClass } from '../../js/modules/schedule.js';
import { gregorianToJalali, toKey } from '../../js/modules/calendar.js';

test('nextClass returns the next weekly occurrence today when its start is still ahead', () => {
  const now = new Date(2026, 11, 5, 10, 0, 0);
  const saturday = { dow: 0, start: '19:00', end: '21:00' };
  const result = nextClass({ classes: [saturday] }, now);

  assert.ok(result);
  assert.equal(result.c, saturday);
  assert.equal(result.t.getFullYear(), 2026);
  assert.equal(result.t.getMonth(), 11);
  assert.equal(result.t.getDate(), 5);
  assert.equal(result.t.getHours(), 19);
  assert.equal(result.t.getMinutes(), 0);
});

test('nextClass skips a weekly occurrence that has already started', () => {
  const now = new Date(2026, 11, 5, 20, 0, 0);
  const result = nextClass({ classes: [{ dow: 0, start: '19:00' }] }, now);

  assert.ok(result);
  assert.equal(result.t.getDate(), 12);
  assert.equal(result.t.getHours(), 19);
});

test('one-off extra session overrides a weekly class on the same date', () => {
  const now = new Date(2026, 11, 5, 18, 0, 0);
  const date = gregorianToJalali(2026, 12, 5);
  const extra = { key: toKey(date), start: '21:30', end: '22:30' };
  const result = nextClass(
    { classes: [{ dow: 0, start: '19:00', end: '21:00' }], extra: [extra] },
    now
  );

  assert.ok(result);
  assert.equal(result.c, extra);
  assert.equal(result.t.getHours(), 21);
  assert.equal(result.t.getMinutes(), 30);
});

test('nextClass respects weekly class date limits and ignores invalid times', () => {
  const now = new Date(2026, 11, 5, 10, 0, 0);
  const result = nextClass(
    {
      classes: [
        { dow: 0, start: '25:90' },
        { dow: 1, start: '19:00', startDate: '2026-12-06', endDate: '2026-12-06' },
      ],
    },
    now,
    8
  );

  assert.ok(result);
  assert.equal(result.t.getDate(), 6);
  assert.equal(result.t.getHours(), 19);
});

test('nextClass returns null when there is no valid schedule', () => {
  assert.equal(nextClass({ classes: [], extra: [] }, new Date(2026, 11, 5, 10), 30), null);
  assert.equal(nextClass({ classes: [{ dow: 0, start: 'bad' }] }, new Date(2026, 11, 5, 10), 30), null);
});
