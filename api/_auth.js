// Єдина перевірка доступу. Усі записи — лише з паролем учителя (ADMIN_PASSWORD)
// або з ключем учениці (STUDENT_KEY). Без змінної середовища доступ закритий.
const crypto = require('crypto');
const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
// Справжня IP: Vercel ставить ці заголовки сам, клієнт їх підробити не може.
const ip = (req) => String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip']
  || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()
  || req.socket?.remoteAddress || 'unknown').slice(0, 100);
const isAdmin = (req) => !!process.env.ADMIN_PASSWORD && same(req.headers['x-admin'] || '', process.env.ADMIN_PASSWORD);
const isStudent = (req) => !!process.env.STUDENT_KEY && same(req.headers['x-student'] || '', process.env.STUDENT_KEY);
module.exports = { same, ip, isAdmin, isStudent };
