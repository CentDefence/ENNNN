// AI-помічник для тестів: чат, пояснення, перевірка текстів. Ключ лише на сервері (GEMINI_API_KEY).
const rateLimit = require('./_rate-limit');
const { generate, allow } = require('./_gemini');
const MIME = /^(image\/(png|jpeg|webp|heic|heif)|application\/pdf)$/;
const SYSTEM = [
  'Ти — дружній AI-репетитор англійської мови для українських школярів. Рівні A1–C1.',
  'Пояснюй українською, а приклади, слова й фрази давай англійською з перекладом.',
  'Відповідай чітко й коротко, без води. Якщо учень пише помилки англійською — м’яко виправ і поясни правило.',
  'Форматування: лише звичайний текст; **жирним** виділяй лише ключові слова; списки роби рядками з «•». Без заголовків #, без таблиць.',
].join(' ');
const VOICE = ' Режим голосової розмови: відповідай природно, як у живій розмові, 1–3 короткі речення, без списків, без символів форматування, без емодзі. Якщо учень говорить англійською — відповідай англійською й м’яко виправляй помилки.';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  try {
    if (!await allow(rateLimit, ip, 'ai', 60, 3600)) return res.status(429).json({ error: 'Забагато запитів. Спробуйте за годину.' });
    const { messages, files, think, voice } = req.body || {};
    if (!Array.isArray(messages) || !messages.length || messages.length > 30) return res.status(400).json({ error: 'bad messages' });
    const contents = [];
    for (const m of messages) {
      if (!m || (m.role !== 'user' && m.role !== 'model') || typeof m.text !== 'string' || m.text.length > 30000) return res.status(400).json({ error: 'bad message' });
      if (!contents.length && m.role === 'model') continue;
      contents.push({ role: m.role, parts: [{ text: m.text || '…' }] });
    }
    if (!contents.length || contents[contents.length - 1].role !== 'user') return res.status(400).json({ error: 'bad messages' });
    if (files != null) {
      if (!Array.isArray(files) || files.length > 4) return res.status(400).json({ error: 'bad files' });
      let total = 0;
      for (const f of files) {
        if (!f || typeof f.mime !== 'string' || !MIME.test(f.mime) || typeof f.data !== 'string') return res.status(400).json({ error: 'Непідтримуваний тип файлу' });
        total += f.data.length;
        if (total > 4000000) return res.status(413).json({ error: 'Файли завеликі' });
        contents[contents.length - 1].parts.push({ inlineData: { mimeType: f.mime, data: f.data } });
      }
    }
    const text = await generate({ system: SYSTEM + (voice ? VOICE : ''), contents, max: voice ? 1500 : think ? 8000 : 4000, level: think ? 'high' : 'low' });
    return res.status(200).json({ text });
  } catch (e) { return res.status(e.status || 503).json({ error: e.status ? e.message : 'Помилка сервера' }); }
};
