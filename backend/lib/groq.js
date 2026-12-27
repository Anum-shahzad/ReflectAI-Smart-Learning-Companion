const Groq = require('groq-sdk');
const GROQ_MODEL = require('../config/model');
const { AppError } = require('./errors');
const { replyText } = require('./ai');

// Returns the model's text. Provider details are logged, never passed on to the user.
async function complete(options) {
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const response = await groq.chat.completions.create({ model: GROQ_MODEL, reasoning_effort: 'low', ...options });
    return replyText(response);
  } catch (err) {
    console.error('AI error:', err.message);
    if (err.status === 429) throw new AppError(429, 'The AI is busy. Try again in a minute.');
    throw new AppError(502, 'The AI could not answer just now. Please try again.');
  }
}

// Asks for JSON and checks it. One retry, because a model occasionally returns a malformed answer.
async function completeJSON(messages, parse, temperature = 0) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await complete({ messages, temperature, response_format: { type: 'json_object' } });
    try {
      return parse(raw);
    } catch (err) {
      console.error('Unusable AI answer:', err.message);
    }
  }
  throw new AppError(502, 'The AI could not answer just now. Please try again.');
}

module.exports = { complete, completeJSON };
