// Конспект за темою від AI. Повертає { title, text } у простій розмітці (# / ## / - / > / **).
const rateLimit = require('./_rate-limit');
const { generate, allow, fail } = require('./_gemini');
const SYSTEM = [
  'You write study notes (конспекти) for Ukrainian school students who learn English.',
  'Explanations are in Ukrainian; every English example, word or phrase stays in English with a short Ukrainian translation.',
  'Make the notes clear, well structured, easy to memorize and grammatically accurate. Stay strictly on the requested topic.',
  'Use ONLY this plain markup: the first line is "# Title" (short); sections are "## Heading"; bullet points start with "- ";',
  'key terms and rules are wrapped in **bold**; example sentences are separate lines starting with "> " (English sentence — Ukrainian translation);',
  'you may end with one line "> Порада: ..." with a memory trick or common mistake.',
  'No tables, no code blocks, no emojis, no HTML, no other markdown. Follow the requested length.',
].join(' ');
const clip = (s, n) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  try {
    if (!await allow(rateLimit, ip, 'notes', 20, 3600)) return res.status(429).json({ error: 'Забагато конспектів за годину. Спробуйте пізніше.' });
    const { topic, level, size, unit } = req.body || {};
    if (typeof topic !== 'string' || !topic.trim() || topic.length > 600) return res.status(400).json({ error: 'Вкажіть тему конспекту' });
    const lv = /^(A1|A2|B1|B2|C1)$/.test(level) ? level : '';
    const n = Number.isFinite(+size) ? Math.round(+size) : 0;
    let len = 'Length: choose a sensible length, about 150-300 words.';
    if (n > 0 && unit === 'lines') len = 'Length: about ' + Math.min(Math.max(n, 5), 60) + ' lines in total (every heading, bullet, example and paragraph line counts as one line).';
    else if (n > 0) len = 'Length: about ' + Math.min(Math.max(n, 30), 1500) + ' words.';
    const prompt = 'Topic: ' + topic.trim() + '\nLevel: ' + (lv || 'B1 unless the topic says otherwise') + '\n' + len;
    let raw = '';
    for (let i = 0; i < 2 && !raw; i++) {
      try { raw = await generate({ system: SYSTEM, contents: [{ role: 'user', parts: [{ text: prompt }] }], max: 7000, level: 'low' }); }
      catch (e) { if (e.status) throw e; }
    }
    raw = String(raw).trim().replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
    if (!raw) throw fail(502, 'AI не зміг скласти конспект. Спробуйте іншу тему.');
    let title = clip(topic, 60), text = raw;
    const m = raw.match(/^#\s+(.+)\n?/);
    if (m) { title = clip(m[1], 80); text = raw.slice(m[0].length).trim(); }
    if (!text) throw fail(502, 'AI не зміг скласти конспект. Спробуйте іншу тему.');
    return res.status(200).json({ title, text: text.slice(0, 20000) });
  } catch (e) { return res.status(e.status || 503).json({ error: e.status ? e.message : 'Помилка сервера' }); }
};
