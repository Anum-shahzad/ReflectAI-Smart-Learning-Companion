const test = require('node:test');
const assert = require('node:assert');
const { markCounted, lectureMastery, recommend, RETRY_GAP } = require('../lib/mastery');
const { gradeAgainstRubric, gradeExercise } = require('../lib/grading');
const { relevantExcerpt } = require('../lib/excerpt');

const ev = (key, at, score, kind = 'exercise') => ({ key, at, score, kind, lectureId: 1, weak: [] });

test('a retry straight after the answer does not count, a later one does', () => {
  const marked = markCounted([ev('a', 0, 0), ev('a', 60, 100), ev('a', 60 + RETRY_GAP, 100), ev('b', 500, 100)], [{ key: 'b', at: 400 }]);
  assert.deepStrictEqual(marked.map(m => m.counted), [true, false, false, true]);
});

test('mastery needs enough evidence and reports improvement only across days', () => {
  const one = lectureMastery(markCounted([ev('a', 0, 100)]))[0];
  assert.strictEqual(one.status, 'not_enough');
  assert.strictEqual(one.improvement, null);
  const later = lectureMastery(markCounted([ev('q', 0, 20, 'quiz'), ev('q', 10, 100, 'quiz')]))[0];
  assert.deepStrictEqual([later.score, later.status], [20, 'needs_review']);
  const improved = lectureMastery(markCounted([ev('q', 0, 20, 'quiz'), ev('q', RETRY_GAP + 1, 90, 'quiz')]))[0];
  assert.deepStrictEqual(improved.improvement, { items: 1, from: 20, to: 90 });
});

test('the same weak point is not listed twice', () => {
  const [m] = lectureMastery(markCounted([{ ...ev('a', 0, 0), weak: ['type conversion'] }, { ...ev('v', 0, 0, 'evaluation'), weak: ['Explain type conversion'] }]));
  assert.deepStrictEqual(m.weak, ['type conversion']);
});

test('weak lectures are recommended first, and a new student gets labelled starting points', () => {
  const lectures = [1, 2, 3].map(id => ({ id, title: `L${id}`, order_number: id, language_id: 1, language: 'X', practice: 1 }));
  const fresh = recommend({ lectures, mastery: [], progress: [] });
  assert.deepStrictEqual(fresh.map(r => [r.lecture_id, r.type]), [[1, 'start']]);
  const some = recommend({
    lectures, mastery: [{ lectureId: 2, score: 30, status: 'needs_review', weak: ['loops'] }],
    progress: [{ lecture_id: 2, completed: true, at: 1 }],
  });
  assert.deepStrictEqual(some.map(r => [r.lecture_id, r.type]), [[2, 'review'], [3, 'next']]);
  assert.match(some[0].reason, /30%.*loops/);
});

const rubric = [{ objective: 'A', reference: 'a' }, { objective: 'B', reference: 'b' }];
const reply = (criteria, extra = {}) => JSON.stringify({ criteria, clarity: 4, misconceptions: [], academic_feedback: 'ok', revision_notes: [], ...extra });

test('scores come from the verdicts, and credit needs a real quote', () => {
  const said = 'A variable is a name for a value.';
  const real = gradeAgainstRubric(reply([{ id: 1, verdict: 'met', evidence: 'a name for a value' }, { id: 2, verdict: 'missing' }]), rubric, said);
  assert.deepStrictEqual([real.accuracy, real.depth, real.clarity], [100, 50, 80]);
  const invented = gradeAgainstRubric(reply([{ id: 1, verdict: 'met', evidence: 'stored in the heap' }, { id: 2, verdict: 'partial', evidence: '' }]), rubric, said);
  assert.deepStrictEqual(invented.criteria.map(c => c.verdict), ['partial', 'missing']);
  assert.throws(() => gradeAgainstRubric(reply([{ id: 1, verdict: 'met' }]), rubric, said));
});

test('a shortened or tidied quote still earns credit', () => {
  const said = 'python is a high level  programming language it has a simple syntax and supports Opp';
  const verdicts = (evidence) => gradeAgainstRubric(reply([{ id: 1, verdict: 'partial', evidence }, { id: 2, verdict: 'missing' }]), rubric, said).criteria[0].verdict;
  for (const quote of ['high level programming language ... simple syntax', '... supports Opp', 'it has simple syntax and supports']) {
    assert.strictEqual(verdicts(quote), 'partial', quote);
  }
  assert.strictEqual(verdicts('it is interpreted and dynamically typed'), 'missing');
});

test('exercise grading rejects empty answers and ignores trailing space in output', () => {
  assert.strictEqual(gradeExercise('output', { answer: '1\n2' }, { output: '1  \r\n2\n' }), 100);
  assert.strictEqual(gradeExercise('mcq', { options: ['a', 'b'], answer: 0 }, {}), null);
  assert.strictEqual(gradeExercise('code', { tests: [1, 2] }, { code: 'x', passed: [true, false] }), 50);
  assert.strictEqual(gradeExercise('code', { tests: [1, 2] }, { code: 'x', passed: [true] }), null);
});

test('the tutor gets the section that matches the question', () => {
  const content = `# Intro\nhello\n## Loops\n${'loop text '.repeat(100)}\n## Tuples\n${'tuple data '.repeat(100)}`;
  const excerpt = relevantExcerpt(content, 'why are tuples immutable', 1300);
  assert.ok(excerpt.startsWith('# Intro') && excerpt.includes('## Tuples'));
  assert.ok(excerpt.length <= 1300);
});
