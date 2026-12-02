// Перевірка пароля вчителя (пароль лежить лише у змінній середовища ADMIN_PASSWORD).
const crypto = require('crypto');
const PASS = process.env.ADMIN_PASSWORD || '';
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!PASS) return res.status(500).json({ error: 'ADMIN_PASSWORD не задано' });
  const pw = (req.body && req.body.password) || '';
  return same(pw, PASS) ? res.status(200).json({ ok: true }) : res.status(401).json({ error: 'unauthorized' });
};
