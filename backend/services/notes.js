const notes = require('../repositories/notes');
const { complete } = require('../lib/groq');
const { NOTES_SYSTEM_PROMPT } = require('../lib/prompts');
const { notFound } = require('../lib/errors');

async function generate(topic) {
  const content = await complete({
    messages: [{ role: 'system', content: NOTES_SYSTEM_PROMPT }, { role: 'user', content: `Generate comprehensive study notes on: ${topic}` }],
    temperature: 0.4,
    max_tokens: 4096,
  });
  return { content, topic };
}

async function get(userId, id) {
  const note = await notes.find(userId, id);
  if (!note) throw notFound('Note');
  return note;
}

async function remove(userId, id) {
  if (!(await notes.remove(userId, id))) throw notFound('Note');
}

module.exports = { generate, get, remove, list: notes.list, save: notes.create };
