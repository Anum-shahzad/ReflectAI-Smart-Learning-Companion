const repo = require('../repositories/practice');
const { markCounted, lectureMastery, recommend } = require('../lib/mastery');

const parse = (text) => { try { return JSON.parse(text) || {}; } catch { return {}; } };

// Everything the student has done that shows what they know, with retries marked
async function events(userId) {
  const [attempts, help, quizzes, evaluations] = await Promise.all(
    [repo.attempts(userId), repo.help(userId), repo.quizAttempts(userId), repo.evaluations(userId)]);
  return [
    ...markCounted(attempts.map(a => ({
      key: `e${a.exercise_id}`, exerciseId: a.exercise_id, kind: 'exercise', lectureId: a.lecture_id, at: Number(a.at), score: a.score,
      weak: a.score < 100 ? [a.concept] : [],
    })), help.map(h => ({ key: `e${h.exercise_id}`, at: Number(h.at) }))),
    ...markCounted(quizzes.map(q => ({ key: `q${q.quiz_id}`, kind: 'quiz', lectureId: q.lecture_id, at: Number(q.at), score: q.score }))),
    ...markCounted(evaluations.map(e => ({
      key: `v${e.lecture_id}`, kind: 'evaluation', lectureId: e.lecture_id, at: Number(e.at),
      score: Math.round((e.accuracy_score + e.depth_score) / 2),
      weak: (parse(e.feedback).criteria || []).filter(c => c.verdict === 'missing' || c.verdict === 'incorrect').map(c => c.objective),
    }))),
  ];
}

async function overview(userId) {
  const [all, progress, lectures, bookmarks] = await Promise.all(
    [events(userId), repo.progress(userId), repo.lectures(), repo.bookmarks(userId)]);
  const byId = new Map(lectures.map(l => [l.id, l]));
  const mastery = lectureMastery(all);
  return {
    mastery: mastery.sort((a, b) => b.last_at - a.last_at).map(m => {
      const l = byId.get(m.lectureId);
      return { ...m, title: l.title, language: l.language, language_id: l.language_id };
    }),
    recommendations: recommend({
      lectures, mastery,
      progress: progress.map(p => ({ lecture_id: p.lecture_id, completed: Boolean(p.completed), at: Number(p.at) })),
    }),
    bookmarks,
  };
}

module.exports = { events, overview };
