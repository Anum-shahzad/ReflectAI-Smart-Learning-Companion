const repo = require('../repositories/analytics');

// MySQL returns SUM and AVG as strings
const numbers = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === null ? null : Number(v)]));

// Seven calendar days ending today, in the user's time zone. tzOffset is Date#getTimezoneOffset().
function weeklyActivity(times, tzOffset, now = Date.now()) {
  const day = (ms) => new Date(ms - tzOffset * 60000).toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => ({ day: day(now - (6 - i) * 86400000), count: 0 }));
  for (const at of times) {
    const match = days.find(d => d.day === day(at * 1000));
    if (match) match.count += 1;
  }
  return days;
}

async function summary(userId, tzOffset) {
  const [stats, trend, topics, progress, quizzes, notes, recent] = await Promise.all(
    ['evaluationStats', 'trend', 'topics', 'progress', 'quizzes', 'notes', 'recentActivity'].map(k => repo[k](userId)));
  return {
    evaluations: {
      ...numbers(stats),
      trend: trend.reverse(),
      topics: topics.map(t => ({ topic: t.topic, attempts: Number(t.attempts), avg_score: Number(t.avg_score) })),
    },
    progress: numbers(progress),
    quizzes: numbers(quizzes),
    notes: numbers(notes),
    activity: weeklyActivity(recent.map(r => Number(r.at)), tzOffset),
  };
}

module.exports = { summary, weeklyActivity };
