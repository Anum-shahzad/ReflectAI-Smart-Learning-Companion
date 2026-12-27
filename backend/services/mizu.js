const { complete } = require('../lib/groq');
const { MIZU_PERSONA } = require('../lib/prompts');

// Only these two reach the AI. Other reactions are written lines in the frontend.
const prompts = {
  eval_result: (d) => `User just submitted an evaluation on "${d.topic}". Average score: ${Math.round((d.accuracy + d.clarity + d.depth) / 3)}/100. React as Mizu in 6 words or fewer. Match the energy to the score: harsh if low, hyped if high, deadpan if mid.`,
  notes_generated: (d) => `User generated notes on "${d.topic}". React as Mizu in 6 words or fewer.`,
};

// Hard safety net: enforce word limit + strip any ellipsis even if the model ignores instructions
function enforceShort(line) {
  if (!line) return line;
  let cleaned = line.replace(/\.\.\.|…/g, '').trim();
  const words = cleaned.split(/\s+/);
  if (words.length > 7) {
    cleaned = words.slice(0, 7).join(' ');
  }
  // Ensure it ends with proper punctuation, not a dangling word
  if (!/[.!?]$/.test(cleaned)) {
    cleaned += '.';
  }
  return cleaned;
}

async function react(trigger, data) {
  const raw = await complete({
    messages: [{ role: 'system', content: MIZU_PERSONA }, { role: 'user', content: prompts[trigger](data) }],
    temperature: 0.85,
    max_tokens: 400,
  });
  return enforceShort(raw);
}

module.exports = { react };
