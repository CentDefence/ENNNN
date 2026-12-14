// Генерація матеріалів до уроку за темою: конспект, завдання, презентація, план. Лише Gemini на сервері.
const rateLimit = require('./_rate-limit');
const auth = require('./_auth');
const { generate, allow, fail } = require('./_gemini');
const BASE = 'You are an experienced English teacher preparing materials for Ukrainian school students. Explanations are in Ukrainian; every English example, word or phrase stays in English with a short Ukrainian translation. Stay strictly on the requested topic and CEFR level. Be accurate and concrete.';
const MARK = ' Use ONLY this plain markup: first line "# Title"; sections "## Heading"; bullets "- "; key terms in **bold**; example sentences as separate lines starting with "> " (English — Ukrainian). No tables, code blocks, emojis or HTML.';
const MODES = {
  lesson: BASE + ' Write a lesson explanation: goal, key rules with examples, common mistakes, short summary.' + MARK,
  tasks: BASE + ' Write 12-15 practice tasks in 3-4 sections (gap-fill with ___, choose the correct option written as (a/b/c), translation, error correction). Number every task like "- 1. ...". Finish with a final section exactly titled "## Відповіді" containing all answers.' + MARK,
  plan: BASE + ' Write a lesson plan for a teacher (one lesson, 45-60 minutes): "## Мета", "## Матеріали", "## Етапи" (each stage as a bullet with minutes), "## Домашнє завдання".' + MARK,
  slides: BASE + ' Create a presentation for the lesson. Return ONLY valid JSON, no markdown: {"title": string, "slides": [{"title": string, "bullets": [string], "note": string}]}. 7-9 slides: title, goals, explanation, rules, examples, practice, summary. 2-5 short bullets per slide; "note" is one short teacher tip in Ukrainian.',
};
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  try {
    if (!await allow(rateLimit, auth.ip(req), 'lesson', 20, 3600)) return res.status(429).json({ error: 'Забагато запитів за годину. Спробуйте пізніше.' });
    const { topic, level, type } = req.body || {};
    if (typeof topic !== 'string' || !topic.trim() || topic.length > 400) return res.status(400).json({ error: 'Вкажіть тему уроку' });
    if (!Object.prototype.hasOwnProperty.call(MODES, type)) return res.status(400).json({ error: 'bad type' });
    const lv = /^(A1|A2|B1|B2|C1)$/.test(level) ? level : 'B1';
    const prompt = 'Lesson topic: ' + topic.trim() + '\nLevel: ' + lv;
    let raw = '';
    for (let i = 0; i < 2 && !raw; i++) {
      try { raw = await generate({ system: MODES[type], contents: [{ role: 'user', parts: [{ text: prompt }] }], max: 9000, level: 'low', json: type === 'slides' }); }
      catch (e) { if (e.status) throw e; }
    }
    raw = String(raw).trim().replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
    if (type === 'slides') {
      let d; try { d = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch { throw fail(502, 'AI не зміг скласти презентацію. Спробуйте ще раз.'); }
      const slides = (Array.isArray(d.slides) ? d.slides : []).slice(0, 12).map((s) => ({ title: clip(s && s.title, 80), bullets: (Array.isArray(s && s.bullets) ? s.bullets : []).slice(0, 6).map((b) => clip(b, 160)).filter(Boolean), note: clip(s && s.note, 200) })).filter((s) => s.title);
      if (slides.length < 3) throw fail(502, 'AI не зміг скласти презентацію. Спробуйте ще раз.');
      return res.status(200).json({ type, title: clip(d.title || topic, 80), slides });
    }
    if (!raw) throw fail(502, 'AI не зміг скласти матеріал. Спробуйте іншу тему.');
    const m = raw.match(/^#\s+(.+)\n?/);
    const title = m ? clip(m[1], 80) : clip(topic, 80), text = (m ? raw.slice(m[0].length) : raw).trim();
    return res.status(200).json({ type, title, text: text.slice(0, 20000) });
  } catch (e) { return res.status(e.status || 503).json({ error: e.status ? e.message : 'Помилка сервера' }); }
};
