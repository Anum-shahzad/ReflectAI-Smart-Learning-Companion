const db = require('../config/db');

const rows = async (sql, params) => (await db.query(sql, params))[0];
const overall = '(accuracy_score + clarity_score + depth_score) / 3';

module.exports = {
  evaluationStats: async (u) => (await rows(
    `SELECT COUNT(*) AS total_evaluations,
            ROUND(AVG(accuracy_score)) AS avg_accuracy, ROUND(AVG(clarity_score)) AS avg_clarity, ROUND(AVG(depth_score)) AS avg_depth,
            MAX(accuracy_score) AS best_accuracy, MAX(clarity_score) AS best_clarity, MAX(depth_score) AS best_depth
     FROM evaluations WHERE user_id = ?`, [u]))[0],
  trend: (u) => rows(
    `SELECT topic, accuracy_score, clarity_score, depth_score, created_at FROM evaluations
     WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 10`, [u]),
  topics: (u) => rows(
    `SELECT TRIM(topic) AS topic, COUNT(*) AS attempts, ROUND(AVG(${overall})) AS avg_score FROM evaluations
     WHERE user_id = ? GROUP BY TRIM(topic) ORDER BY attempts DESC, avg_score DESC LIMIT 10`, [u]),
  progress: async (u) => (await rows(
    'SELECT COUNT(*) AS lectures_viewed, COALESCE(SUM(completed), 0) AS lectures_completed FROM user_progress WHERE user_id = ?', [u]))[0],
  // Each quiz counts once, using its best attempt
  quizzes: async (u) => (await rows(
    `SELECT COUNT(*) AS quizzes_taken, COALESCE(SUM(tries), 0) AS attempts,
            ROUND(AVG(best)) AS avg_quiz_score, MAX(best) AS best_quiz_score
     FROM (SELECT MAX(score) AS best, COUNT(*) AS tries FROM quiz_results WHERE user_id = ? GROUP BY quiz_id) q`, [u]))[0],
  notes: async (u) => (await rows('SELECT COUNT(*) AS notes_count FROM saved_notes WHERE user_id = ?', [u]))[0],
  // Unix seconds don't depend on the database server's time zone
  recentActivity: (u) => rows(
    ['evaluations', 'quiz_results', 'saved_notes', 'exercise_attempts']
      .map(t => `SELECT UNIX_TIMESTAMP(created_at) AS at FROM ${t} WHERE user_id = ? AND created_at >= NOW() - INTERVAL 8 DAY`)
      .join(' UNION ALL '), [u, u, u, u]),
};
