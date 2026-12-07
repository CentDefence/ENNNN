// Екрани бота: кожен повертає { text, kb, banner }.
const C = require('./core');
const { E, esc, dm, dn, WD, WA, MN, SCHED, SUBJ, SEM, YS, YE, SITE } = C;
let language = 'uk';
const REPLACEMENTS = [
  ['Панель вчителя','Teacher panel'], ['Постійний розклад','Regular schedule'], ['Середній бал','Average grade'],
  ['EnglishInUA · Щоденник','EnglishInUA · Diary'], ['Розклад, оцінки й новини синхронізуються з сайтом.','Timetable, grades and news sync with the website.'],
  ['Табель','Grade journal'], ['Теми уроків','Lesson topics'], ['Вхід учителя','Teacher sign-in'],
  ['Оцінок ще немає','No grades yet'], ['Нова оцінка!','New grade!'], ['Заняття немає','No classes'],
  ['Поки що порожньо.','Nothing here yet.'], ['Оберіть день і урок, щоб поставити оцінку.','Choose a day and lesson to add a grade.'],
  ['Зміни одразу з’являються на сайті.','Changes appear on the website right away.'],
  ['Тема уроку','Lesson topic'], ['Оцінки ще немає','No grades yet'], ['Оцінки за предметами','Grades by subject'],
  ['Рівень:','Level:'], ['Найвища','Highest'], ['оцінок','grades'], ['Середній','Average'],
  ['Оцінок ще немає','No grades yet'], ['Оцінок поки немає','No grades yet'], ['Оцінок ще немає.','No grades yet.'],
  ['За цей місяць оцінок ще немає.','No grades this month yet.'], ['Цього тижня занять немає.','No classes this week.'],
  ['Тем за цей тиждень ще немає.','No lesson topics this week yet.'], ['Новин поки немає.','No news yet.'],
  ['Канікул не заплановано','No holidays scheduled'], ['Оберіть предмет','Choose a subject'], ['Оберіть день','Choose a day'],
  ['Оберіть урок:','Choose a lesson:'], ['Оберіть оцінку:','Choose a grade:'], ['Поточна:','Current:'],
  ['Розклад','Schedule'], ['Оцінки','Grades'], ['Журнал','Grade journal'], ['Теми','Lesson topics'],
  ['Результати','Results'], ['Пропуски','Absences'], ['Усього:','Total:'], ['Пропусків немає.','No absences.'],
  ['Предмет','Subject'], ['предмет','subject'], ['середній','average'], ['найвища','highest'],
  ['Статус:','Status:'],
  ['Пропусків:','Absences:'], ['Сьогодні,','Today,'], ['Занять немає','No classes'], ['Наступне заняття:','Next class:'],
  ['через ','in '], [' дн.',' days'], ['Навчальний рік 2026–2027','School year 2026–2027'],
  ['Оберіть оцінку:','Choose a grade:'], ['Оберіть день і урок, щоб поставити оцінку.','Choose a day and lesson to add a grade.'],
  ['Розклад ·','Schedule ·'], ['Журнал ·','Grade journal ·'], ['Теми ·','Lesson topics ·'], ['Канікули ·','Holidays ·'],
  ['Оцінок:','Grades:'], ['Оцінок:','Grades:'], ['Оцінок ще немає.','No grades yet.'], ['Оцінок ще немає','No grades yet'],
  ['Семестр 1','Term 1'], ['Семестр 2','Term 2'], ['1 семестр','Term 1'], ['2 семестр','Term 2'],
  ['зараз','now'], ['минули','past'], ['Канікули','Holidays'], ['Зимові канікули','Winter break'],
  ['Осінні канікули','Autumn break'], ['Весняні канікули','Spring break'],
  ['Новини','News'], ['Канікули','Holidays'], ['Сповіщення','Notifications'], ['Вчитель','Teacher'], ['Головна','Home'],
  ['Сьогодні','Today'], ['Завтра','Tomorrow'], ['Назад','Back'], ['Тиждень','Week'], ['Цей','This week'],
  ['Статистика','Statistics'], ['По предметах','By subject'], ['Предмети','Subjects'], ['Відкрити сайт','Open website'],
  ['Поставити оцінку','Add a grade'], ['Преміум-емодзі','Premium emoji'], ['Вийти','Log out'], ['Вимкнути','Turn off'], ['Увімкнути','Turn on'],
  ['Семестр','Term'], ['Семестри:','Terms:'], ['предмет: оцінок · середній · найвища','subject: grades · average · highest'],
  ['Усього:','Total:'], ['Останні:','Latest:'], ['Занять немає','No classes'], ['Оцінок:','Grades:'], ['оцінок:','grades:'],
  ['Нова оцінка!','New grade!'], ['Позначка «н»','Absence marked'], ['Коли вчитель ставить оцінку чи «н», бот одразу напише тобі.','When your teacher adds a grade or marks an absence, the bot will message you.'],
  ['увімкнено','on'], ['вимкнено','off'], ['Канікули:','Holiday:'], ['зараз','now'], ['минули','past'],
  ['Оцінок ще немає','No grades yet'], ['Занять','Classes'], ['Тема:','Topic:'], ['Оцінок ще немає.','No grades yet.'],
  ['Оцінок','Grades'], ['Найвища:','Highest:'], ['Оцінок:','Grades:'], ['Поки що порожньо.','Nothing here yet.'],
  ['Вийти','Log out'], ['Тиждень','Week'], ['Цей тиждень','This week'], ['Семестр 1','Term 1'], ['Семестр 2','Term 2'],
  ['Панель вчителя','Teacher panel'], ['Зміни одразу з’являються на сайті.','Changes appear on the website right away.'],
  ['Тиждень','Week'], ['Поточна:','Current:'], ['н (відсутня)','a (absent)'], ['✖ Видалити','✖ Delete'],
  ['Оберіть день','Choose a day'], ['Наступне заняття:','Next class:'], ['сьогодні','today'],
  ['Преміум-емодзі','Premium emoji'], ['Можна й частину: перші N емодзі заповнять перші N ключів.','You can send fewer: emoji fill the first matching keys.'],
  ['Потрібен Telegram Premium у власника акаунта. Емодзі в тексті працюють, у кнопках теж.','The account owner needs Telegram Premium. Emoji work in messages and buttons.'],
  ['січня','Jan'],['лютого','Feb'],['березня','Mar'],['квітня','Apr'],['травня','May'],['червня','Jun'],['липня','Jul'],['серпня','Aug'],['вересня','Sep'],['жовтня','Oct'],['листопада','Nov'],['грудня','Dec'],
  ['Понеділок','Monday'],['Вівторок','Tuesday'],['Середа','Wednesday'],['Четвер','Thursday'],['Пʼятниця','Friday'],['Субота','Saturday'],['Неділя','Sunday'],
];
function localize(view) {
  if (language !== 'en') return view;
  const tx = (value) => REPLACEMENTS.slice().sort((a,b)=>b[0].length-a[0].length).reduce((s,[uk,en])=>s.replaceAll(uk,en), value);
  view.text = tx(view.text);
  view.kb = (view.kb || []).map(row => row.map(button => ({ ...button, text: tx(button.text) })));
  return view;
}

