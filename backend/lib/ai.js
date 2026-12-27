// Checks what the model returns before it is saved or shown
const score = (v, name) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) throw new Error(`Bad ${name}`);
  return Math.round(v);
};
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v, max) => {
  if (!Array.isArray(v)) throw new Error('Expected a list');
  return v.map(x => str(x, 300)).filter(Boolean).slice(0, max);
};

function parseEvaluation(raw) {
  const d = JSON.parse(raw);
  if (!Array.isArray(d.coverage)) throw new Error('Bad coverage');
  const feedback = str(d.academic_feedback, 2000);
  if (!feedback) throw new Error('Missing feedback');
  return {
    accuracy: score(d.accuracy, 'accuracy'),
    clarity: score(d.clarity, 'clarity'),
    depth: score(d.depth, 'depth'),
    missing_concepts: list(d.missing_concepts, 6),
    misconceptions: list(d.misconceptions, 4),
    coverage: d.coverage.slice(0, 8).map(c => {
      const concept = str(c?.concept, 120);
      if (!concept || !['covered', 'partial', 'missing'].includes(c.status)) throw new Error('Bad coverage item');
      return { concept, percentage: score(c.percentage, 'percentage'), status: c.status };
    }),
    academic_feedback: feedback,
    revision_notes: list(d.revision_notes, 6),
  };
}

const replyText = (response) => {
  const content = response.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error('Empty AI reply');
  return content;
};

module.exports = { parseEvaluation, replyText };
