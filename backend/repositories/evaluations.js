const db = require('../config/db');

module.exports = {
  async create(userId, topic, explanation, result) {
    const [r] = await db.query(
      `INSERT INTO evaluations (user_id, topic, explanation, accuracy_score, clarity_score, depth_score, feedback)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, topic, explanation, result.accuracy, result.clarity, result.depth, JSON.stringify(result)]);
    return r.insertId;
  },
  async list(userId) {
    const [rows] = await db.query(
      `SELECT id, topic, accuracy_score, clarity_score, depth_score, created_at
       FROM evaluations WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`, [userId]);
    return rows;
  },
  async find(userId, id) {
    const [rows] = await db.query('SELECT * FROM evaluations WHERE id = ? AND user_id = ?', [id, userId]);
    return rows[0];
  },
};