const btn = (t, d, e, st) => {
  const b = { text: C.FB[e] && !EMid(e) ? `${C.FB[e]} ${t}` : t, callback_data: d };
  if (EMid(e)) b.icon_custom_emoji_id = EMid(e);
  if (st) b.style = st;
  return b;
};
let _EM = {};
const useEM = (m) => { _EM = m || {}; C.setEM(m); };
const EMid = (e) => (e && _EM[e]) || '';
const web = () => ({ text: EMid('web') ? 'Відкрити сайт' : '🌐 Відкрити сайт', web_app: { url: SITE }, style: 'primary', ...(EMid('web') ? { icon_custom_emoji_id: EMid('web') } : {}) });
const homeRow = () => [btn('Головна', 'h', 'home')];

const mark = (r) => (r ? (r.a ? 'н' : r.g) : '–');
const line = (G, T, i, s, n) => {
  const r = G[C.gkey(i, s)], t = T[`${i}|${s}`];
  return `${n}. ${esc(s)}${r ? ` — ${C.gm(r)} <b>${mark(r)}</b>` : ''}${t ? `\n    <i>Тема: ${esc(t)}</i>` : ''}${r && r.n ? `\n    <i>${esc(r.n)}</i>` : ''}`;
};
function dayBlock(d, i, tod) {
  const x = C.dayInfo(i, d.H);
  let h = `<b>${WD[C.dow(i)]}, ${dm(i)}</b>`;
  if (!x) return h + '\n' + `${E('cal')} Занять немає`;
  if (x.hol) return h + '\n' + `${E('hol')} Канікули: ${esc(x.hol)}`;
  h += ` · ${x.t}${i === tod ? ` ${E('fire')} <i>сьогодні</i>` : ''}`;
  return h + '\n' + x.s.map((s, j) => line(d.G, d.T, i, s, j + 1)).join('\n');
}
function avgLine(G) {
  const st = C.stats(G, null, null);
  return st.n ? `${E('star')} Середній бал: <b>${st.avg.toFixed(1)}</b> · оцінок: <b>${st.n}</b>` : `${E('star')} Оцінок ще немає`;
}

