// Adds the columns and constraints. Safe to run more than once.
require('dotenv').config();
const mysql = require('mysql2/promise');

const syncContent = require('./sync-content');

const tables = [
  `CREATE TABLE IF NOT EXISTS lecture_rubrics (
     lecture_id INT PRIMARY KEY, source ENUM('authored','generated') NOT NULL, content_hash CHAR(64) NOT NULL,
     objectives TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS exercises (
     id INT PRIMARY KEY AUTO_INCREMENT, lecture_id INT NOT NULL, slug VARCHAR(100) NOT NULL UNIQUE,
     type ENUM('mcq','output','debug','code','scenario') NOT NULL, concept VARCHAR(100) NOT NULL,
     difficulty ENUM('beginner','intermediate','advanced') NOT NULL, position INT NOT NULL,
     data TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
     FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS exercise_attempts (
     id INT PRIMARY KEY AUTO_INCREMENT, user_id INT NOT NULL, exercise_id INT NOT NULL,
     response TEXT NOT NULL, score INT NOT NULL CHECK (score BETWEEN 0 AND 100), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     KEY by_user (user_id, exercise_id),
     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
     FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE)`,
  // Seeing a solution or asking Mizu about an exercise
  `CREATE TABLE IF NOT EXISTS exercise_help (
     id INT PRIMARY KEY AUTO_INCREMENT, user_id INT NOT NULL, exercise_id INT NOT NULL,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, KEY by_user (user_id, exercise_id),
     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
     FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS lecture_bookmarks (
     user_id INT NOT NULL, lecture_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     PRIMARY KEY (user_id, lecture_id),
     FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
     FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE)`,
];

// Columns added to existing tables. Old rows keep NULL, meaning "not linked to a lecture".
const columns = [
  ['evaluations', 'lecture_id', 'INT NULL', 'lectures'],
  ['evaluations', 'rubric_hash', 'CHAR(64) NULL'],
  ['evaluations', 'answer_hash', 'CHAR(64) NULL'],
  ['chat_conversations', 'lecture_id', 'INT NULL', 'lectures'],
];

const checks = [
  ['evaluations', 'chk_eval_scores', 'accuracy_score BETWEEN 0 AND 100 AND clarity_score BETWEEN 0 AND 100 AND depth_score BETWEEN 0 AND 100'],
  ['quiz_results', 'chk_result_score', 'score BETWEEN 0 AND 100'],
  ['user_progress', 'chk_progress_score', 'score IS NULL OR score BETWEEN 0 AND 100'],
  ['quiz_questions', 'chk_correct_option', "correct_option IN ('A','B','C','D')"],
];
const uniques = [
  ['programming_languages', 'uq_language_name', 'name'],
  ['lectures', 'uq_lecture_order', 'language_id, order_number'],
  ['lecture_content', 'uq_content_lecture', 'lecture_id'],
  ['quizzes', 'uq_quiz_lecture', 'lecture_id'],
  ['chat_conversations', 'uq_conversation_owner', 'id, user_id'],
];

async function migrate(db) {
  const has = async (table, name) => (await db.query(
    'SELECT 1 FROM information_schema.table_constraints WHERE table_schema = DATABASE() AND table_name = ? AND constraint_name = ?',
    [table, name]))[0].length > 0;

  // Look for bad rows first, so nothing is changed if the data needs fixing
  const problems = [];
  const report = async (label, sql) => {
    const [rows] = await db.query(sql);
    if (rows.length) problems.push(`${label}: ${JSON.stringify(rows.slice(0, 5))}`);
  };
  for (const [t, n, rule] of checks) await report(`${t} breaks ${n}`, `SELECT id FROM ${t} WHERE NOT (${rule})`);
  for (const [t, n, cols] of uniques) await report(`${t} has duplicates for ${n}`, `SELECT ${cols} FROM ${t} GROUP BY ${cols} HAVING COUNT(*) > 1`);
  await report('chat messages in another user\'s conversation',
    'SELECT h.id FROM chatbot_history h JOIN chat_conversations c ON c.id = h.conversation_id WHERE c.user_id <> h.user_id');
  if (problems.length) throw new Error('Fix these rows, then run again (nothing was changed):\n' + problems.join('\n'));

  const [cols] = await db.query("SHOW COLUMNS FROM users LIKE 'token_version'");
  if (!cols.length) await db.query('ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 0');
  await db.query('UPDATE user_progress SET completed = FALSE WHERE completed IS NULL');
  await db.query('ALTER TABLE user_progress MODIFY completed BOOLEAN NOT NULL DEFAULT FALSE');
  for (const [t, n, rule] of checks) if (!(await has(t, n))) await db.query(`ALTER TABLE ${t} ADD CONSTRAINT ${n} CHECK (${rule})`);
  for (const [t, n, c] of uniques) if (!(await has(t, n))) await db.query(`ALTER TABLE ${t} ADD CONSTRAINT ${n} UNIQUE (${c})`);
  if (!(await has('chatbot_history', 'fk_history_owner'))) {
    await db.query('ALTER TABLE chatbot_history ADD CONSTRAINT fk_history_owner FOREIGN KEY (conversation_id, user_id) REFERENCES chat_conversations (id, user_id) ON DELETE CASCADE');
  }
  for (const sql of tables) await db.query(sql);
  for (const [table, column, definition, parent] of columns) {
    const [found] = await db.query(`SHOW COLUMNS FROM ${table} LIKE '${column}'`);
    if (!found.length) await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    // A separate statement: TiDB cannot add a column and its foreign key in one go
    const [linked] = parent ? await db.query(
      `SELECT 1 FROM information_schema.key_column_usage WHERE table_schema = DATABASE()
       AND table_name = ? AND column_name = ? AND referenced_table_name = ?`, [table, column, parent]) : [[true]];
    if (!linked.length) await db.query(`ALTER TABLE ${table} ADD FOREIGN KEY (${column}) REFERENCES ${parent}(id) ON DELETE SET NULL`);
  }
  await syncContent(db);
}

module.exports = migrate;

if (require.main === module) {
  (async () => {
    const db = await mysql.createConnection(require('./config/connection'));
    try { await migrate(db); console.log('Database is up to date.'); }
    finally { await db.end(); }
  })().catch(err => { console.error(err.message); process.exit(1); });
}
