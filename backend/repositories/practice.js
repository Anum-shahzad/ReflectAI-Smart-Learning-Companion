const db = require('../config/db');

const rows = async (sql, params) => (await db.query(sql, params))[0];

module.exports = {
  exercisesFor: (lectureId) => rows('SELECT * FROM exercises WHERE lecture_id = ? AND active ORDER BY position, id', [lectureId]),
  exercise: async (id) => (await rows('SELECT * FROM exercises WHERE id = ? AND active', [id]))[0],
  addGenerated: (lectureId, list) => db.query(
    'INSERT IGNORE INTO exercises (lecture_id, slug, type, concept, difficulty, position, data) VALUES ?',
    [list.map(e => [lectureId, e.slug, e.type, e.concept, e.difficulty, e.position, e.data])]),
  lecturesWithoutPractice: () => rows(
    `SELECT l.id, l.title, p.name AS language FROM lectures l JOIN programming_languages p ON p.id = l.language_id
     JOIN lecture_content c ON c.lecture_id = l.id
     WHERE NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lecture_id = l.id AND e.active)
     ORDER BY l.order_number, p.id`),
  addAttempt: (userId, exerciseId, response, score) =>
    db.query('INSERT INTO exercise_attempts (user_id, exercise_id, response, score) VALUES (?, ?, ?, ?)', [userId, exerciseId, response, score]),
  addHelp: (userId, exerciseId) => db.query('INSERT INTO exercise_help (user_id, exercise_id) VALUES (?, ?)', [userId, exerciseId]),

  // Unix seconds don't depend on the database server's time zone
  attempts: (userId) => rows(
    `SELECT a.exercise_id, a.score, UNIX_TIMESTAMP(a.created_at) AS at, e.lecture_id, e.concept
     FROM exercise_attempts a JOIN exercises e ON e.id = a.exercise_id WHERE a.user_id = ? ORDER BY a.id`, [userId]),
  help: (userId) => rows('SELECT exercise_id, UNIX_TIMESTAMP(created_at) AS at FROM exercise_help WHERE user_id = ?', [userId]),
  quizAttempts: (userId) => rows(
    `SELECT r.quiz_id, r.score, UNIX_TIMESTAMP(r.created_at) AS at, q.lecture_id
     FROM quiz_results r JOIN quizzes q ON q.id = r.quiz_id WHERE r.user_id = ? ORDER BY r.id`, [userId]),
  // Only evaluations checked against a lecture's objectives are evidence
  evaluations: (userId) => rows(
    `SELECT lecture_id, accuracy_score, depth_score, feedback, UNIX_TIMESTAMP(created_at) AS at
     FROM evaluations WHERE user_id = ? AND lecture_id IS NOT NULL ORDER BY id`, [userId]),
  progress: (userId) => rows(
    'SELECT lecture_id, completed, UNIX_TIMESTAMP(updated_at) AS at FROM user_progress WHERE user_id = ?', [userId]),
  lectures: () => rows(
    `SELECT l.id, l.title, l.order_number, l.language_id, p.name AS language,
            (EXISTS (SELECT 1 FROM exercises e WHERE e.lecture_id = l.id AND e.active)
             OR EXISTS (SELECT 1 FROM quizzes q WHERE q.lecture_id = l.id)) AS practice
     FROM lectures l JOIN programming_languages p ON p.id = l.language_id ORDER BY p.id, l.order_number`),
  bookmarks: (userId) => rows(
    `SELECT l.id AS lecture_id, l.title, l.language_id, p.name AS language FROM lecture_bookmarks b
     JOIN lectures l ON l.id = b.lecture_id JOIN programming_languages p ON p.id = l.language_id
     WHERE b.user_id = ? ORDER BY b.created_at DESC LIMIT 6`, [userId]),
};
