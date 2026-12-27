// Builds a fresh database from database/schema.sql and every lecture seed
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const migrate = require('./migrate');

const root = path.join(__dirname, '..', 'database');
const name = process.env.DB_NAME || 'reflectai';

(async () => {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  try {
    // Seeds delete and re-insert lectures, so never run on a database that has data
    const [t] = await db.query('SELECT 1 FROM information_schema.tables WHERE table_schema = ?', [name]);
    if (t.length) throw new Error(`Database "${name}" already has tables. Use an empty DB_NAME.`);

    await db.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4`);
    await db.changeUser({ database: name });

    const seeds = fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('_seed.sql')).sort();
    try {
      for (const file of ['schema.sql', ...seeds, 'quizzes.sql']) {
        const sql = fs.readFileSync(path.join(root, file), 'utf8').replace(/^(CREATE DATABASE|USE)\b.*;/gm, '');
        await db.query(sql);
        console.log('loaded', file);
      }
      await migrate(db);

      const [[n]] = await db.query(`SELECT
        (SELECT COUNT(*) FROM lectures) AS lectures,
        (SELECT COUNT(*) FROM lectures WHERE id NOT IN (SELECT lecture_id FROM lecture_content)) AS empty,
        (SELECT COUNT(*) FROM quizzes) AS quizzes,
        (SELECT COUNT(*) FROM quiz_questions) AS questions`);
      if (!n.lectures || n.empty || n.quizzes !== 2 || n.questions !== 8) {
        throw new Error('Verification failed: ' + JSON.stringify(n));
      }
      console.log(`Ready: ${n.lectures} lectures, ${n.quizzes} quizzes.`);
    } catch (err) {
      // The database had no tables when we started, so clearing it is safe and allows a clean retry
      await db.query('SET FOREIGN_KEY_CHECKS = 0');
      const [tables] = await db.query('SHOW TABLES');
      for (const row of tables) await db.query(`DROP TABLE \`${Object.values(row)[0]}\``);
      throw err;
    }
  } finally {
    await db.end();
  }
})().catch(err => { console.error(err.message); process.exit(1); });
