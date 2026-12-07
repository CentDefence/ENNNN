// Register the Telegram webhook once with POST /api/setup and x-setup-secret.
const C = require('../lib/core');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!C.BOT) return res.status(500).json({ error: 'BOT_TOKEN is not configured' });
  const setupSecret = process.env.BOT_SETUP_SECRET || '';
  if (!setupSecret || !C.same(req.headers['x-setup-secret'] || '', setupSecret)) return res.status(401).json({ error: 'unauthorized' });
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host) return res.status(400).json({ error: 'host is missing' });
  const out = {};
  out.webhook = await C.tg('setWebhook', { url: `https://${host}/api/bot`, secret_token: C.secret(), allowed_updates: ['message', 'callback_query'] });
  out.commands = await C.tg('setMyCommands', { commands: [{ command: 'start', description: 'Open the diary / Відкрити щоденник' }, { command: 'menu', description: 'Main menu / Головне меню' }, { command: 'language', description: 'Choose language / Обрати мову' }, { command: 'admin', description: 'Teacher panel / Панель вчителя' }] });
  out.menu = await C.tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Diary', web_app: { url: C.SITE } } });
  out.description = await C.tg('setMyDescription', { description: 'EnglishInUA student diary: timetable, grades, lesson topics and news.' });
  res.status(200).json(out);
};
