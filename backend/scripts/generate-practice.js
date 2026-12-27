// Makes practice for every lecture that has none, so students never wait. Safe to stop and run again.
require('dotenv').config();
const db = require('../config/db');
const repo = require('../repositories/practice');
const { generate } = require('../services/generate');

const wait = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const todo = await repo.lecturesWithoutPractice();
  console.log(`${todo.length} lectures need practice.`);
  let failed = 0;
  for (const [i, lecture] of todo.entries()) {
    for (let attempt = 1; ; attempt++) {
      try {
        await generate(lecture.id);
        console.log(`${i + 1}/${todo.length} ${lecture.language}: ${lecture.title}`);
        break;
      } catch (err) {
        if (err.status !== 429) { failed++; console.log(`skipped ${lecture.title}: ${err.message}`); break; }
        if (attempt === 5) throw new Error('Still rate limited. Your Groq quota may be used up; run this again later.');
        await wait(60000);
      }
    }
  }
  console.log(failed ? `Done, ${failed} skipped. Run again to retry them.` : 'Done.');
})().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(() => db.end());
