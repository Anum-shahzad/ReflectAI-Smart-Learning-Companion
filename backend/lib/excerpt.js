// Lectures are long. Send the tutor the introduction plus the sections closest to the question.
const words = (text) => new Set(String(text).toLowerCase().match(/[a-z0-9_]{3,}/g) || []);
const COMMON = new Set(['the', 'and', 'for', 'what', 'how', 'why', 'this', 'that', 'with', 'does', 'can', 'are', 'you', 'explain', 'about']);

function relevantExcerpt(content = '', question = '', limit = 6000) {
  if (content.length <= limit) return content;
  const sections = content.split(/\n(?=#{1,3} )/);
  const asked = [...words(question)].filter(w => !COMMON.has(w));
  const ranked = sections.map((text, i) => {
    const heading = words(text.split('\n', 1)[0]);
    const body = words(text);
    return { i, text, score: (i === 0 ? 1000 : 0) + asked.reduce((n, w) => n + (heading.has(w) ? 3 : 0) + (body.has(w) ? 1 : 0), 0) };
  }).sort((a, b) => b.score - a.score || a.i - b.i);

  const chosen = [];
  let size = 0;
  for (const s of ranked) {
    const room = limit - size;
    if (room < 200) break;
    chosen.push({ i: s.i, text: s.text.slice(0, room) });
    size += Math.min(s.text.length, room);
  }
  return chosen.sort((a, b) => a.i - b.i).map(s => s.text).join('\n');
}

module.exports = { relevantExcerpt };
