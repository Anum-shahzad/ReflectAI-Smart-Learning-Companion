const db = require('../config/db');
const repo = require('../repositories/learning');
const { notFound } = require('../lib/errors');

const PASS_SCORE = 70;

async function languages(userId) {
  const [langs, counts, done] = await Promise.all([repo.languages(), repo.lectureCounts(), repo.completedCounts(userId)]);
  const total = (list, id) => Number(list.find(r => r.language_id === id)?.total || 0);
  return langs.map(l => ({ ...l, lecture_count: total(counts, l.id), completed_count: total(done, l.id) }));
}

async function lectures(userId, languageId) {
  const language = await repo.language(languageId);
  if (!language) throw notFound('Language');
  return { language, lectures: await repo.lecturesFor(userId, languageId) };
}

async function lecture(userId, id) {
  const found = await repo.lecture(userId, id);
  if (!found) throw notFound('Lecture');
  await repo.markViewed(userId, id);
  const siblings = await repo.siblings(found.language_id);
  const i = siblings.findIndex(s => s.id === found.id);
  return { lecture: found, prev: siblings[i - 1] || null, next: siblings[i + 1] || null };
}

const SEARCH_PAGE = 20;
async function search(userId, filters) {
  return { ...(await repo.search(userId, filters, SEARCH_PAGE)), page: filters.page, page_size: SEARCH_PAGE };
}

async function bookmark(userId, id, on) {
  if (!(await repo.lectureExists(id))) throw notFound('Lecture');
  await (on ? repo.bookmark : repo.unbookmark)(userId, id);
}

async function complete(userId, id) {
  if (!(await repo.lectureExists(id))) throw notFound('Lecture');
  await repo.markComplete(userId, id);
}

async function quiz(lectureId) {
  const found = await repo.quizForLecture(lectureId);
  if (!found) throw notFound('Quiz');
  return { quiz_id: found.id, questions: await repo.questions(found.id) };
}

async function submit(userId, quizId, answers) {
  const found = await repo.quiz(quizId);
  const key = found ? await repo.answerKey(quizId) : [];
  if (!key.length) throw notFound('Quiz');

  const results = key.map(q => {
    const given = answers[q.id] || '';
    return { id: q.id, given, correct: q.correct_option, isRight: given === q.correct_option };
  });
  const correct = results.filter(r => r.isRight).length;
  const score = Math.round((correct / key.length) * 100);

  await db.withTransaction(async (conn) => {
    await repo.addResult(userId, quizId, score, conn);
    await repo.recordScore(userId, found.lecture_id, score, score >= PASS_SCORE, conn);
  });
  return { score, correct, total: key.length, results };
}

module.exports = { languages, lectures, lecture, search, bookmark, complete, quiz, submit };
