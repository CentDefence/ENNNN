// Спільний виклик Gemini для /api/ai і /api/quiz. Ключ лише у змінній середовища GEMINI_API_KEY.
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const FALLBACK = 'gemini-3.5-flash-lite';
// Ключі: GEMINI_API_KEY (можна кілька через кому) + GEMINI_API_KEY_2 ... GEMINI_API_KEY_10.
const KEYS = [process.env.GEMINI_API_KEY || '']
  .concat(Array.from({ length: 9 }, (_, i) => process.env['GEMINI_API_KEY_' + (i + 2)] || ''))
  .join(',').split(',').map((k) => k.trim()).filter(Boolean)
  .filter((k, i, arr) => arr.indexOf(k) === i);
const MODELS = [MODEL, FALLBACK].filter((m, i, arr) => arr.indexOf(m) === i);
const cooldown = new Map(); // key|model -> час, до якого пропускаємо (після 429)
let rr = 0;
const fail = (status, message) => Object.assign(new Error(message), { status });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function generate({ system, contents, max = 4000, level = 'low', json = false }) {
  if (!KEYS.length) throw fail(500, 'GEMINI_API_KEY не задано');
  const body = (model) => {
    const generationConfig = { maxOutputTokens: max };
    if (json) generationConfig.responseMimeType = 'application/json';
    if (/^gemini-3/.test(model)) generationConfig.thinkingConfig = { thinkingLevel: level };
    else if (/2\.5/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: level === 'high' ? 1024 : 0 };
    return JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig });
  };
  const call = (model, key) => fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: body(model),
    signal: AbortSignal.timeout(14000),
  });

  // Перебір: модель -> ключі (по колу). Переходимо далі при 404/429/500/503/403 або таймауті.
  const start = rr++ % KEYS.length;
  const deadline = Date.now() + 25000;
  let r = null, lastStatus = 0;
  outer:
  for (const model of MODELS) {
    for (let i = 0; i < KEYS.length; i++) {
      if (Date.now() > deadline) break outer;
      const key = KEYS[(start + i) % KEYS.length];
      const ck = key.slice(-8) + '|' + model;
      if ((cooldown.get(ck) || 0) > Date.now()) continue;
      try { r = await call(model, key); } catch { lastStatus = 503; r = null; continue; }
      if (r.ok) break outer;
      lastStatus = r.status;
      try { console.error('Gemini error', model, 'key…' + key.slice(-4), r.status, (await r.clone().text()).slice(0, 300)); } catch {}
      if (r.status === 429) cooldown.set(ck, Date.now() + 60000);
      if (![400, 403, 404, 429, 500, 503].includes(r.status)) break outer;
      if (r.status === 500 || r.status === 503) await wait(500);
    }
  }
  if (!r || !r.ok) {
    const st = r ? r.status : lastStatus || 503;
    throw fail(st === 429 ? 429 : 502,
      st === 429 ? 'AI зараз перевантажений, спробуйте за хвилину'
      : st === 404 ? 'AI-модель недоступна (404). Вкажіть актуальну модель у змінній GEMINI_MODEL'
      : (st === 400 || st === 403) ? 'Ключ AI не підходить або не має доступу (' + st + ')'
      : 'AI тимчасово недоступний (' + st + ')');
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
