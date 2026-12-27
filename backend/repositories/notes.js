const db = require('../config/db');

module.exports = {
  async create(userId, topic, content) {
    const [r] = await db.query('INSERT INTO saved_notes (user_id, topic_name, generated_content) VALUES (?, ?, ?)', [userId, topic, content]);
    return r.insertId;
  },
  async list(userId) {
    const [rows] = await db.query('SELECT id, topic_name, created_at FROM saved_notes WHERE user_id = ? ORDER BY created_at DESC, id DESC', [userId]);
    return rows;
  },
  async find(userId, id) {
    const [rows] = await db.query('SELECT * FROM saved_notes WHERE id = ? AND user_id = ?', [id, userId]);
    return rows[0];
  },
  async remove(userId, id) {
    const [r] = await db.query('DELETE FROM saved_notes WHERE id = ? AND user_id = ?', [id, userId]);
    return r.affectedRows > 0;
  },
};
