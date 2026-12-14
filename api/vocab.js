// Student vocabulary contributions are public to the diary and limited per IP.
const rateLimit = require('./_rate-limit');
const auth = require('./_auth');
const { URL: URL_, TOKEN } = require('./_env');
async function pipe(cmds) {
  const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('Redis ' + r.status);
  const out = await r.json();
  if (out.some(x => x.error)) throw new Error('Redis write failed');
  return out;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method not allowed' }); }
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Redis не підключено' });
  const ip = auth.ip(req);
  try {
    if (!auth.isAdmin(req) && !auth.isStudent(req)) return res.status(401).json({ error: 'unauthorized' });
    if (!await rateLimit.allow(ip, 'vocab', 60, 3600)) return res.status(429).json({ error: 'too many changes' });
    const { op, id, item } = req.body || {};
    if (typeof id !== 'string' || !/^[0-9]{1,16}$/.test(id)) return res.status(400).json({ error: 'bad id' });
    const cmds = [];
    if (op === 'set' && +(await pipe([['HLEN', 'eiu:vocab']]))[0].result >= 1000) return res.status(413).json({ error: 'vocabulary full' });
    if (op === 'set') {
      if (!item || String(item.id) !== id || typeof item.word !== 'string' || typeof item.translation !== 'string' || item.word.trim().length > 100 || item.translation.trim().length > 160 || String(item.example || '').length > 300) return res.status(400).json({ error: 'bad vocabulary item' });
      cmds.push(['HSET', 'eiu:vocab', id, JSON.stringify({ id, word: item.word.trim(), translation: item.translation.trim(), example: String(item.example || '').trim() })]);
    } else if (op === 'del') cmds.push(['HDEL', 'eiu:vocab', id]);
    else return res.status(400).json({ error: 'bad op' });
    cmds.push(['INCR', 'eiu:rev']);
    const out = await pipe(cmds);
    return res.status(200).json({ ok: true, rev: out[out.length - 1].result });
  } catch (e) { return res.status(503).json({ error: String(e.message || e) }); }
};
