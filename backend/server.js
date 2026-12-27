require('dotenv').config();

const secret = process.env.JWT_SECRET || '';
if (!secret || (process.env.NODE_ENV === 'production' && secret.length < 32)) {
  console.error('Set JWT_SECRET in .env (at least 32 random characters in production).');
  process.exit(1);
}
if (secret.length < 32) console.warn('JWT_SECRET is short. Use 32+ random characters before deploying.');
const app = require('./app');
const db = require('./config/db');
const PORT = process.env.PORT || 5001;

// Fail early with a clear message if the database is missing the latest changes
db.query('SELECT u.token_version, e.rubric_hash FROM users u LEFT JOIN evaluations e ON e.user_id = u.id LEFT JOIN exercise_help h ON h.user_id = u.id LIMIT 1')
  .then(() => app.listen(PORT, () => {
    console.log(`\n🚀  ReflectAI backend running on http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  }))
  .catch((err) => {
    console.error('Database not ready:', err.message);
    console.error('Start MySQL, then run: npm run db:migrate (or db:setup for an empty database)');
    process.exit(1);
  });
