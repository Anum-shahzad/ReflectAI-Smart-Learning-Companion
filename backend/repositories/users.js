const db = require('../config/db');

const one = async (sql, params) => (await db.query(sql, params))[0][0];

module.exports = {
  findByEmail: (email) => one('SELECT * FROM users WHERE email = ?', [email]),
  findById: (id) => one('SELECT id, name, email, token_version FROM users WHERE id = ?', [id]),
  async create({ name, email, password }) {
    const [r] = await db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, password]);
    return r.insertId;
  },
  rename: (id, name) => db.query('UPDATE users SET name = ? WHERE id = ?', [name, id]),
  revokeSessions: (id) => db.query('UPDATE users SET token_version = token_version + 1 WHERE id = ?', [id]),
};
