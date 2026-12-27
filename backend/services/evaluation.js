const crypto = require('crypto');
const evaluations = require('../repositories/evaluations');
const rubrics = require('../repositories/rubrics');
const progress = require('./progress');
const { completeJSON } = require('../lib/groq');
const { parseEvaluation } = require('../lib/ai');
const { parseRubric, gradeAgainstRubric, GRADER_VERSION } = require('../lib/grading');
const { evaluationPrompt, rubricPrompt, gradingPrompt } = require('../lib/prompts');
const { notFound } = require('../lib/errors');

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');

// Written once per lecture and reused, so every student is judged on the same points
async function rubricFor(lecture) {
  const contentHash = hash(lecture.content);
  let row = await rubrics.find(lecture.id);
  if (!row || (row.source === 'generated' && row.content_hash !== contentHash)) {
    const objectives = await completeJSON(
      [{ role: 'user', content: rubricPrompt(lecture.title, lecture.content.slice(0, 12000)) }], parseRubric);
    await rubrics.saveGenerated(lecture.id, contentHash, objectives);
    row = await rubrics.find(lecture.id);
  }
  return { source: row.source, objectives: JSON.parse(row.objectives), hash: hash(`${GRADER_VERSION}:${row.objectives}`) };
}

// Titles only: reference explanations are shown after the student has answered
async function objectives(lectureId) {
  const row = await rubrics.find(lectureId);
  return { source: row?.source || null, objectives: row ? JSON.parse(row.objectives).map(o => o.objective) : [] };
}

async function evaluateLecture(userId, lectureId, explanation) {
  const lecture = await rubrics.lecture(lectureId);
  if (!lecture) throw notFound('Lecture');
  const rubric = await rubricFor(lecture);
  const answerHash = hash(explanation.toLowerCase().replace(/\s+/g, ' '));

  // The same answer to the same rubric gets the same result
  const same = await evaluations.findSame(userId, lectureId, rubric.hash, answerHash);
  if (same) return { ...(await detail(userId, same.id)), id: same.id, repeated: true };

  const result = await completeJSON(
    [{ role: 'system', content: gradingPrompt(lecture.title, rubric.objectives) }, { role: 'user', content: explanation }],
    (raw) => gradeAgainstRubric(raw, rubric.objectives, explanation));
  Object.assign(result, { grounded: true, rubric_source: rubric.source });
  const id = await evaluations.create(userId, lecture.title, explanation, result, { lectureId, rubricHash: rubric.hash, answerHash });
  const counted = (await progress.events(userId)).filter(e => e.key === `v${lectureId}`).pop().counted;
  return { id, lecture_id: lectureId, counted, ...result };
}

async function evaluate(userId, { topic, explanation, lecture_id }) {
  if (lecture_id) return evaluateLecture(userId, lecture_id, explanation);
  const result = await completeJSON([{ role: 'user', content: evaluationPrompt(topic, explanation) }], parseEvaluation, 0.3);
  const id = await evaluations.create(userId, topic, explanation, result);
  return { id, grounded: false, ...result };
}

async function detail(userId, id) {
  const row = await evaluations.find(userId, id);
  if (!row) throw notFound('Evaluation');
  let feedback = {};
  try { feedback = JSON.parse(row.feedback || '{}'); } catch { /* old rows may hold plain text */ }
  const { rubric_hash, answer_hash, ...rest } = row;
  return { grounded: Boolean(row.lecture_id), ...rest, ...feedback };
}

module.exports = { evaluate, detail, objectives, history: evaluations.list };
