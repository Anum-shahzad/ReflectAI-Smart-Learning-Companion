const db = require('../config/db');

module.exports = {
  async create(userId, topic, explanation, result, { lectureId = null, rubricHash = null, answerHash = null } = {}) {
    const [r] = await db.query(
      `INSERT INTO evaluations (user_id, topic, explanation, accuracy_score, clarity_score, depth_score, feedback, lecture_id, rubric_hash, answer_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, topic, explanation, result.accuracy, result.clarity, result.depth, JSON.stringify(result), lectureId, rubricHash, answerHash]);
    return r.insertId;
  },
  async findSame(userId, lectureId, rubricHash, answerHash) {
    const [rows] = await db.query(
      'SELECT id FROM evaluations WHERE user_id = ? AND lecture_id = ? AND rubric_hash = ? AND answer_hash = ? LIMIT 1',
      [userId, lectureId, rubricHash, answerHash]);
    return rows[0];
  },
  async list(userId) {
    const [rows] = await db.query(
      `SELECT id, topic, lecture_id, accuracy_score, clarity_score, depth_score, created_at
       FROM evaluations WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`, [userId]);
    return rows;
  },
  async find(userId, id) {
    const [rows] = await db.query('SELECT * FROM evaluations WHERE id = ? AND user_id = ?', [id, userId]);
    return rows[0];
  },
};
