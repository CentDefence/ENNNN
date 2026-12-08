// Спільний виклик Gemini для /api/ai і /api/quiz. Ключ лише у змінній середовища GEMINI_API_KEY.
const KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const FALLBACK = 'gemini-3.5-flash-lite';
const fail = (status, message) => Object.assign(new Error(message), { status });

async function generate({ system, contents, max = 4000, level = 'low', json = false }) {
  if (!KEY) throw fail(500, 'GEMINI_API_KEY не задано');
  const body = (model) => {
    const generationConfig = { maxOutputTokens: max };
    if (json) generationConfig.responseMimeType = 'application/json';
    if (/^gemini-3/.test(model)) generationConfig.thinkingConfig = { thinkingLevel: level };
    else if (/2\.5/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: level === 'high' ? 1024 : 0 };
    return JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig });
  };
  const call = (model) => fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: body(model),
  });
  let r = await call(MODEL);
  if (r.status === 404 && !process.env.GEMINI_MODEL) r = await call(FALLBACK);
  if (!r.ok) {
    try { console.error('Gemini error', r.status, (await r.text()).slice(0, 500)); } catch {}
    throw fail(r.status === 429 ? 429 : 502,
      r.status === 429 ? 'AI зараз перевантажений, спробуйте за хвилину'
      : r.status === 404 ? 'AI-модель недоступна (404). Вкажіть актуальну модель у змінній GEMINI_MODEL'
      : (r.status === 400 || r.status === 403) ? 'Ключ AI не підходить або не має доступу (' + r.status + ')'
      : 'AI тимчасово недоступний (' + r.status + ')');
  }
  const data = await r.json();
  const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const text = parts.map((p) => p.text || '').join('').trim();
  if (!text) throw fail(502, 'AI не зміг відповісти на це повідомлення');
  return text;
}

const mem = new Map();
async function allow(rateLimit, ip, area, limit, seconds) {
  try { return await rateLimit.allow(ip, area, limit, seconds); } catch {
    const now = Date.now(), k = area + ':' + String(ip).split(',')[0].trim().slice(0, 100), e = mem.get(k);
    if (!e || now - e.t > seconds * 1000) { mem.set(k, { t: now, n: 1 }); return true; }
    return ++e.n <= limit;
  }
}
module.exports = { generate, allow, fail };
