// Telegram diary webhook. Student data is read only after a one-time account link.
const crypto = require('crypto');
const C = require('../lib/core');
const S = require('../lib/screens');
const { pipe, tg, SID } = C;

async function put(chat, mid, view) {
  const body = { chat_id: chat, text: view.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: view.kb || [] } };
  if (mid) {
    const r = await tg('editMessageText', { ...body, message_id: mid });
    if (r.ok || /not modified/i.test(r.description || '')) return;
  }
  const r = await tg('sendMessage', body);
  if (!r.ok) console.error('send fail', r.description);
}
const isAdmin = async (chat) => C.isTeacherId(chat) && (await pipe([['GET', 'eiu:tg:adm:' + chat]]))[0] === '1';
const privateChat = (m) => m.chat && m.chat.type === 'private';
const langOf = async (chat) => (await pipe([['GET', C.langKey(chat)]]))[0] || '';
async function linkedSid(chat) { return (await pipe([['GET', C.studentKey(chat)]]))[0] || ''; }
function codeKey(code) { return crypto.createHash('sha256').update(code).digest('hex'); }

async function showStart(chat, mid) {
  const lang = await langOf(chat);
  if (!lang) return put(chat, mid, S.chooseLanguage());
  S.setLanguage(lang);
  if (!(await linkedSid(chat))) return put(chat, mid, S.linkStudent(lang));
  const d = await C.load(); S.useEM(d.EM);
  return put(chat, mid, S.home(d));
}

