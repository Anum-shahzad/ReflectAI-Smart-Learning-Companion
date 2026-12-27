// The learning loop end to end: find a lecture, practise, get feedback, ask Mizu, see what to do next.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
require('dotenv').config();

const DB = `reflectai_flow_${process.pid}`;
Object.assign(process.env, { NODE_ENV: 'test', DB_NAME: DB, JWT_SECRET: 'test-secret-test-secret-test-secret', GROQ_API_KEY: 'fake' });

const sent = []; // what was sent to the AI
let aiReply;
const fakeAI = http.createServer((req, res) => {
  let body = '';
  req.on('data', d => { body += d; }).on('end', () => {
    sent.push(JSON.parse(body));
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ choices: [{ message: { content: aiReply } }] }));
  });
});

let admin, server, db, base, me, other, exercises;
const course = require('../content/python');
const lecture = course.lectures[0];

test.before(async () => {
  const mysql = require('mysql2/promise');
  const { database, ...connection } = require('../config/connection');
  admin = await mysql.createConnection({ ...connection, multipleStatements: true });
  await admin.query(`CREATE DATABASE \`${DB}\` CHARACTER SET utf8mb4`);
  await admin.changeUser({ database: DB });
  await admin.query(fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8').replace(/^(CREATE DATABASE|USE)\b.*;/gm, ''));
  await admin.query(`
    INSERT INTO lectures (id, language_id, title, order_number) VALUES (1, 1, ?, 1), (2, 1, 'Sockets', 2);
    INSERT INTO lecture_content (lecture_id, content) VALUES (1, '# Variables\nA variable is a name.'), (2, '# Sockets\nA socket is 100% an endpoint.');`, [lecture.title]);
  const migrate = require('../migrate');
  await migrate(admin);
  await migrate(admin); // running it again changes nothing

  await new Promise(r => fakeAI.listen(0, r));
  process.env.GROQ_BASE_URL = `http://localhost:${fakeAI.address().port}`;
  db = require('../config/db');
  server = require('../app').listen(0);
  base = `http://localhost:${server.address().port}/api`;
  const signUp = async (email) => (await call('POST', '/auth/register', { body: { name: 'T', email, password: 'password123' }, cookie: null })).cookie;
  me = await signUp('me@test.dev');
  other = await signUp('other@test.dev');
});

test.after(async () => {
  server?.close();
  fakeAI.close();
  await db?.end();
  await admin?.query(`DROP DATABASE IF EXISTS \`${DB}\``);
  await admin?.end();
});

async function call(method, url, { body, cookie = me } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
}
const stored = async (id) => JSON.parse((await admin.query('SELECT data FROM exercises WHERE id = ?', [id]))[0][0].data);
const nextDay = () => admin.query(`
  UPDATE exercise_attempts SET created_at = created_at - INTERVAL 2 DAY;
  UPDATE exercise_help SET created_at = created_at - INTERVAL 2 DAY;
  UPDATE evaluations SET created_at = created_at - INTERVAL 2 DAY;`);

test('a new student has no progress, only labelled starting points', async () => {
  const { body } = await call('GET', '/learning/overview');
  assert.deepStrictEqual(body.mastery, []);
  assert.deepStrictEqual(body.recommendations.map(r => r.type), ['start']);
});

test('search, filters and bookmarks', async () => {
  const found = (await call('GET', '/paths/search?q=socket')).body;
  assert.deepStrictEqual([found.total, found.results[0].id], [1, 2]);
  assert.strictEqual((await call('GET', '/paths/search?q=100%25')).body.total, 1);
  assert.strictEqual((await call('GET', '/paths/search?q=_')).body.total, 0); // wildcards are taken literally
  assert.strictEqual((await call('GET', '/paths/search?difficulty=advanced')).body.total, 0);

  assert.strictEqual((await call('PUT', '/paths/lecture/2/bookmark')).status, 200);
  assert.strictEqual((await call('PUT', '/paths/lecture/2/bookmark')).status, 200);
  assert.strictEqual((await call('GET', '/paths/search?bookmarked=1')).body.total, 1);
  assert.strictEqual((await call('GET', '/paths/search?bookmarked=1', { cookie: other })).body.total, 0);
  assert.strictEqual((await call('GET', '/paths/lecture/2')).body.lecture.bookmarked, 1);
  await call('DELETE', '/paths/lecture/2/bookmark');
  assert.strictEqual((await call('GET', '/paths/search?bookmarked=1')).body.total, 0);
  assert.strictEqual((await call('PUT', '/paths/lecture/999/bookmark')).status, 404);
});

test('exercises never send the answer before it is earned', async () => {
  exercises = (await call('GET', '/learning/lecture/1/exercises')).body.exercises;
  assert.strictEqual(exercises.length, lecture.exercises.length);
  for (const e of exercises) for (const secret of ['answer', 'explanation', 'solution']) assert.ok(!(secret in e));

  const mcq = exercises.find(e => e.type === 'mcq');
  const data = await stored(mcq.id);
  assert.strictEqual(data.options[data.answer], '_total2');
  const wrong = await call('POST', `/learning/exercises/${mcq.id}/attempt`, { body: { choice: (data.answer + 1) % 4 } });
  assert.deepStrictEqual([wrong.body.score, wrong.body.counted, 'explanation' in wrong.body], [0, true, false]);
  const retry = await call('POST', `/learning/exercises/${mcq.id}/attempt`, { body: { choice: data.answer } });
  assert.deepStrictEqual([retry.body.correct, retry.body.counted], [true, false]);
  assert.strictEqual((await call('POST', `/learning/exercises/${mcq.id}/attempt`, { body: {} })).status, 400);
});

test('seeing the solution first means the attempt is practice only', async () => {
  const item = exercises.find(e => e.type === 'output');
  const { solution } = (await call('POST', `/learning/exercises/${item.id}/reveal`)).body;
  const res = await call('POST', `/learning/exercises/${item.id}/attempt`, { body: { output: solution } });
  assert.deepStrictEqual([res.body.correct, res.body.counted], [true, false]);
});

const graded = (verdicts, explanation) => JSON.stringify({
  criteria: verdicts.map((verdict, i) => ({ id: i + 1, verdict, evidence: verdict === 'missing' ? '' : explanation })),
  clarity: 4, misconceptions: [], academic_feedback: 'Good start.', revision_notes: ['Review conversion'],
});
const explanation = 'A variable is a name that refers to a stored value.';

test('a lecture without exercises gets checked questions, made once', async () => {
  const draft = (n) => ({ type: 'mcq', concept: 'sockets', difficulty: 'beginner', prompt: `Q${n}`, options: ['right', 'w1', 'w2', 'w3'], answer: 0, explanation: 'because', hint: 'think' });
  const answers = (choices) => JSON.stringify({ answers: choices.map((choice, i) => ({ id: i + 1, choice })) });
  assert.deepStrictEqual((await call('GET', '/learning/lecture/2/exercises')).body.exercises, []);
  const original = fakeAI.listeners('request')[0];
  const replies = [JSON.stringify({ exercises: [1, 2, 3, 4].map(draft) }), answers([0, 0, 0, 2])];
  fakeAI.removeAllListeners('request');
  fakeAI.on('request', (req, res) => { aiReply = replies.shift(); original(req, res); });
  const calls = sent.length;
  const [a, b] = await Promise.all([call('POST', '/learning/lecture/2/exercises'), call('POST', '/learning/lecture/2/exercises', { cookie: other })]);
  fakeAI.removeAllListeners('request');
  fakeAI.on('request', original);
  assert.deepStrictEqual([a.body.exercises.length, b.body.exercises.length, sent.length - calls], [3, 3, 2]); // the disputed one is dropped
  assert.ok(!sent.at(-1).messages[0].content.includes('"answer"'));
  assert.ok(a.body.exercises.every(e => !('answer' in e)));
  const data = await stored(a.body.exercises[0].id);
  assert.strictEqual(data.options[data.answer], 'right');
  assert.strictEqual((await call('POST', '/learning/lecture/999/exercises')).status, 404);
});

test('evaluation uses the lecture objectives and repeats give the same result', async () => {
  const shown = (await call('GET', '/evaluate/rubric/1')).body;
  assert.deepStrictEqual(shown, { source: 'authored', objectives: lecture.objectives.map(o => o.objective) });

  aiReply = graded(['met', 'missing', 'missing'], explanation);
  const first = (await call('POST', '/evaluate', { body: { lecture_id: 1, explanation } })).body;
  assert.deepStrictEqual([first.depth, first.accuracy, first.grounded, first.counted], [33, 100, true, true]);
  const request = sent.at(-1);
  assert.strictEqual(request.temperature, 0);
  assert.ok(request.messages[0].content.includes(lecture.objectives[0].reference));
  assert.strictEqual(request.messages[1].content, explanation);

  const calls = sent.length;
  const again = (await call('POST', '/evaluate', { body: { lecture_id: 1, explanation: `  ${explanation.toUpperCase()} ` } })).body;
  assert.deepStrictEqual([again.id, again.repeated, sent.length], [first.id, true, calls]);
  assert.strictEqual((await call('GET', `/evaluate/${first.id}`, { cookie: other })).status, 404);
  assert.strictEqual((await call('POST', '/evaluate', { body: { lecture_id: 999, explanation } })).status, 404);
  assert.strictEqual((await call('POST', '/evaluate', { body: { explanation } })).status, 400);
});

test('a lecture without objectives gets them once, marked as generated', async () => {
  let calls = sent.length;
  const objectives = [{ objective: 'Define a socket', reference: 'An endpoint.' }, { objective: 'Name its use', reference: 'Networking.' }];
  const server = fakeAI.listeners('request')[0];
  fakeAI.removeAllListeners('request');
  let replies = [JSON.stringify({ objectives }), graded(['met', 'met'], explanation), graded(['partial', 'missing'], explanation)];
  fakeAI.on('request', (req, res) => { aiReply = replies.shift(); server(req, res); });
  const first = (await call('POST', '/evaluate', { body: { lecture_id: 2, explanation } })).body;
  await call('POST', '/evaluate', { cookie: other, body: { lecture_id: 2, explanation } });
  fakeAI.removeAllListeners('request');
  fakeAI.on('request', server);
  assert.strictEqual(first.rubric_source, 'generated');
  assert.strictEqual(sent.length - calls, 3); // one rubric, two gradings
});

test('mastery, weak points and recommendations follow the evidence', async () => {
  const { body } = await call('GET', '/learning/overview');
  const first = body.mastery.find(m => m.lectureId === 1);
  assert.strictEqual(first.evidence, 4); // one counted exercise (1) and one evaluation (3)
  assert.strictEqual(first.status, 'needs_review');
  assert.ok(first.weak.includes('variable naming') && first.weak.includes(lecture.objectives[1].objective));
  assert.strictEqual(body.recommendations[0].lecture_id, 1);
  assert.strictEqual(first.improvement, null);
  assert.deepStrictEqual((await call('GET', '/learning/overview', { cookie: other })).body.mastery.map(m => m.lectureId), [2]);

  await nextDay();
  for (const e of exercises.filter(x => x.type !== 'output')) {
    const data = await stored(e.id);
    const res = await call('POST', `/learning/exercises/${e.id}/attempt`, { body: { choice: data.answer } });
    assert.strictEqual(res.body.counted, true);
  }
  const after = (await call('GET', '/learning/overview')).body.mastery.find(m => m.lectureId === 1);
  assert.ok(after.score > first.score);
  assert.ok(after.improvement.to > after.improvement.from);
});

test('Mizu is told the lecture, the weak points and the exercise, but not the answer', async () => {
  aiReply = 'Think about the first character.';
  const item = exercises.find(e => e.type === 'mcq');
  const res = await call('POST', '/chat', { body: { message: 'Why is my name invalid?', lecture_id: 1, exercise_id: item.id } });
  assert.strictEqual(res.status, 200);
  const system = sent.at(-1).messages[0].content;
  assert.ok(system.includes('A variable is a name.') && system.includes(lecture.title) && system.includes(lecture.objectives[1].objective));
  assert.ok(system.includes('hints only'));
  assert.ok(!system.includes(lecture.exercises[0].explanation));

  // The lecture stays with the conversation, whatever the browser sends later
  await call('POST', '/chat', { body: { message: 'And now?', conversation_id: res.body.conversation_id, lecture_id: 2 } });
  assert.ok(sent.at(-1).messages[0].content.includes(`CURRENT LECTURE: ${lecture.title}`));
  await call('POST', '/chat', { body: { message: 'Fresh chat', lecture_id: 1 } });
  assert.ok(sent.at(-1).messages[0].content.includes('Why is my name invalid?'));

  assert.strictEqual((await call('GET', '/chat/conversations?lecture_id=1')).body.conversations.length, 2);
  assert.strictEqual((await call('GET', '/chat/conversations?lecture_id=1', { cookie: other })).body.conversations.length, 0);
  assert.strictEqual((await call('POST', '/chat', { body: { message: 'x', lecture_id: 2, exercise_id: item.id } })).status, 404);
});
