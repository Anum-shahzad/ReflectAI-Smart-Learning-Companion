// Practice for lectures without hand-written exercises. Made once, then reused by every student.
const repo = require('../repositories/practice');
const rubrics = require('../repositories/rubrics');
const { completeJSON } = require('../lib/groq');
const { parseExercises, agreed } = require('../lib/grading');
const { exercisePrompt, solvePrompt } = require('../lib/prompts');
const { shuffled } = require('../sync-content');
const { AppError, notFound } = require('../lib/errors');

const running = new Map(); // two students asking at once share one request

async function create(lectureId) {
  if ((await repo.exercisesFor(lectureId)).length) return;
  const lecture = await rubrics.lecture(lectureId);
  if (!lecture) throw notFound('Lecture');
  const drafts = await completeJSON(
    [{ role: 'user', content: exercisePrompt(lecture.title, lecture.content.slice(0, 12000)) }], parseExercises, 0.4);
  const checked = await completeJSON([{ role: 'user', content: solvePrompt(drafts) }], (raw) => agreed(raw, drafts));
  if (checked.length < 2) throw new AppError(502, 'Could not make reliable questions this time. Please try again.');

  await repo.addGenerated(lectureId, checked.map((exercise, position) => {
    const slug = `gen-${lectureId}-${position}`;
    const { type, concept, difficulty, ...data } = exercise;
    return { slug, type, concept, difficulty, position, data: JSON.stringify({ ...data, ...shuffled({ ...data, slug }) }) };
  }));
}

function generate(lectureId) {
  if (!running.has(lectureId)) running.set(lectureId, create(lectureId).finally(() => running.delete(lectureId)));
  return running.get(lectureId);
}

module.exports = { generate };