async function screen(chat, mid, data) {
  const [a, b, c, v] = data.split(':');
  const lang = await langOf(chat);
  if (a === 'l') {
    const choice = b === 'en' ? 'en' : 'uk';
    await pipe([['SET', C.langKey(chat), choice]]);
    S.setLanguage(choice);
    return (await linkedSid(chat)) ? showStart(chat, mid) : put(chat, mid, S.linkStudent(choice));
  }
  if (!lang) return put(chat, mid, S.chooseLanguage());
  S.setLanguage(lang);
  if (a === 'h') await pipe([['DEL', 'eiu:tg:st:' + chat]]);
  if (a === 'lc') {
    await pipe([['SET', 'eiu:tg:st:' + chat, 'pair', 'EX', '600']]);
    return put(chat, mid, { text: lang === 'en' ? 'Send the one-time code from your teacher.' : 'Надішли одноразовий код, який дав учитель.', kb: [[{ text: lang === 'en' ? 'Cancel' : 'Скасувати', callback_data: 'h' }]] });
  }
  if (a === 't') {
    if (!C.isTeacherId(chat)) return put(chat, mid, { text: lang === 'en' ? 'This panel is available to the teacher account only.' : 'Панель доступна лише з акаунта вчителя.', kb: [[{ text: lang === 'en' ? 'Home' : 'Головна', callback_data: 'h' }]] });
    if (await isAdmin(chat)) { const d = await C.load(); S.useEM(d.EM); return put(chat, mid, S.tHome()); }
    await pipe([['SET', 'eiu:tg:st:' + chat, 'pw', 'EX', '300']]);
    return put(chat, mid, { text: lang === 'en' ? '🔐 Teacher sign-in. Send the teacher password as a message; it will be deleted right away.' : '🔐 Вхід для вчителя. Надішли пароль одним повідомленням — бот одразу його видалить.', kb: [[{ text: lang === 'en' ? 'Cancel' : 'Скасувати', callback_data: 'h' }]] });
  }
  if (['ti', 'tu', 'tx', 'tw', 'td', 'ts', 'tg', 'te'].includes(a) && !(await isAdmin(chat))) return showStart(chat, mid);
  if (a === 'tx') { await pipe([['DEL', 'eiu:tg:adm:' + chat]]); return showStart(chat, mid); }
  if (a === 'ti') {
    const [bound] = await pipe([['GET', 'eiu:tg:student:' + SID]]);
    if (bound) return put(chat, mid, { text: lang === 'en' ? 'This learner account is already linked. Unlink it first if the owner needs to move to another Telegram account.' : 'Учнівський акаунт уже прив’язаний. Спочатку від’єднай його, якщо треба підключити інший Telegram.', kb: [[{ text: lang === 'en' ? 'Back' : 'Назад', callback_data: 't' }]] });
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    await pipe([['SET', 'eiu:tg:pair:' + codeKey(code), SID, 'EX', '600']]);
    return put(chat, mid, { text: lang === 'en' ? `One-time link code: <code>${code}</code>\nIt expires in 10 minutes and works once. Send it to the learner privately.` : `Одноразовий код: <code>${code}</code>\nВін діє 10 хвилин і використовується один раз. Передай код учениці приватно.`, kb: [[{ text: lang === 'en' ? 'Teacher panel' : 'Панель вчителя', callback_data: 't' }]] });
  }
  if (a === 'tu') {
    if (b !== 'confirm') return put(chat, mid, { text: lang === 'en' ? 'Unlink the learner from their current Telegram account? Their grades stay in the diary.' : 'Від’єднати ученицю від поточного Telegram-акаунта? Оцінки залишаться у щоденнику.', kb: [[{ text: lang === 'en' ? 'Yes, unlink' : 'Так, від’єднати', callback_data: 'tu:confirm' }, { text: lang === 'en' ? 'Cancel' : 'Скасувати', callback_data: 't' }]] });
    const [bound] = await pipe([['GET', 'eiu:tg:student:' + SID]]);
    if (bound) await pipe([['DEL', 'eiu:tg:student:' + SID], ['DEL', C.studentKey(bound)], ['SREM', 'eiu:tg:subs', String(bound)]]);
    return put(chat, mid, { text: lang === 'en' ? 'Learner account unlinked. Grades were kept.' : 'Учнівський акаунт від’єднано. Оцінки збережені.', kb: [[{ text: lang === 'en' ? 'Teacher panel' : 'Панель вчителя', callback_data: 't' }]] });
  }
  if (!(await linkedSid(chat)) && !(await isAdmin(chat))) return put(chat, mid, S.linkStudent(lang));
  const d = await C.load(); S.useEM(d.EM);
  switch (a) {
    case 'h': return put(chat, mid, S.home(d));
    case 'w': return put(chat, mid, S.week(d, +b || 0));
    case 'd': return put(chat, mid, S.day(d, data.slice(2)));
    case 'sc': return put(chat, mid, S.fixed());
    case 'g': return put(chat, mid, S.grades(d));
    case 'r': return put(chat, mid, S.results(d));
    case 'a': return put(chat, mid, S.absences(d));
    case 'gb': return put(chat, mid, S.subjects());
    case 'gs': return put(chat, mid, S.subject(d, +b));
    case 'st': return put(chat, mid, S.semStats(d, +b ? 1 : 0));
    case 'j': return put(chat, mid, S.journal(d, data.slice(2)));
    case 'tp': return put(chat, mid, S.topics(d, +b || 0));
    case 'n': return put(chat, mid, S.news(d));
    case 'hl': return put(chat, mid, S.holidays(d));
    case 'se': { const [on] = await pipe([['SISMEMBER', 'eiu:tg:subs', String(chat)]]); return put(chat, mid, S.settings(!!on)); }
    case 'sn': { const isOn = b === '1'; await pipe([[isOn ? 'SADD' : 'SREM', 'eiu:tg:subs', String(chat)]]); return put(chat, mid, S.settings(isOn)); }
    case 'tw': return put(chat, mid, S.tWeek(d, +b || 0));
    case 'te': return put(chat, mid, S.tEmoji());
    case 'td': return put(chat, mid, S.tDay(d, b));
    case 'ts': return put(chat, mid, S.tSubj(d, b, +c));
    case 'tg': {
      const x = C.dayInfo(b, d.H); if (!x || !x.s || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return showStart(chat, mid);
      const lesson = +c; if (!Number.isInteger(lesson) || lesson < 0 || lesson >= x.s.length) return showStart(chat, mid);
      const gradeKey = C.gkey(b, x.s[lesson]);
      if (v === 'x') await pipe([['HDEL', 'eiu:grades', gradeKey], ['INCR', 'eiu:rev']]);
      else {
        const n = v === 'a' ? null : Number(v);
        if (v !== 'a' && (!Number.isInteger(n) || n < 1 || n > 12)) return showStart(chat, mid);
        const old = d.G[gradeKey] || {}, rec = v === 'a' ? { a: true } : { g: n };
        if (old.n) rec.n = old.n;
        await pipe([['HSET', 'eiu:grades', gradeKey, JSON.stringify(rec)], ['INCR', 'eiu:rev']]);
        d.G[gradeKey] = rec; await C.notifyGrade(gradeKey, rec);
      }
      if (v === 'x') delete d.G[gradeKey];
      return put(chat, mid, S.tDay(d, b));
    }
  }
}

async function onMessage(m) {
  if (!privateChat(m)) return;
  const chat = String(m.chat.id), text = (m.text || '').trim();
  if (/^\/(start|menu)(?:\s|$)/i.test(text)) return showStart(chat, 0);
  const lang = await langOf(chat);
  if (/^\/language(?:\s|$)/i.test(text) || !lang) return put(chat, 0, S.chooseLanguage());
  S.setLanguage(lang);
  const [state] = await pipe([['GET', 'eiu:tg:st:' + chat]]);
  if (state === 'pw' && text) {
    await pipe([['DEL', 'eiu:tg:st:' + chat]]);
    tg('deleteMessage', { chat_id: chat, message_id: m.message_id }).catch(() => {});
    const [attempts] = await pipe([['INCR', 'eiu:tg:login-attempts:' + chat], ['EXPIRE', 'eiu:tg:login-attempts:' + chat, '900']]);
    if (C.isTeacherId(chat) && attempts <= 5 && C.PASS && C.same(text, C.PASS)) {
      await pipe([['SET', 'eiu:tg:adm:' + chat, '1', 'EX', '43200'], ['DEL', 'eiu:tg:login-attempts:' + chat]]);
      const d = await C.load(); S.useEM(d.EM); return put(chat, 0, S.tHome());
    }
    return put(chat, 0, { text: lang === 'en' ? '❌ Sign-in failed. Check the teacher account and try again.' : '❌ Не вдалося увійти. Перевір акаунт учителя й спробуй ще раз.', kb: [[{ text: lang === 'en' ? 'Try again' : 'Спробувати знову', callback_data: 't' }, { text: lang === 'en' ? 'Home' : 'Головна', callback_data: 'h' }]] });
  }
  if ((state === 'pair' || /^\/link\s+/i.test(text)) && text) {
    const code = (text.match(/^\/link\s+(\w+)/i) || [null, text])[1].toUpperCase();
    const [own, sid] = await pipe([['GET', C.studentKey(chat)], ['GETDEL', 'eiu:tg:pair:' + codeKey(code)]]);
    if (own) return showStart(chat, 0);
    if (sid !== SID) return put(chat, 0, { text: lang === 'en' ? '❌ That code is invalid or expired. Ask your teacher for a new one.' : '❌ Код неправильний або вже прострочений. Попроси вчителя створити новий.', kb: [[{ text: lang === 'en' ? 'Enter code' : 'Ввести код', callback_data: 'lc' }]] });
    const [bound] = await pipe([['GET', 'eiu:tg:student:' + SID]]);
    if (bound && String(bound) !== chat) return put(chat, 0, { text: lang === 'en' ? 'This learner diary is already linked to another Telegram account. Ask the teacher to unlink it first.' : 'Цей щоденник уже прив’язаний до іншого Telegram-акаунта. Попроси вчителя спочатку від’єднати його.', kb: [] });
    if (!bound) {
      const [claimed] = await pipe([['SET', 'eiu:tg:student:' + SID, chat, 'NX']]);
      if (!claimed) return put(chat, 0, { text: lang === 'en' ? 'This learner diary was just linked elsewhere. Ask the teacher for help.' : 'Щоденник щойно прив’язали до іншого акаунта. Звернися до вчителя.', kb: [] });
    }
    await pipe([['SET', C.studentKey(chat), SID], ['SADD', 'eiu:tg:subs', chat], ['DEL', 'eiu:tg:st:' + chat]]);
    return showStart(chat, 0);
  }
  if (/^\/admin(?:\s|$)/i.test(text)) {
    if (!C.isTeacherId(chat)) return put(chat, 0, { text: lang === 'en' ? 'Teacher panel is not available for this Telegram account.' : 'Панель учителя недоступна для цього Telegram-акаунта.', kb: [] });
    return screen(chat, 0, 't');
  }
  const entities = (m.entities || []).filter((e) => e.type === 'custom_emoji');
  if (entities.length && await isAdmin(chat)) {
    const ids = entities.map((e) => e.custom_emoji_id), word = text.split(/\s+/)[0].toLowerCase(), cmds = [];
    if (word === 'set') ids.forEach((id, n) => C.KEYS[n] && cmds.push(['HSET', 'eiu:tg:emoji', C.KEYS[n], id]));
    else if (C.KEYS.includes(word)) cmds.push(['HSET', 'eiu:tg:emoji', word, ids[0]]);
    if (cmds.length) { await pipe(cmds); return tg('sendMessage', { chat_id: chat, text: lang === 'en' ? `✅ Saved ${cmds.length} emoji.` : `✅ Збережено емодзі: ${cmds.length}.` }); }
  }
  if (await isAdmin(chat)) return put(chat, 0, S.tHome());
  if (!(await linkedSid(chat))) return put(chat, 0, S.linkStudent(lang));
  return showStart(chat, 0);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(200).send('EnglishInUA bot ok');
  if (!C.BOT || req.headers['x-telegram-bot-api-secret-token'] !== C.secret()) return res.status(401).send('no');
  try {
    const u = req.body || {};
    if (u.callback_query) {
      const q = u.callback_query, m = q.message;
      tg('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
      if (m && m.chat.type === 'private') await screen(String(m.chat.id), m.message_id, q.data || 'h');
    } else if (u.message) await onMessage(u.message);
  } catch (e) { console.error(e); }
  res.status(200).send('ok');
};