// ---- головна ----
function home(d) {
  const t = C.today(), x = C.dayInfo(t, d.H);
  let body;
  if (x && x.s) body = dayBlock(d, t, t);
  else {
    const nx = C.nextLessonDay(t, 1, d.H);
    body = `<b>Сьогодні, ${dm(t)}</b>\n${x && x.hol ? `${E('hol')} Канікули: ${esc(x.hol)}` : 'Занять немає'}` +
      (nx ? `\n${E('clock')} Наступне заняття: <b>${WD[C.dow(nx)]}, ${dm(nx)}</b>` : '');
  }
  return {
    banner: 'main',
    text: `${E('logo')} <b>EnglishInUA · Щоденник</b>\nРозклад, оцінки й новини синхронізуються з сайтом.\n\n${E('cal')} ${body}\n\n${avgLine(d.G)}`,
    kb: [
      [web()],
      [btn('Розклад', 'w:0', 'cal', 'primary'), btn('Табель', 'j:' + t.slice(0, 7), 'book')],
      [btn('Середній бал', 'r', 'star'), btn('Оцінки', 'g', 'grade', 'success')],
      [btn('Теми уроків', 'tp:0', 'topic'), btn('Канікули', 'hl', 'hol')],
      [btn('Новини', 'n', 'news'), btn('Пропуски', 'a', 'clock')],
      [btn('Сповіщення', 'se', 'bell')],
      [btn('Вхід учителя', 't', 'teach', 'danger')],
    ],
  };
}

