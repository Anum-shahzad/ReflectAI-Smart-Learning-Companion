const db = require('../config/db');

module.exports = {
  async owns(userId, id) {
    const [rows] = await db.query('SELECT id FROM chat_conversations WHERE id = ? AND user_id = ?', [id, userId]);
    return rows.length > 0;
  },
  async createConversation(userId, title, conn = db) {
    const [r] = await conn.query('INSERT INTO chat_conversations (user_id, title) VALUES (?, ?)', [userId, title]);
    return r.insertId;
  },
  addMessage: (userId, conversationId, role, message, conn = db) =>
    conn.query('INSERT INTO chatbot_history (user_id, conversation_id, message, role) VALUES (?, ?, ?, ?)', [userId, conversationId, message, role]),
  async conversations(userId) {
    const [rows] = await db.query(
      `SELECT c.id, c.title, c.created_at,
              (SELECT message FROM chatbot_history h WHERE h.conversation_id = c.id ORDER BY h.id DESC LIMIT 1) AS last_message
       FROM chat_conversations c WHERE c.user_id = ? ORDER BY c.id DESC`, [userId]);
    return rows;
  },
  async messages(conversationId, limit) {
    const [rows] = await db.query(
      `SELECT message, role, created_at FROM (
         SELECT message, role, created_at, id FROM chatbot_history WHERE conversation_id = ? ORDER BY id DESC LIMIT ?
       ) recent ORDER BY id ASC`, [conversationId, limit]);
    return rows;
  },
  async remove(userId, id) {
    const [r] = await db.query('DELETE FROM chat_conversations WHERE id = ? AND user_id = ?', [id, userId]);
    return r.affectedRows > 0;
  },
  // Messages are removed with their conversations (ON DELETE CASCADE)
  removeAll: (userId) => db.query('DELETE FROM chat_conversations WHERE user_id = ?', [userId]),
};
