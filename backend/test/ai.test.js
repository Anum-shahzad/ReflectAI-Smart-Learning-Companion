const test = require('node:test');
const assert = require('node:assert');
const { parseEvaluation } = require('../lib/ai');

const good = { accuracy: 70, clarity: 80, depth: 60.4, missing_concepts: ['x'], misconceptions: [],
  coverage: [{ concept: 'a', percentage: 50, status: 'partial' }], academic_feedback: 'ok', revision_notes: [] };
const parse = (change) => parseEvaluation(JSON.stringify({ ...good, ...change }));

test('accepts a valid answer and rounds scores', () => assert.strictEqual(parse({}).depth, 60));
test('rejects bad answers', () => {
  for (const bad of [{ accuracy: 101 }, { clarity: '80' }, { depth: null }, { coverage: 'none' },
    { coverage: [{ concept: 'a', percentage: 50, status: 'great' }] }, { academic_feedback: '' }]) {
    assert.throws(() => parse(bad));
  }
  assert.throws(() => parseEvaluation('not json'));
});
