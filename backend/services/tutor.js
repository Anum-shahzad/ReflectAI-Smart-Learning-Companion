// Builds what Mizu is told about the lecture and the student. Read from the database, never from the browser.
const chat = require('../repositories/chat');
const rubrics = require('../repositories/rubrics');
const practiceRepo = require('../repositories/practice');
const practice = require('./practice');
const progress = require('./progress');
const { relevantExcerpt } = require('../lib/excerpt');
const { TUTOR_RULES } = require('../lib/prompts');
const { notFound } = require('../lib/errors');

async function context(userId, { lectureId, exerciseId, question, conversationId }) {
  const overview = await progress.overview(userId);
  if (!lectureId) {
    const weak = overview.mastery.filter(m => m.status === 'needs_review').slice(0, 3)
      .map(m => `${m.language}: ${m.title} (${m.score}%${m.weak.length ? `; ${m.weak.join(', ')}` : ''})`);
    return weak.length ? `${TUTOR_RULES}\n\nSTUDENT RECORD - topics currently needing review:\n${weak.join('\n')}` : '';
  }

  const lecture = await rubrics.lecture(lectureId);
  if (!lecture) return '';
  const [rubric, earlier, exercise] = await Promise.all([
    rubrics.find(lectureId),
    chat.earlierQuestions(userId, lectureId, conversationId),
    exerciseId ? practice.find(exerciseId) : null,
  ]);
  if (exercise && exercise.lecture_id !== lectureId) throw notFound('Exercise');

  const mine = overview.mastery.find(m => m.lectureId === lectureId);
  const record = [
    mine ? `Score on this lecture: ${mine.score}% (${mine.status.replace('_', ' ')}).` : 'No practice results for this lecture yet.',
    mine?.weak.length ? `Has struggled with: ${mine.weak.join('; ')}.` : '',
    earlier.length ? `Earlier questions about this lecture: ${earlier.map(q => JSON.stringify(q)).join(' ')}` : '',
  ].filter(Boolean).join('\n');

  const parts = [TUTOR_RULES, `CURRENT LECTURE: ${lecture.title}`];
  if (rubric) parts.push(`LEARNING OBJECTIVES:\n${JSON.parse(rubric.objectives).map(o => `- ${o.objective}`).join('\n')}`);
  parts.push(`<lecture_excerpt>\n${relevantExcerpt(lecture.content, `${question} ${exercise?.concept || ''}`)}\n</lecture_excerpt>`);
  parts.push(`STUDENT RECORD:\n${record}`);
  if (exercise) {
    const { prompt, code, options, starter } = exercise.data;
    parts.push(`THE STUDENT IS WORKING ON THIS EXERCISE (give hints only):\n${[prompt, code || starter, options?.join(' | ')].filter(Boolean).join('\n')}`);
    // Help with an exercise means the next try is practice, not proof
    await practiceRepo.addHelp(userId, exerciseId);
  }
  return parts.join('\n\n');
}

module.exports = { context };
