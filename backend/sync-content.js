// Loads the authored objectives and exercises in ./content. Safe to run again after editing them.
const crypto = require('crypto');

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
const courses = [require('./content/python'), require('./content/javascript')];

// Fixed, repeatable order so the right option is not always in the same place
function shuffled(exercise) {
  const order = exercise.options.map((text, i) => ({ text, i, key: hash(`${exercise.slug}:${i}`) })).sort((a, b) => a.key.localeCompare(b.key));
  return { options: order.map(o => o.text), answer: order.findIndex(o => o.i === exercise.answer) };
}

async function syncContent(db) {
  for (const course of courses) {
    for (const lecture of course.lectures) {
      const [[found]] = await db.query(
        `SELECT l.id, c.content FROM lectures l JOIN programming_languages p ON p.id = l.language_id
         JOIN lecture_content c ON c.lecture_id = l.id WHERE p.name = ? AND l.title = ?`, [course.language, lecture.title]);
      if (!found) continue; // that course is not seeded here

      await db.query(
        `INSERT INTO lecture_rubrics (lecture_id, source, content_hash, objectives) VALUES (?, 'authored', ?, ?)
         ON DUPLICATE KEY UPDATE source = 'authored', content_hash = VALUES(content_hash), objectives = VALUES(objectives)`,
        [found.id, hash(found.content), JSON.stringify(lecture.objectives)]);

      // Hand-written exercises replace generated ones
      await db.query("UPDATE exercises SET active = FALSE WHERE lecture_id = ? AND slug LIKE 'gen-%'", [found.id]);

      for (const [position, exercise] of lecture.exercises.entries()) {
        const { slug, type, concept, difficulty, ...data } = exercise;
        if (data.options) Object.assign(data, shuffled(exercise));
        data.runtime = course.runtime;
        await db.query(
          `INSERT INTO exercises (lecture_id, slug, type, concept, difficulty, position, data) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE lecture_id = VALUES(lecture_id), type = VALUES(type), concept = VALUES(concept),
             difficulty = VALUES(difficulty), position = VALUES(position), data = VALUES(data), active = TRUE`,
          [found.id, slug, type, concept, difficulty, position, JSON.stringify(data)]);
      }
    }
  }
}

module.exports = syncContent;
module.exports.shuffled = shuffled;
