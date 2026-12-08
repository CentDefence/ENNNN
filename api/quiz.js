// Генерація тесту за темою від AI. Повертає перевірений JSON з питаннями (4 варіанти, одна правильна).
const rateLimit = require('./_rate-limit');
const { generate, allow, fail } = require('./_gemini');
const SYSTEM = [
  'You are an experienced English teacher who writes multiple-choice tests for Ukrainian school students.',
  'Return ONLY valid JSON, no markdown, in exactly this shape:',
  '{"title": string, "level": "A1"|"A2"|"B1"|"B2"|"C1", "questions": [{"q": string, "options": [string, string, string, string], "answer": 0, "explanation": string}]}.',
  'Rules: every question has exactly 4 different options and exactly ONE correct option; "answer" is the index 0-3 of the correct option;',
  'spread the correct answers across positions; questions and options are in English (gap-fill sentences with ___ , or vocabulary / usage questions);',
  'match the requested level and stay strictly on the requested topic; no "all of the above" or "none of the above" options; no duplicate questions;',
  'double-check that the marked answer is really correct and that the other three are really wrong;',
  '"explanation" is ONE short sentence in Ukrainian explaining the rule; "title" is a short English title of the test (max 6 words).',
].join(' ');

function parse(text) {
  const t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('no json');
  return JSON.parse(t.slice(a, b + 1));
}
const clip = (s, n) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);
function clean(d) {
  const out = [];
  for (const q of (d && d.questions) || []) {
    if (!q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length !== 4 || !q.options.every((o) => typeof o === 'string' && o.trim())) continue;
    const opts = q.options.map((o) => clip(o, 120));
    if (new Set(opts.map((o) => o.toLowerCase())).size !== 4) continue;
    const a = Number(q.answer);
    if (!Number.isInteger(a) || a < 0 || a > 3) continue;
    out.push({ q: clip(q.q, 300), options: opts, answer: a, explanation: clip(q.explanation || '', 300) });
  }
  return out.slice(0, 15);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  try {
    if (!await allow(rateLimit, ip, 'quiz', 20, 3600)) return res.status(429).json({ error: 'Забагато тестів за годину. Спробуйте пізніше.' });
    const { topic, level, count } = req.body || {};
    if (typeof topic !== 'string' || !topic.trim() || topic.length > 600) return res.status(400).json({ error: 'Вкажіть тему тесту' });
    const lv = /^(A1|A2|B1|B2|C1)$/.test(level) ? level : '';
    const n = Number.isInteger(count) && count >= 3 && count <= 15 ? count : 0;
    const prompt = 'Student request / topic: ' + topic.trim() + '\n'
      + 'Level: ' + (lv || 'use the level from the request, otherwise B1') + '\n'
      + 'Number of questions: ' + (n || 'use the number from the request, otherwise 5 (maximum 15)');
    let qs = [], d = null;
    for (let i = 0; i < 2 && qs.length < 3; i++) {
      try { d = parse(await generate({ system: SYSTEM, contents: [{ role: 'user', parts: [{ text: prompt }] }], max: 10000, level: 'low', json: true })); qs = clean(d); }
      catch (e) { if (e.status) throw e; }
    }
    if (qs.length < 3) throw fail(502, 'AI не зміг скласти тест. Спробуйте іншу тему.');
    if (n && qs.length > n) qs = qs.slice(0, n);
    return res.status(200).json({ title: clip(d.title || 'AI Test', 60), level: lv || (/^(A1|A2|B1|B2|C1)$/.test(d.level) ? d.level : ''), questions: qs });
  } catch (e) { return res.status(e.status || 503).json({ error: e.status ? e.message : 'Помилка сервера' }); }
};
