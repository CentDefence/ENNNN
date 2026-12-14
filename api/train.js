// Прогрес тренувань учениці (XP, повторення слів, журнал) — синхронізація між пристроями і з щоденником.
const auth = require('./_auth');
const rateLimit = require('./_rate-limit');
const { URL: URL_, TOKEN } = require('./_env');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  if (!auth.isAdmin(req) && !auth.isStudent(req)) return res.status(401).json({ error: 'unauthorized' });
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Redis не підключено' });
  try {
    if (!await rateLimit.allow(auth.ip(req), 'train', 120, 3600)) return res.status(429).json({ error: 'too many changes' });
    const d = req.body && req.body.data;
    if (typeof d !== 'string' || d.length > 200000) return res.status(400).json({ error: 'bad data' });
    const o = JSON.parse(d);
    if (!o || typeof o !== 'object' || Array.isArray(o)) return res.status(400).json({ error: 'bad data' });
    const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify([['HSET', 'eiu:train', req.body.key === 'hub' ? 'hub' : 'main', d], ['INCR', 'eiu:rev']]) });
    if (!r.ok) throw new Error('Redis ' + r.status);
    return res.status(200).json({ ok: true });
  } catch (e) { return res.status(503).json({ error: 'save failed' }); }
};
