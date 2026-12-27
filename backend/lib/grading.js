// Turns the model's judgement of each objective into scores. The model never picks accuracy or depth.
const VERDICTS = ['met', 'partial', 'missing', 'incorrect'];
const CREDIT = { met: 1, partial: 0.5, missing: 0, incorrect: 0 };

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v, max) => (Array.isArray(v) ? v.map(x => str(x, 300)).filter(Boolean).slice(0, max) : []);
const plain = (v) => String(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const GRADER_VERSION = 2; // raise when scoring rules change, so repeated answers are graded again

// Models shorten quotes with "..." and tidy typos, so ask for most of the words, not an exact copy
function isQuoted(evidence, said) {
  const pieces = String(evidence).split(/\.{3,}|…/).map(plain).filter(Boolean);
  if (!pieces.length) return false;
  if (pieces.every(p => ` ${said} `.includes(` ${p} `))) return true;
  const theirs = new Set(said.split(' '));
  const words = pieces.join(' ').split(' ');
  return words.length >= 4 && words.filter(w => theirs.has(w)).length / words.length >= 0.8;
}

function parseRubric(raw) {
  const objectives = JSON.parse(raw).objectives;
  if (!Array.isArray(objectives)) throw new Error('Bad objectives');
  const clean = objectives.slice(0, 4).map(o => ({ objective: str(o?.objective, 120), reference: str(o?.reference, 600) }))
    .filter(o => o.objective && o.reference);
  if (clean.length < 2) throw new Error('Too few objectives');
  return clean;
}

function gradeAgainstRubric(raw, objectives, explanation) {
  const d = JSON.parse(raw);
  if (!Array.isArray(d.criteria)) throw new Error('Bad criteria');
  if (!Number.isInteger(d.clarity) || d.clarity < 1 || d.clarity > 5) throw new Error('Bad clarity');
  const feedback = str(d.academic_feedback, 2000);
  if (!feedback) throw new Error('Missing feedback');
  const said = plain(explanation);

  const criteria = objectives.map((o, i) => {
    const found = d.criteria.find(c => c?.id === i + 1);
    if (!found || !VERDICTS.includes(found.verdict)) throw new Error(`No verdict for objective ${i + 1}`);
    let { verdict } = found;
    const evidence = str(found.evidence, 300);
    // Credit needs a quote the student really wrote
    const quoted = isQuoted(evidence, said);
    if (!quoted && verdict === 'met') verdict = 'partial';
    else if (!quoted && verdict === 'partial') verdict = 'missing';
    return { objective: o.objective, reference: o.reference, verdict, evidence: quoted ? evidence : '', comment: str(found.comment, 400) };
  });

  const misconceptions = list(d.misconceptions, 4);
  const attempted = criteria.filter(c => c.verdict !== 'missing');
  const credit = criteria.reduce((n, c) => n + CREDIT[c.verdict], 0);
  const depth = Math.round((credit / criteria.length) * 100);
  const extra = Math.max(0, misconceptions.length - criteria.filter(c => c.verdict === 'incorrect').length);
  const accuracy = attempted.length ? Math.max(0, Math.round((credit / attempted.length) * 100) - extra * 10) : 0;
  const clarity = attempted.length ? d.clarity * 20 : Math.min(d.clarity * 20, 40);

  return {
    accuracy, clarity, depth, criteria, misconceptions,
    academic_feedback: feedback,
    revision_notes: list(d.revision_notes, 4),
    // Kept so history and older screens can read grounded and free evaluations alike
    missing_concepts: criteria.filter(c => c.verdict === 'missing').map(c => c.objective),
    coverage: criteria.map(c => ({
      concept: c.objective,
      percentage: CREDIT[c.verdict] * 100,
      status: c.verdict === 'met' ? 'covered' : c.verdict === 'partial' ? 'partial' : 'missing',
    })),
  };
}

const normalizeOutput = (text) => String(text).replace(/\r\n?/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trim();

// Returns 0-100. `answer` is what the student sent; `data` is the stored exercise.
function gradeExercise(type, data, answer) {
  if (data.tests) {
    const { passed } = answer;
    if (!Array.isArray(passed) || passed.length !== data.tests.length || typeof answer.code !== 'string') return null;
    return Math.round((passed.filter(Boolean).length / data.tests.length) * 100);
  }
  if (type === 'output') {
    return typeof answer.output === 'string' ? (normalizeOutput(answer.output) === normalizeOutput(data.answer) ? 100 : 0) : null;
  }
  return Number.isInteger(answer.choice) && answer.choice < data.options.length ? (answer.choice === data.answer ? 100 : 0) : null;
}

// Generated questions are multiple choice only, because their answer keys can be checked
function parseExercises(raw) {
  const items = JSON.parse(raw).exercises;
  if (!Array.isArray(items)) throw new Error('Bad exercises');
  const clean = items.slice(0, 6).map(e => ({
    type: ['mcq', 'scenario', 'debug'].includes(e?.type) ? e.type : 'mcq',
    concept: str(e?.concept, 100),
    difficulty: ['beginner', 'intermediate', 'advanced'].includes(e?.difficulty) ? e.difficulty : 'beginner',
    prompt: str(e?.prompt, 600),
    code: typeof e?.code === 'string' && e.code.trim() ? e.code.slice(0, 1500) : undefined,
    options: list(e?.options, 4),
    answer: e?.answer,
    explanation: str(e?.explanation, 600),
    hint: str(e?.hint, 300),
  })).filter(e => e.concept && e.prompt && e.explanation && e.hint && e.options.length === 4
    && new Set(e.options).size === 4 && Number.isInteger(e.answer) && e.answer >= 0 && e.answer < 4);
  if (clean.length < 3) throw new Error('Too few usable exercises');
  return clean;
}

// Keeps only the questions where a second pass, without the key, picked the same option
function agreed(raw, exercises) {
  const answers = JSON.parse(raw).answers;
  if (!Array.isArray(answers)) throw new Error('Bad answers');
  return exercises.filter((e, i) => answers.find(a => a?.id === i + 1)?.choice === e.answer);
}

module.exports = { GRADER_VERSION, parseExercises, agreed, parseRubric, gradeAgainstRubric, gradeExercise, normalizeOutput };