// ---- розклад ----
function weekNav(off, pre, d) {
  const t = C.today(), cm = C.monday(t);
  const lo = Math.ceil(C.diff(C.monday(YS), cm) / 7), hi = Math.floor(C.diff(C.monday(YE), cm) / 7);
  const r = [];
  if (off > lo) r.push(btn('Тиждень', `${pre}:${off - 1}`, 'back'));
  if (off !== 0) r.push(btn('Цей', `${pre}:0`, 'cal'));
  if (off < hi) r.push(btn('Тиждень', `${pre}:${off + 1}`, 'fwd'));
  return r;
}
function week(d, off) {
  const t = C.today(), mon = C.add(C.monday(t), off * 7);
  let parts = [];
  for (let n = 0; n < 6; n++) {
    const i = C.add(mon, n), x = C.dayInfo(i, d.H);
    if (x) parts.push(dayBlock(d, i, t));
  }
  return {
    banner: 'schedule',
    text: `${E('cal')} <b>Розклад · ${dm(mon)} — ${dm(C.add(mon, 6))}</b>\n\n` + (parts.length ? parts.join('\n\n') : 'Цього тижня занять немає.'),
    kb: [
      weekNav(off, 'w', d),
      [btn('Сьогодні', 'd:' + t, 'fire', 'primary'), btn('Завтра', 'd:' + C.add(t, 1), 'clock')],
      [btn('Постійний розклад', 'sc', 'book')],
      homeRow(),
    ],
  };
}
function day(d, i) {
  const t = C.today(), p = C.nextLessonDay(i, -1, d.H), n = C.nextLessonDay(i, 1, d.H);
  const nav = [];
  if (p) nav.push(btn(dn(p), 'd:' + p, 'back'));
  if (n) nav.push(btn(dn(n), 'd:' + n, 'fwd'));
  return {
    banner: 'schedule', text: `${E('cal')} ${dayBlock(d, i, t)}`,
    kb: [nav, [btn('Тиждень', 'w:0', 'cal'), btn('Оцінки', 'g', 'grade')], homeRow()].filter((r) => r.length),
  };
}
function fixed() {
  return {
    banner: 'schedule',
    text: `${E('book')} <b>Постійний розклад</b>\n\n` + [1, 3, 5].map((n) => `<b>${WD[n]}</b> · ${SCHED[n].t}\n` + SCHED[n].s.map((s, j) => `${j + 1}. ${s}`).join('\n')).join('\n\n') +
      `\n\n${E('cal')} Семестри:\n1) 1 вересня – 23 грудня 2026\n2) 11 січня – 28 травня 2027`,
    kb: [[btn('Цей тиждень', 'w:0', 'cal')], homeRow()],
  };
}

// ---- оцінки ----
function grades(d) {
  const all = Object.entries(d.G).map(([k, r]) => { const [, i, s] = k.split('|'); return { i, s, r }; })
    .sort((a, b) => (a.i < b.i ? 1 : a.i > b.i ? -1 : SUBJ.indexOf(b.s) - SUBJ.indexOf(a.s))).slice(0, 10);
  return {
    banner: 'grades',
    text: `${E('grade')} <b>Оцінки</b>\n${avgLine(d.G)}\n\n<b>Останні:</b>\n` +
      (all.length ? all.map((x) => `${C.gm(x.r)} <b>${mark(x.r)}</b> · ${esc(x.s)} · ${dm(x.i)}${x.r.n ? ` — <i>${esc(x.r.n)}</i>` : ''}`).join('\n') : 'Поки що порожньо.'),
    kb: [
      [btn('По предметах', 'gb', 'topic', 'primary'), btn('Статистика', 'st:' + (C.today() >= SEM[1].s ? 1 : 0), 'star')],
      [btn('Журнал', 'j:' + C.today().slice(0, 7), 'book'), web()],
      homeRow(),
    ],
  };
}
function subjects() {
  const rows = [];
  for (let i = 0; i < SUBJ.length; i += 2) rows.push(SUBJ.slice(i, i + 2).map((s, j) => btn(s, 'gs:' + (i + j), 'topic')));
  return { banner: 'grades', text: `${E('topic')} <b>Оберіть предмет</b>`, kb: [...rows, [btn('Оцінки', 'g', 'back')], homeRow()] };
}
function subject(d, idx) {
  const s = SUBJ[idx], st = C.stats(d.G, s, null);
  const list = Object.entries(d.G).filter(([k]) => k.split('|')[2] === s).map(([k, r]) => ({ i: k.split('|')[1], r })).sort((a, b) => (a.i < b.i ? 1 : -1));
  return {
    banner: 'grades',
    text: `${E('grade')} <b>${esc(s)}</b>\n${st.n ? `Оцінок: <b>${st.n}</b> · середній: <b>${st.avg.toFixed(1)}</b> · найвища: <b>${st.max}</b>` : 'Оцінок ще немає'}\n\n` +
      (list.length ? list.map((x) => `${C.gm(x.r)} <b>${mark(x.r)}</b> · ${dm(x.i)}${d.T[`${x.i}|${s}`] ? ` — <i>${esc(d.T[`${x.i}|${s}`])}</i>` : ''}`).join('\n') : ''),
    kb: [[btn('Предмети', 'gb', 'back')], homeRow()],
  };
}
function semStats(d, si) {
  const t = C.stats(d.G, null, si);
  const rows = SUBJ.map((s) => { const x = C.stats(d.G, s, si); return `${s}: <b>${x.n}</b> · ${x.avg == null ? '–' : x.avg.toFixed(1)} · ${x.max == null ? '–' : x.max}`; });
  return {
    banner: 'grades',
    text: `${E('star')} <b>Семестр ${si + 1}</b>\n<i>предмет: оцінок · середній · найвища</i>\n\n${rows.join('\n')}\n\n<b>Усього:</b> ${t.n} · ${t.avg == null ? '–' : t.avg.toFixed(1)} · ${t.max == null ? '–' : t.max}`,
    kb: [[btn('1 семестр', 'st:0', 'book', si === 0 ? 'primary' : undefined), btn('2 семестр', 'st:1', 'book', si === 1 ? 'primary' : undefined)], [btn('Оцінки', 'g', 'back')], homeRow()],
  };
}

