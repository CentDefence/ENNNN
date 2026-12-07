// Перевірка пароля вчителя (пароль лежить лише у змінній середовища ADMIN_PASSWORD).
const crypto = require('crypto');
const PASS = process.env.ADMIN_PASSWORD || '';
const STUDENT_CODE = process.env.STUDENT_ACCESS_CODE || '';
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!PASS) return res.status(500).json({ error: 'ADMIN_PASSWORD не задано' });
  const body = req.body || {};
  if (body.kind === 'student') {
    if (!STUDENT_CODE) return res.status(503).json({ error: 'STUDENT_ACCESS_CODE is not configured' });
    return same(body.code || '', STUDENT_CODE) ? res.status(200).json({ ok: true, role: 'student' }) : res.status(401).json({ error: 'unauthorized' });
  }
  const pw = body.password || '';
  return same(pw, PASS) ? res.status(200).json({ ok: true }) : res.status(401).json({ error: 'unauthorized' });
};
