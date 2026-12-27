const db = require('../config/db');

module.exports = {
  async lecture(id) {
    const [rows] = await db.query(
      `SELECT l.id, l.title, c.content FROM lectures l JOIN lecture_content c ON c.lecture_id = l.id WHERE l.id = ?`, [id]);
    return rows[0];
  },
  async find(lectureId) {
    const [rows] = await db.query('SELECT * FROM lecture_rubrics WHERE lecture_id = ?', [lectureId]);
    return rows[0];
  },
  // An authored rubric is never overwritten by a generated one
  saveGenerated: (lectureId, contentHash, objectives) => db.query(
    `INSERT INTO lecture_rubrics (lecture_id, source, content_hash, objectives) VALUES (?, 'generated', ?, ?)
     ON DUPLICATE KEY UPDATE objectives = IF(source = 'generated' AND content_hash <> VALUES(content_hash), VALUES(objectives), objectives),
       content_hash = IF(source = 'generated', VALUES(content_hash), content_hash)`,
    [lectureId, contentHash, JSON.stringify(objectives)]),
};
