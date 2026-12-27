const repo = require('../repositories/practice');
const progress = require('./progress');
const { gradeExercise } = require('../lib/grading');
const { AppError, notFound } = require('../lib/errors');

async function find(id) {
  const row = await repo.exercise(id);
  if (!row) throw notFound('Exercise');
  return { ...row, data: JSON.parse(row.data) };
}

// What the student may see before answering: no answer, explanation or solution
const publicView = ({ id, type, concept, difficulty, data }) => {
  const { prompt, code, options, starter, tests, hint, runtime } = typeof data === 'string' ? JSON.parse(data) : data;
  return { id, type, concept, difficulty, prompt, code, options, starter, tests, hint, runtime };
};

async function list(userId, lectureId) {
  const [rows, events] = await Promise.all([repo.exercisesFor(lectureId), progress.events(userId)]);
  return {
    exercises: rows.map(row => {
      const mine = events.filter(e => e.exerciseId === row.id);
      const counted = mine.filter(e => e.counted).pop();
      return { ...publicView(row), attempts: mine.length, score: counted ? counted.score : null };
    }),
  };
}

async function attempt(userId, id, answer) {
  const exercise = await find(id);
  const score = gradeExercise(exercise.type, exercise.data, answer);
  if (score === null) throw new AppError(400, 'Answer the exercise first');
  const response = answer.code ?? answer.output ?? String(answer.choice);
  await repo.addAttempt(userId, id, response, score);
  const counted = (await progress.events(userId)).filter(e => e.exerciseId === id).pop().counted;
  const correct = score === 100;
  // A wrong answer gets the hint, not the solution, so trying again still means something
  return { score, correct, counted, ...(correct ? { explanation: exercise.data.explanation } : { hint: exercise.data.hint }) };
}

async function reveal(userId, id) {
  const { data } = await find(id);
  await repo.addHelp(userId, id);
  const solution = data.tests ? data.solution : data.options ? data.options[data.answer] : data.answer;
  return { solution, explanation: data.explanation };
}

module.exports = { list, attempt, reveal, find };