function results(d) {
  const all = Object.entries(d.G).map(([k, r]) => ({ d: k.split('|')[1], s: k.split('|')[2], r }));
  const grades = all.filter(x => Number.isFinite(+x.r.g)).map(x => +x.r.g);
  const absent = all.filter(x => x.r.a);
  const bySubject = SUBJ.map(s => { const q = C.stats(d.G, s, null); return `${esc(s)} · ${q.n} · ${q.avg == null ? '–' : q.avg.toFixed(1)} · ${q.max == null ? '–' : q.max}`; });
  return { banner: 'grades', text: `${E('star')} <b>Результати</b>\n<i>Предмет · оцінок · середній · найвища</i>\n\n${bySubject.join('\n')}\n\n<b>Усього:</b> ${grades.length} · ${grades.length ? (grades.reduce((a,b)=>a+b,0)/grades.length).toFixed(1) : '–'} · ${grades.length ? Math.max(...grades) : '–'}\n<b>Пропусків:</b> ${absent.length}`, kb: [[btn('Оцінки', 'g', 'grade'), btn('Пропуски', 'a', 'clock')], homeRow()] };
}
function absences(d) {
  const list = Object.entries(d.G).filter(([, r]) => r.a).map(([k]) => { const [, i, s] = k.split('|'); return { i, s }; }).sort((a,b)=>a.i<b.i?1:-1);
  return { banner: 'grades', text: `${E('clock')} <b>Пропуски</b>\n${list.length ? `Усього: <b>${list.length}</b>\n\n` + list.slice(0, 20).map(x=>`${dm(x.i)} · ${esc(x.s)}`).join('\n') : 'Пропусків немає.'}`, kb: [[btn('Результати', 'r', 'star'), btn('Розклад', 'w:0', 'cal')], homeRow()] };
}

// ---- журнал ----
function journal(d, ym) {
  const lo = YS.slice(0, 7), hi = YE.slice(0, 7);
  ym = ym < lo ? lo : ym > hi ? hi : ym;
  const out = [];
  for (let n = 1; n <= 31; n++) {
    const i = `${ym}-${String(n).padStart(2, '0')}`;
    if (C.D(i).getUTCMonth() + 1 !== +ym.slice(5)) break;
    const x = C.dayInfo(i, d.H);
    if (!x || !x.s) continue;
    const g = x.s.filter((s) => d.G[C.gkey(i, s)]).map((s) => `${esc(s)} ${C.gm(d.G[C.gkey(i, s)])}<b>${mark(d.G[C.gkey(i, s)])}</b>`);
    if (g.length) out.push(`<b>${WA[C.dow(i)]} ${dn(i)}</b>: ${g.join(' · ')}`);
  }
  const pm = C.iso(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 2, 15))).slice(0, 7);
  const nm = C.iso(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 15))).slice(0, 7);
  const nav = [];
  if (pm >= lo) nav.push(btn(MN[+pm.slice(5) - 1], 'j:' + pm, 'back'));
  if (nm <= hi) nav.push(btn(MN[+nm.slice(5) - 1], 'j:' + nm, 'fwd'));
  return {
    banner: 'journal',
    text: `${E('book')} <b>Журнал · ${MN[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</b>\n\n${out.length ? out.join('\n') : 'За цей місяць оцінок ще немає.'}`,
    kb: [nav, [btn('Оцінки', 'g', 'grade'), web()], homeRow()].filter((r) => r.length),
  };
}

