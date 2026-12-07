// Спільне ядро: Redis, Telegram API, розклад, оцінки, емодзі.
const crypto = require('crypto');

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const BOT = process.env.BOT_TOKEN || '';
const PASS = process.env.ADMIN_PASSWORD || '';
const SITE = (process.env.SITE_URL || 'https://englishinua.vercel.app').replace(/\/$/, '');
// In the supplied site dataset there is exactly one learner: Юля (SID yulia).
const SID = 'yulia';

const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const secret = () => crypto.createHash('sha256').update(BOT).digest('hex').slice(0, 32);

async function pipe(cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('Redis ' + r.status);
  return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}
const toObj = (a) => {
  if (!a) return {};
  if (!Array.isArray(a)) return a;
  const o = {};
  for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1];
  return o;
};
const pj = (o) => { const x = {}; for (const k in o || {}) { try { x[k] = JSON.parse(o[k]); } catch (e) {} } return x; };

async function tg(method, body) {
  const r = await fetch(`https://api.telegram.org/bot${BOT}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  });
  return r.json();
}

// ---------- дати (UTC опівдні, лічимо за київським «сьогодні») ----------
const MG = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const MN = ['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const WD = ['Неділя','Понеділок','Вівторок','Середа','Четвер','Пʼятниця','Субота'];
const WA = ['нд','пн','вт','ср','чт','пт','сб'];
const D = (i) => { const [y, m, d] = i.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
const iso = (d) => d.toISOString().slice(0, 10);
const add = (i, n) => { const d = D(i); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const dow = (i) => D(i).getUTCDay();
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Kyiv' }).format(new Date());
const monday = (i) => add(i, -((dow(i) + 6) % 7));
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const dm = (i) => `${String(+i.slice(8)).padStart(2, '0')} ${MG[+i.slice(5, 7) - 1]}`;
const dn = (i) => `${i.slice(8)}.${i.slice(5, 7)}`;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

const SEM = [{ s: '2026-09-01', e: '2026-12-23' }, { s: '2027-01-11', e: '2027-05-28' }];
const YS = SEM[0].s, YE = SEM[1].e;
const clamp = (i) => (i < YS ? YS : i > YE ? YE : i);
const SCHED = {
  1: { t: '16:00–17:00', s: ['Grammar', 'Vocabulary', 'Exercises', 'Translation'] },
  3: { t: '16:30–17:30', s: ['Reading', 'Listening', 'Speaking', 'Vocabulary'] },
  5: { t: '16:00–17:00', s: ['Writing', 'Speaking', 'Grammar Revision', 'Weekly Test'] },
};
const SUBJ = ['Grammar','Vocabulary','Exercises','Translation','Reading','Listening','Speaking','Writing','Grammar Revision','Weekly Test'];
const DEFH = [
  { id: 'h1', f: '2026-10-26', t: '2026-11-01', n: 'Осінні канікули' },
  { id: 'h2', f: '2026-12-24', t: '2027-01-10', n: 'Зимові канікули' },
  { id: 'h3', f: '2027-03-22', t: '2027-03-28', n: 'Весняні канікули' },
];

function dayInfo(i, H) {
  if (i < YS || i > YE) return null;
  const h = H.find((x) => i >= x.f && i <= x.t);
  if (h) return { hol: h.n };
  const x = SCHED[dow(i)];
  return x ? { t: x.t, s: x.s } : null;
}
function nextLessonDay(from, dir, H) {
  for (let i = 1; i < 400; i++) {
    const d = add(from, dir * i);
    if (d < YS || d > YE) return null;
    const x = dayInfo(d, H);
    if (x && x.s) return d;
  }
  return null;
}

// ---------- дані ----------
async function load() {
  const r = await pipe([['HGETALL', 'eiu:grades'], ['HGETALL', 'eiu:topics'], ['HGETALL', 'eiu:news'], ['HGETALL', 'eiu:meta'], ['HGETALL', 'eiu:tg:emoji']]);
  const meta = toObj(r[3]); let H = DEFH;
  if (meta.holidays) { try { H = JSON.parse(meta.holidays); } catch (e) {} }
  return {
    G: pj(toObj(r[0])), T: toObj(r[1]),
    NEWS: Object.values(pj(toObj(r[2]))).sort((a, b) => +b.id - +a.id),
    H, EM: toObj(r[4]),
  };
}
const gkey = (i, s) => `${SID}|${i}|${s}`;
function stats(G, subj, si) {
  const a = [];
  for (const k in G) {
    const [, d, s] = k.split('|'), r = G[k];
    if (r.a || !r.g) continue;
    if (subj && s !== subj) continue;
    if (si != null && !(d >= SEM[si].s && d <= SEM[si].e)) continue;
    a.push(r.g);
  }
  return { n: a.length, avg: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, max: a.length ? Math.max(...a) : null };
}

// ---------- преміум-емодзі ----------
const FB = { logo:'🎓', cal:'📅', grade:'📊', book:'📓', news:'📰', hol:'🏖', topic:'📚', bell:'🔔', nobell:'🔕', teach:'👩‍🏫', star:'⭐', fire:'🔥', ok:'✅', no:'❌', clock:'🕓', back:'◀️', fwd:'▶️', home:'🏠', web:'🌐', pen:'✏️', g1:'🟢', g2:'🟡', g3:'🔴', gn:'⚪' };
const KEYS = Object.keys(FB);
let EM = {};
const setEM = (m) => { EM = m || {}; };
const E = (k) => (EM[k] ? `<tg-emoji emoji-id="${EM[k]}">${FB[k]}</tg-emoji>` : FB[k]);

// ---------- сповіщення ----------
const gm = (r) => (r.a ? E('gn') : r.g >= 10 ? E('g1') : r.g >= 7 ? E('g2') : E('g3'));
async function notifyGrade(f, rec) {
  if (!BOT || !URL_) return;
  const [, d, s] = String(f).split('|');
  if (!d || !s) return;
  const [chat, subs] = await pipe([['GET', 'eiu:tg:student:' + SID], ['SMEMBERS', 'eiu:tg:subs']]);
  if (!chat || !(subs || []).includes(String(chat))) return;
  const [lang] = await pipe([['GET', 'eiu:tg:lang:' + chat]]);
  const english = lang === 'en';
  const text = rec.a
    ? `${E('bell')} <b>${english ? 'Absence marked' : 'Позначка «н»'}</b>\n${E('cal')} ${esc(s)} · ${dm(d)}`
    : `${E('bell')} <b>${english ? 'New grade!' : 'Нова оцінка!'}</b>\n${gm(rec)} <b>${rec.g}</b> · ${esc(s)} · ${dm(d)}${rec.n ? `\n<i>${esc(rec.n)}</i>` : ''}`;
  const kb = { inline_keyboard: [[{ text: english ? '📊 Grades' : '📊 Оцінки', callback_data: 'g' }, { text: english ? '🌐 Website' : '🌐 Сайт', web_app: { url: SITE } }]] };
  await tg('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup: kb }).catch(() => {});
}

const adminIds = new Set((process.env.ADMIN_TG_IDS || '').split(',').map((x) => x.trim()).filter(Boolean));
const isTeacherId = (chat) => adminIds.has(String(chat));
const langKey = (chat) => 'eiu:tg:lang:' + chat;
const studentKey = (chat) => 'eiu:tg:chat:' + chat;

module.exports = {
  URL_, TOKEN, BOT, PASS, SITE, SID, same, secret, pipe, toObj, pj, tg,
  isTeacherId, langKey, studentKey,
  MG, MN, WD, WA, D, iso, add, dow, today, monday, diff, dm, dn, esc,
  SEM, YS, YE, clamp, SCHED, SUBJ, DEFH, dayInfo, nextLessonDay,
  load, gkey, stats, FB, KEYS, setEM, E, gm, notifyGrade,
};
