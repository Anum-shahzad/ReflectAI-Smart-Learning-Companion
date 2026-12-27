// The rules for what counts as evidence of learning. No database or AI here, so it is easy to test.
const RETRY_GAP = 20 * 60 * 60; // seconds
const WEIGHT = { exercise: 1, quiz: 3, evaluation: 3 };
const MIN_EVIDENCE = 3;

// An attempt counts if the student did not just see the answer: no earlier attempt on the same
// item, and no help on it, in the last 20 hours. `rows` need { key, at, score }.
function markCounted(rows, help = []) {
  const last = new Map();
  return [...rows].sort((a, b) => a.at - b.at).map(row => {
    const previous = last.get(row.key);
    last.set(row.key, row.at);
    const helped = help.some(h => h.key === row.key && h.at <= row.at && row.at - h.at < RETRY_GAP);
    return { ...row, counted: !helped && (previous === undefined || row.at - previous >= RETRY_GAP) };
  });
}

const average = (list, value, weight) => {
  const total = list.reduce((n, x) => n + weight(x), 0);
  return total ? Math.round(list.reduce((n, x) => n + value(x) * weight(x), 0) / total) : null;
};

const status = (score, evidence) => {
  if (evidence < MIN_EVIDENCE) return 'not_enough';
  if (score < 60) return 'needs_review';
  return score >= 80 && evidence >= 4 ? 'strong' : 'developing';
};

// "type conversion" and "Explain type conversion" are one weak point, so keep the shorter
const distinct = (names) => [...new Set(names)].filter((name, _, all) =>
  !all.some(other => other !== name && name.toLowerCase().includes(other.toLowerCase())));

// `events` are counted and uncounted rows with { key, kind, lectureId, at, score, counted, weak: [] }
function lectureMastery(events) {
  const items = new Map();
  for (const e of events.filter(x => x.counted).sort((a, b) => a.at - b.at)) {
    const item = items.get(e.key) || { first: e, attempts: 0 };
    item.latest = e;
    item.attempts += 1;
    items.set(e.key, item);
  }
  const lectures = new Map();
  for (const item of items.values()) {
    const id = item.latest.lectureId;
    if (!lectures.has(id)) lectures.set(id, []);
    lectures.get(id).push(item);
  }
  return [...lectures].map(([lectureId, list]) => {
    const weight = (i) => WEIGHT[i.latest.kind];
    const evidence = list.reduce((n, i) => n + weight(i), 0);
    const score = average(list, i => i.latest.score, weight);
    const repeated = list.filter(i => i.attempts > 1);
    return {
      lectureId, score, evidence,
      status: status(score, evidence),
      // Compares only items tried on two or more separate days
      improvement: repeated.length
        ? { items: repeated.length, from: average(repeated, i => i.first.score, weight), to: average(repeated, i => i.latest.score, weight) }
        : null,
      weak: distinct(list.flatMap(i => i.latest.weak || [])),
      last_at: Math.max(...list.map(i => i.latest.at)),
    };
  });
}

// Plain rules, so every suggestion can say why it is there
function recommend({ lectures, mastery, progress }, limit = 4) {
  const byId = new Map(lectures.map(l => [l.id, l]));
  const scored = new Map(mastery.map(m => [m.lectureId, m]));
  const seen = new Set(progress.map(p => p.lecture_id));
  const picks = [];
  const add = (id, type, reason) => {
    const l = byId.get(id);
    if (l && picks.length < limit && !picks.some(p => p.lecture_id === id)) {
      picks.push({ type, reason, lecture_id: id, title: l.title, language_id: l.language_id, language: l.language });
    }
  };
  const about = (m) => (m.weak.length ? ` Focus on: ${m.weak.slice(0, 2).join(', ')}.` : '');

  const byScore = [...mastery].sort((a, b) => a.score - b.score);
  for (const m of byScore.filter(x => x.status === 'needs_review')) add(m.lectureId, 'review', `You scored ${m.score}% here.${about(m)}`);
  for (const m of byScore.filter(x => x.status === 'developing' && x.score < 80)) add(m.lectureId, 'strengthen', `${m.score}% so far, short of 80%.${about(m)}`);

  const recent = [...progress].sort((a, b) => b.at - a.at);
  for (const p of recent) {
    const m = scored.get(p.lecture_id);
    if (p.completed && (!m || m.status === 'not_enough')) {
      add(p.lecture_id, 'practise', 'Marked complete, but there is not enough practice yet to show you know it.');
    }
  }
  for (const p of recent) if (!p.completed) add(p.lecture_id, 'continue', 'You opened this and have not finished it.');
  for (const p of recent) {
    const l = byId.get(p.lecture_id);
    const next = l && lectures.filter(x => x.language_id === l.language_id && x.order_number > l.order_number && !seen.has(x.id))
      .sort((a, b) => a.order_number - b.order_number)[0];
    if (next) add(next.id, 'next', `Next in ${next.language} after ${l.title}.`);
  }
  // Nothing to go on yet: offer starting points and say so
  if (!progress.length && !mastery.length) {
    const started = new Set();
    for (const l of lectures.filter(x => x.practice).sort((a, b) => a.order_number - b.order_number)) {
      if (!started.has(l.language_id)) add(l.id, 'start', 'A starting point with practice exercises.');
      started.add(l.language_id);
    }
  }
  return picks;
}

module.exports = { RETRY_GAP, MIN_EVIDENCE, markCounted, lectureMastery, recommend };