// ---- теми ----
function topics(d, off) {
  const t = C.today(), mon = C.add(C.monday(t), off * 7), out = [];
  for (let n = 0; n < 6; n++) {
    const i = C.add(mon, n), x = C.dayInfo(i, d.H);
    if (!x || !x.s) continue;
    const l = x.s.filter((s) => d.T[`${i}|${s}`]).map((s) => `• ${esc(s)}: <i>${esc(d.T[`${i}|${s}`])}</i>`);
    if (l.length) out.push(`<b>${WD[C.dow(i)]}, ${dm(i)}</b>\n${l.join('\n')}`);
  }
  return {
    banner: 'topics',
    text: `${E('topic')} <b>Теми · ${dm(mon)} — ${dm(C.add(mon, 6))}</b>\n\n${out.length ? out.join('\n\n') : 'Тем за цей тиждень ще немає.'}`,
    kb: [weekNav(off, 'tp', d), homeRow()].filter((r) => r.length),
  };
}

// ---- новини, канікули, сповіщення ----
function news(d) {
  const l = d.NEWS.slice(0, 5);
  return {
    banner: 'news',
    text: `${E('news')} <b>Новини</b>\n\n` + (l.length ? l.map((n) => `${E('star')} <b>${esc(n.t)}</b>\n${esc(String(n.x || '').slice(0, 500))}\n<i>${new Date(+n.id).toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv' })}</i>`).join('\n\n') : 'Новин поки немає.'),
    kb: [[web()], homeRow()],
  };
}
function holidays(d) {
  const t = C.today();
  const l = [...d.H].sort((a, b) => (a.f < b.f ? -1 : 1)).map((h) => {
    const st = t >= h.f && t <= h.t ? `${E('fire')} <b>зараз</b>` : t < h.f ? `через ${C.diff(h.f, t)} дн.` : '<i>минули</i>';
    return `${E('hol')} <b>${esc(h.n)}</b>\n${dm(h.f)} — ${dm(h.t)} · ${st}`;
  });
  return { banner: 'holidays', text: `${E('hol')} <b>Канікули</b>\n\n${l.join('\n\n')}`, kb: [homeRow()] };
}
function settings(on) {
  return {
    banner: 'settings',
    text: `${E('bell')} <b>Сповіщення</b>\nСтатус: ${on ? `${E('ok')} <b>увімкнено</b>` : `${E('no')} <b>вимкнено</b>`}\n\nКоли вчитель ставить оцінку чи «н», бот одразу напише тобі.`,
    kb: [[on ? btn('Вимкнути', 'sn:0', 'nobell', 'danger') : btn('Увімкнути', 'sn:1', 'bell', 'success')], homeRow()],
  };
}

function chooseLanguage() {
  return { banner: '', text: 'Оберіть мову / Choose your language', kb: [[
    { text: '🇺🇦 Українська', callback_data: 'l:uk' },
    { text: '🇬🇧 English', callback_data: 'l:en' },
  ]] };
}
function linkStudent(lang) {
  return { banner: '', text: lang === 'en'
    ? '🔐 Your diary is not linked yet. Ask your teacher for a one-time link code, then send it here. The code expires in 10 minutes.'
    : '🔐 Щоденник ще не прив’язаний. Попроси вчителя створити одноразовий код і надішли його сюди. Код діє 10 хвилин.',
    kb: [[{ text: lang === 'en' ? '🔑 Enter link code' : '🔑 Як прив’язати щоденник', callback_data: 'lc' }]] };
}

