const db = require('../config/db');

const rows = async (sql, params, conn = db) => (await conn.query(sql, params))[0];

module.exports = {
  languages: () => rows(
    `SELECT * FROM programming_languages p
     WHERE EXISTS (SELECT 1 FROM lectures l JOIN lecture_content c ON c.lecture_id = l.id WHERE l.language_id = p.id)
     ORDER BY p.id`),
  lectureCounts: () => rows('SELECT language_id, COUNT(*) AS total FROM lectures GROUP BY language_id'),
  completedCounts: (userId) => rows(
    `SELECT l.language_id, COUNT(*) AS total FROM user_progress up JOIN lectures l ON l.id = up.lecture_id
     WHERE up.user_id = ? AND up.completed = TRUE GROUP BY l.language_id`, [userId]),
  language: async (id) => (await rows('SELECT * FROM programming_languages WHERE id = ?', [id]))[0],
  lecturesFor: (userId, languageId) => rows(
    `SELECT l.*, up.completed, up.score, q.id AS quiz_id FROM lectures l
     LEFT JOIN user_progress up ON up.lecture_id = l.id AND up.user_id = ?
     LEFT JOIN quizzes q ON q.lecture_id = l.id
     WHERE l.language_id = ? ORDER BY l.order_number`, [userId, languageId]),
  lecture: async (userId, id) => (await rows(
    `SELECT l.*, pl.name AS language_name, pl.icon AS language_icon, lc.content, lc.youtube_link,
            up.completed, up.score, q.id AS quiz_id
     FROM lectures l
     JOIN programming_languages pl ON pl.id = l.language_id
     LEFT JOIN lecture_content lc ON lc.lecture_id = l.id
     LEFT JOIN user_progress up ON up.lecture_id = l.id AND up.user_id = ?
     LEFT JOIN quizzes q ON q.lecture_id = l.id
     WHERE l.id = ?`, [userId, id]))[0],
  lectureExists: async (id) => (await rows('SELECT id FROM lectures WHERE id = ?', [id])).length > 0,
  siblings: (languageId) => rows('SELECT id, title, order_number FROM lectures WHERE language_id = ? ORDER BY order_number', [languageId]),
  markViewed: (userId, lectureId) => db.query(
    'INSERT INTO user_progress (user_id, lecture_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE lecture_id = lecture_id', [userId, lectureId]),
  markComplete: (userId, lectureId) => db.query(
    'INSERT INTO user_progress (user_id, lecture_id, completed) VALUES (?, ?, TRUE) ON DUPLICATE KEY UPDATE completed = TRUE', [userId, lectureId]),
  quizForLecture: async (lectureId) => (await rows('SELECT * FROM quizzes WHERE lecture_id = ?', [lectureId]))[0],
  quiz: async (id) => (await rows('SELECT * FROM quizzes WHERE id = ?', [id]))[0],
  questions: (quizId) => rows('SELECT id, question_text, option_a, option_b, option_c, option_d FROM quiz_questions WHERE quiz_id = ? ORDER BY id', [quizId]),
  answerKey: (quizId) => rows('SELECT id, correct_option FROM quiz_questions WHERE quiz_id = ? ORDER BY id', [quizId]),
  addResult: (userId, quizId, score, conn) => conn.query('INSERT INTO quiz_results (user_id, quiz_id, score) VALUES (?, ?, ?)', [userId, quizId, score]),
  // Keeps the best score. Passing completes the lecture; failing never un-completes it.
  recordScore: (userId, lectureId, score, passed, conn) => conn.query(
    `INSERT INTO user_progress (user_id, lecture_id, completed, score) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE score = GREATEST(COALESCE(score, 0), ?), completed = completed OR ?`,
    [userId, lectureId, passed, score, score, passed]),
};
