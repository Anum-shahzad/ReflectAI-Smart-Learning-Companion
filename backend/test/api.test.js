// API tests against a throwaway MySQL database and a fake AI. MySQL must be running.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
require('dotenv').config();

const DB = `reflectai_test_${process.pid}`;
Object.assign(process.env, { NODE_ENV: 'test', DB_NAME: DB, JWT_SECRET: 'test-secret-test-secret-test-secret', GROQ_API_KEY: 'fake' });

let aiReply;
const fakeAI = http.createServer((req, res) => {
  req.resume().on('end', () => {
    res.setHeader('content-type', 'application/json');
    if (aiReply === null) { res.statusCode = 400; return res.end('{"error":{"message":"SECRET provider detail"}}'); }
    res.end(JSON.stringify({ choices: [{ message: { content: aiReply } }] }));
  });
});

let admin, server, db, base;

test.before(async () => {
  const mysql = require('mysql2/promise');
  const { database, ...connection } = require('../config/connection');
  admin = await mysql.createConnection({ ...connection, multipleStatements: true });
  await admin.query(`CREATE DATABASE \`${DB}\``);
  await admin.changeUser({ database: DB });
  const schema = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8').replace(/^(CREATE DATABASE|USE)\b.*;/gm, '');
  await admin.query(schema);
  await require('../migrate')(admin);
  await admin.query(`
    INSERT INTO lectures (id, language_id, title, order_number) VALUES (1, 1, 'Intro', 1);
    INSERT INTO lecture_content (lecture_id, content) VALUES (1, 'Hello');
    INSERT INTO quizzes (id, lecture_id) VALUES (1, 1);
    INSERT INTO quiz_questions (id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (1, 1, 'q', 'a', 'b', 'c', 'd', 'B');`);

  await new Promise(r => fakeAI.listen(0, r));
  process.env.GROQ_BASE_URL = `http://localhost:${fakeAI.address().port}`;
  db = require('../config/db');
  server = require('../app').listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

test.after(async () => {
  server?.close();
  fakeAI.close();
  await db?.end();
  await admin?.query(`DROP DATABASE IF EXISTS \`${DB}\``);
  await admin?.end();
});

async function call(method, url, { body, cookie, origin } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie && { cookie }), ...(origin && { origin }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
}
const signUp = async (email) => (await call('POST', '/auth/register', { body: { name: 'T', email, password: 'password123' } })).cookie;
const count = async (table) => (await admin.query(`SELECT COUNT(*) AS n FROM ${table}`))[0][0].n;

let me, other;

test('register, validation and duplicate email', async () => {
  me = await signUp('me@test.dev');
  other = await signUp('other@test.dev');
  assert.ok(me && other);
  assert.strictEqual((await call('POST', '/auth/register', { body: { name: 'T', email: 'me@test.dev', password: 'password123' } })).status, 409);
  const short = await call('POST', '/auth/register', { body: { name: 'T', email: 'x@test.dev', password: 'short' } });
  assert.strictEqual(short.status, 400);
  assert.match(short.body.error, /password/);
});

test('protected routes, foreign origins and bad ids are refused', async () => {
  assert.strictEqual((await call('GET', '/notes')).status, 401);
  assert.strictEqual((await call('POST', '/chat/conversations', { cookie: me, origin: 'http://evil.example' })).status, 403);
  assert.strictEqual((await call('GET', '/notes/abc', { cookie: me })).status, 400);
});

test('evaluation is saved only when the AI answer is valid', async () => {
  const body = { topic: 'Functions', explanation: 'A function is a reusable block of code' };
  aiReply = '{"accuracy": 900}';
  assert.strictEqual((await call('POST', '/evaluate', { cookie: me, body })).status, 502);
  assert.strictEqual(await count('evaluations'), 0);
  aiReply = JSON.stringify({ accuracy: 60, clarity: 70, depth: 80, missing_concepts: [], misconceptions: [], coverage: [], academic_feedback: 'ok', revision_notes: [] });
  assert.strictEqual((await call('POST', '/evaluate', { cookie: me, body })).status, 200);
  assert.strictEqual(await count('evaluations'), 1);
});

test('chat saves both messages, hides provider errors and checks ownership', async () => {
  aiReply = null;
  const failed = await call('POST', '/chat', { cookie: me, body: { message: 'hi' } });
  assert.strictEqual(failed.status, 502);
  assert.doesNotMatch(failed.body.error, /SECRET/);
  assert.strictEqual(await count('chat_conversations'), 0);

  aiReply = 'hello';
  const sent = await call('POST', '/chat', { cookie: me, body: { message: 'hi' } });
  assert.strictEqual(sent.status, 200);
  assert.strictEqual(await count('chatbot_history'), 2);
  const theirs = await call('GET', `/chat/history?conversation_id=${sent.body.conversation_id}`, { cookie: other });
  assert.strictEqual(theirs.status, 404);
});

test('quiz submission is all or nothing, and analytics count it once', async () => {
  // Make the second write fail, then check that the first one was undone
  await admin.query('ALTER TABLE user_progress ADD CONSTRAINT boom CHECK (score IS NULL)');
  assert.strictEqual((await call('POST', '/paths/quiz/1/submit', { cookie: me, body: { answers: { 1: 'B' } } })).status, 500);
  assert.strictEqual(await count('quiz_results'), 0);
  await admin.query('ALTER TABLE user_progress DROP CONSTRAINT boom');

  await call('POST', '/paths/quiz/1/submit', { cookie: me, body: { answers: { 1: 'A' } } });
  await call('POST', '/paths/quiz/1/submit', { cookie: me, body: { answers: { 1: 'B' } } });
  await call('POST', '/paths/quiz/1/submit', { cookie: me, body: { answers: { 1: 'A' } } });
  const { body } = await call('GET', '/analytics?tzOffset=-300', { cookie: me });
  assert.deepStrictEqual(body.quizzes, { quizzes_taken: 1, attempts: 3, avg_quiz_score: 100, best_quiz_score: 100 });
  assert.strictEqual(body.progress.lectures_completed, 1);
  assert.strictEqual(body.activity.length, 7);
});

test('signing out ends the session', async () => {
  assert.strictEqual((await call('POST', '/auth/logout', { cookie: me })).status, 200);
  assert.strictEqual((await call('GET', '/auth/me', { cookie: me })).status, 401);
});