// ---- панель вчителя ----
function tHome() {
  return {
    banner: 'teacher',
    text: `${E('teach')} <b>Панель вчителя</b>\nОберіть день і урок, щоб поставити оцінку. Зміни одразу з’являються на сайті.`,
    kb: [[btn('Поставити оцінку', 'tw:0', 'pen', 'primary')], [btn('Створити код прив’язки', 'ti', 'ok')], [btn('Від’єднати учнівський акаунт', 'tu', 'no', 'danger')], [btn('Преміум-емодзі', 'te', 'star')], [btn('Вийти', 'tx', 'no', 'danger'), btn('Головна', 'h', 'home')]],
  };
}
function tWeek(d, off) {
  const t = C.today(), mon = C.add(C.monday(t), off * 7), rows = [];
  for (let n = 0; n < 6; n++) {
    const i = C.add(mon, n), x = C.dayInfo(i, d.H);
    if (x && x.s) rows.push([btn(`${WA[C.dow(i)]} ${dn(i)}${i === t ? ' · сьогодні' : ''}`, 'td:' + i, 'cal')]);
  }
  return { banner: 'teacher', text: `${E('pen')} <b>Оберіть день</b> · ${dm(mon)} — ${dm(C.add(mon, 6))}`, kb: [...rows, weekNav(off, 'tw', d), [btn('Назад', 't', 'back')]].filter((r) => r.length) };
}
function tDay(d, i) {
  const x = C.dayInfo(i, d.H);
  const rows = x && x.s ? x.s.map((s, j) => [btn(`${s}${d.G[C.gkey(i, s)] ? ' · ' + mark(d.G[C.gkey(i, s)]) : ''}`, `ts:${i}:${j}`, 'pen')]) : [];
  return { banner: 'teacher', text: `${E('pen')} <b>${WD[C.dow(i)]}, ${dm(i)}</b>\nОберіть урок:`, kb: [...rows, [btn('Назад', 'tw:0', 'back')]] };
}
function tSubj(d, i, j) {
  const x = C.dayInfo(i, d.H), s = x.s[j], r = d.G[C.gkey(i, s)];
  const nums = [];
  for (let g = 1; g <= 12; g += 4) nums.push([g, g + 1, g + 2, g + 3].map((v) => ({ text: String(v), callback_data: `tg:${i}:${j}:${v}` })));
  return {
    banner: 'teacher',
    text: `${E('pen')} <b>${esc(s)}</b> · ${dm(i)}\nПоточна: ${r ? `${C.gm(r)} <b>${mark(r)}</b>` : '–'}\nОберіть оцінку:`,
    kb: [...nums, [{ text: 'н (відсутня)', callback_data: `tg:${i}:${j}:a` }, { text: '✖ Видалити', callback_data: `tg:${i}:${j}:x` }], [btn('Назад', 'td:' + i, 'back')]],
  };
}
function tEmoji() {
  return {
    banner: 'teacher',
    text: `${E('star')} <b>Преміум-емодзі</b>\nНадішли <b>одне</b> повідомлення: слово <code>set</code> і потім преміум-емодзі <b>у такому порядку</b>:\n\n` +
      C.KEYS.map((k, n) => `${n + 1}. <code>${k}</code> ${C.FB[k]}`).join('\n') +
      `\n\nМожна й частину: перші N емодзі заповнять перші N ключів. Одне емодзі: <code>ключ</code> + емодзі, наприклад <code>fire</code> 🔥.\nПотрібен Telegram Premium у власника акаунта. Емодзі в тексті працюють, у кнопках теж.`,
    kb: [[btn('Назад', 't', 'back')]],
  };
}

function run(fn) { return (...args) => localize(fn(...args)); }
module.exports = {
  useEM, setLanguage: (lang) => { language = lang === 'en' ? 'en' : 'uk'; },
  chooseLanguage, linkStudent,
  home: run(home), week: run(week), day: run(day), fixed: run(fixed), grades: run(grades),
  subjects: run(subjects), subject: run(subject), semStats: run(semStats), journal: run(journal),
  topics: run(topics), news: run(news), holidays: run(holidays), settings: run(settings), results: run(results), absences: run(absences),
  tHome: run(tHome), tWeek: run(tWeek), tDay: run(tDay), tSubj: run(tSubj), tEmoji: run(tEmoji),
};
