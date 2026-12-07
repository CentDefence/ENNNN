// Читання та запис даних щоденника (оцінки, теми, новини, канікули) у Redis (Upstash).
const crypto = require('crypto');
const { notifyGrade } = require('../lib/core');

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const PASS = process.env.ADMIN_PASSWORD || '';
const STUDENT_CODE = process.env.STUDENT_ACCESS_CODE || '';
const HASHES = ['grades', 'topics', 'news', 'meta'];

const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

async function pipe(cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('Redis ' + r.status);
  return (await r.json()).map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

const toObj = (a) => {
  if (!a) return {};
  if (!Array.isArray(a)) return a;
  const o = {};
  for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Redis не підключено' });

    if (req.method === 'GET') {
      const studentOK = STUDENT_CODE && same(req.headers['x-student-code'] || '', STUDENT_CODE);
      const teacherOK = PASS && same(req.headers['x-admin'] || '', PASS);
      if (!studentOK && !teacherOK) return res.status(STUDENT_CODE ? 401 : 503).json({ error: STUDENT_CODE ? 'unauthorized' : 'STUDENT_ACCESS_CODE is not configured' });
      const [rev] = await pipe([['GET', 'eiu:rev']]);
      const cur = String(rev || 0);
      if (String(req.query.rev) === cur) return res.status(200).json({ same: true, rev: +cur });
      const r = await pipe(HASHES.map((h) => ['HGETALL', 'eiu:' + h]));
      return res.status(200).json({
        rev: +cur,
        grades: toObj(r[0]), topics: toObj(r[1]), news: toObj(r[2]), meta: toObj(r[3]),
      });
    }

    if (req.method === 'POST') {
      if (!PASS) return res.status(500).json({ error: 'ADMIN_PASSWORD не задано' });
      if (!same(req.headers['x-admin'] || '', PASS)) return res.status(401).json({ error: 'unauthorized' });
      const { op, h, f, v } = req.body || {};
      if (!HASHES.includes(h) || typeof f !== 'string' || !f || f.length > 200) return res.status(400).json({ error: 'bad request' });
      let cmd;
      if (op === 'set') {
        if (typeof v !== 'string' || v.length > 20000) return res.status(400).json({ error: 'bad value' });
        cmd = ['HSET', 'eiu:' + h, f, v];
      } else if (op === 'del') {
        cmd = ['HDEL', 'eiu:' + h, f];
      } else {
        return res.status(400).json({ error: 'bad op' });
      }
      const out = await pipe([cmd, ['INCR', 'eiu:rev']]);
      if (h === 'grades' && op === 'set') { try { await notifyGrade(f, JSON.parse(v)); } catch (e) {} }
      return res.status(200).json({ ok: true, rev: out[1] });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
