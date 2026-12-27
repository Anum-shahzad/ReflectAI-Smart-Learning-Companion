const db = require('../config/db');

module.exports = {
  async owns(userId, id) {
    const [rows] = await db.query('SELECT id FROM chat_conversations WHERE id = ? AND user_id = ?', [id, userId]);
    return rows.length > 0;
  },
  async createConversation(userId, title, conn = db, lectureId = null) {
    const [r] = await conn.query('INSERT INTO chat_conversations (user_id, title, lecture_id) VALUES (?, ?, ?)', [userId, title, lectureId]);
    return r.insertId;
  },
  addMessage: (userId, conversationId, role, message, conn = db) =>
    conn.query('INSERT INTO chatbot_history (user_id, conversation_id, message, role) VALUES (?, ?, ?, ?)', [userId, conversationId, message, role]),
  async conversations(userId, lectureId) {
    const [rows] = await db.query(
      `SELECT c.id, c.title, c.created_at, c.lecture_id, l.title AS lecture_title,
              (SELECT message FROM chatbot_history h WHERE h.conversation_id = c.id ORDER BY h.id DESC LIMIT 1) AS last_message
       FROM chat_conversations c LEFT JOIN lectures l ON l.id = c.lecture_id
       WHERE c.user_id = ?${lectureId ? ' AND c.lecture_id = ?' : ''} ORDER BY c.id DESC`, lectureId ? [userId, lectureId] : [userId]);
    return rows;
  },
  async lectureOf(conversationId) {
    const [rows] = await db.query('SELECT lecture_id FROM chat_conversations WHERE id = ?', [conversationId]);
    return rows[0]?.lecture_id || null;
  },
  // What the student asked about this lecture in other conversations
  async earlierQuestions(userId, lectureId, exceptId) {
    const [rows] = await db.query(
      `SELECT h.message FROM chatbot_history h JOIN chat_conversations c ON c.id = h.conversation_id
       WHERE c.user_id = ? AND c.lecture_id = ? AND c.id <> ? AND h.role = 'user' ORDER BY h.id DESC LIMIT 5`,
      [userId, lectureId, exceptId || 0]);
    return rows.map(r => r.message.slice(0, 200));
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
