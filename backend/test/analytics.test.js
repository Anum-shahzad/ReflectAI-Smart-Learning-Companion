const test = require('node:test');
const assert = require('node:assert');
const { weeklyActivity } = require('../services/analytics');

test('counts activity on the user\'s own calendar day, with empty days kept', () => {
  const now = Date.parse('2026-12-27T14:00:00Z');
  const lateNight = Date.parse('2026-12-26T20:00:00Z') / 1000; // already the 27th in Pakistan (UTC+5)
  const week = weeklyActivity([lateNight], -300, now);
  assert.strictEqual(week.length, 7);
  assert.deepStrictEqual(week[6], { day: '2026-12-27', count: 1 });
  assert.strictEqual(week[5].count, 0);
});
