const evaluations = require('../repositories/evaluations');
const { complete } = require('../lib/groq');
const { parseEvaluation } = require('../lib/ai');
const { evaluationPrompt } = require('../lib/prompts');
const { AppError, notFound } = require('../lib/errors');

async function askAI(topic, explanation) {
  // One retry, because a model occasionally returns a malformed answer
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await complete({
      messages: [{ role: 'user', content: evaluationPrompt(topic, explanation) }],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });
    try {
      return parseEvaluation(raw);
    } catch (err) {
      console.error('Unusable evaluation:', err.message);
    }
  }
  throw new AppError(502, 'The AI could not answer just now. Please try again.');
}

async function evaluate(userId, { topic, explanation }) {
  const result = await askAI(topic, explanation);
  const id = await evaluations.create(userId, topic, explanation, result);
  return { id, ...result };
}

async function detail(userId, id) {
  const row = await evaluations.find(userId, id);
  if (!row) throw notFound('Evaluation');
  let feedback = {};
  try { feedback = JSON.parse(row.feedback || '{}'); } catch { /* old rows may hold plain text */ }
  return { ...row, ...feedback };
}

module.exports = { evaluate, detail, history: evaluations.list };
