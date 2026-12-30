'use strict';
/* Иероглифы за неделю: lessons (card → mini quiz), constructor questions, spaced repetition (Leitner), words. */
const HAS = typeof window.Android !== 'undefined';
const ALL = [];
DAYS.forEach((d, di) => d.items.forEach(a => ALL.push({ ch: a[0], py: a[1], ru: a[2], story: a[3], pic: a[4] || null, parts: a[5] || null, day: di })));
const BY = {}; ALL.forEach(x => { BY[x.ch] = x; });
/* Class lessons: the teacher picks textbook lessons (data/msu.js) or pastes the class's own characters; they become sets after the course. */
const NC = DAYS.length;                                         // course sets; class sets come after them (classDays)
const RAW = {}; DAYS.forEach(d => d.items.forEach(a => { RAW[a[0]] = a; }));
if (typeof XTRA !== 'undefined') XTRA.forEach(a => { if (BY[a[0]]) return; RAW[a[0]] = a; const x = { ch: a[0], py: a[1], ru: a[2], story: a[3], pic: null, parts: a[5] || null, day: NC }; ALL.push(x); BY[a[0]] = x; });
let CMISS = [];                                                 // characters of the class program the app has no data for
function classDays() {
  DAYS.length = NC; CMISS = [];
  (typeof BOOKS !== 'undefined' ? BOOKS : []).forEach(b => b.lessons.forEach((l, i) => {   // textbook lessons: open to everyone
    const items = Array.from(l.c).filter(c => RAW[c]).map(c => RAW[c]);
    if (items.length) DAYS.push({ title: l.t[LANG === 'en' ? 1 : 0], intro: 'Знаки урока учебника по порядку. Знаки, которые ты уже знаешь, засчитываются сразу.', items: items, book: b.id, n: l.n || i + 1 });
  }));
  let own = 0; const seen = new Set();
  (S.cls && S.cls.chars ? S.cls.chars.split('|') : []).forEach(g => {
    let t, cs; const m = /^@(\w+)\.(\d+)$/.exec(g);
    if (m) { const b = (typeof BOOKS !== 'undefined' ? BOOKS : []).find(k => k.id === m[1]), l = b && b.lessons[+m[2] - 1]; if (!l) return; t = l.t[LANG === 'en' ? 1 : 0]; cs = Array.from(l.c); }
    else { own++; t = 'Свои знаки' + (own > 1 ? ' ' + own : ''); cs = Array.from(g); }
    cs = cs.filter(c => !seen.has(c)); cs.forEach(c => seen.add(c));
    cs.filter(c => !RAW[c]).forEach(c => CMISS.push(c));
    const items = cs.filter(c => RAW[c]).map(c => RAW[c]);
    if (items.length) DAYS.push({ title: t, intro: 'Знаки из программы вашего класса.', items: items, cls: 1, n: DAYS.filter(d => d.cls).length + 1 });
  });
}
function bookCard() {
  if (classCount() || typeof BOOKS === 'undefined' || !BOOKS.length) return '';
  const ix = DAYS.map((d, i) => d.book ? i : -1).filter(i => i >= 0), done = ix.filter(i => dayDone(i)).length;
  return `<button class="review" data-a="book" style="background:#EEF0FA;color:#27305E"><div class="grow"><b>Учебники MSU · Elementary Chinese ${BOOKS.length > 1 ? 'I и II' : 'I'}</b><br><span>${ix.length} ${plural(ix.length, 'урок', 'урока', 'уроков')} по книгам${done ? ` · пройдено ${done}` : ''}</span></div><span style="font-size:22px">›</span></button>`;
}
function classCount() { const s = new Set(); DAYS.filter(d => d.cls).forEach(d => d.items.forEach(a => s.add(a[0]))); return s.size; }
function programSize() { const s = new Set(); DAYS.forEach(d => d.items.forEach(a => s.add(a[0]))); return s.size; }
function storyDay(st) { let m = 0; st.lines.forEach(l => l[0].forEach(t => { if (t.length > 1) Array.from(t[0]).forEach(c => { if (BY[c]) m = Math.max(m, BY[c].day); }); })); return m; }
STORIES.sort((a, b) => storyDay(a) - storyDay(b));
const KEY = 'hanzi7.v1';
const INTERVAL = [0, 1, 2, 4, 7, 15, 30, 60, 120];   // 60 and 120 days: old characters stop piling up (build-28)
const $app = document.getElementById('app');

/* ---------- state ---------- */
function blank() { return { v: 1, items: {}, days: {}, streak: { last: 0, n: 0 }, opts: { py: true } }; }
function valid(s) { return s && s.v === 1 && typeof s.items === 'object' && typeof s.days === 'object'; }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return Object.assign(blank(), s); } catch (e) { } return blank(); }
let S = load();
classDays();
setTimeout(catchUp, 0);
/* 25.12: five seals became course characters — swap them for new ones, keeping what was collected */
if (S.seals && !S.sealsV2) { const sw = { '喜': '竹', '和': '梅', '花': '兰', '星': '菊', '茶': '虎' }; S.seals = S.seals.map(c => sw[c] || c); S.sealsV2 = 1; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
function rec(ch) { return S.items[ch] || (S.items[ch] = { box: 0, due: 0, r: 0, w: 0 }); }
function isLearned(ch) { const r = S.items[ch]; return !!(r && r.box > 0); }
function learnedCount() { return ALL.filter(x => isLearned(x.ch)).length; }
function dueList() { const t = today(); return ALL.filter(x => { const r = S.items[x.ch]; return r && r.box > 0 && r.due <= t; }); }
function markActive() {
  const t = today();
  if (S.streak.last === t) return;
  const fz = S.freeze || 0, gap = t - S.streak.last;
  if (gap === 1) S.streak.n++;
  else if (gap === 2 && fz > 0 && S.streak.n > 0) { S.freeze = fz - 1; S.streak.n++; S.frozeNote = 1; }   // one missed day is covered
  else S.streak.n = 1;
  S.streak.last = t;
  if (S.streak.n % 7 === 0 && (S.freeze || 0) < 2) { S.freeze = (S.freeze || 0) + 1; S.freezeNew = 1; }
}
/* ---------- overload brake: few new lessons a day, reviews first when they pile up, catch-up after a break, pause ---------- */
const DUE_MAX = 40;
function newCap() { return S.opts.cap || 2; }
function lessonsToday() { return S.lt && S.lt.d === today() ? S.lt.n : 0; }
function catchUp() {                     // back after 3+ days with a big pile: weakest first, at most 30 a day
  const t = today(); if (S.pause || S.spreadDay === t || t - (S.streak.last || t) < 3) return;
  const due = dueList(); if (due.length <= 50) return;
  due.sort((a, b) => (S.items[a.ch].box - S.items[b.ch].box) || (S.items[a.ch].due - S.items[b.ch].due));
  due.forEach((x, i) => { S.items[x.ch].due = t + Math.floor(i / 30); });
  S.spreadDay = t; S.spreadNote = Math.ceil(due.length / 30); save();
}
function pauseOn() { S.pause = today(); save(); }
function pauseOff() {
  if (!S.pause) return;
  const d = today() - S.pause;
  if (d > 0) { for (const c in S.items) { const r = S.items[c]; if (r.box > 0) r.due += d; } if (S.pause - S.streak.last <= 1) S.streak.last += d; }
  S.pause = 0; save();
}
function streakNow() { const t = today(), g = t - S.streak.last; return (g <= 1 || (g === 2 && (S.freeze || 0) > 0)) ? S.streak.n : 0; }
/* characters answered wrong recently: "Fix mistakes" */
function missAdd(ch) { const m = S.miss || (S.miss = []); const i = m.indexOf(ch); if (i >= 0) m.splice(i, 1); m.push(ch); if (m.length > 30) m.shift(); }
function missDel(ch) { if (S.miss) { const i = S.miss.indexOf(ch); if (i >= 0) S.miss.splice(i, 1); } }
/* "you recognise X% of the characters in everyday text" (FREQ: ppm of text, SUBTLEX-CH + BCC) */
function readPct() { if (typeof FREQ === 'undefined') return 0; let n = 0; for (const c in FREQ) if (isLearned(c)) n += FREQ[c]; return Math.round(n / 1e4); }
function readPctAll() { if (typeof FREQ === 'undefined') return 0; let n = 0; for (const c in FREQ) n += FREQ[c]; return Math.round(n / 1e4); }
function learn(ch) { const r = rec(ch); if (r.box === 0) { r.box = 1; r.due = today() + 1; } markActive(); save(); }
function grade(ch, ok) {
  const r = rec(ch);
  if (ok) { r.box = Math.min(r.box + 1, INTERVAL.length - 1); r.r++; } else { r.box = 1; r.w++; }
  r.due = today() + INTERVAL[r.box];
  markActive(); save();
}
/* each day is split into short lessons of 4 characters (about 3 minutes) */
const PER = 4;
/* The first week (7 days) comes from data.js; data/more.js adds sets after it. A set opens when 80% of the previous one is learned. */
const W1 = typeof WEEK1 === 'number' ? WEEK1 : DAYS.length;
const OPEN_AT = 0.8;
function dayName(i) { return i >= NC ? (DAYS[i].cls ? 'Класс' : 'Учебник') : i < W1 ? `День ${i + 1}` : `Набор ${i - W1 + 1}`; }
function learnedIn(i) { return DAYS[i].items.filter(a => isLearned(a[0])).length; }
function dayOpen(i) { return i === 0 || dayDone(i) || dayDone(i - 1) || learnedIn(i - 1) >= Math.ceil(DAYS[i - 1].items.length * OPEN_AT); }
function lessonsIn(d) { return Math.ceil(DAYS[d].items.length / PER); }
function lessonDone(d, c) { if (d >= NC) return DAYS[d].items.slice(c * PER, c * PER + PER).every(a => isLearned(a[0])); return !!S.days[d] || !!(S.les && S.les[d + '.' + c]); }
function dayDone(i) { if (i < NC && S.days[i]) return true; for (let c = 0; c < lessonsIn(i); c++) if (!lessonDone(i, c)) return false; return true; }
function currentDay() { for (let i = 0; i < NC; i++) if (!dayDone(i)) return i; return -1; }
function nextClassLesson() { for (let d = NC; d < DAYS.length; d++) if (DAYS[d].cls) for (let c = 0; c < lessonsIn(d); c++) if (!lessonDone(d, c)) return { d: d, c: c }; return null; }
function nextLesson() { const k = nextClassLesson(); if (k) return k; const d = currentDay(); if (d < 0) return null; for (let c = 0; c < lessonsIn(d); c++) if (!lessonDone(d, c)) return { d: d, c: c }; return null; }
function lessonsDoneIn(d) { let n = 0; for (let c = 0; c < lessonsIn(d); c++) if (lessonDone(d, c)) n++; return n; }
/* points: daily goal and total */
function goal() { return S.opts.goal || 50; }
function xpToday() { return S.xp && S.xp.d === today() ? S.xp.n : 0; }
function addXP(n) {
  const before = xpToday();
  S.xp = { d: today(), n: before + n }; S.total = (S.total || 0) + n; markActive(); save();
  if (before < goal() && before + n >= goal()) { toast('Цель дня выполнена! Серия продолжается'); setTimeout(() => sfx('done'), 400); setTimeout(() => quest('goal'), 1800); }
}
function storyOpen(st) { return st.lines.every(l => l[0].every(t => t.length < 2 || Array.from(t[0]).every(isLearned))); }
/* story of the day: a new one if there is one, otherwise a different read one each day */
function storyOfDay() {
  const open = STORIES.filter(storyOpen); if (!open.length) return null;
  const read = S.read || {}, fresh = open.find(t => !read[t.id]);
  if (S.sd && S.sd.d === today()) { const p = open.find(t => t.id === S.sd.id); if (p && (!read[p.id] || !fresh)) return p; }
  const st = fresh || open[today() % open.length];
  S.sd = { d: today(), id: st.id }; save(); return st;
}
/* daily quests: 3 small tasks, all done → chest with a seal */
const QUESTS = { lesson: 'Пройди урок', review: 'Повтори знаки', pairs: 'Сыграй в «Пары»', blitz: 'Блиц: набери 15 очков', story: 'Прочитай историю дня', combo: 'Серия: 5 верных подряд', goal: 'Выполни цель дня' };
function questsToday() {
  const t = today();
  if (!S.q || S.q.d !== t) {
    const first = nextLesson() ? 'lesson' : (dueList().length ? 'review' : 'goal');
    const pool = learnedCount() >= 5 ? ['pairs', 'blitz', 'combo'] : ['combo'];
    if (STORIES.some(storyOpen)) pool.push('story');
    if (first !== 'goal') pool.push('goal');
    const list = [first]; let i = t;
    while (list.length < 3 && pool.length) list.push(pool.splice(i++ % pool.length, 1)[0]);
    S.q = { d: t, list: list, done: {}, open: false }; save();
  }
  return S.q;
}
function quest(k) {
  const q = questsToday();
  if (q.list.indexOf(k) < 0 || q.done[k]) return;
  q.done[k] = 1; save();
  const n = q.list.filter(x => q.done[x]).length;
  toast(n === q.list.length ? 'Все задания дня выполнены — открой сундук!' : `Задание ${n} из ${q.list.length}: ${QUESTS[k]} ✓`);
}
function questsAll(q) { return q.list.every(k => q.done[k]); }
function storyNeed(st) { const m = new Set(); st.lines.forEach(l => l[0].forEach(t => { if (t.length > 1) Array.from(t[0]).forEach(c => { if (!isLearned(c)) m.add(c); }); })); return m.size; }

/* ---------- helpers ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="#B3261E" stroke-width="2.2" aria-hidden="true" width="18" height="18"><path d="M12 3c2 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 3"/></svg>'
};
/* scene pictures for the sets (data/scenes.js): the real strokes appear over the scene one by one */
/* Card picture: Noto Emoji 3D (data/emo.js, files in emo/) where one fits the meaning, otherwise the drawn scene (data/scenes.js). */
const EMO_BG = ['#F6EBDD', '#EAF2E3', '#EEF0FA', '#FDF1E4', '#F1ECF7', '#E8F3F4'];
function emoScene(ch) {
  const e = typeof EMO !== 'undefined' && EMO[ch]; if (!e) return '';
  const bg = EMO_BG[ch.charCodeAt(0) % EMO_BG.length], img = (c, x, y, w) => `<image href="emo/${c}.webp" x="${x}" y="${y}" width="${w}" height="${w}"/>`;
  return `<rect x="4" y="4" width="92" height="92" rx="16" fill="${bg}"/>` + (e.length > 1 ? img(e[0], 8, 8, 54) + img(e[1], 40, 40, 54) : img(e[0], 13, 13, 74));
}
/* Parts picture: each part of the character as a picture in its place (form + meaning); a part without a picture is drawn as itself.
   Meaning part on a soft red patch, sound part (SOUND) on a soft blue patch — colours only on the card, plain in games. */
const PBOX = { '⿰': [[6, 20, 44], [50, 20, 44]], '⿱': [[28, 5, 44], [28, 51, 44]], '⿺': [[5, 42, 50], [44, 8, 46]], '⿸': [[5, 5, 50], [42, 42, 50]],
  '⿹': [[45, 5, 50], [5, 42, 48]], '⿵': [[12, 5, 76], [30, 40, 40]], '⿴': [[8, 8, 84], [30, 30, 40]], '⿷': [[5, 12, 62], [42, 30, 42]], '⿻': [[8, 8, 62], [36, 36, 56]] };
function partsScene(ch) {
  const p = typeof EMOP !== 'undefined' && EMOP[ch]; if (!p) return '';
  const box = PBOX[p[0]] || PBOX['⿰'], snd = SOUND[ch] && SOUND[ch][0], wrap = p[0] !== '⿰' && p[0] !== '⿱';
  let out = `<rect x="4" y="4" width="92" height="92" rx="16" fill="#FBF6EC"/>`;
  [0, 1].forEach(i => {
    const [x, y, w] = box[i], part = p[3 + i], code = p[1 + i], sound = part === snd;
    if (!wrap) out += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="10" fill="${sound ? '#DCE8F6' : '#F6DDD8'}"/>`;
    const op = wrap && i === 0 ? ' opacity="0.75"' : '';
    out += code ? `<image href="emo/${code}.webp" x="${x + w * 0.08}" y="${y + w * 0.08}" width="${w * 0.84}" height="${w * 0.84}"${op}/>`
      : `<text x="${x + w / 2}" y="${y + w * 0.55}" font-size="${w * 0.78}" text-anchor="middle" dominant-baseline="central" fill="${sound ? '#2F5C9A' : '#B3261E'}" font-family="'Noto Sans SC','PingFang SC',sans-serif"${op}>${part}</text>`;
  });
  const m = typeof EMO !== 'undefined' && EMO[ch];
  if (m && !wrap) out += `<circle cx="86" cy="13" r="11" fill="#fff"/><image href="emo/${m[0]}.webp" x="77" y="4" width="18" height="18"/>`;
  return out;
}
// Back to the drawn scenes (29.12): the user found them clumsy but they helped to remember. emoScene/partsScene (Noto Emoji) are kept, unused.
function sceneOf(ch) { return typeof SCENES !== 'undefined' && SCENES[ch] ? SCENES[ch] : ''; }
function strokesSvg(ch) { const D = STROKES[ch]; return D ? `<svg class="over2" viewBox="0 0 100 100" aria-hidden="true"><g transform="scale(0.09765625,-0.09765625) translate(0,-900)">${D[0].map((d, i) => `<path d="${d}" style="--i:${i}"/>`).join('')}</g></svg>` : ''; }
function pic(key) { return key && PICS[key] ? `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true">${PICS[key]}</svg>` : ''; }
function hz(t, cls) { return `<span class="hz ${cls || ''}" lang="zh-Hans">${t}</span>`; }
function tone(py) {
  if (/[āēīōūǖ]/.test(py)) return '1-й тон → ровный';
  if (/[áéíóúǘ]/.test(py)) return '2-й тон ↗ вверх';
  if (/[ǎěǐǒǔǚ]/.test(py)) return '3-й тон ↘↗ вниз-вверх';
  if (/[àèìòùǜ]/.test(py)) return '4-й тон ↘ резко вниз';
  return 'лёгкий тон';
}
function toneNum(py) { return /[āēīōūǖ]/.test(py) ? 1 : /[áéíóúǘ]/.test(py) ? 2 : /[ǎěǐǒǔǚ]/.test(py) ? 3 : /[àèìòùǜ]/.test(py) ? 4 : 0; }
/* pitch line of the tone: top = high voice, bottom = low */
function toneSvg(py) {
  if (Array.from(py).filter(c => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(c)).length !== 1) return '';
  const d = ['M14 40h0', 'M14 8H186', 'M14 30Q100 26 186 6', 'M14 18Q70 42 110 40Q150 38 186 8', 'M14 6L186 38'][toneNum(py)];
  return `<svg class="tonesvg" viewBox="0 0 200 46" role="img" aria-label="${tone(py)}"><path d="M8 4H192M8 42H192" stroke="#EFE6D6" stroke-width="2"/><path d="${d}" fill="none" stroke="#B3261E" stroke-width="6" stroke-linecap="round"/></svg>`;
}
function partsHtml(x, withResult) {
  if (!x.parts) return '';
  const snd = SOUND[x.ch] && SOUND[x.ch][0];
  const p = x.parts.map(c => `<button class="part ${c === snd ? 'psnd' : 'pmean'}" data-a="part" data-v="${c}|${x.ch}" aria-label="${c === snd ? 'часть со звуком' : 'часть со смыслом'}">${hz(c)}</button>`).join('<div class="op">+</div>');
  return `<div class="parts">${p}${withResult ? `<div class="op">=</div><div class="part res">${withResult === true ? hz(x.ch) : withResult}</div>` : ''}</div><div class="small mut">красный — смысл, синий — звук. Нажми на часть.</div>`;
}
function partName(c) {
  const k = typeof PARTN !== 'undefined' && PARTN[c], e = LANG === 'en' ? 1 : 0;
  if (BY[c] && (isLearned(c) || !(KEYPARTS[c] || k))) return BY[c].ru.split(',')[0];
  return KEYPARTS[c] ? KEYPARTS[c][e] : k ? k[e] : '';
}
/* every course character that has this part, learned ones bright */
function familyOf(c) { return ALL.filter(y => y.ch !== c && ((y.parts && y.parts.indexOf(c) >= 0) || (SOUND[y.ch] && SOUND[y.ch][0] === c))); }
function openFamily(c) {
  const fam = familyOf(c), known = fam.filter(y => isLearned(y.ch)).length, snd = fam.filter(y => SOUND[y.ch] && SOUND[y.ch][0] === c).length;
  sheet(`<h2>Семья ${hz(c)}</h2><div class="mut">${partName(c) ? partName(c) + ' · ' : ''}${snd >= 2 ? 'подсказывает звук' : 'подсказывает смысл'} · знаешь ${known} из ${fam.length}</div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${fam.map(y => `<div class="opt hzopt" style="min-height:76px;font-size:30px;${isLearned(y.ch) ? 'border-color:#2E6B4F' : 'opacity:.4'}"><span class="hz" lang="zh-Hans">${y.ch}</span><span class="small" style="font-size:12px">${isLearned(y.ch) ? y.py : '?'}</span></div>`).join('')}</div>
    <button class="btn" data-s="close">Понятно</button>`);
}
function partsNames(x) {
  return x.parts.map(c => partName(c) ? `${c} ${partName(c)}` : c).join(' + ');
}
function seenIn(ch) { return ALL.filter(y => y.parts && y.parts.indexOf(ch) >= 0).slice(0, 4); }
function wordsWith(ch) { return WORDS.filter(w => w[0].indexOf(ch) >= 0); }
function wordOpen(w) { return Array.from(w[0]).every(c => isLearned(c)); }
function toast(t) { if (window.Engine) Engine.toast(L10(t)); }
/* ---------- English: phrases, then patterns with numbers, then single words (only when LANG === 'en') ---------- */
const EN_UI = [
 ['Сегодня', 'Today'], ['Меню', 'Menu'], ['Закрыть', 'Close'], ['Назад', 'Back'], ['На главную', 'Home'], ['Дальше', 'Next'], ['Готово', 'Done'], ['Отмена', 'Cancel'], ['Понятно', 'Got it'],
 ['Цель дня выполнена! Серия продолжается', 'Daily goal reached! Your streak continues'], ['Цель дня выполнена ✓', 'Daily goal reached ✓'], ['Цель дня', 'Daily goal'],
 ['Один короткий урок — и день засчитан', 'One short lesson and the day counts'], ['Все 7 дней пройдены!', 'All 7 days completed!'], ['Все наборы пройдены!', 'All sets completed!'],
 ['Дальше: наборы по 12 знаков', 'Next: sets of 12 characters'], ['Неделя 1', 'Week 1'],
 ['Играй в «Пары», «Блиц» и читай истории — так знаки останутся в памяти.', 'Play Pairs and Blitz and read stories — that keeps the characters in memory.'],
 ['знаки, которые пора освежить · +5 очков', 'characters due for review · +5 points'], ['Повторить', 'Review'],
 ['найди знак и смысл · 1 мин', 'match characters and meanings · 1 min'], ['откроется после 5 знаков', 'opens after 5 characters'], ['сколько успеешь?', 'how many can you get?'],
 ['Блиц 60 с', 'Blitz 60 s'], ['Пары', 'Pairs'], ['рекорд', 'record'], ['Ты открыл все истории!', 'You have opened all the stories!'],
 ['прочитана сегодня ✓ · завтра будет другая', 'read today ✓ · a new one tomorrow'], ['прочитай без перевода · +3 очка', 'read it without translation · +3 points'], ['прочитай · +5 очков', 'read it · +5 points'],
 ['История дня', 'Story of the day'], ['Новая история!', 'New story!'], ['Ты уже читаешь', 'You can already read'], ['Все уроки по дням', 'All lessons by day'], ['Дней подряд', 'Days in a row'],
 ['Задания дня', 'Daily quests'], ['новые каждый день', 'new every day'], ['Открыть сундук!', 'Open the chest!'], ['Сундук дня', 'Daily chest'], ['Мои печати', 'My seals'],
 ['Пройди урок', 'Complete a lesson'], ['Повтори знаки', 'Review characters'], ['Сыграй в «Пары»', 'Play Pairs'], ['Блиц: набери 15 очков', 'Blitz: score 15 points'], ['Прочитай историю дня', 'Read the story of the day'],
 ['Серия: 5 верных подряд', 'Streak: 5 correct in a row'], ['Выполни цель дня', 'Reach the daily goal'], ['Все задания дня выполнены — открой сундук!', 'All daily quests done — open the chest!'], ['Задание', 'Quest'],
 ['Все печати собраны!', 'All seals collected!'], ['Печатей пока нет', 'No seals yet'], ['Сундук дал очки.', 'The chest gave you points.'], ['Выполни 3 задания дня — откроешь сундук с печатью.', 'Complete 3 daily quests to open a chest with a seal.'],
 ['Новая печать · +15 очков', 'New seal · +15 points'], ['Печати из сундука', 'Seals from the chest'], ['Коллекция печатей', 'Seal collection'], ['Каждый день — 3 задания. Все выполнены — сундук с новой печатью.', 'Every day — 3 quests. Complete them all for a chest with a new seal.'],
 ['Забрать', 'Collect'], ['Печати', 'Seals'], ['Все уроки', 'All lessons'], ['Пока нечего повторять', 'Nothing to review yet'], ['Тренировка', 'Practice'], ['Повторение', 'Review'],
 ['новых знака · 3 минуты', 'new characters · 3 minutes'], ['новых знаков · 3 минуты', 'new characters · 3 minutes'], ['новый знак · 3 минуты', 'new character · 3 minutes'],
 ['Уже знаю этот знак', 'I already know this one'], ['Скачать все звуки для офлайна', 'Download all sounds for offline'], ['Скачиваю звуки…', 'Downloading sounds…'], ['Готово: все звуки работают без интернета', 'Done: all sounds work offline'], ['Интернет пропал — нажмите ещё раз позже', 'Connection lost — tap again later'], ['Класс и рейтинг', 'Class & ranking'], ['Войти в класс', 'Join a class'], ['Код даст преподаватель. Имя и почта не нужны — только ник.', 'Your teacher gives you the code. No name or email — just a nickname.'], ['Код класса', 'Class code'], ['Ник в классе', 'Nickname'],
 ['Показывать меня в рейтинге класса', 'Show me in the class ranking'], ['Войти', 'Join'], ['Вы преподаватель?', 'Are you a teacher?'], ['Создайте класс и раздайте код студентам. Вы увидите прогресс класса и знаки, в которых ошибаются чаще всего. Бесплатно.', 'Create a class and share the code with students. You will see the class progress and the characters they miss most. Free.'],
 ['Название класса', 'Class name'], ['Создать класс', 'Create class'], ['Нет интернета — попробуйте позже.', 'No internet — try again later.'], ['Не получилось. Проверьте код.', 'That did not work. Check the code.'], ['Нет интернета — рейтинг появится, когда будет сеть.', 'No internet — the ranking will appear when you are online.'],
 ['Вас нет в этом классе. Выйдите и войдите снова.', 'You are not in this class. Leave and join again.'], ['Загружаю…', 'Loading…'], ['Где класс ошибается', 'What the class gets wrong'], ['За 2 недели: знак · сколько студентов ошиблись', 'Last 2 weeks: character · students who missed it'], ['Пока ошибок нет', 'No mistakes yet'],
 ['Рейтинг недели', 'This week\'s ranking'], ['рейтинг недели', 'this week\'s ranking'], ['1 верный ответ = 1 очко · новая неделя с понедельника', '1 right answer = 1 point · a new week starts on Monday'], ['Пока никого', 'Nobody yet'], ['(скрыт)', '(hidden)'],
 ['Скрыть меня из рейтинга', 'Hide me from the ranking'], ['Показывать меня в рейтинге', 'Show me in the ranking'], ['Выйти из класса и удалить мои данные', 'Leave the class and delete my data'], ['Выйти из класса?', 'Leave the class?'], ['Ваш ник и все ответы в этом классе будут удалены с сервера. Прогресс в приложении останется.', 'Your nickname and all your answers in this class will be deleted from the server. Your progress in the app stays.'],
 ['Выйти и удалить', 'Leave and delete'], ['Вы вышли из класса, данные удалены', 'You left the class; your data was deleted'], ['Введите код из 6 знаков и ник', 'Enter the 6-character code and a nickname'], ['Класс с таким кодом не найден', 'No class with this code'], ['Не получилось войти', 'Could not join'], ['Нет интернета — попробуйте позже', 'No internet — try again later'],
 ['Не получилось создать класс', 'Could not create the class'], ['Класс создан', 'Class created'], ['Код для студентов:', 'Code for students:'], ['Студенты: Меню → Класс → ввести код. Этот телефон — ваш учительский: если удалите приложение, доступ учителя пропадёт.', 'Students: Menu → Class → enter the code. This phone holds your teacher access: if you delete the app, the teacher access is lost.'],
 ['Понятно', 'Got it'], ['Класс', 'Class'], ['Ошибка?', 'Mistake?'], ['Анонимно: только знак, причина и ваш комментарий.', 'Anonymous: only the character, the reason and your comment.'], ['Что не так? (можно пропустить)', 'What is wrong? (optional)'],
 ['Перевод', 'Meaning / translation'], ['Пиньинь или тон', 'Pinyin or tone'], ['Звук', 'Audio'], ['Черты знака', 'Strokes'], ['Картинка или подсказка', 'Picture or hint'], ['Мой ответ правильный', 'My answer should be right'], ['Другое', 'Other'],
 ['Отправить', 'Send'], ['Отмена', 'Cancel'], ['Сохранено — отправится, когда появится интернет', 'Saved — it will be sent when you are online'], ['Спасибо! Мы проверим и исправим', 'Thank you! We will check and fix it'], ['Лестница пройдена', 'Ladder finished'], ['Лестница', 'Ladder'], ['всё сложнее · 3 жизни', 'harder and harder · 3 lives'], ['Тоны', 'Tones'], ['проведи линию тона пальцем', 'swipe the tone line'],
 ['Вставь знак', 'Fill the gap'], ['пропуск в слове · 1 мин', 'missing character in a word · 1 min'], ['откроется после 3 слов', 'opens after 3 words'], ['Нужно хотя бы 3 открытых слова', 'You need at least 3 open words'],
 ['Какой тон? Проведи линию пальцем', 'Which tone? Swipe the line'], ['Какой знак пропущен?', 'Which character is missing?'], ['Что значит этот знак?', 'What does this character mean?'], ['Новый рекорд!', 'New record!'],
 ['верных ответов', 'right answers'], ['рекорд', 'record'], ['Ступень', 'Step'], ['ступень', 'step'], ['Жизни', 'Lives'], ['ты узнаёшь', 'you recognise'], ['Нажми на иероглиф, чтобы открыть карточку, или «Повторить тему» — тренировка без влияния на расписание.', 'Tap a character to open its card, or "Review topic" to practise without changing your schedule.'], ['Отлично — этот знак пропускаем', 'Great — skipping this one'], ['Исправь ошибки', 'Fix your mistakes'], ['знаки, где ты ошибся · быстрый урок', 'characters you got wrong · a quick round'],
 ['подсказывает звук', 'hints at the sound'], ['подсказывает смысл', 'hints at the meaning'], ['Семья', 'Family'], ['знаешь', 'you know'],
 ['знаков в обычном тексте', 'of the characters in everyday text'], ['Ты узнаёшь', 'You recognise'], ['после всех наборов будет', 'after all sets'], ['заморозка серии', 'streak freeze'], ['заморозки серии', 'streak freezes'],
 ['Пропущенный день закрыла заморозка — серия цела!', 'A streak freeze covered the missed day — your streak is safe!'], ['Неделя серии — держи заморозку: один пропуск не сбросит серию', 'A week in a row — here is a streak freeze: one missed day will not break your streak'],
 ['Цвет — насколько крепко знак в памяти: серый — ещё нет, зелёный — учишь, тёмно-зелёный — крепко, золотой — надолго.', 'Colour shows how well you know it: grey — not yet, green — learning, dark green — solid, gold — long-term.'], ['Рисунок', 'Picture'], ['Медленно', 'Slowly'], ['Подсказка звука', 'Sound hint'],
 ['Часть иероглифа подсказывает чтение — так устроено большинство иероглифов.', 'Part of the character hints at its reading — most characters work this way.'],
 ['это настоящий древний рисунок.', 'this is a real ancient picture.'], ['На самом деле', 'Actually'], ['Ещё раз', 'Again'], ['Запомнил', 'Got it'], ['К списку', 'To the list'],
 ['Превратить в иероглиф', 'Turn into a character'], ['Запоминалка', 'Memory aid'], ['Подсказка', 'Hint'], ['Встретишь в', 'You will see it in'], ['Нарисовать', 'Draw'],
 ['Какой иероглиф значит', 'Which character means'], ['Собери смысл', 'Put the meaning together'], ['Что значит этот иероглиф?', 'What does this character mean?'], ['Верно!', 'Correct!'], ['Почти.', 'Almost.'],
 ['Урок готов!', 'Lesson done!'], ['новых знаков', 'new characters'], ['ошибок', 'mistakes'], ['Новые слова, которые ты можешь прочитать:', 'New words you can read:'],
 ['прочитай её прямо сейчас', 'read it right now'], ['Следующий урок · 3 мин', 'Next lesson · 3 min'], ['Тренировка готова', 'Practice done'], ['Повторение готово', 'Review done'],
 ['вопросов', 'questions'], ['Знаки с ошибками вернутся завтра.', 'Characters you missed will come back tomorrow.'], ['Слова и фразы', 'Words and phrases'],
 ['Слова открываются, когда выучены все их иероглифы.', 'Words open when you have learned all their characters.'], ['Открыто', 'Open:'], ['Пройди первый день — и появятся первые слова.', 'Finish the first day to unlock the first words.'],
 ['ждут впереди', 'are waiting ahead'], ['Ещё', 'More:'], ['выучено', 'learned'], ['Повторить тему', 'Review topic'], ['Все иероглифы и темы', 'All characters and topics'], ['Все иероглифы', 'All characters'],
 ['Зелёная рамка — выучено. Нажми на иероглиф, чтобы открыть карточку, или «Повторить тему» — тренировка без влияния на расписание.', 'Green frame — learned. Tap a character to open its card, or "Review topic" to practise without changing your review schedule.'],
 ['Карточка', 'Card'], ['+5 очков за историю', '+5 points for the story'], ['+3 очка за историю дня', '+3 points for the story of the day'], ['Нужно хотя бы 5 выученных знаков', 'You need at least 5 learned characters'],
 ['Нажми иероглиф, потом его значение.', 'Tap a character, then its meaning.'], ['Все пары за', 'All pairs in'], ['Новый рекорд!', 'New record!'], ['Время вышло', 'Time is up'], ['Правильно', 'Correct'], ['Счёт', 'Score'],
 ['Серия ×3!', 'Streak ×3!'], ['Серия ×2!', 'Streak ×2!'], ['серия', 'streak'], ['Все знаки ты уже знаешь', 'You already know every character'], ['Нажми на слово — увидишь чтение и перевод', 'Tap a word to see its reading and translation'],
 ['Сначала прочитай сам, потом проверь перевод.', 'Read it yourself first, then check the translation.'], ['Скрыть перевод', 'Hide translation'], ['Перевод', 'Translation'], ['Прочитал', 'I read it'],
 ['прочитано ✓', 'read ✓'], ['новая', 'new'], ['Истории', 'Stories'], ['Каждая история — только из выученных знаков. Учишь новые — открываются новые истории.', 'Every story uses only characters you know. Learn new ones to open new stories.'],
 ['Пиньинь (чтение латиницей)', 'Pinyin (reading in Latin letters)'], ['показывать', 'shown'], ['скрыт', 'hidden'], ['Звук и голос', 'Sound and voice'], ['Сохранить копию прогресса', 'Save a progress backup'],
 ['Загрузить копию', 'Load a backup'], ['Начать заново', 'Start over'], ['О приложении', 'About'], ['Лицензии', 'Licenses'], ['Язык: Русский', 'Language: English'],
 ['ещё впереди', 'is still ahead'], ['Лучше идти по порядку: каждый день опирается на предыдущий. Открыть всё равно?', 'It is better to go in order: each day builds on the previous one. Open anyway?'], ['Лучше идти по порядку: каждый день опирается на предыдущий.', 'It is better to go in order: each day builds on the previous one.'], ['Открыть всё равно?', 'Open anyway?'], ['Вернуться', 'Go back'], ['Открыть', 'Open'],
 ['Начать заново?', 'Start over?'], ['Весь прогресс сотрётся. Сначала можно сохранить копию.', 'All progress will be erased. You can save a backup first.'], ['Стереть прогресс', 'Erase progress'], ['Прогресс сброшен', 'Progress reset'],
 ['Рисунки и тексты — собственные. Порядок черт: данные Make Me a Hanzi (Shaunak Kishore) и hanzi-writer-data (David Chanin), получены из шрифтов Arphic Technology и распространяются по лицензии ARPHIC PUBLIC LICENSE:', 'Pictures and texts are our own. Stroke order: Make Me a Hanzi (Shaunak Kishore) and hanzi-writer-data (David Chanin), derived from Arphic Technology fonts and distributed under the ARPHIC PUBLIC LICENSE:'],
 ['Нарисуй', 'Draw'], ['начни у цифры, веди по стрелке', 'start at the number, follow the arrow'], ['Обведи серый иероглиф', 'Trace the grey character'], ['Стереть', 'Erase'], ['Толщина кисти', 'Brush thickness'],
 ['Тонкая', 'Thin'], ['Средняя', 'Medium'], ['Толстая', 'Thick'], ['Поле для рисования', 'Drawing area'], ['Хорошо! Можно дорисовать или нажать «Дальше»', 'Good! Keep drawing or tap "Next"'], ['Отлично! Иероглиф нарисован ✓', 'Great! Character drawn ✓'],
 ['Не та черта. Нужна черта', 'Wrong stroke. You need stroke'], ['от цифры по стрелке', 'from the number along the arrow'], ['Другое направление: начни у цифры', 'Other direction: start at the number'], ['Черта', 'Stroke'],
 ['Звук появится после обновления', 'Sound will come with the next update'], ['На телефоне нет синтеза речи', 'This phone has no text-to-speech'], ['Этот браузер не умеет читать вслух', 'This browser cannot read aloud'], ['Нужен китайский голос', 'A Chinese voice is needed'],
 ['Приложение читает вслух голосом телефона. Китайский голос нужно один раз скачать: Настройки → Синтез речи (Text-to-speech) → Google → Установить голосовые данные → Китайский (Мандарин). Это бесплатно.', 'The app reads aloud with the phone\'s voice. Download a Chinese voice once: Settings → Text-to-speech → Google → Install voice data → Chinese (Mandarin). It is free.'],
 ['Китайский голос нужно один раз скачать: на iPhone — Настройки → Универсальный доступ → Устный контент → Голоса → Китайский (Китай материковый). Это бесплатно.', 'Download a Chinese voice once: on iPhone — Settings → Accessibility → Spoken Content → Voices → Chinese (China mainland). It is free.'],
 ['Открыть настройки голоса', 'Open voice settings'], ['Голос для иероглифов', 'Voice for characters'], ['Женский', 'Female'], ['Мужской', 'Male'], ['Разные', 'Mixed'], ['Голос телефона', 'Phone voice'],
 ['Живые записи носителей: иероглифы — Tone Perfect (Университет штата Мичиган), слова, фразы и истории — Audio-CMN (Yue Tan).', 'Real recordings of native speakers: characters — Tone Perfect (Michigan State University), words, phrases and stories — Audio-CMN (Yue Tan).'],
 ['Записи голосов:', 'Voice recordings:'],
 ['Записи распространяются по лицензии', 'The recordings are distributed under the'], ['Записи слов, фраз и историй:', 'Recordings of words, phrases and stories:'], ['Лицензия Creative Commons Attribution-ShareAlike 4.0', 'License: Creative Commons Attribution-ShareAlike 4.0'], ['переведены в моно MP3 48 кбит/с; фразы и истории, которых нет целиком, составлены из записей отдельных слов подряд (без обработки); 父 石 明 林 — запись знака с тем же звуком (富 十 名 临).', 'converted to mono MP3 48 kbit/s; phrases and stories without a whole recording are word recordings played one after another (no processing); 父 石 明 林 use a character with the same sound (富 十 名 临).'], ['используются с разрешения авторов в бесплатном некоммерческом приложении. Для приложения записи переведены в моно MP3 48 кбит/с, голоса FV1, FV2, MV1, MV2.', 'used with the authors\' permission in a free non-commercial app. For the app the recordings were converted to mono MP3 48 kbit/s, voices FV1, FV2, MV1, MV2.'], ['Послушать', 'Listen'], ['Произношение сразу', 'Pronounce right away'], ['иероглиф звучит при показе карточки', 'the character is spoken when a card opens'],
 ['Верный ответ', 'Correct answer'], ['перебор гучжэна вверх', 'rising guzheng notes'], ['Ошибка', 'Mistake'], ['мягкий низкий тон', 'soft low tone'], ['Кисть', 'Brush'], ['тихий шорох, когда черта засчитана', 'quiet rustle when a stroke counts'],
 ['Конец урока', 'End of lesson'], ['мелодия из пяти нот', 'a five-note melody'], ['Проверить голос', 'Test the voice'], ['Копия сохранена', 'Backup saved'], ['Не удалось сохранить', 'Could not save'],
 ['Файл не прочитан', 'File not read'], ['Прогресс загружен', 'Progress loaded'], ['Это не копия прогресса этого приложения', 'This is not a progress backup of this app'],
 ['1-й тон → ровный', '1st tone → level'], ['2-й тон ↗ вверх', '2nd tone ↗ rising'], ['3-й тон ↘↗ вниз-вверх', '3rd tone ↘↗ dip'], ['4-й тон ↘ резко вниз', '4th tone ↘ falling'], ['лёгкий тон', 'neutral tone'],
 ['Угадай по детали', 'Guess by the part'], ['Найди отличие', 'Spot the difference'], ['Про что этот знак?', 'What is this character about?'], ['Какой из похожих знаков значит', 'Which of these look-alikes means'],
 ['ключ подсказывает смысл', 'the part hints at the meaning'], ['незнакомый знак — угадай по ключу · 1 мин', 'unknown character — guess by its part · 1 min'], ['похожие знаки · 1 мин', 'look-alike characters · 1 min'],
 ['красный — смысл, синий — звук. Нажми на часть.', 'red — meaning, blue — sound. Tap a part.'], ['часть со смыслом', 'meaning part'], ['часть со звуком', 'sound part'], ['Игра готова', 'Game over'],
 ['откроется после 2 пар похожих выученных знаков', 'opens after 2 sets of look-alike learned characters'], ['Язык', 'Language'], ['Настройки', 'Settings']
];
EN_UI.push([': начни у цифры', ': start at the number'], ['· ~2 мин', '· ~2 min'], ['Знак открывается постепенно:', 'A character opens step by step:'], ['обведи → допиши черту → по точкам → по памяти', 'trace → finish the strokes → start dots → from memory'],
  ['Пройди 4 ступени — и на знаке появится печать «Пишу сам».', 'Pass 4 steps and the character gets an "I can write it" seal.'],
  ['Все выученные знаки с печатью! Выучи новые в уроках.', 'Every learned character has a seal! Learn new ones in lessons.'],
  ['Сначала пройди урок — здесь появятся выученные знаки, от самых простых.', 'Finish a lesson first — your learned characters will appear here, simplest first.'],
  ['Знак написан, но с подсказками — по памяти ещё раз', 'Done, but with hints — try from memory once more'], ['Напиши знак по памяти:', 'Write the character from memory:'],
  ['Допиши последнюю черту: начни у цифры', 'Finish the last stroke: start at the number'], ['Допиши последние черты: начни у цифры', 'Finish the last strokes: start at the number'],
  ['Печать «Пишу сам» на', '"I can write it" seal on'], ['Отлично, по памяти! · +1', 'Great, from memory! · +1'], [': открыта ступень', ': step unlocked:'],
  ['Мои прописи', 'My writing'], ['печатей:', 'seals:'], ['Допиши черту', 'Finish'], ['По точкам', 'Dots'], ['По памяти', 'Memory'], ['Обведи', 'Trace'], ['ступень', 'step'], ['печать', 'seal'], ['Знаки с этой деталью обычно связаны со смыслом', 'Characters with this part are usually about'], ['Выбери 3 знака, где есть', 'Pick 3 characters that contain'],
  ['Ты этот знак ещё не учил. Что он значит?', "You haven't learned this one yet. What does it mean?"], ['Подсказка: деталь', 'Hint: the part'], ['Смотри на деталь.', 'Look at the part.'],
  ['НОВАЯ ДЕТАЛЬ', 'NEW PART'], ['УГАДАЙ ПО ДЕТАЛИ', 'GUESS BY THE PART'], ['Проверить', 'Check'], ['Почти.', 'Almost.'], ['Придумай короткую смешную историю из деталей знака и его смысла — своя история запоминается лучше чужой.', 'Make up a short funny story from the parts of the character and its meaning — your own story sticks better than someone else\'s.'],
  ['✎ Придумать свою запоминалку', '✎ Make up your own memory aid'], ['Своя запоминалка для', 'Your own memory aid for'], ['Моя запоминалка:', 'My memory aid:'],
  ['Запоминалка сохранена · +3 очка', 'Memory aid saved · +3 points'], ['Запоминалка сохранена', 'Memory aid saved'], ['Запоминалка удалена', 'Memory aid deleted'], ['изменить', 'edit'], ['Картинки-эмодзи: Noto Emoji 3D, © Google LLC, лицензия Apache 2.0', 'Emoji pictures: Noto Emoji 3D, © Google LLC, Apache License 2.0'], ['Расписание повторений заморожено — серия и знаки ждут тебя.', 'Your review schedule is frozen — your streak and characters will wait for you.'],
  ['накопилось много повторений — новые знаки после них запомнятся лучше', 'lots of reviews piled up — new characters stick better after them'],
  ['Повтори, поиграй или пропиши знаки — новые завтра запомнятся лучше.', 'Review, play or practise writing — new ones will stick better tomorrow.'],
  ['На сегодня новых знаков хватит', 'Enough new characters for today'], ['Всё равно новый урок', 'New lesson anyway'], ['Ещё урок', 'One more lesson'],
  ['Продолжить учёбу', 'Resume learning'], ['Пауза включена — продолжить учёбу', 'Pause is on — resume learning'], ['Пауза (каникулы, сессия)', 'Pause (holidays, exams)'],
  ['Пауза: повторения не копятся, серия не сгорит', "Paused: reviews won't pile up and your streak is safe"], ['С возвращением! Расписание продолжено', 'Welcome back! Your schedule continues'],
  ['С возвращением! Повторения разложены на', 'Welcome back! Your reviews are spread over'], ['Новых уроков в день:', 'New lessons a day:'], ['Сначала повтори:', 'Review first:'], ['Пауза', 'Pause'],
  ['Пиши знак пальцем или стилусом по чертам: цифра — где начать, стрелка — куда вести. Это отдельная тренировка, в уроках рисовать не нужно.', 'Write the character with your finger or a stylus, stroke by stroke: the number shows where to start, the arrow where to go. This is a separate practice — lessons never ask you to draw.'],
  ['Короткие игры на знаки, которые ты уже выучил. Ошибки попадут в «Исправь ошибки».', 'Short games with the characters you have learned. Mistakes go to "Fix mistakes".'],
  ['Сначала пройди урок — здесь появятся выученные знаки.', 'Finish a lesson first — your learned characters will appear here.'],
  ['Прописи готовы · +5 очков', 'Writing done · +5 points'], ['пиши знаки по чертам', 'write characters stroke by stroke'], ['после первого урока', 'after the first lesson'],
  ['7 игр · по 1 минуте', '7 games · 1 minute each'], ['откроются после 5 знаков', 'open after 5 characters'], ['Или выбери знак', 'Or pick a character'], ['подряд', 'in a row'], ['Пропиши', 'Write'], ['Прописи', 'Writing'], ['Игры', 'Games'], ['Отметьте уроки учебника — студенты будут учить ровно эти знаки, уроки появятся у них на главном экране. Можно вставить свой текст: приложение возьмёт из него иероглифы.', 'Tick textbook lessons: students will learn exactly these characters, and the lessons appear on their home screen. You can also paste your own text: the app takes the characters from it.'],
  ['Дальше отметьте в «Программе класса» уроки учебника — студенты будут учить ровно эти знаки.', 'Next, tick textbook lessons in "Class program": students will learn exactly those characters.'],
  ['Этих знаков пока нет в приложении — они пропущены:', 'These characters are not in the app yet and were skipped:'],
  ['Все уроки класса пройдены — повторяйте знаки', 'All class lessons done — keep reviewing'], ['Знаки из программы вашего класса.', 'Characters from your class program.'],
  ['Программа вашего преподавателя:', "Your teacher's program:"], ['Все уроки открыты.', 'All lessons are open.'], ['Знаки, которые задал преподаватель', 'Characters set by your teacher'],
  ['Свои знаки или текст урока', 'Your own characters or lesson text'], ['Сохранить программу', 'Save program'], ['Учить знаки класса', 'Learn class characters'],
  ['Не получилось сохранить', "Couldn't save"], ['Программа сохранена:', 'Program saved:'], ['Программа очищена', 'Program cleared'], ['Программа класса', 'Class program'],
  ['Уроки класса', 'Class lessons'], ['Знаки урока учебника по порядку. Знаки, которые ты уже знаешь, засчитываются сразу.', 'The lesson characters in textbook order. Characters you already know count right away.'],
  ['Уроки по учебнику Мичиганского университета (MSU), знаки в порядке книги. Все уроки открыты.', "Lessons from Michigan State University's (MSU) textbook, characters in book order. All lessons are open."],
  ['Учебник MSU', 'MSU textbook'], ['Учебник:', 'Textbook:'], ['Учебник', 'Textbook'], [' по книгам', ' from the books'], ['Учебники MSU', 'MSU textbooks'], ['Уроки по учебникам Мичиганского университета (MSU), знаки в порядке книги. Все уроки открыты.', "Lessons from Michigan State University's (MSU) textbooks, characters in book order. All lessons are open."], ['I и II', 'I and II'], ['пройдено', 'done'], ['Курс приложения', 'App course'], ['Свои знаки', 'Own characters'], ['Учебник:', 'Textbook:'], [' · урок ', ' · lesson ']);
const EN_RX = [
 [/Урок (\d+) из (\d+) · День (\d+) · /g, 'Lesson $1 of $2 · Day $3 · '], [/Урок (\d+) из (\d+)/g, 'Lesson $1 of $2'], [/День (\d+) из 7/g, 'Day $1 of 7'], [/День (\d+) пройден!/g, 'Day $1 completed!'],
 [/Открыть: Набор (\d+)/g, 'Open set $1'], [/Открыть: День (\d+)/g, 'Open day $1'], [/Открыть день (\d+)/g, 'Open day $1'], [/День (\d+)/g, 'Day $1'], [/Набор (\d+) пройден!/g, 'Set $1 completed!'], [/Набор (\d+)/g, 'Set $1'],
 [/Набор откроется, когда выучишь (\d+) из (\d+) знаков предыдущего \(сейчас (\d+)\)\./g, 'This set opens when you know $1 of $2 characters of the previous one (now $3).'],
 [/Следующий набор открывается, когда выучено (\d+)% предыдущего\./g, 'The next set opens when $1% of the previous one is learned.'],
 [/Ещё (\d+) \S+ впереди · (\d+) \S+/g, '$1 more sets ahead · $2 characters'], [/Ещё (\d+) очков — и серия продолжится/g, '$1 more points to keep your streak'],
 [/Новая история «([^»]*)» откроется через (\d+) \S+/g, 'New story "$1" opens in $2 more characters'], [/Открыта история «([^»]*)»!/g, 'Story "$1" unlocked!'],
 [/откроется через (\d+) \S+/g, 'opens in $1 more characters'], [/Цель дня: (\d+) из (\d+) очков/g, 'Daily goal: $1 of $2 points'], [/Цель дня: (\d+) очков/g, 'Daily goal: $1 points'],
 [/Сундук дня · (\d+) из (\d+)/g, 'Daily chest · $1 of $2'], [/Все пары за (\d+) с!/g, 'All pairs in $1 s!'], [/(\d+)\/(\d+) уроков/g, '$1/$2 lessons'], [/(\d)-й тон(?! [→↗↘])/g, 'tone $1'], [/Класс: /g, 'Class: '], [/≈(\d+) МБ · один раз, для выбранного голоса/g, '≈$1 MB · once, for the chosen voice'], [/Звуки: (\d+) из (\d+)/g, 'Sounds: $1 of $2'], [/место (\d+) из (\d+) · /g, 'place $1 of $2 · '], [/Ваше место: (\d+) из (\d+)/g, 'Your place: $1 of $2'], [/Студентов: (\d+)/g, 'Students: $1'], [/Цель класса на неделю: /g, 'Class goal this week: '], [/ из (\d+) верных ответов/g, ' of $1 right answers'],
 [/Вы преподаватель этого класса\./g, 'You are the teacher of this class.'], [/Раздайте студентам код /g, 'Share the code '], [/Скрытые студенты видны только вам\./g, 'Hidden students are visible only to you.'], [/Вы в классе /g, 'You joined '], [/>код </g, '>code <'], [/(\d+) мин\b/g, '$1 min'], [/(\d+) ч\b/g, '$1 h'], [/(\d+) дн\b/g, '$1 d'], [/Удалить (.+) из класса/g, 'Remove $1 from the class'], [/Нашли ошибку\?/g, 'Found a mistake?'], [/Сообщить об ошибке: /g, 'Report a mistake: '], [/Спасибо! Ошибка, о которой вы сообщили, исправлена: ([^·]*)· \+(\d+) очков/g, 'Thank you! The mistake you reported is fixed: $1· +$2 points'], [/Какой знак значит «([^»]*)»\?/g, 'Which character means "$1"?']
];
const EN_RX2 = [[/ из /g, ' of '], [/«/g, '"'], [/»/g, '"'], [/(\d+) с(?![А-Яа-яЁё])/g, '$1 s']];
const EN_W = { 'день': 'day', 'дня': 'days', 'дней': 'days', 'знак': 'character', 'знака': 'characters', 'знаков': 'characters', 'иероглиф': 'character', 'иероглифа': 'characters', 'иероглифов': 'characters',
 'слово': 'word', 'слова': 'words', 'слов': 'words', 'история': 'story', 'истории': 'stories', 'историй': 'stories', 'очко': 'point', 'очка': 'points', 'очков': 'points', 'из': 'of', 'уроков': 'lessons', 'набор': 'set', 'набора': 'sets', 'наборов': 'sets' };
const EN_SORTED = EN_UI.slice().sort((a, b) => b[0].length - a[0].length);
function L10(h) {
  if (LANG !== 'en' || !h || !/[А-Яа-яЁё]/.test(h)) return h;
  for (const [r, e] of EN_RX) h = h.replace(r, e);
  for (const [r, e] of EN_SORTED) if (h.indexOf(r) >= 0) h = h.split(r).join(e);
  for (const [r, e] of EN_RX2) h = h.replace(r, e);
  return h.replace(/[А-Яа-яЁё]+/g, w => EN_W[w.toLowerCase()] || w);
}

/* ---------- screens ---------- */
let screen = 'home', L = null, sheetOpen = false;
function go(s) { screen = s; closeSheet(); render(); window.scrollTo(0, 0); }
function render() {
  const f = { games: gamesView, write: writeView, home: home, lesson: lessonView, words: wordsView, game: gameView, list: listView, path: pathView, view: viewCard, pairs: pairsView, blitz: blitzView, story: storyView, stories: storiesView, chest: chestView, class: classView }[screen] || home;
  $app.innerHTML = L10(f());
  $app.firstElementChild && $app.firstElementChild.classList.add('fade');
  bind();
  pad = null;
  if (screen === 'game' && GM && GM.q && (GM.q.sub || GM.kind) === 'tone') initTonePad();
  if (screen !== 'blitz' && BZ && BZ.timer) { clearInterval(BZ.timer); BZ.timer = null; }
  autoSay();
}
function bind() {
  $app.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a, b.dataset.v, b); });
}

function home() {
  const n = learnedCount(), due = dueList(), st = streakNow(), nl = nextLesson(), x = xpToday(), g = goal();
  const C = 2 * Math.PI * 34, fill = Math.min(1, x / g) * C;
  const ring = `<svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="Цель дня: ${x} из ${g} очков"><circle cx="42" cy="42" r="34" fill="none" stroke="#EFE6D6" stroke-width="10"/><circle cx="42" cy="42" r="34" fill="none" stroke="${x >= g ? '#2E6B4F' : '#B3261E'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${fill} ${C}" transform="rotate(-90 42 42)"/><text x="42" y="48" text-anchor="middle" font-size="18" font-weight="800" fill="#1E1A16">${x}</text></svg>`;
  const goalTxt = x >= g ? 'Цель дня выполнена ✓' : (x ? `Ещё ${g - x} очков — и серия продолжится` : 'Один короткий урок — и день засчитан');
  let main, brake = '';
  if (S.pause) main = `<div class="card center"><b>Пауза</b><span class="small mut">Расписание повторений заморожено — серия и знаки ждут тебя.</span><button class="btn" data-a="unpause">Продолжить учёбу</button></div>`;
  else if (nl && due.length > DUE_MAX) { brake = 'due'; main = `<button class="review" data-a="review" style="min-height:88px"><div class="grow"><b>Сначала повтори: ${Math.min(20, due.length)}${due.length > 20 ? ` из ${due.length}` : ''}</b><br><span>накопилось много повторений — новые знаки после них запомнятся лучше</span></div><span style="font-size:22px">›</span></button><button class="link small" data-a="lesson" data-v="${nl.d}.${nl.c}">Всё равно новый урок</button>`; }
  else if (nl && lessonsToday() >= newCap()) { brake = 'cap'; main = `<div class="card center"><b>На сегодня новых знаков хватит</b><span class="small mut">Повтори, поиграй или пропиши знаки — новые завтра запомнятся лучше.</span><button class="link small" data-a="lesson" data-v="${nl.d}.${nl.c}">Ещё урок</button></div>`; }
  else if (nl) {
    const items = DAYS[nl.d].items.slice(nl.c * PER, nl.c * PER + PER);
    main = `<button class="lessonbtn" data-a="lesson" data-v="${nl.d}.${nl.c}"><span class="hz" lang="zh-Hans" style="font-size:40px;line-height:1">${items[0][0]}</span><span class="grow"><b>${nl.d >= NC ? `Класс · ${DAYS[nl.d].title} · урок ${nl.c + 1} из ${lessonsIn(nl.d)}` : `Урок ${nl.c + 1} из ${lessonsIn(nl.d)} · ${dayName(nl.d)} · ${DAYS[nl.d].title}`}</b><br><span>${items.length} ${plural(items.length, 'новый знак', 'новых знака', 'новых знаков')} · 3 минуты</span></span><span aria-hidden="true" style="font-size:24px">›</span></button>`;
  } else main = `<div class="card center"><b>Все наборы пройдены!</b><span class="small mut">Играй в «Пары», «Блиц» и читай истории — так знаки останутся в памяти.</span></div>`;
  const miss = (S.miss || []).filter(c => BY[c]).length;
  const fix = miss >= 3 ? `<button class="review" data-a="fix" style="background:#FBE9E7;color:#7A1C14"><div class="grow"><b>Исправь ошибки: ${Math.min(20, miss)}</b><br><span>знаки, где ты ошибся · быстрый урок</span></div><span style="font-size:22px">›</span></button>` : '';
  if (S.spreadNote) { const k = S.spreadNote; S.spreadNote = 0; save(); setTimeout(() => toast(`С возвращением! Повторения разложены на ${k} ${plural(k, 'день', 'дня', 'дней')}`), 400); }
  if (S.frozeNote) { S.frozeNote = 0; save(); setTimeout(() => toast('Пропущенный день закрыла заморозка — серия цела!'), 400); }
  if (S.freezeNew) { S.freezeNew = 0; save(); setTimeout(() => toast('Неделя серии — держи заморозку: один пропуск не сбросит серию'), 400); }
  const clsCard = S.cls ? `<button class="review" data-a="class" style="background:#EAF2E3;color:#24452F"><div class="grow"><b>Класс: ${S.cls.name}</b><br><span>${CB && CB.rank ? `место ${CB.rank} из ${CB.members} · ` : ''}рейтинг недели</span></div><span style="font-size:22px">›</span></button>` : '';
  if (S.cls && !CB && navigator.onLine !== false) setTimeout(loadBoard, 2000);
  const rp = readPct(), rpa = readPctAll();
  const reading = rpa ? `<div style="margin-top:10px"><div class="small"><b>Ты узнаёшь ${rp}%</b> знаков в обычном тексте</div><div class="small mut">после всех наборов будет ${rpa}%</div><div class="bar" style="margin-top:6px;height:8px"><i style="width:${Math.min(100, rp)}%"></i></div></div>` : '';
  const rev = due.length && brake !== 'due' && !S.pause ? `<button class="review" data-a="review"><div class="grow"><b>Повторить: ${Math.min(20, due.length)}${due.length > 20 ? ` из ${due.length}` : ''}</b><br><span>знаки, которые пора освежить · +5 очков</span></div><span style="font-size:22px">›</span></button>` : '';
  const can = n >= 5, wcan = learnedCount() >= 1;
  const tiles = `<div class="grid2">
    <button class="tile" data-a="games"><b>Игры</b><span>${can ? '7 игр · по 1 минуте' : 'откроются после 5 знаков'}</span></button>
    <button class="tile" data-a="write"><b>Прописи</b><span>${wcan ? 'пиши знаки по чертам' : 'после первого урока'}</span></button></div>`;
  const read = S.read || {}, open = STORIES.filter(storyOpen), sd = storyOfDay(), next = STORIES.find(t => !storyOpen(t));
  const nextTxt = next ? `Новая история «${next.title}» откроется через ${storyNeed(next)} ${plural(storyNeed(next), 'знак', 'знака', 'знаков')}` : 'Ты открыл все истории!';
  const story = sd
    ? `<button class="storybtn" data-a="story" data-v="${sd.id}"><span class="hz" lang="zh-Hans" style="font-size:24px">${sd.lines[0][0].map(t => t[0]).join('')}</span><span class="grow"><b>${read[sd.id] ? 'История дня' : 'Новая история!'}</b> «${sd.title}»<br><span>${!read[sd.id] ? 'прочитай · +5 очков' : (S.sdone === today() ? 'прочитана сегодня ✓ · завтра будет другая' : 'прочитай без перевода · +3 очка')}</span></span></button>${next ? `<div class="small mut" style="text-align:center">${nextTxt}</div>` : ''}`
    : `<div class="soft small">${nextTxt}</div>`;
  const words = WORDS.filter(wordOpen).length;
  return `<div style="display:contents">
  <div class="row"><h1 class="grow">Сегодня</h1>
  <div class="pill" aria-label="Дней подряд: ${st}">${ICON.flame}${st} ${plural(st, 'день', 'дня', 'дней')}${S.freeze ? ` · ❄${S.freeze}` : ''}</div>
  <button class="icon" data-a="menu" aria-label="Меню">${ICON.menu}</button></div>
  <div class="card row" style="gap:16px">${ring}<div class="grow"><div style="font-weight:800">Цель дня: ${g} очков</div><div class="small mut">${goalTxt}</div></div></div>
  ${main}${rev}${fix}${clsCard}${bookCard()}${questCard()}${tiles}${story}
  <div class="soft"><div style="font-weight:800;margin-bottom:8px">Ты уже читаешь</div><div class="stats">
    <button data-a="list"><b>${n}</b><span>${plural(n, 'иероглиф', 'иероглифа', 'иероглифов')} из ${programSize()}</span></button>
    <button data-a="words"><b>${words}</b><span>${plural(words, 'слово', 'слова', 'слов')}</span></button>
    <button data-a="stories"><b>${open.length}</b><span>${plural(open.length, 'история', 'истории', 'историй')}</span></button></div>${reading}</div>
  <button class="btn ghost" data-a="path">Все уроки по дням</button>
  </div>`;
}
const CHEST = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 10h18v9H3zM3 10a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4M10 10v3h4v-3"/></svg>';
function questCard() {
  const q = questsToday(), n = q.list.filter(k => q.done[k]).length, all = questsAll(q);
  const rows = q.list.map(k => `<div class="qrow${q.done[k] ? ' on' : ''}"><span class="qchk" aria-hidden="true">${q.done[k] ? '✓' : ''}</span><span class="grow">${QUESTS[k]}</span></div>`).join('');
  const sealN = (S.seals || []).length;
  const btn = q.open
    ? `<button class="btn ghost chestbtn" data-a="seals">${CHEST} Мои печати: ${sealN} из ${SEALS.length}</button>`
    : `<button class="btn chestbtn${all ? ' ready' : ' ghost'}" data-a="chest" ${all ? '' : 'disabled'}>${CHEST} ${all ? 'Открыть сундук!' : `Сундук дня · ${n} из ${q.list.length}`}</button>`;
  return `<div class="card"><div class="row"><b class="grow">Задания дня</b><span class="small mut">новые каждый день</span></div>${rows}${btn}</div>`;
}
/* chest and seals */
let CH = null, CHnew = false;
function openChest() {
  const q = questsToday(); if (q.open || !questsAll(q)) return;
  q.open = true; S.seals = S.seals || [];
  const left = SEALS.filter(x => S.seals.indexOf(x[0]) < 0);
  CH = left.length ? left[Math.floor(Math.random() * left.length)] : null; CHnew = true;
  if (CH) S.seals.push(CH[0]);
  addXP(15); save(); sfx('done'); go('chest');
}
function chestView() {
  const own = S.seals || [], x = CH || (own.length ? SEALS.find(s => s[0] === own[own.length - 1]) : null);
  const top = x
    ? `<div class="card center"><div class="seal hz${CHnew ? ' pop' : ''}" lang="zh-Hans">${x[0]}</div><h2>${x[2]}</h2><div class="row" style="justify-content:center"><span class="mut">${x[1]}</span>${spk(x[0], 'inline')}</div><div class="soft small" style="text-align:left">${x[3]}</div>${CHnew ? '<div style="font-weight:800;color:var(--green)">Новая печать · +15 очков</div>' : ''}</div>`
    : `<div class="card center"><div class="done-big">+15</div><h2>${own.length ? 'Все печати собраны!' : 'Печатей пока нет'}</h2><div class="mut">${own.length ? 'Сундук дал очки.' : 'Выполни 3 задания дня — откроешь сундук с печатью.'}</div></div>`;
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button><h2 class="grow">${CHnew ? 'Сундук дня' : 'Печати'}</h2></div>${top}
    <div style="font-weight:800">Коллекция печатей: ${own.length} из ${SEALS.length}</div>
    <div class="seals">${SEALS.map(s => own.indexOf(s[0]) >= 0 ? `<button class="seal sm hz${x && x[0] === s[0] ? ' cur' : ''}" data-a="seal" data-v="${s[0]}" lang="zh-Hans" aria-label="${s[2]}">${s[0]}</button>` : '<div class="seal sm off" aria-hidden="true">?</div>').join('')}</div>
    <div class="small mut">Каждый день — 3 задания. Все выполнены — сундук с новой печатью.</div>
    <div class="bottom"><button class="btn" data-a="home">${CHnew ? 'Забрать' : 'На главную'}</button></div></div>`;
}
function plural(n, a, b, c) { if (LANG === 'en') return n === 1 ? a : c; const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }
function pathView() {
  const cur = currentDay();
  let last = 0; for (let i = 0; i < NC; i++) if (dayOpen(i)) last = i;
  const shown = Math.min(NC, Math.max(last + 2, W1));   // open sets + one locked ahead; the rest stay hidden
  const row = i => {
    const d = DAYS[i], open = dayOpen(i), state = dayDone(i) ? 'done' : (i === cur || i >= NC || (open && i >= W1) ? 'now' : 'lock'), k = lessonsDoneIn(i), m = lessonsIn(i);
    const label = state === 'done' ? 'Готово' : `${k}/${m} уроков`;
    return `<button class="day ${state}" data-a="day" data-v="${i}"><div class="chip">${i >= NC ? DAYS[i].n : i < W1 ? i + 1 : i - W1 + 1}</div><div class="grow"><div class="t">${d.title}</div><div class="c">${hz((i >= NC && d.items.length > 14 ? d.items.slice(0, 14) : d.items).map(a => a[0]).join(' ') + (i >= NC && d.items.length > 14 ? ' …' : ''))}</div></div><div class="s">${label}</div></button>`;
  };
  const list = n => { let h = ''; for (let i = n[0]; i < n[1]; i++) h += row(i); return h; };
  const more = NC - shown, moreN = DAYS.slice(shown, NC).reduce((t, d) => t + d.items.length, 0);
  const idx = f => DAYS.map((d, i) => f(d) ? i : -1).filter(i => i >= 0);
  const rowsOf = ix => `<div style="display:flex;flex-direction:column;gap:8px">${ix.map(row).join('')}</div>`;
  const bks = typeof BOOKS !== 'undefined' ? BOOKS : [];
  const book = bks.length ? `<h2 id="book" style="margin-top:12px">Учебники MSU</h2><div class="soft small">Уроки по учебникам Мичиганского университета (MSU), знаки в порядке книги. Все уроки открыты.</div>` +
    bks.map(b => `<div class="small" style="margin-top:4px"><b>${b.t[LANG === 'en' ? 1 : 0]}</b></div>${rowsOf(idx(d => d.book === b.id))}`).join('') : '';
  const cls = classCount() ? `<h2>Уроки класса</h2><div class="soft small">Программа вашего преподавателя: ${classCount()} ${plural(classCount(), 'знак', 'знака', 'знаков')}. Все уроки открыты.</div>${rowsOf(idx(d => d.cls))}` : '';
  const sets = NC > W1 ? `<h2 style="margin-top:12px">Дальше: наборы по 12 знаков</h2>
    <div class="soft small">Следующий набор открывается, когда выучено ${Math.round(OPEN_AT * 100)}% предыдущего.</div>
    <div style="display:flex;flex-direction:column;gap:8px">${list([W1, shown])}</div>
    ${more > 0 ? `<div class="small mut" style="text-align:center">Ещё ${more} ${plural(more, 'набор', 'набора', 'наборов')} впереди · ${moreN} ${plural(moreN, 'знак', 'знака', 'знаков')}</div>` : ''}` : '';
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Все уроки</h2></div>
    ${cls}${book}${cls || book ? '<h2 style="margin-top:16px">Курс приложения</h2>' : ''}<h2>Неделя 1</h2><div style="display:flex;flex-direction:column;gap:8px">${list([0, W1])}</div>${sets}</div>`;
}

/* ---------- lesson & review sessions ---------- */
function soundOn() { return S.opts.snd !== false; } // speak() itself stays silent when there is no voice
function canBuild(x) { return !!x.parts && (x.day < W1 || !SOUND[x.ch]) && x.parts.every(c => BY[c] || KEYPARTS[c]); }
function pickKind(x) {
  return canBuild(x) ? (Math.random() < .6 ? 'build' : 'char') : (Math.random() < .5 ? 'meaning' : 'char');
}
/* ---------- component steps ---------- */
const PBASE = { '氵': '水', '亻': '人', '扌': '手', '忄': '心', '讠': '言', '钅': '金', '饣': '食', '纟': '糸', '艹': '草', '灬': '火', '刂': '刀', '犭': '犬', '礻': '示', '衤': '衣', '⺮': '竹', '冫': '冰', '𧾷': '足', '⻊': '足', '辶': '走' };
// meaning parts worth a session (Duolingo shows 氵, 火, 日…): concrete radicals only, no bare strokes or numbers
const SEMP = '氵水亻人扌手忄心讠言钅金饣食纟糸艹草灬火刂刀犭犬礻示衤衣⺮竹冫辶走足木日月女子口土石目耳门宀山田米车马鸟鱼虫力王禾雨贝页广疒穴羊牛舌米酉';
function meaningParts(x) { const snd = SOUND[x.ch] && SOUND[x.ch][0]; return (x.parts || []).filter(c => c !== snd); }
function hasPart(ch, c, depth) {        // c anywhere inside ch (parts of parts too), so a «wrong» tile never secretly holds it
  if (ch === c || (PBASE[c] && ch === PBASE[c])) return true;
  const x = BY[ch]; if (!x || !x.parts || (depth || 0) > 3) return false;
  return x.parts.some(p => hasPart(p, c, (depth || 0) + 1));
}
function withPart(c) { return ALL.filter(y => meaningParts(y).indexOf(c) >= 0); }
function lessonParts(items) {
  S.seenPart = S.seenPart || {};
  const out = [];
  items.forEach(x => meaningParts(x).forEach(c => {
    if (out.length >= 2 || out.indexOf(c) >= 0 || S.seenPart[c] || !partName(c) || SEMP.indexOf(c) < 0) return;
    if (withPart(c).length >= 4) out.push(c);          // needs 3 to find + 1 to guess
  }));
  return out;
}
function guessFor(c, items) {
  const pool = withPart(c).filter(y => items.indexOf(y) < 0 && !isLearned(y.ch));
  return pool.length ? shuffle(pool)[0] : null;
}
function partPic(c) { const b = PBASE[c] || c, x = BY[b]; return x && x.pic ? pic(x.pic) : typeof SCENES !== 'undefined' && SCENES[b] ? `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true">${SCENES[b]}</svg>` : ''; }
function partStepHtml(step) {
  const c = step.c, name = partName(c), ex = shuffle(withPart(c)).slice(0, 3);
  S.seenPart = S.seenPart || {}; if (!S.seenPart[c]) { S.seenPart[c] = 1; save(); }
  const pc = partPic(c);
  return `<div class="soft small" style="font-weight:700;letter-spacing:.04em">НОВАЯ ДЕТАЛЬ</div>
    <div class="card center" style="gap:10px">
      <div class="stage" style="position:relative">${pc}<div class="over hz" lang="zh-Hans" aria-hidden="true" style="color:#B3261E;opacity:${pc ? '.8' : '1'}">${hz(c)}</div></div>
      <div style="font-size:24px;font-weight:800"><span lang="zh-Hans">${hz(c)}</span> — ${name}</div>
      <div class="small mut" style="text-align:center">Знаки с этой деталью обычно связаны со смыслом «${name}».</div>
      <div class="hz" lang="zh-Hans" style="font-size:30px;display:flex;gap:14px">${ex.map(y => hz(y.ch)).join('')}</div>
    </div>
    <button class="btn" data-a="next">Дальше</button>`;
}
function spotHtml(step) {
  const c = step.c;
  if (!step.tiles) {
    const yes = shuffle(withPart(c)).slice(0, 3), no = shuffle(ALL.filter(y => y.parts && !hasPart(y.ch, c))).slice(0, 3);
    step.tiles = shuffle(yes.concat(no)).map(y => y.ch); step.good = yes.map(y => y.ch); step.sel = [];
  }
  const done = !!L.ans, name = partName(c);
  const tile = ch => { const on = step.sel.indexOf(ch) >= 0, good = step.good.indexOf(ch) >= 0;
    const st = done ? (good ? 'background:#E3EFE6;border-color:#2E6B4E' : on ? 'background:#F6DDD8;border-color:#B3261E' : '') : on ? 'background:#FDF1E4;border-color:#B3261E' : '';
    return `<button class="opt hzopt" style="min-height:96px;font-size:44px;${st}" data-a="spotpick" data-v="${ch}" aria-pressed="${on}" lang="zh-Hans"${done ? ' disabled' : ''}>${hz(ch)}</button>`; };
  return `<h2 style="text-align:center;margin:4px 0">Выбери 3 знака, где есть <span lang="zh-Hans" style="color:#B3261E">${hz(c)}</span> ${name}</h2>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">${step.tiles.map(tile).join('')}</div>
    ${done ? `<div class="fb ${L.ans.ok ? 'ok' : 'bad'}" style="padding:12px 14px;border-radius:14px"><b>${L.ans.ok ? 'Верно!' : 'Почти.'}</b> ${step.good.map(ch => `${hz(ch)} ${BY[ch].ru.split(',')[0]}`).join(', ')}</div><button class="btn" data-a="next">Дальше</button>`
      : `<button class="btn"${step.sel.length === 3 ? '' : ' disabled'} data-a="spotcheck">Проверить</button>`}`;
}
function pguessHtml(step) {
  const x = BY[step.ch], c = step.c;
  if (!step.opts) { const others = shuffle(ALL.filter(y => y.ch !== x.ch && meaningParts(y).indexOf(c) < 0 && !clash(x.ru, y.ru))).slice(0, 2); step.opts = shuffle([x].concat(others)).map(y => y.ch); }
  const done = !!L.ans;
  return `<div class="soft small" style="font-weight:700;letter-spacing:.04em">УГАДАЙ ПО ДЕТАЛИ</div>
    <h2 style="text-align:center;margin:4px 0">Ты этот знак ещё не учил. Что он значит?</h2>
    <div class="card center"><div class="hz" lang="zh-Hans" style="font-size:110px;line-height:1.1">${hz(x.ch)}</div>
      <div class="small mut">Подсказка: деталь <span lang="zh-Hans" style="color:#B3261E;font-weight:700">${hz(c)}</span> <b style="color:#B3261E">${partName(c)}</b></div></div>
    <div style="display:flex;flex-direction:column;gap:8px">${step.opts.map(ch => { const y = BY[ch], st = done ? (ch === x.ch ? 'background:#E3EFE6;border-color:#2E6B4E' : ch === L.ans.pick ? 'background:#F6DDD8;border-color:#B3261E' : '') : '';
      return `<button class="opt" style="min-height:56px;font-size:18px;text-align:left;padding:0 16px;${st}" data-a="pg" data-v="${ch}"${done ? ' disabled' : ''}>${y.ru}</button>`; }).join('')}</div>
    ${done ? `<div class="fb ${L.ans.ok ? 'ok' : 'bad'}" style="padding:12px 14px;border-radius:14px"><b>${L.ans.ok ? 'Да!' : 'Смотри на деталь.'}</b> ${hz(x.ch)} ${x.py} — ${x.ru}</div><button class="btn" data-a="next">Дальше</button>` : ''}`;
}
function startLesson(d, c) {
  if (c === undefined) { c = 0; while (c < lessonsIn(d) - 1 && lessonDone(d, c)) c++; }
  const items = DAYS[d].items.slice(c * PER, c * PER + PER).map(a => BY[a[0]]);
  const q = [];
  /* 2 new cards → 2 quick questions, twice; then one mixed round with up to 2 older characters (mixing helps memory) */
  for (let i = 0; i < items.length; i += 2) {
    const two = items.slice(i, i + 2);
    two.forEach(x => q.push({ t: 'card', ch: x.ch }));
    shuffle(two).forEach(x => q.push({ t: 'q', ch: x.ch, kind: canBuild(x) ? 'build' : 'meaning' }));
  }
  const old = shuffle(ALL.filter(x => isLearned(x.ch) && items.indexOf(x) < 0)).slice(0, 2);
  /* Duolingo-style component steps (build-33): a new meaning part of this lesson → its picture, «find 3 characters with it»
     before the cards, «guess a new character by it» before the mixed round. Only parts the learner has not met yet. */
  const parts = lessonParts(items);
  parts.forEach(c => { q.unshift({ t: 'spot', ch: c, c: c }); q.unshift({ t: 'part', ch: c, c: c }); });
  parts.forEach(c => { const g = guessFor(c, items); if (g) q.push({ t: 'pguess', ch: g.ch, c: c }); });
  shuffle(items.concat(old)).forEach(x => q.push({ t: 'q', ch: x.ch, kind: canBuild(x) ? (Math.random() < .5 ? 'build' : 'char') : 'char' }));
  L = { mode: 'lesson', day: d, chunk: c, q: q, i: 0, total: q.length, wrong: 0, ans: null, before: learnedCount(), xp: 0 };
  go('lesson');
}
function startReview(list, practiceDay) {
  const items = shuffle(list.slice().sort((a, b) => ((S.items[a.ch] || {}).due || 0) - ((S.items[b.ch] || {}).due || 0) || ((S.items[a.ch] || {}).box || 0) - ((S.items[b.ch] || {}).box || 0)).slice(0, 20));
  if (!items.length) { toast('Пока нечего повторять'); return; }
  L = { mode: practiceDay === undefined ? 'review' : 'practice', day: practiceDay, q: items.map(x => ({ t: 'q', ch: x.ch, kind: pickKind(x) })), i: 0, wrong: 0, ans: null, graded: {} };
  L.total = L.q.length;
  go('lesson');
}
function lessonView() {
  if (L.i >= L.q.length) return finishView();
  const step = L.q[L.i], x = BY[step.ch];
  const head = `<div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button>
    <div class="grow"><div class="small mut">${L.mode === 'lesson' ? (L.day >= NC ? `${DAYS[L.day].title} · урок ${L.chunk + 1} из ${lessonsIn(L.day)}` : `Урок ${L.chunk + 1} из ${lessonsIn(L.day)} · ${DAYS[L.day].title}`) : (L.mode === 'practice' ? `Тренировка · ${DAYS[L.day].title}` : 'Повторение')}</div>
    <div class="bar" style="margin-top:6px;height:8px"><i style="width:${Math.round(L.i / L.q.length * 100)}%"></i></div></div>
    <div class="small mut">${Math.min(L.i + 1, L.q.length)}/${L.q.length}</div></div>`;
  const body = step.t === 'card' ? cardHtml(x, true) : step.t === 'part' ? partStepHtml(step) : step.t === 'spot' ? spotHtml(step) : step.t === 'pguess' ? pguessHtml(step) : quizHtml(step, x);
  return `<div style="display:contents">${head}${body}</div>`;
}
/* Own memory aid: a story the learner makes up is remembered best (Kuo & Hooper 2004). */
const esc = t => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
function myNote(ch) {
  const t = S.my && S.my[ch];
  return t ? `<div class="soft" style="font-size:15px;line-height:1.45;border-left:4px solid #B3261E"><b>Моя запоминалка:</b> ${esc(t)} <button class="link small" data-a="myedit" data-v="${ch}" style="min-height:32px;padding:0 4px">изменить</button></div>`
    : `<button class="link small" data-a="myedit" data-v="${ch}">✎ Придумать свою запоминалку</button>`;
}
function openMy(ch) {
  const x = BY[ch], t = (S.my && S.my[ch]) || '';
  sheet(`<div class="row"><h2 class="grow">Своя запоминалка для ${hz(ch)}</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
    <div class="small mut">${x.py} · ${x.ru}. Придумай короткую смешную историю из деталей знака и его смысла — своя история запоминается лучше чужой.</div>
    <textarea id="myt" class="inp" rows="3" maxlength="160" style="min-height:96px;padding:10px;font-size:16px" placeholder="${esc(x.story).slice(0, 80)}">${esc(t)}</textarea>
    <div class="btns">${t ? '<button class="btn grey" data-s="mydel">Удалить</button>' : ''}<button class="btn green" data-s="mysave" data-v="${ch}">Сохранить</button></div>`);
  setTimeout(() => { const e = document.getElementById('myt'); if (e) e.focus(); }, 50);
  MYCH = ch;
}
let MYCH = null;
function cardHtml(x, inLesson) {
  const first = inLesson && L.i === 0 && L.mode === 'lesson' && L.chunk === 0 ? `<div class="soft small">${DAYS[L.day].intro}</div>` : '';
  const sc = !x.pic && sceneOf(x.ch);
  const stage = sc ? `<div class="stage sc" id="stage"><svg class="pic" viewBox="0 0 100 100" role="img" aria-label="Рисунок-ключ: ${x.ru}">${sc}</svg>${strokesSvg(x.ch)}</div>`
    : x.pic
    ? `<div class="stage" id="stage"><svg class="pic" viewBox="0 0 100 100" role="img" aria-label="Рисунок: ${x.ru}">${PICS[x.pic]}</svg><div class="over hz" lang="zh-Hans" aria-hidden="true">${x.ch}</div></div>`
    : x.parts ? `<div class="center" style="min-height:170px;justify-content:center">${partsHtml(x, true)}<div class="small mut">${partsNames(x)}</div></div>`
    : `<div class="center" style="min-height:170px;justify-content:center">${hz(x.ch, 'big')}</div>`;
  const tags = seenIn(x.ch).map(y => `<span class="tag">${hz(y.ch)} ${y.ru.split(',')[0]}</span>`)
    .concat(wordsWith(x.ch).slice(0, 2).map(w => `<span class="tag">${hz(w[0])} ${w[2]}</span>`));
  const pyLine = S.opts.py !== false ? `<div class="row" style="justify-content:center;gap:10px"><span class="py">${x.py}</span><span class="tone">${tone(x.py)}</span>${spk(x.ch)}<button class="spk" data-a="slow" data-v="${x.ch}" aria-label="Медленно">${ICON.slow}</button></div>${toneSvg(x.py)}` : `<div class="row" style="justify-content:center">${spk(x.ch)}</div>`;
  const snd = SOUND[x.ch], real = snd ? null : REAL[x.ch];
  const notes = (snd ? `<div class="soft small"><b>Подсказка звука:</b> ${hz(snd[0])} ${snd[1]} → ${hz(x.ch)} ${x.py}. Часть иероглифа подсказывает чтение — так устроено большинство иероглифов.</div>` : '')
    + (real ? `<div class="small mut"><b>На самом деле:</b> ${real}</div>` : (x.pic ? '<div class="small mut"><b>На самом деле:</b> это настоящий древний рисунок.</div>' : ''));
  const actions = inLesson
    ? `<div class="btns"><button class="btn grey" data-a="again">Ещё раз</button><button class="btn green" data-a="got" ${x.pic || sc ? 'id="gotBtn"' : ''}>Запомнил</button></div>${L.mode === 'lesson' && !isLearned(x.ch) ? '<button class="btn ghost" data-a="know" style="min-height:44px">Уже знаю этот знак</button>' : ''}`
    : `<button class="btn" data-a="list">К списку</button>`;
  return `${first}<div class="card center">${stage}${x.pic || sc ? `<button class="btn ghost" id="morph" data-a="morph" style="min-height:44px;width:auto;padding:0 18px">Превратить в иероглиф</button>` : ''}
    ${pyLine}<div class="mean">${x.ru}</div>${flagBtn(x.ch)}</div>
    <div class="soft" style="font-size:15px;line-height:1.45"><b>${REAL[x.ch] ? 'Запоминалка' : 'Подсказка'}:</b> ${x.story}</div>${myNote(x.ch)}${notes}
    ${tags.length ? `<div class="tags"><span class="small mut">Встретишь в:</span>${tags.join('')}</div>` : ''}
    <div class="bottom">${actions}</div>`;
}
function meanWords(ru) { return ru.toLowerCase().split(/[,;()]/).map(w => w.trim()).filter(Boolean); }
function clash(a, b) { const A = meanWords(a), B = meanWords(b); return A.some(w => B.indexOf(w) >= 0); }
function optionsFor(x, n, bySound) {
  const sameDay = shuffle(ALL.filter(y => y.ch !== x.ch && y.day === x.day && y.ru !== x.ru));
  const known = shuffle(ALL.filter(y => y.ch !== x.ch && y.day !== x.day && isLearned(y.ch)));
  const pool = sameDay.concat(known, shuffle(ALL.filter(y => y.ch !== x.ch)));
  const out = [], used = { [x.ru]: 1 }, usedPy = { [x.py.toLowerCase()]: 1 };
  for (const y of pool) {
    if (out.length >= n - 1) break;
    if (used[y.ru] || out.indexOf(y) >= 0 || (bySound && usedPy[y.py.toLowerCase()]) || clash(y.ru, x.ru) || out.some(o => clash(o.ru, y.ru))) continue;
    used[y.ru] = 1; usedPy[y.py.toLowerCase()] = 1; out.push(y);
  }
  return shuffle(out.concat([x]));
}
function quizHtml(step, x) {
  if (!step.opts) step.opts = optionsFor(x, 4).map(y => y.ch);
  const a = L.ans, done = !!a;
  const cls = c => !done ? '' : (c === x.ch ? 'ok' : (c === a.pick ? 'bad' : ''));
  let prompt, opts;
  if (step.kind === 'char') {
    prompt = `<div class="q">Какой иероглиф значит «${x.ru}»?</div>${x.pic || x.parts ? `<div class="card center">${x.pic ? pic(x.pic) : partsHtml(x, '?')}</div>` : ''}`;
    opts = step.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  } else if (step.kind === 'build') {
    prompt = `<div class="q">Собери смысл</div><div class="card center">${partsHtml(x, done ? true : '?')}<div class="small mut">${partsNames(x)}</div></div>`;
    opts = step.opts.map(c => `<button class="opt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''}>${BY[c].ru}</button>`).join('');
  } else {
    prompt = `<div class="q">Что значит этот иероглиф?</div><div class="card center">${hz(x.ch, 'big')}${S.opts.py !== false ? `<div class="mut small">${x.py}</div>` : ''}</div>`;
    opts = step.opts.map(c => { const y = BY[c]; return `<button class="opt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''}>${y.pic ? pic(y.pic) : ''}<span>${y.ru}</span></button>`; }).join('');
  }
  const fb = !done ? '' : (a.ok
    ? `<div class="fb ok"><b>Верно!</b>${a.mult > 1 ? `<span class="combo">серия ${L.combo} · ×${a.mult}</span>` : ''} ${hz(x.ch)} ${x.py} — ${x.ru} ${spk(x.ch, 'inline')}</div>`
    : `<div class="fb bad"><b>Почти.</b> ${hz(x.ch)} ${x.py} — ${x.ru}. ${x.story} ${spk(x.ch, 'inline')}</div>`);
  return `${prompt}<div class="grid2">${opts}</div>${fb}${done ? flagBtn(x.ch, a.ok ? '' : 'answer') : ''}<div class="bottom">${done ? '<button class="btn" data-a="next">Дальше</button>' : ''}</div>`;
}
function finishView() {
  if (L.mode === 'lesson') {
    const d = L.day, gained = learnedCount() - L.before, nl = nextLesson();
    const chars = DAYS[d].items.slice(L.chunk * PER, L.chunk * PER + PER).map(a => a[0]);
    const words = WORDS.filter(w => wordOpen(w) && Array.from(w[0]).some(c => chars.indexOf(c) >= 0));
    const st = STORIES.find(t => storyOpen(t) && !(S.read || {})[t.id]);
    return `<div class="card center" style="margin-top:16px"><div class="done-big hz" lang="zh-Hans">${chars.join('')}</div><h2>${dayDone(d) ? `${dayName(d)} пройден!` : 'Урок готов!'}</h2>
      <div class="mut">+${L.xp} очков · новых знаков: ${Math.max(gained, 0)} · ошибок: ${L.wrong}</div>
      <div class="bar" style="width:100%;margin-top:6px"><i style="width:${Math.min(100, Math.round(xpToday() / goal() * 100))}%"></i></div><div class="small mut">Цель дня: ${xpToday()} из ${goal()}</div></div>
      ${words.length ? `<div class="small mut">Новые слова, которые ты можешь прочитать:</div><div style="display:flex;flex-direction:column;gap:8px">${words.slice(0, 4).map(wordRow).join('')}</div>` : ''}
      ${st ? `<button class="storybtn" data-a="story" data-v="${st.id}"><span class="grow"><b>Открыта история «${st.title}»!</b><br><span>прочитай её прямо сейчас</span></span></button>` : ''}
      <div class="bottom">${nl ? `<button class="btn" data-a="lesson" data-v="${nl.d}.${nl.c}">Следующий урок · 3 мин</button>` : ''}<button class="btn ghost" data-a="home">На главную</button></div>`;
  }
  return `<div class="card center" style="margin-top:24px"><div class="done-big hz" lang="zh-Hans">明</div><h2>${L.mode === 'practice' ? 'Тренировка готова' : 'Повторение готово'}</h2>
    <div class="mut">+${L.xp || 0} очков · вопросов: ${L.total} · ошибок: ${L.wrong}.${L.mode === 'practice' ? '' : ' Знаки с ошибками вернутся завтра.'}</div></div>
    <div class="bottom"><button class="btn" data-a="home">На главную</button></div>`;
}
function wordRow(w) { return `<div class="word"><span class="w hz" lang="zh-Hans">${w[0]}</span><div class="grow"><div style="font-weight:800">${w[2]}</div>${S.opts.py !== false ? `<div class="small mut">${w[1]}</div>` : ''}</div>${spk(w[0])}</div>`; }
function wordsView() {
  const open = WORDS.filter(wordOpen), locked = WORDS.length - open.length;
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Слова и фразы</h2></div>
    <div class="soft small">Слова открываются, когда выучены все их иероглифы. Открыто ${open.length} из ${WORDS.length}.</div>
    <div style="display:flex;flex-direction:column;gap:8px">${open.map(wordRow).join('') || '<div class="mut">Пройди первый день — и появятся первые слова.</div>'}</div>
    ${locked ? `<div class="small mut" style="text-align:center">Ещё ${locked} ждут впереди</div>` : ''}</div>`;
}
function boxStyle(ch) {
  const b = (S.items[ch] || {}).box || 0;
  return b === 0 ? 'opacity:.55' : b <= 2 ? 'border-color:#7AB378;background:#F1F8EE' : b <= 4 ? 'border-color:#2E6B4F;background:#DCEFD9' : 'border-color:#C9962B;background:#FFF4D6';
}
function listView() {
  const cells = DAYS.map((d, i) => { const n = d.items.filter(a => isLearned(a[0])).length; return `<div class="row" style="margin-top:6px"><div class="small mut grow">${dayName(i)} · ${d.title} · выучено ${n} из ${d.items.length}</div>${n >= 2 ? `<button class="btn ghost" style="width:auto;min-height:44px;padding:0 14px;font-size:14px" data-a="practice" data-v="${i}">Повторить тему</button>` : ''}</div><div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${d.items.map(a =>
    `<button class="opt hzopt" style="min-height:64px;font-size:34px;${boxStyle(a[0])}" data-a="view" data-v="${a[0]}" aria-label="${a[2]}" lang="zh-Hans">${hz(a[0])}</button>`).join('')}</div>`; }).join('');
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Все иероглифы</h2></div>
    <div class="card"><div style="font-weight:800">${learnedCount()} из ${programSize()} · ты узнаёшь ${readPct()}% знаков в обычном тексте</div><div class="bar" style="margin-top:6px;height:8px"><i style="width:${Math.min(100, Math.round(learnedCount() / programSize() * 100))}%"></i></div>
    <div class="small mut" style="margin-top:6px">Цвет — насколько крепко знак в памяти: серый — ещё нет, зелёный — учишь, тёмно-зелёный — крепко, золотой — надолго.</div></div>
    <div class="soft small">Нажми на иероглиф, чтобы открыть карточку, или «Повторить тему» — тренировка без влияния на расписание.</div>${cells}</div>`;
}
let viewing = null;
function viewCard() {
  const x = BY[viewing];
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="list" aria-label="Назад">${ICON.back}</button><h2>Карточка</h2></div>${cardHtml(x, false)}</div>`;
}

/* ---------- actions ---------- */
function act(a, v, el) {
  switch (a) {
    case 'home': go('home'); break;
    case 'menu': openMenu(); break;
    case 'day': {
      const d = +v; if (d < 0) return;
      const cur = currentDay();
      if (d < NC && !dayDone(d) && d !== cur && cur >= 0 && d > cur && !(d >= W1 && dayOpen(d))) { askLocked(d); return; }
      if (dayDone(d)) { startLesson(d, 0); break; }
      startLesson(d); break;
    }
    case 'lesson': { pauseOff(); const [d, c] = v.split('.').map(Number); startLesson(d, c); break; }
    case 'unpause': pauseOff(); toast('С возвращением! Расписание продолжено'); render(); break;
    case 'path': go('path'); break;
    case 'pairs': startPairs(); break;
    case 'blitz': startBlitz(); break;
    case 'guess': startGame('guess'); break;
    case 'look': startGame('look'); break;
    case 'cloze': startGame('cloze'); break;
    case 'tone': startGame('tone'); break;
    case 'ladder': startGame('ladder'); break;
    case 'gpick': gameAnswer(v); break;
    case 'gnext': gameNext(); break;
    case 'part': { const [c, of] = v.split('|'), y = BY[c], k = KEYPARTS[c], sn = SOUND[of] && SOUND[of][0] === c;
      if (familyOf(c).length >= 2) { openFamily(c); break; }
      toast(c + ' — ' + (y ? y.ru : partName(c)) + (sn ? (LANG === 'en' ? ' · hints at the sound' : ' · подсказывает звук') : (LANG === 'en' ? ' · hints at the meaning' : ' · подсказывает смысл'))); break; }
    case 'bz': blitzAnswer(v); break;
    case 'bzAgain': startBlitz(); break;
    case 'pr': pairsTap(v); break;
    case 'stories': go('stories'); break;
    case 'chest': openChest(); break;
    case 'seals': CH = null; CHnew = false; go('chest'); break;
    case 'seal': CH = SEALS.find(s => s[0] === v) || null; CHnew = false; render(); if (CH) speak(CH[0], true); break;
    case 'story': storyId = v; storyWord = null; storyTr = false; go('story'); break;
    case 'sw': storyWord = v; render(); { const t = storyTok(v); if (t) speak(t[0], true); } break;
    case 'str': storyTr = !storyTr; render(); break;
    case 'storyDone': {
      S.read = S.read || {}; const sd = storyOfDay(), first = !S.read[storyId]; S.read[storyId] = 1; save();
      if (first) { addXP(5); sfx('done'); toast('+5 очков за историю'); }
      else if (sd && sd.id === storyId && S.sdone !== today()) { addXP(3); sfx('done'); toast('+3 очка за историю дня'); }
      if (sd && sd.id === storyId) S.sdone = today();
      save(); quest('story'); go('home'); break;
    }
    case 'review': pauseOff(); startReview(dueList()); break;
    case 'fix': { const list = (S.miss || []).map(c => BY[c]).filter(Boolean); if (!list.length) break; startReview(list); L.fix = true; break; }
    case 'know': { const ch = L.q[L.i].ch, r = rec(ch); r.box = Math.max(r.box, 3); r.due = today() + INTERVAL[r.box]; markActive(); save();
      L.q = L.q.filter((q, k) => k <= L.i || q.ch !== ch); L.total = L.q.length; L.i++; L.ans = null; if (L.i >= L.q.length) finishLesson(); toast('Отлично — этот знак пропускаем'); render(); break; }
    case 'family': openFamily(v); break;
    case 'flag': openReport(v, el.dataset.k); break;
    case 'class': CB = null; CBerr = ''; go('class'); break;
    case 'cjoin': {
      const code = (document.getElementById('ccode').value || '').trim().toUpperCase(), nick = (document.getElementById('cnick').value || '').trim(), show = document.getElementById('cshow').checked;
      if (code.length !== 6 || !nick) { toast('Введите код из 6 знаков и ник'); break; }
      S.did = S.did || rid();
      post('/class/join', { code: code, nick: nick, did: S.did, show: show }).then(r => {
        if (r.ok) { S.cls = { code: code, name: r.j.name, nick: nick, show: show, chars: r.j.chars || '' }; S.evq = []; save(); classDays(); CB = null; toast('Вы в классе ' + r.j.name); render(); }
        else toast(r.status === 404 ? 'Класс с таким кодом не найден' : 'Не получилось войти');
      }).catch(() => toast('Нет интернета — попробуйте позже'));
      break;
    }
    case 'ccreate': {
      const name = (document.getElementById('cname').value || '').trim() || 'Class';
      S.did = S.did || rid();
      post('/class/create', { name: name, did: S.did }).then(r => {
        if (!r.ok) { toast('Не получилось создать класс'); return; }
        const j = r.j; return post('/class/join', { code: j.code, nick: 'Teacher', did: S.did, show: false }).then(() => {
          S.cls = { code: j.code, name: j.name, nick: 'Teacher', show: false, tkey: j.tkey, chars: '' }; save(); classDays(); CB = null; CSEL = null; render();
          sheet(`<h2>Класс создан</h2><div class="mut">Код для студентов:</div><div style="font-size:44px;font-weight:800;letter-spacing:6px;text-align:center">${j.code}</div><div class="small mut">Студенты: Меню → Класс → ввести код. Этот телефон — ваш учительский: если удалите приложение, доступ учителя пропадёт.</div><div class="small">Дальше отметьте в «Программе класса» уроки учебника — студенты будут учить ровно эти знаки.</div><button class="btn" data-s="close">Понятно</button>`);
        });
      }).catch(() => toast('Нет интернета — попробуйте позже'));
      break;
    }
    case 'cshow': { S.cls.show = !S.cls.show; save(); post('/class/show', { code: S.cls.code, did: S.did, show: S.cls.show }).then(() => { CB = null; render(); }).catch(() => { }); render(); break; }
    case 'cleave': sheet(`<h2>Выйти из класса?</h2><div class="mut">Ваш ник и все ответы в этом классе будут удалены с сервера. Прогресс в приложении останется.</div><button class="btn" data-s="cleave" style="background:#B3261E">Выйти и удалить</button><button class="btn ghost" data-s="close">Отмена</button>`); break;
    case 'cles': { const e = progEdit(), t = document.getElementById('cown'); if (t) e.own = t.value; if (e.les.has(v)) e.les.delete(v); else e.les.add(v); render(); break; }
    case 'csave': {
      const e = progEdit(), t = document.getElementById('cown'); if (t) e.own = t.value;
      const g = []; (typeof BOOKS !== 'undefined' ? BOOKS : []).forEach(b => b.lessons.forEach((l, i) => { if (e.les.has(b.id + '.' + (i + 1))) g.push('@' + b.id + '.' + (i + 1)); }));
      const own = Array.from(new Set(Array.from(e.own).filter(c => /[\u3400-\u9fff]/.test(c)))).join(''); if (own) g.push(own);
      post('/class/chars', { code: S.cls.code, tkey: S.cls.tkey, chars: g.join('|') }).then(r => {
        if (!r.ok) { toast('Не получилось сохранить'); return; }
        S.cls.chars = r.j.chars || ''; save(); classDays(); CSEL = null; toast(DAYS.length > NC ? `Программа сохранена: ${classCount()} ${plural(classCount(), 'знак', 'знака', 'знаков')}` : 'Программа очищена'); render();
      }).catch(() => toast('Нет интернета — попробуйте позже'));
      break;
    }
    case 'book': go('path'); setTimeout(() => { const e = document.getElementById('book'); if (e) e.scrollIntoView(); }, 50); break;
    case 'clearn': { const k = nextClassLesson(); if (k) startLesson(k.d, k.c); else toast('Все уроки класса пройдены — повторяйте знаки'); break; }
    case 'ckick': post('/class/kick', { code: S.cls.code, tkey: S.cls.tkey, who: v }).then(() => { CB = null; render(); }); break;
    case 'reviewAll': startReview(dueList().length ? dueList() : ALL.filter(x => isLearned(x.ch))); break;
    case 'morph': { const s = document.getElementById('stage'); if (s) { s.classList.add('shown'); el.remove(); } break; }
    case 'got': learn(L.q[L.i].ch); L.i++; L.ans = null; render(); break;
    case 'again': L.q.push({ t: 'card', ch: L.q[L.i].ch }); L.i++; L.ans = null; render(); break;
    case 'pick': {
      if (L.ans) return;
      const step = L.q[L.i], ok = v === step.ch;
      L.ans = { pick: v, ok: ok };
      sfx(ok ? 'ok' : 'bad');
      if (ok) {
        L.combo = (L.combo || 0) + 1; const m = L.combo >= 5 ? 3 : L.combo >= 3 ? 2 : 1;
        L.ans.mult = m; L.xp = (L.xp || 0) + m; addXP(m);
        if (L.combo === 3 || L.combo === 5 || L.combo === 10) setTimeout(() => sfx('combo'), 250);
        if (L.combo === 5) quest('combo');
      } else L.combo = 0;
      logEv(step.ch, ok);
      if (!ok) { L.wrong++; L.q.push({ t: 'q', ch: step.ch, kind: step.kind }); missAdd(step.ch); }
      else if (L.fix && !L.missed) missDel(step.ch);
      if (L.mode === 'review' && !L.graded[step.ch]) { L.graded[step.ch] = 1; grade(step.ch, ok); }
      if (L.mode === 'lesson' && L.i === L.q.length - 1 && ok) finishLesson();
      render(); break;
    }
    case 'next': L.i++; L.ans = null; if (L.i >= L.q.length) { if (L.mode === 'lesson') finishLesson(); else if (!L.bonus) { L.bonus = 1; L.xp = (L.xp || 0) + 5; addXP(5); sfx('done'); quest('review'); } } render(); break;
    case 'spotpick': { const st = L.q[L.i]; if (L.ans) break; const k = st.sel.indexOf(v); if (k >= 0) st.sel.splice(k, 1); else if (st.sel.length < 3) st.sel.push(v); render(); break; }
    case 'spotcheck': { const st = L.q[L.i]; const ok = st.sel.every(ch => st.good.indexOf(ch) >= 0); L.ans = { ok: ok }; sfx(ok ? 'ok' : 'bad'); if (ok) { L.xp = (L.xp || 0) + 1; addXP(1); } render(); break; }
    case 'pg': { if (L.ans) break; const st = L.q[L.i], ok = v === st.ch; L.ans = { ok: ok, pick: v }; sfx(ok ? 'ok' : 'bad'); if (ok) { L.xp = (L.xp || 0) + 1; addXP(1); } render(); break; }
    case 'draw': openDraw(v); break;
    case 'myedit': openMy(v); break;
    case 'games': go('games'); break;
    case 'write': WR = null; go('write'); break;
    case 'wone': WR = null; openWrite(v); break;
    case 'wfive': { const l = wPool().filter(x => wLevel(x.ch) < 4).sort((a, b) => wLevel(a.ch) - wLevel(b.ch)).slice(0, 3).map(x => x.ch); if (!l.length) break; WR = { list: l, i: 0 }; openWrite(l[0], `1/${l.length}`); break; }
    case 'drawn': L.i++; L.ans = null; render(); break;
    case 'clearPad': if (pad) pad.clear(); break;
    case 'words': go('words'); break;
    case 'list': go('list'); break;
    case 'view': viewing = v; go('view'); break;
    case 'say': speak(v); break;
    case 'slow': speak(v, false, true); break;
    case 'practice': { const d = +v; startReview(DAYS[d].items.map(a => BY[a[0]]).filter(x => isLearned(x.ch)), d); break; }
  }
}
function finishLesson() {
  if (L.finished) return;
  L.finished = true; sfx('done');
  DAYS[L.day].items.slice(L.chunk * PER, L.chunk * PER + PER).forEach(a => learn(a[0]));
  S.lt = { d: today(), n: lessonsToday() + 1 };
  if (L.day < NC) { S.les = S.les || {}; S.les[L.day + '.' + L.chunk] = 1; if (dayDone(L.day)) S.days[L.day] = true; }
  L.xp += 10; addXP(10); quest('lesson');
}

/* ---------- game «Пары»: 5 characters ↔ 5 meanings, against the clock ---------- */
let PR = null;
function startPairs() {
  const due = shuffle(dueList()), pool = due.concat(shuffle(ALL.filter(x => isLearned(x.ch) && due.indexOf(x) < 0)));
  const pick = [], used = {};
  for (const x of pool) { if (pick.length >= 5) break; if (!used[x.ru] && !pick.some(p => clash(p.ru, x.ru))) { used[x.ru] = 1; pick.push(x); } }
  if (pick.length < 5) { toast('Нужно хотя бы 5 выученных знаков'); return; }
  PR = { items: pick, left: shuffle(pick.map(x => x.ch)), right: shuffle(pick.map(x => x.ch)), found: {}, sel: null, bad: null, t0: Date.now(), miss: 0 };
  go('pairs');
}
function pairsView() {
  const done = Object.keys(PR.found).length === PR.items.length;
  const cell = (side, ch) => {
    const got = PR.found[ch], sel = PR.sel && PR.sel.side === side && PR.sel.ch === ch, bad = PR.bad && PR.bad.indexOf(side + ch) >= 0;
    return `<button class="pcell${got ? ' got' : ''}${sel ? ' sel' : ''}${bad ? ' bad' : ''}${side === 'L' ? ' hzc' : ''}" data-a="pr" data-v="${side}${ch}" ${got ? 'disabled' : ''} ${side === 'L' ? 'lang="zh-Hans"' : ''}>${side === 'L' ? hz(ch) : BY[ch].ru}</button>`;
  };
  const sec = Math.round(((PR.end || Date.now()) - PR.t0) / 1000);
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button><h2 class="grow">Пары</h2><b class="mut">${done ? sec + ' с' : ''}</b></div>
    <div class="small mut">Нажми иероглиф, потом его значение.</div>
    <div class="pairs"><div>${PR.left.map(c => cell('L', c)).join('')}</div><div>${PR.right.map(c => cell('R', c)).join('')}</div></div>
    ${done ? `<div class="fb ok"><b>Все пары за ${sec} с!</b> +${PR.xp} очков${PR.rec ? '. Новый рекорд!' : ''}</div>
    <div class="bottom"><button class="btn" data-a="pairs">Ещё раз</button><button class="btn ghost" data-a="home">На главную</button></div>` : ''}</div>`;
}
function pairsTap(v) {
  const side = v[0], ch = v.slice(1);
  if (PR.found[ch]) return;
  if (!PR.sel || PR.sel.side === side) { PR.sel = { side: side, ch: ch }; PR.bad = null; render(); return; }
  if (PR.sel.ch === ch) {
    PR.found[ch] = 1; PR.sel = null; PR.bad = null; sfx('brush');
    if (Object.keys(PR.found).length === PR.items.length) {
      PR.end = Date.now(); const sec = (PR.end - PR.t0) / 1000;
      PR.xp = 10 + (sec < 30 ? 5 : 0); addXP(PR.xp); sfx('ok'); quest('pairs');
      S.best = S.best || {}; if (!S.best.pairs || sec < S.best.pairs) { PR.rec = S.best.pairs != null; S.best.pairs = Math.round(sec); save(); }
    }
  } else { PR.bad = [PR.sel.side + PR.sel.ch, side + ch]; PR.sel = null; PR.miss++; sfx('bad'); }
  render();
}

/* ---------- game «Блиц 60 с»: as many as you can, a streak gives double points ---------- */
let BZ = null;
function startBlitz() {
  const pool = ALL.filter(x => isLearned(x.ch));
  if (pool.length < 5) { toast('Нужно хотя бы 5 выученных знаков'); return; }
  if (BZ && BZ.timer) clearInterval(BZ.timer);
  BZ = { pool: pool, left: 60, score: 0, combo: 0, n: 0, over: false, last: null };
  blitzNext(); go('blitz');
  BZ.timer = setInterval(() => {
    if (!BZ || BZ.over) return;
    BZ.left--; const t = document.getElementById('bzt'), b = document.getElementById('bzb');
    if (t) t.textContent = '0:' + String(Math.max(0, BZ.left)).padStart(2, '0');
    if (b) b.style.width = Math.max(0, BZ.left / 60 * 100) + '%';
    if (BZ.left <= 0) blitzEnd();
  }, 1000);
}
function blitzNext() {
  let x; do { x = BZ.pool[Math.floor(Math.random() * BZ.pool.length)]; } while (BZ.pool.length > 1 && x === BZ.last);
  BZ.last = x; BZ.cur = x; BZ.opts = shuffle(optionsFor(x, 3).map(y => y.ch));
}
function blitzEnd() {
  BZ.over = true; clearInterval(BZ.timer); BZ.timer = null;
  S.best = S.best || {}; BZ.rec = BZ.score > (S.best.blitz || 0); if (BZ.rec) S.best.blitz = BZ.score;
  if (BZ.score) addXP(BZ.score); save(); sfx('done'); if (BZ.score >= 15) quest('blitz'); render();
}
function blitzAnswer(v) {
  if (!BZ || BZ.over) return;
  if (v === BZ.cur.ch) { BZ.combo++; BZ.score += BZ.combo >= 10 ? 3 : BZ.combo >= 5 ? 2 : 1; BZ.n++; sfx(BZ.combo === 5 || BZ.combo === 10 ? 'combo' : 'ok'); if (BZ.combo === 5) quest('combo'); }
  else { BZ.combo = 0; sfx('bad'); toast(BZ.cur.ch + ' — ' + BZ.cur.ru); }
  blitzNext(); render();
}
function blitzView() {
  if (BZ.over) return `<div style="display:contents" class="dark"><div class="card center" style="margin-top:40px"><div class="done-big">${BZ.score}</div><h2>${BZ.rec ? 'Новый рекорд!' : 'Время вышло'}</h2>
    <div class="mut">Правильно: ${BZ.n} · рекорд: ${S.best.blitz || 0} · +${BZ.score} очков</div></div>
    <div class="bottom"><button class="btn" data-a="bzAgain">Ещё раз</button><button class="btn ghost" data-a="home">На главную</button></div></div>`;
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button>
    <div class="grow bar"><i id="bzb" style="width:${BZ.left / 60 * 100}%;background:#E8A33A"></i></div><b id="bzt">0:${String(BZ.left).padStart(2, '0')}</b></div>
    <div class="row" style="justify-content:space-between;font-weight:800"><span>Счёт: ${BZ.score}</span><span style="color:${BZ.combo >= 5 ? '#B3261E' : 'var(--mut)'}">${BZ.combo >= 10 ? 'Серия ×3!' : BZ.combo >= 5 ? 'Серия ×2!' : 'серия ' + BZ.combo}</span></div>
    <div class="center" style="flex:1;justify-content:center;min-height:220px">${hz(BZ.cur.ch, 'big')}</div>
    <div style="display:flex;flex-direction:column;gap:10px">${BZ.opts.map(c => `<button class="opt" style="min-height:60px;font-size:18px" data-a="bz" data-v="${c}">${BY[c].ru}</button>`).join('')}</div></div>`;
}

/* ---------- stories ---------- */
let storyId = null, storyWord = null, storyTr = false;
function storyTok(v) { const st = STORIES.find(t => t.id === storyId); if (!st || v == null) return null; const [l, k] = v.split('.').map(Number); return st.lines[l][0][k]; }
function storyView() {
  const st = STORIES.find(t => t.id === storyId); if (!st) return home();
  const w = storyTok(storyWord);
  const lines = st.lines.map((l, i) => `<div class="sline"><div class="stoks" lang="zh-Hans">${l[0].map((t, k) => t.length < 2 ? `<span class="hz punct">${t[0]}</span>` : `<button class="stok hz${storyWord === i + '.' + k ? ' on' : ''}" data-a="sw" data-v="${i}.${k}">${t[0]}</button>`).join('')}</div>${storyTr ? `<div class="small mut">${l[1]}</div>` : ''}</div>`).join('');
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="stories" aria-label="Назад">${ICON.back}</button><div class="grow"><h2>${st.title}</h2><div class="small mut">Все знаки ты уже знаешь</div></div>${spk(st.lines.map(l => l[0].map(t => t[0]).join('')).join(''))}</div>
    <div class="card">${lines}</div>
    <div class="winfo">${w ? `<b class="hz" lang="zh-Hans">${w[0]}</b> ${w[1]} — ${w[2]}` : '<span class="small" style="opacity:.8">Нажми на слово — увидишь чтение и перевод</span>'}</div>
    <div class="soft small">Сначала прочитай сам, потом проверь перевод.</div>
    <div class="bottom"><div class="btns"><button class="btn ghost" data-a="str">${storyTr ? 'Скрыть перевод' : 'Перевод'}</button><button class="btn green" data-a="storyDone">Прочитал</button></div></div></div>`;
}
function storiesView() {
  const read = S.read || {};
  const rows = STORIES.map(t => storyOpen(t)
    ? `<button class="menu-item" data-a="story" data-v="${t.id}"><span class="grow"><b>${t.title}</b><br><span class="small mut hz" lang="zh-Hans">${t.lines[0][0].map(x => x[0]).join('')}…</span></span>${read[t.id] ? '<span class="small" style="color:var(--green)">прочитано ✓</span>' : '<span class="small" style="color:var(--red)">новая</span>'}</button>`
    : `<div class="menu-item" style="opacity:.6"><span class="grow"><b>${t.title}</b><br><span class="small mut">откроется через ${storyNeed(t)} ${plural(storyNeed(t), 'знак', 'знака', 'знаков')}</span></span></div>`).join('');
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Истории</h2></div>
    <div class="soft small">Каждая история — только из выученных знаков. Учишь новые — открываются новые истории.</div>
    <div style="display:flex;flex-direction:column;gap:8px">${rows}</div></div>`;
}

/* ---------- «Угадай по детали» and «Найди отличие»: 8 quick questions ---------- */
let GM = null;
function lkGroups() { return LOOKALIKE.filter(g => g.filter(isLearned).length >= 2); }
const NO_TONE = new Set(['的', '吗', '们', '了', '呢', '吧', '么', '着']);
function toneable() { return ALL.filter(x => isLearned(x.ch) && !NO_TONE.has(x.ch) && toneNum(x.py) >= 1 && toneNum(x.py) <= 4 && Array.from(x.py).filter(c => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(c)).length === 1); }
/* «Вставь знак»: open words (all characters learned) with a missing character */
function clozeWords() { return WORDS.filter(w => Array.from(w[0]).length >= 2 && wordOpen(w) && Array.from(w[0]).some(c => BY[c])); }
function clozeQ() {
  const ws = clozeWords(); if (!ws.length) return null;
  const w = ws[Math.floor(Math.random() * ws.length)], cs = Array.from(w[0]);
  const idx = shuffle(cs.map((c, i) => i).filter(i => BY[cs[i]]))[0], ch = cs[idx];
  const makes = c => WORDS.some(v => v[0] === cs.map((d, i) => i === idx ? c : d).join(''));
  const look = (LOOKALIKE.find(g => g.indexOf(ch) >= 0) || []).filter(c => c !== ch && isLearned(c));
  const rest = shuffle(ALL.filter(y => y.ch !== ch && isLearned(y.ch)).map(y => y.ch));
  const opts = [];
  for (const c of look.concat(rest)) { if (opts.length >= 3) break; if (opts.indexOf(c) < 0 && !makes(c)) opts.push(c); }
  return { kind: 'cloze', ch: ch, word: w, idx: idx, opts: shuffle(opts.concat([ch])) };
}
function toneQ() { const xs = toneable(); if (!xs.length) return null; const x = xs[Math.floor(Math.random() * xs.length)]; return { kind: 'tone', ch: x.ch, py: x.py, tone: toneNum(x.py), opts: ['1', '2', '3', '4'] }; }
function ladderQ() {
  /* every 5 right answers the step gets harder: meaning → character → look-alikes → missing character → tone → mix */
  const lv = Math.floor(GM.ok / 5), order = ['meaning', 'char', 'look', 'cloze', 'tone'];
  let k = lv < order.length ? order[lv] : order[Math.floor(Math.random() * order.length)];
  if (k === 'look' && !lkGroups().length) k = 'char';
  if (k === 'cloze' && clozeWords().length < 3) k = 'char';
  if (k === 'cloze') { const q = clozeQ(); if (q) return Object.assign(q, { sub: 'cloze' }); k = 'char'; }
  if (k === 'tone') { const q = toneQ(); if (q) return Object.assign(q, { sub: 'tone' }); k = 'char'; }
  if (k === 'look') return Object.assign(gq('look'), { sub: 'look' });
  const pool = ALL.filter(x => isLearned(x.ch)), x = pool[Math.floor(Math.random() * pool.length)];
  return { sub: k, ch: x.ch, py: x.py, mean: x.ru, opts: optionsFor(x, 4).map(y => y.ch) };
}
function gq(kind) {
  if (kind === 'cloze') return clozeQ();
  if (kind === 'tone') return toneQ();
  if (kind === 'ladder') return ladderQ();
  if (kind === 'guess') {
    const pool = GUESS.filter(g => !BY[g[0]]), src = pool.length >= 3 ? pool : GUESS, g = src[Math.floor(Math.random() * src.length)], key = g[4];
    const others = shuffle(Object.keys(KEYPARTS).filter(k => k !== key)).slice(0, 2);
    return { kind: kind, ch: g[0], py: g[1], mean: LANG === 'en' ? g[3] : g[2], key: key, opts: shuffle([key].concat(others)) };
  }
  const grp = lkGroups(), g = grp[Math.floor(Math.random() * grp.length)].filter(isLearned), x = BY[g[Math.floor(Math.random() * g.length)]];
  return { kind: kind, ch: x.ch, py: x.py, mean: x.ru, opts: shuffle(g.slice()) };
}
function startGame(kind) {
  if (kind === 'look' && lkGroups().length < 2) { toast('Нужно хотя бы 5 выученных знаков'); return; }
  if (kind === 'cloze' && clozeWords().length < 3) { toast('Нужно хотя бы 3 открытых слова'); return; }
  if ((kind === 'tone' || kind === 'ladder') && learnedCount() < 5) { toast('Нужно хотя бы 5 выученных знаков'); return; }
  GM = { kind: kind, n: 0, total: kind === 'ladder' ? Infinity : 8, ok: 0, q: null, ans: null, xp: 0, lives: 3 }; GM.q = gq(kind); go('game');
}
function gmRight() { const q = GM.q, k = q.sub || GM.kind; return GM.kind === 'guess' ? q.key : k === 'tone' ? String(q.tone) : q.ch; }
function gameAnswer(v) {
  if (!GM || GM.ans) return;
  const right = gmRight(), ok = v === right;
  GM.ans = { pick: v, ok: ok }; sfx(ok ? 'ok' : 'bad');
  if (ok) { GM.ok++; GM.xp++; addXP(1); } else if (GM.kind === 'ladder') GM.lives--;
  if (!ok && BY[GM.q.ch]) missAdd(GM.q.ch);
  if (BY[GM.q.ch]) logEv(GM.q.ch, ok);
  if (GM.kind === 'tone' || (GM.q.sub === 'tone')) speak(GM.q.ch, true);
  render();
}
function gameNext() {
  GM.n++; GM.ans = null;
  if (GM.kind === 'ladder' && GM.lives <= 0) {
    GM.over = true; GM.step = Math.floor(GM.ok / 5) + 1; S.best = S.best || {}; GM.rec = GM.ok > (S.best.ladder || 0); if (GM.rec) S.best.ladder = GM.ok;
    GM.xp += 5; addXP(5); sfx('done'); save();
  } else if (GM.n >= GM.total) { GM.over = true; GM.xp += 5; addXP(5); sfx('done'); }
  else GM.q = gq(GM.kind);
  render();
}
const TONE_D = ['', 'M5 8H35', 'M5 27L35 6', 'M5 13Q14 30 22 28Q30 26 35 7', 'M5 6L35 28'];
function toneIcon(t) { return `<svg viewBox="0 0 40 34" width="54" height="44" aria-hidden="true"><path d="${TONE_D[t]}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`; }
/* tone by sight: swipe the tone line with a finger (or tap a button) */
function initTonePad() {
  const el = document.getElementById('tonePad'); if (!el || GM.ans) return;
  let pts = null;
  const xy = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.onpointerdown = e => { pts = [xy(e)]; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (pts) { pts.push(xy(e)); const c = el.querySelector('path'); if (c) c.setAttribute('d', 'M' + pts.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' L')); } };
  el.onpointerup = () => {
    if (!pts || pts.length < 4) { pts = null; return; }
    const a = pts[0], b = pts[pts.length - 1], h = el.clientHeight, low = Math.max(...pts.map(p => p[1]));
    const rise = (a[1] - b[1]) / h, dip = (low - Math.max(a[1], b[1])) / h;
    const t = dip > 0.12 && rise > -0.15 ? 3 : Math.abs(rise) < 0.15 ? 1 : rise > 0 ? 2 : 4;
    pts = null; gameAnswer(String(t));
  };
}
function gameView() {
  const title = { guess: 'Угадай по детали', look: 'Найди отличие', cloze: 'Вставь знак', tone: 'Тоны', ladder: 'Лестница' }[GM.kind];
  const hearts = GM.kind === 'ladder' ? `<b class="mut" aria-label="Жизни: ${GM.lives}">${'♥'.repeat(Math.max(0, GM.lives))}${'♡'.repeat(3 - Math.max(0, GM.lives))} · ступень ${Math.floor(GM.ok / 5) + 1}</b>` : `<b class="mut">${Math.min(GM.n + 1, GM.total)}/${GM.total}</b>`;
  const head = `<div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button><h2 class="grow">${title}</h2>${hearts}</div>`;
  if (GM.over && GM.kind === 'ladder') return `<div style="display:contents">${head}<div class="card center" style="margin-top:24px"><div class="done-big">${GM.ok}</div><h2>${GM.rec ? 'Новый рекорд!' : 'Лестница пройдена'}</h2>
    <div class="mut">Ступень ${GM.step} · верных ответов: ${GM.ok} · рекорд: ${S.best.ladder || GM.ok} · +${GM.xp} очков</div></div>
    <div class="bottom"><button class="btn" data-a="ladder">Ещё раз</button><button class="btn ghost" data-a="home">На главную</button></div></div>`;
  if (GM.over) return `<div style="display:contents">${head}<div class="card center" style="margin-top:24px"><div class="done-big">${GM.ok}/${GM.total}</div><h2>Игра готова</h2><div class="mut">+${GM.xp} очков</div></div>
    <div class="bottom"><button class="btn" data-a="${GM.kind}">Ещё раз</button><button class="btn ghost" data-a="home">На главную</button></div></div>`;
  const q = GM.q, a = GM.ans, right = gmRight(), k = q.sub || GM.kind, x = BY[q.ch];
  const cls = v => !a ? '' : (v === right ? 'ok' : (v === a.pick ? 'bad' : ''));
  let prompt, opts;
  if (k === 'tone') {
    prompt = `<div class="q">Какой тон? Проведи линию пальцем</div><div class="card center">${hz(q.ch, 'big')}<div class="small mut">${a ? q.py + ' · ' + x.ru : x.ru}</div>
      <div id="tonePad" style="width:100%;height:120px;border-radius:14px;background:#FBF6EC;touch-action:none;position:relative"><svg width="100%" height="100%" style="position:absolute;inset:0"><path d="" fill="none" stroke="#B3261E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>`;
    opts = q.opts.map(t => `<button class="opt ${cls(t)}" data-a="gpick" data-v="${t}" ${a ? 'disabled' : ''} aria-label="${t}-й тон">${toneIcon(+t)}<span>${t}-й тон</span></button>`).join('');
  } else if (k === 'cloze') {
    const cs = Array.from(q.word[0]);
    prompt = `<div class="q">Какой знак пропущен?</div><div class="card center"><div class="hz" lang="zh-Hans" style="font-size:56px;letter-spacing:6px">${cs.map((c, i) => i === q.idx ? (a ? `<span style="color:#B3261E">${c}</span>` : '<span style="color:#C9B9A0">＿</span>') : c).join('')}</div><div class="mut">${q.word[2]}${a ? ' · ' + q.word[1] : ''}</div></div>`;
    opts = q.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="gpick" data-v="${c}" ${a ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  } else if (k === 'meaning') {
    prompt = `<div class="q">Что значит этот знак?</div><div class="card center">${hz(q.ch, 'big')}</div>`;
    opts = q.opts.map(c => `<button class="opt ${cls(c)}" data-a="gpick" data-v="${c}" ${a ? 'disabled' : ''}>${BY[c].ru}</button>`).join('');
  } else if (k === 'char') {
    prompt = `<div class="q">Какой знак значит «${q.mean}»?</div>`;
    opts = q.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="gpick" data-v="${c}" ${a ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  } else if (GM.kind === 'guess') {
    prompt = `<div class="q">Про что этот знак?</div><div class="card center">${hz(q.ch, 'big')}<div class="small mut">${a ? q.py : 'ключ подсказывает смысл'}</div></div>`;
    opts = q.opts.map(k => `<button class="opt ${cls(k)}" data-a="gpick" data-v="${k}" ${a ? 'disabled' : ''}><span class="hz" lang="zh-Hans" style="font-size:30px">${k}</span><span>${LANG === 'en' ? KEYPARTS[k][1] : KEYPARTS[k][0]}</span></button>`).join('');
  } else {
    prompt = `<div class="q">Какой из похожих знаков значит «${q.mean}»?</div>`;
    opts = q.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="gpick" data-v="${c}" ${a ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  }
  let fb = '';
  if (a) {
    if (k === 'tone') fb = `<div class="fb ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? 'Верно!' : 'Почти.'}</b> ${hz(q.ch)} ${q.py} — ${q.tone}-й тон ${spk(q.ch, 'inline')}</div>`;
    else if (k === 'cloze') fb = `<div class="fb ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? 'Верно!' : 'Почти.'}</b> ${hz(q.word[0])} ${q.word[1]} — ${q.word[2]} ${spk(q.word[0], 'inline')}</div>`;
    else if (k === 'meaning' || k === 'char') fb = `<div class="fb ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? 'Верно!' : 'Почти.'}</b> ${hz(q.ch)} ${q.py} — ${BY[q.ch].ru} ${spk(q.ch, 'inline')}</div>`;
    else if (GM.kind === 'guess') { const k = KEYPARTS[q.key]; fb = `<div class="fb ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? 'Верно!' : 'Почти.'}</b> ${hz(q.ch)} ${q.py} — ${q.mean}. ${hz(q.key)}${q.key !== k[2] ? ' = ' + hz(k[2]) : ''} — ${LANG === 'en' ? k[1] : k[0]}</div>`; }
    else fb = `<div class="fb ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? 'Верно!' : 'Почти.'}</b> ${q.opts.map(c => `${hz(c)} ${BY[c].ru}`).join(' · ')}</div>`;
    if (BY[q.ch]) fb += flagBtn(q.ch, a.ok ? '' : 'answer');
  }
  return `<div style="display:contents">${head}${prompt}<div class="grid2">${opts}</div>${fb}<div class="bottom">${a ? '<button class="btn" data-a="gnext">Дальше</button>' : ''}</div></div>`;
}

/* ---------- sheets ---------- */
/* ---------- "Report a mistake": ⚑ → reason → Send (3 taps). Anonymous; queued offline; the server groups reports into GitHub issues. ---------- */
const API = 'https://hanzi7.kuznetsssov2.workers.dev';
const REP_KINDS = [['meaning', 'Перевод'], ['pinyin', 'Пиньинь или тон'], ['audio', 'Звук'], ['strokes', 'Черты знака'], ['picture', 'Картинка или подсказка'], ['answer', 'Мой ответ правильный'], ['other', 'Другое']];
let REP = null;
function flagBtn(ch, kind) { return `<button class="flag" data-a="flag" data-v="${ch}"${kind ? ` data-k="${kind}"` : ''} aria-label="Сообщить об ошибке: ${ch}">⚑ <span>Ошибка?</span></button>`; }
function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function openReport(ch, kind) {
  REP = { ch: ch, kind: kind || '' };
  sheet(`<h2>Нашли ошибку? ${hz(ch)}</h2><div class="mut small">Анонимно: только знак, причина и ваш комментарий.</div>
    <div class="rk" style="display:flex;flex-wrap:wrap;gap:8px">${REP_KINDS.map(k => `<button class="rchip${REP.kind === k[0] ? ' on' : ''}" data-s="rkind" data-v="${k[0]}">${k[1]}</button>`).join('')}</div>
    <label class="small mut" for="rnote">Что не так? (можно пропустить)</label><textarea id="rnote" maxlength="500" rows="2" style="width:100%;box-sizing:border-box;border-radius:12px;border:1.5px solid var(--line, #E0D4BF);padding:10px;font:inherit"></textarea>
    <button class="btn" data-s="rsend" ${REP.kind ? '' : 'disabled'} id="rsend">Отправить</button><button class="btn ghost" data-s="close">Отмена</button>`);
}
function queueReport(ch, kind, note) {
  const r = { id: rid(), ch: ch, kind: kind, note: note, ver: (window.Android ? 'apk' : 'web'), lang: LANG, did: S.did || (S.did = rid()) };
  (S.outbox = S.outbox || []).push(r); save(); flushReports();
}
let flushing = false;
async function flushReports() {
  if (flushing || !S.outbox || !S.outbox.length || (navigator.onLine === false)) return;
  flushing = true;
  try {
    while (S.outbox.length) {
      const r = S.outbox[0];
      const res = await fetch(API + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
      if (!res.ok && res.status !== 400) break;           // try again later (offline, limit, server)
      S.outbox.shift(); if (res.ok) { (S.sent = S.sent || []).push([r.id, r.ch]); if (S.sent.length > 50) S.sent.shift(); }
      save();
    }
  } catch (e) { /* offline: keep the queue */ }
  flushing = false;
}
async function checkFixed() {
  if (!S.sent || !S.sent.length || navigator.onLine === false) return;
  try {
    const res = await fetch(API + '/status?ids=' + S.sent.map(x => x[0]).join(','));
    const fx = (await res.json()).fixed || [];
    if (!fx.length) return;
    const chs = S.sent.filter(x => fx.indexOf(x[0]) >= 0).map(x => x[1]);
    S.sent = S.sent.filter(x => fx.indexOf(x[0]) < 0); S.xp = S.xp || 0; addXP(5 * chs.length); save();
    toast(`Спасибо! Ошибка, о которой вы сообщили, исправлена: ${Array.from(new Set(chs)).join(' ')} · +${5 * chs.length} очков`);
  } catch (e) { }
}
window.addEventListener('online', flushReports);
/* ---------- Class: join with a code + nickname; the server counts points from answers; weekly ranking inside the class only ---------- */
let CB = null, CBerr = '';
function logEv(ch, ok) {
  if (!S.cls) return;
  (S.evq = S.evq || []).push({ id: rid(), ch: ch, ok: ok ? 1 : 0, ts: Date.now() });
  if (S.evq.length > 500) S.evq.splice(0, S.evq.length - 500);
  if (S.evq.length >= 10) syncClass();
}
async function post(path, o) { const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }); let j = {}; try { j = await r.json(); } catch (e) { } return { ok: r.ok, status: r.status, j: j }; }
let syncing = false;
async function syncClass() {
  if (!S.cls || syncing || !S.evq || !S.evq.length || navigator.onLine === false) return;
  syncing = true;
  try {
    const batch = S.evq.slice(0, 200), r = await post('/sync', { code: S.cls.code, did: S.did, events: batch });
    if (r.ok) { S.evq.splice(0, batch.length); save(); }
    else if (r.status === 403) { S.evq = []; save(); }
  } catch (e) { }
  syncing = false;
}
async function loadBoard() {
  if (!S.cls) return;
  CBerr = '';
  try {
    await syncClass();
    const q = `code=${S.cls.code}&did=${encodeURIComponent(S.did)}${S.cls.tkey ? '&tkey=' + S.cls.tkey : ''}`;
    const r = await fetch(API + '/class/board?' + q); const j = await r.json();
    if (j.ok) { CB = j; if (S.cls && (j.chars || '') !== (S.cls.chars || '')) { S.cls.chars = j.chars || ''; save(); classDays(); CSEL = null; } } else CBerr = j.err === 'not a member' ? 'gone' : 'error';
  } catch (e) { CBerr = 'offline'; }
  if (screen === 'class') render();
}
function classView() {
  const head = `<div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Класс</h2></div>`;
  if (!S.cls) return `<div style="display:contents">${head}
    <div class="card"><h2 style="margin:0">Войти в класс</h2><div class="mut small">Код даст преподаватель. Имя и почта не нужны — только ник.</div>
      <label class="small" for="ccode">Код класса</label><input id="ccode" class="inp" maxlength="6" autocapitalize="characters" placeholder="ABC234">
      <label class="small" for="cnick">Ник в классе</label><input id="cnick" class="inp" maxlength="20" placeholder="Panda">
      <label class="row small" style="gap:10px"><input id="cshow" type="checkbox" checked style="width:22px;height:22px"> Показывать меня в рейтинге класса</label>
      <button class="btn" data-a="cjoin">Войти</button></div>
    <div class="card"><h2 style="margin:0">Вы преподаватель?</h2><div class="mut small">Создайте класс и раздайте код студентам. Вы увидите прогресс класса и знаки, в которых ошибаются чаще всего. Бесплатно.</div>
      <label class="small" for="cname">Название класса</label><input id="cname" class="inp" maxlength="20" placeholder="CHS 101">
      <button class="btn ghost" data-a="ccreate">Создать класс</button></div>
    ${CBerr ? `<div class="soft small">${CBerr === 'offline' ? 'Нет интернета — попробуйте позже.' : 'Не получилось. Проверьте код.'}</div>` : ''}</div>`;
  const c = S.cls, b = CB;
  if (!b) { if (!CBerr) setTimeout(loadBoard, 0); return `<div style="display:contents">${head}<div class="card center"><b>${c.name}</b><div class="mut">${CBerr === 'offline' ? 'Нет интернета — рейтинг появится, когда будет сеть.' : CBerr === 'gone' ? 'Вас нет в этом классе. Выйдите и войдите снова.' : 'Загружаю…'}</div></div>${classButtons(c)}</div>`; }
  const pct = Math.min(100, Math.round(b.total / b.goal * 100));
  const rows = b.list.map((r, i) => `<div class="row" style="padding:10px 12px;border-radius:12px;${r.me ? 'background:#FFF1D6;font-weight:800' : ''}"><span style="width:28px" class="mut">${i + 1}</span><span class="grow">${r.nick}${r.hidden ? ' <span class="small mut">(скрыт)</span>' : ''}${r.last ? `<span class="small mut"> · ${ago(r.last)}</span>` : ''}</span><b>${r.pts}</b>${c.tkey && !r.me ? `<button class="icon" data-a="ckick" data-v="${r.who}" aria-label="Удалить ${r.nick} из класса" style="margin-left:6px">${ICON.close}</button>` : ''}</div>`).join('');
  const missed = c.tkey && b.missed ? `<div class="card"><h2 style="margin:0">Где класс ошибается</h2><div class="mut small">За 2 недели: знак · сколько студентов ошиблись</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${b.missed.length ? b.missed.map(m => `<button class="part" data-a="view" data-v="${m.ch}" style="width:auto;padding:0 12px;font-size:28px">${hz(m.ch)}<span class="small mut" style="font-size:13px;margin-left:6px">${m.s}</span></button>`).join('') : '<span class="mut small">Пока ошибок нет</span>'}</div></div>` : '';
  return `<div style="display:contents">${head}
    <div class="card"><div class="row"><b class="grow">${b.name}</b><span class="small mut">код <b style="letter-spacing:2px;color:var(--ink)">${c.code}</b></span></div>
      <div class="small">Цель класса на неделю: <b>${b.total}</b> из ${b.goal} верных ответов</div><div class="bar" style="height:10px"><i style="width:${pct}%"></i></div>
      ${b.rank ? `<div class="small mut">Ваше место: ${b.rank} из ${b.members}</div>` : `<div class="small mut">Студентов: ${b.members}</div>`}</div>
    ${c.tkey ? `<div class="soft small"><b>Вы преподаватель этого класса.</b> Раздайте студентам код <b>${c.code}</b>. Скрытые студенты видны только вам.</div>${programCard(c)}` : ''}
    <div class="card"><h2 style="margin:0">Рейтинг недели</h2><div class="mut small">1 верный ответ = 1 очко · новая неделя с понедельника</div>${rows || '<div class="mut small">Пока никого</div>'}</div>
    ${c.tkey ? '' : programCard(c)}${missed}${classButtons(c)}</div>`;
}
let CSEL = null;   // the teacher's program while it is being edited: textbook lessons + own characters
function progEdit() {
  if (!CSEL) { const g = (S.cls.chars || '').split('|').filter(Boolean); CSEL = { les: new Set(g.filter(x => x[0] === '@').map(x => x.slice(1))), own: g.filter(x => x[0] !== '@').join('') }; }
  return CSEL;
}
function programCard(c) {
  const books = typeof BOOKS !== 'undefined' ? BOOKS : [], en = LANG === 'en' ? 1 : 0;
  if (c.tkey) {
    const e = progEdit();
    const rows = books.map(b => `<div class="small" style="margin-top:6px"><b>${b.t[en]}</b></div>` + b.lessons.map((l, i) => {
      const k = b.id + '.' + (i + 1), on = e.les.has(k), n = Array.from(l.c).length;
      return `<button class="menu-item" data-a="cles" data-v="${k}" aria-pressed="${on}" style="min-height:48px;${on ? 'background:#EAF2E3;font-weight:800' : ''}">${on ? '✓ ' : ''}${l.t[en]} <span class="small mut" style="white-space:nowrap">· ${n} ${plural(n, 'знак', 'знака', 'знаков')}</span></button>`;
    }).join('')).join('');
    return `<div class="card"><h2 style="margin:0">Программа класса</h2>
      <div class="mut small">Отметьте уроки учебника — студенты будут учить ровно эти знаки, уроки появятся у них на главном экране. Можно вставить свой текст: приложение возьмёт из него иероглифы.</div>${rows}
      <label class="small" for="cown">Свои знаки или текст урока</label><textarea id="cown" class="inp" rows="3" style="min-height:88px;padding:10px;font-size:20px" lang="zh-Hans" placeholder="你好！我叫…">${e.own.replace(/[<>&]/g, '')}</textarea>
      <button class="btn" data-a="csave">Сохранить программу</button>
      ${CMISS.length ? `<div class="small mut">Этих знаков пока нет в приложении — они пропущены: ${hz(CMISS.join(' '))}</div>` : ''}
      <div class="small mut">Учебник: ${Array.from(new Set(books.map(b => b.by))).join("; ")}.</div></div>`;
  }
  if (DAYS.length === NC) return '';
  const rows = DAYS.slice(NC).map(d => { const k = d.items.filter(a => isLearned(a[0])).length; return `<div class="row small"><span class="grow">${d.title}</span><span class="mut">${k} / ${d.items.length}</span></div>`; }).join('');
  return `<div class="card"><h2 style="margin:0">Программа класса</h2><div class="mut small">Знаки, которые задал преподаватель</div>${rows}<button class="btn" data-a="clearn">Учить знаки класса</button></div>`;
}
function ago(t) { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? m + ' мин' : m < 1440 ? Math.round(m / 60) + ' ч' : Math.round(m / 1440) + ' дн'; }
function classButtons(c) {
  return `${c.tkey ? '' : `<button class="btn ghost" data-a="cshow">${c.show ? 'Скрыть меня из рейтинга' : 'Показывать меня в рейтинге'}</button>`}
    <button class="btn ghost" data-a="cleave" style="color:#B3261E">Выйти из класса и удалить мои данные</button>`;
}
function sheet(html) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet';
  s.innerHTML = L10(`<div role="dialog" aria-modal="true">${html}</div>`);
  s.onclick = e => { if (e.target === s) closeSheet(); };
  document.body.appendChild(s); sheetOpen = true;
  s.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => sheetAct(b.dataset.s, b.dataset.v); });
  const f = s.querySelector('button'); if (f) f.focus();
  return s;
}
function closeSheet() { const s = document.getElementById('sheet'); if (s) s.remove(); sheetOpen = false; }
function openSettings() {
  sheet(`<div class="row"><h2 class="grow">Настройки</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
    <button class="menu-item" data-s="py">Пиньинь (чтение латиницей): ${S.opts.py !== false ? 'показывать' : 'скрыт'}</button>
    <button class="menu-item" data-s="sound">Звук и голос</button>
    <div class="row" style="gap:8px"><span class="small mut" style="flex:none">Новых уроков в день:</span>${[1, 2, 3].map(k => `<button class="bchip${newCap() === k ? ' on' : ''}" data-s="cap" data-v="${k}">${k}</button>`).join('')}</div>
    <button class="menu-item" data-s="pause">${S.pause ? 'Пауза включена — продолжить учёбу' : 'Пауза (каникулы, сессия)'}</button>
    <div class="row" style="gap:8px"><span class="small mut" style="flex:none">Цель дня:</span>${[20, 50, 100].map(g => `<button class="bchip${goal() === g ? ' on' : ''}" data-s="goal" data-v="${g}">${g}</button>`).join('')}</div>
    <button class="menu-item" data-s="lang" style="min-height:44px;font-size:14px;font-weight:600;color:var(--mut)">${LANG === 'en' ? 'Language: English → Русский' : 'Язык: Русский → English'}</button>`);
}
function openMenu() {
  sheet(`<h2>Меню</h2>
    <button class="menu-item" data-s="class">${S.cls ? 'Класс: ' + S.cls.name : 'Класс и рейтинг'}</button>
    <button class="menu-item" data-s="path">Все уроки по дням</button>
    <button class="menu-item" data-s="list">Все иероглифы и темы</button>
    <button class="menu-item" data-s="stories">Истории</button>
    <button class="menu-item" data-s="words">Слова и фразы</button>
    <button class="menu-item" data-s="seals">Печати из сундука</button>
    <button class="menu-item" data-s="settings">Настройки</button>
    <button class="menu-item" data-s="backup">Сохранить копию прогресса</button>
    <button class="menu-item" data-s="restore">Загрузить копию</button>
    <button class="menu-item" data-s="reset">Начать заново</button>
    <button class="menu-item" data-s="about">О приложении</button>
    <button class="menu-item" data-s="lic">Лицензии</button>`);
}
function askLocked(d) {
  const why = d < W1 ? 'Лучше идти по порядку: каждый день опирается на предыдущий.'
    : `Набор откроется, когда выучишь ${Math.ceil(DAYS[d - 1].items.length * OPEN_AT)} из ${DAYS[d - 1].items.length} знаков предыдущего (сейчас ${learnedIn(d - 1)}).`;
  sheet(`<h2>${dayName(d)} ещё впереди</h2><div class="mut">${why} Открыть всё равно?</div>
    <button class="btn" data-s="close">Вернуться</button><button class="btn ghost" data-s="force" data-v="${d}">Открыть: ${dayName(d)}</button>`);
}
function sheetAct(a, v) {
  switch (a) {
    case 'mysave': { const e = document.getElementById('myt'), t = e ? e.value.trim().slice(0, 160) : ''; S.my = S.my || {}; const first = !S.my[MYCH] && t; if (t) S.my[MYCH] = t; else delete S.my[MYCH]; if (first) addXP(3); save(); closeSheet(); toast(t ? (first ? 'Запоминалка сохранена · +3 очка' : 'Запоминалка сохранена') : 'Запоминалка удалена'); render(); return; }
    case 'mydel': S.my = S.my || {}; delete S.my[MYCH]; save(); closeSheet(); toast('Запоминалка удалена'); render(); return;
    case 'wdone': writeDone(); return;
    case 'wstop': WR = null; closeSheet(); return;
    case 'close': closeSheet(); break;
    case 'dlaudio': { const list = audioList(true); closeSheet(); toast('Скачиваю звуки…'); saveAudio(list, (n, t) => toast(`Звуки: ${n} из ${t}`)).then(n => toast(n >= list.length ? 'Готово: все звуки работают без интернета' : 'Интернет пропал — нажмите ещё раз позже')); break; }
    case 'cleave': { const c = S.cls; post('/class/leave', { code: c.code, did: S.did }).catch(() => { }); S.cls = null; S.evq = []; save(); classDays(); CSEL = null; CB = null; closeSheet(); toast('Вы вышли из класса, данные удалены'); render(); break; }
    case 'rkind': { REP.kind = v; document.querySelectorAll('.rk .rchip').forEach(b => b.classList.toggle('on', b.dataset.v === v)); const b = document.getElementById('rsend'); if (b) b.disabled = false; break; }
    case 'rsend': { if (!REP || !REP.kind) break; const n = (document.getElementById('rnote') || {}).value || ''; queueReport(REP.ch, REP.kind, n.trim()); closeSheet();
      toast(navigator.onLine === false ? 'Сохранено — отправится, когда появится интернет' : 'Спасибо! Мы проверим и исправим'); break; }
    case 'force': closeSheet(); startLesson(+v); break;
    case 'goal': S.opts.goal = +v; save(); openSettings(); break;
    case 'cap': S.opts.cap = +v; save(); openSettings(); render(); break;
    case 'pause': if (S.pause) { pauseOff(); toast('С возвращением! Расписание продолжено'); } else { pauseOn(); toast('Пауза: повторения не копятся, серия не сгорит'); } closeSheet(); render(); break;
    case 'settings': openSettings(); break;
    case 'list': go('list'); break;
    case 'words': go('words'); break;
    case 'path': go('path'); break;
    case 'class': CB = null; CBerr = ''; go('class'); break;
    case 'stories': go('stories'); break;
    case 'seals': CH = null; CHnew = false; go('chest'); break;
    case 'py': S.opts.py = S.opts.py === false; save(); render(); openSettings(); break;
    case 'backup': closeSheet(); backup(); break;
    case 'restore': closeSheet(); restore(); break;
    case 'reset': sheet(`<h2>Начать заново?</h2><div class="mut">Весь прогресс сотрётся. Сначала можно сохранить копию.</div>
      <button class="btn" data-s="close">Отмена</button><button class="btn ghost" data-s="resetYes">Стереть прогресс</button>`); break;
    case 'resetYes': S = blank(); save(); go('home'); toast('Прогресс сброшен'); break;
    case 'about': closeSheet(); if (window.Engine) Engine.about(); break;
    case 'sound': soundSheet(); break;
    case 'lang': S.opts.lang = LANG === 'en' ? 'ru' : 'en'; save(); location.reload(); break;
    case 'tg': if (v === 'snd') S.opts.snd = S.opts.snd === false; else { S.opts.sfx = S.opts.sfx || {}; S.opts.sfx[v] = S.opts.sfx[v] === false; if (S.opts.sfx[v] !== false) sfx(v); } save(); soundSheet(); break;
    case 'testVoice': closeSheet(); speak('你好'); break;
    case 'vox': S.opts.vox = v; save(); soundSheet(); if (v !== 'tts') speak('好'); break;
    case 'installVoice': closeSheet(); if (HAS && Android.installVoice) Android.installVoice(); break;
    case 'lic': sheet(`<div class="row"><h2 class="grow">Лицензии</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
      <div class="small">Картинки-эмодзи: Noto Emoji 3D, © Google LLC, лицензия Apache 2.0 — https://github.com/googlefonts/noto-emoji</div>
      <div class="small">Рисунки и тексты — собственные. Порядок черт: данные Make Me a Hanzi (Shaunak Kishore) и hanzi-writer-data (David Chanin), получены из шрифтов Arphic Technology и распространяются по лицензии ARPHIC PUBLIC LICENSE:</div>
      <pre style="white-space:pre-wrap;font-size:11px;max-height:45vh;overflow:auto;background:#fff;border-radius:12px;padding:10px;margin:0">${ARPHIC_LICENSE.replace(/</g, '&lt;')}</pre>
      <div class="small">Записи голосов: Catherine Ryu, Mandarin Tone Perception &amp; Production Team, and Michigan State University Libraries. Tone Perfect: Multimodal Database for Mandarin Chinese. https://tone.lib.msu.edu/ — Tone Perfect MP3 Dataset. Michigan State University Libraries. East Lansing, MI. https://listings.lib.msu.edu/toneperfect/ (accessed December 15, 2026).</div>
      <div class="small">Записи распространяются по лицензии Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (CC BY-NC-SA 4.0): https://creativecommons.org/licenses/by-nc-sa/4.0/ — используются с разрешения авторов в бесплатном некоммерческом приложении. Для приложения записи переведены в моно MP3 48 кбит/с, голоса FV1, FV2, MV1, MV2.</div>
      <div class="small">Записи слов, фраз и историй: Audio-CMN (CCBYSA-4.0, 2015), Yue Tan, Nicolas Vion, Hugo Pierre Lopez — https://github.com/hugolpz/audio-cmn. Лицензия Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/ — переведены в моно MP3 48 кбит/с; фразы и истории, которых нет целиком, составлены из записей отдельных слов подряд (без обработки); 父 石 明 林 — запись знака с тем же звуком (富 十 名 临).</div>`); break;
  }
}

function gamesView() {
  const n = learnedCount();
  const can = n >= 5;
  const tiles = `<div class="grid2">
    <button class="tile" data-a="pairs" ${can ? '' : 'disabled'}><b>Пары</b><span>${can ? 'найди знак и смысл · 1 мин' : 'откроется после 5 знаков'}</span></button>
    <button class="tile" data-a="blitz" ${can ? '' : 'disabled'}><b>Блиц 60 с</b><span>${can ? (S.best && S.best.blitz ? 'рекорд: ' + S.best.blitz : 'сколько успеешь?') : 'откроется после 5 знаков'}</span></button>
    <button class="tile" data-a="guess" ${can ? '' : 'disabled'}><b>Угадай по детали</b><span>${can ? 'незнакомый знак — угадай по ключу · 1 мин' : 'откроется после 5 знаков'}</span></button>
    <button class="tile" data-a="look" ${lkGroups().length >= 2 ? '' : 'disabled'}><b>Найди отличие</b><span>${lkGroups().length >= 2 ? 'похожие знаки · 1 мин' : 'откроется после 2 пар похожих выученных знаков'}</span></button>
    <button class="tile" data-a="ladder" ${can ? '' : 'disabled'}><b>Лестница</b><span>${can ? (S.best && S.best.ladder ? 'рекорд: ' + S.best.ladder : 'всё сложнее · 3 жизни') : 'откроется после 5 знаков'}</span></button>
    <button class="tile" data-a="tone" ${can ? '' : 'disabled'}><b>Тоны</b><span>${can ? 'проведи линию тона пальцем' : 'откроется после 5 знаков'}</span></button>
    <button class="tile" data-a="cloze" ${clozeWords().length >= 3 ? '' : 'disabled'}><b>Вставь знак</b><span>${clozeWords().length >= 3 ? 'пропуск в слове · 1 мин' : 'откроется после 3 слов'}</span></button></div>`;
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Игры</h2></div>
    <div class="soft small">Короткие игры на знаки, которые ты уже выучил. Ошибки попадут в «Исправь ошибки».</div>${tiles}</div>`;
}
/* ---------- Прописи: a ladder per character — trace → finish the strokes → start dots → from memory (build-34) ---------- */
const WSTEP = ['Обведи', 'Допиши черту', 'По точкам', 'По памяти'], WMODE = ['trace', 'miss', 'dots', 'mem'];
let WR = null;   // { list: [ch], i }
function wLevel(ch) { return (S.wr && S.wr[ch]) || 0; }
function wPool() { return ALL.filter(x => isLearned(x.ch) && STROKES[x.ch]).sort((a, b) => STROKES[a.ch][1].length - STROKES[b.ch][1].length); }
function writeView() {
  const pool = wPool(), seals = pool.filter(x => wLevel(x.ch) >= 4).length;
  const tile = x => { const l = wLevel(x.ch);
    return `<button class="opt hzopt" style="min-height:72px;font-size:34px;position:relative;flex-direction:column;gap:2px" data-a="wone" data-v="${x.ch}" aria-label="${x.ru}: ${l >= 4 ? 'печать' : 'ступень ' + (l + 1)}" lang="zh-Hans">
      <span style="opacity:${[0.28, 0.5, 0.7, 0.88, 1][l]}">${hz(x.ch)}</span>
      ${l >= 4 ? '<span style="position:absolute;right:4px;top:4px;width:14px;height:14px;border-radius:3px;background:#B3261E"></span>' : `<span style="display:flex;gap:3px">${[0, 1, 2, 3].map(k => `<i style="width:6px;height:6px;border-radius:3px;background:${k < l ? '#B3261E' : '#E3D6C4'}"></i>`).join('')}</span>`}</button>`; };
  const todo = pool.filter(x => wLevel(x.ch) < 4);
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Прописи</h2></div>
    <div class="soft small">Знак открывается постепенно: <b>обведи → допиши черту → по точкам → по памяти</b>. Пройди 4 ступени — и на знаке появится печать «Пишу сам».</div>
    ${pool.length ? `${todo.length ? `<button class="btn" data-a="wfive">Пропиши ${Math.min(3, todo.length)} ${plural(Math.min(3, todo.length), 'знак', 'знака', 'знаков')} · ~2 мин</button>` : '<div class="fb ok" style="padding:12px 14px;border-radius:14px">Все выученные знаки с печатью! Выучи новые в уроках.</div>'}
      <div class="row"><h2 class="grow" style="margin:6px 0 0">Мои прописи</h2><span class="small mut">печатей: ${seals} из ${pool.length}</span></div>
      <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${pool.map(tile).join('')}</div>`
    : '<div class="soft small">Сначала пройди урок — здесь появятся выученные знаки, от самых простых.</div>'}</div>`;
}
function openWrite(ch, step) {
  const x = BY[ch], lv = Math.min(3, wLevel(ch)), again = wLevel(ch) >= 4;
  const s = sheet(`<div class="row"><h2 class="grow">${hz(ch)} <span class="small mut" style="font-weight:400">${x.py} · ${x.ru}</span></h2>${step ? `<span class="small mut">${step}</span>` : ''}<button class="icon" data-s="wstop" aria-label="Закрыть">${ICON.close}</button></div>
    <div class="row" style="gap:6px">${WSTEP.map((t, k) => `<span class="small" style="flex:1;text-align:center;padding:6px 2px;border-radius:10px;${k === lv ? 'background:#B3261E;color:#fff;font-weight:700' : k < lv ? 'background:#F6DDD8;color:#7A1E18' : 'background:#F1E9DC;color:#7A6E62'}">${t}</span>`).join('')}</div>
    <div class="draw" id="draw"></div><div class="padhint" id="sHint"></div>${brushChips()}
    <div class="btns"><button class="btn grey" id="clr">Стереть</button><button class="btn green" id="wdone" data-s="wdone" disabled>${step ? 'Дальше' : 'Готово'}</button></div>`);
  WR = WR || { list: [ch], i: 0, one: true }; WR.cur = ch; WR.lv = lv; WR.ok = false; WR.again = again;
  const p = makePad(s.querySelector('#draw'), ch, (k, n, msg, tm) => {
    const h = s.querySelector('#sHint'); h.textContent = msg; h.classList.toggle('ok', k >= n);
    if (k >= n) { WR.ok = !(lv === 3 && tm > 2); s.querySelector('#wdone').disabled = false; }
  }, WMODE[lv]);
  s.querySelector('#clr').onclick = () => { p.clear(); s.querySelector('#wdone').disabled = true; };
  bindBrush(s, () => p);
}
function writeDone() {
  const ch = WR.cur, lv = WR.lv;
  if (WR.ok && !WR.again) {
    S.wr = S.wr || {}; S.wr[ch] = lv + 1; addXP(lv === 3 ? 5 : 1); save();
    toast(lv === 3 ? `Печать «Пишу сам» на ${ch} · +5 очков` : `${ch}: открыта ступень «${WSTEP[lv + 1]}» · +1`);
  } else if (WR.ok) { addXP(1); toast('Отлично, по памяти! · +1'); }
  WR.i++;
  if (WR.one || WR.i >= WR.list.length) { WR = null; closeSheet(); render(); return; }
  openWrite(WR.list[WR.i], `${WR.i + 1}/${WR.list.length}`);
}
/* ---------- drawing: pen with pressure or finger, one black brush, arrows show stroke order ---------- */
let pad = null;
function drawStepHtml(x) {
  const n = STROKES[x.ch] ? STROKES[x.ch][1].length : 0;
  return `<div class="q">Нарисуй ${hz(x.ch)} <span class="mut" style="font-weight:400">— ${x.ru}</span></div>
    <div class="draw" id="pad"></div>
    <div class="padhint" id="padHint">${n ? `Черта 1 из ${n}: начни у цифры, веди по стрелке` : 'Обведи серый иероглиф'}</div>
    ${brushChips()}
    <div class="bottom"><div class="btns"><button class="btn grey" data-a="clearPad">Стереть</button><button class="btn green" data-a="drawn" id="drawnBtn" disabled>Дальше</button></div></div>`;
}
const BRUSH = { thin: ['Тонкая', 30], mid: ['Средняя', 20], thick: ['Толстая', 11] };
function brushKey() { return BRUSH[S.opts.brush] ? S.opts.brush : 'thick'; }
function brushChips() {
  return `<div class="chips" role="group" aria-label="Толщина кисти">${Object.keys(BRUSH).map(k => `<button class="bchip${k === brushKey() ? ' on' : ''}" data-brush="${k}" aria-pressed="${k === brushKey()}">${BRUSH[k][0]}</button>`).join('')}</div>`;
}
function bindBrush(root, getPad) {
  root.querySelectorAll('[data-brush]').forEach(b => {
    b.onclick = () => {
      S.opts.brush = b.dataset.brush; save();
      root.querySelectorAll('[data-brush]').forEach(x => { const on = x.dataset.brush === S.opts.brush; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const p = getPad(); if (p) p.setBrush();
    };
  });
}
function initLessonPad(ch) {
  const box = document.getElementById('pad'); if (!box) return;
  bindBrush($app, () => pad);
  pad = makePad(box, ch, (k, n, msg) => {
    const h = document.getElementById('padHint'), b = document.getElementById('drawnBtn');
    if (h) { h.textContent = msg; h.classList.toggle('ok', k >= n); }
    if (b) b.disabled = k < n;
  });
}
function openDraw(ch, step) {
  const x = BY[ch];
  const s = sheet(`<div class="row"><h2 class="grow">Нарисуй ${hz(ch)}${x ? ` <span class="small mut" style="font-weight:400">${x.py} · ${x.ru}</span>` : ''}</h2>${step ? `<span class="small mut">${step}</span>` : ''}<button class="icon" data-s="${step ? 'wstop' : 'close'}" aria-label="Закрыть">${ICON.close}</button></div>
    <div class="draw" id="draw"></div><div class="padhint" id="sHint"></div>${brushChips()}
    <div class="btns"><button class="btn grey" id="clr">Стереть</button><button class="btn green" data-s="${step ? 'wnext' : 'close'}">${step ? 'Дальше' : 'Готово'}</button></div>`);
  const p = makePad(s.querySelector('#draw'), ch, (k, n, msg) => { const h = s.querySelector('#sHint'); h.textContent = msg; h.classList.toggle('ok', k >= n); });
  s.querySelector('#clr').onclick = () => p.clear();
  bindBrush(s, () => p);
}
/* box: square .draw element. onStep(k, n, message) after every stroke. */
function makePad(box, ch, onStep, mode) {   // mode: trace (default) | miss (finish the last strokes) | dots (start points only) | mem (from memory)
  const D = STROKES[ch], N = D ? D[1].length : 1;
  const R0 = box.getBoundingClientRect(), W = Math.min(R0.width, R0.height || R0.width) || 300, sc = W / 1024;
  box.style.width = box.style.height = W + 'px'; box.style.margin = '0 auto';
  const grid = 'M0 512H1024M512 0V1024M0 0L1024 1024M1024 0L0 1024';
  box.innerHTML = `<svg class="guide" viewBox="0 0 1024 1024" aria-hidden="true"><path class="grid" d="${grid}"/>` +
    (D ? `<g transform="translate(0,900) scale(1,-1)">${D[0].map((p, i) => `<path class="gs" data-i="${i}" d="${p}"/>`).join('')}</g><g class="arrows"></g>` : '') +
    `</svg>${D ? '' : `<div class="ghost hz" lang="zh-Hans">${ch}</div>`}<canvas aria-label="${LANG === 'en' ? 'Drawing area' : 'Поле для рисования'}"></canvas>`;
  const svg = box.querySelector('svg'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); ctx.scale(dpr, dpr);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* ink with a light grain, like a real brush (Samsung Notes style): mostly black, some lighter specks */
  const gr = document.createElement('canvas'); gr.width = gr.height = 48;
  const gx = gr.getContext('2d'), gi = gx.createImageData(48, 48);
  for (let j = 0; j < gi.data.length; j += 4) { const v = 16 + Math.random() * 14; gi.data[j] = gi.data[j + 1] = gi.data[j + 2] = v; gi.data[j + 3] = Math.random() < .14 ? 150 + Math.random() * 60 : 255; }
  gx.putImageData(gi, 0, 0);
  ctx.strokeStyle = ctx.fillStyle = ctx.createPattern(gr, 'repeat') || '#111';
  let BASE = W / BRUSH[brushKey()][1];
  const K0 = D && mode === 'miss' ? N - (N >= 5 ? 2 : 1) : 0;   // strokes already written for the learner
  let ink = [], cur = null, k = K0, miss = 0, tm = 0, lastPen = -1e9, active = null;
  if (mode && mode !== 'trace') box.classList.add(mode === 'mem' ? 'm-mem' : 'm-dots');
  const med = i => { const m = D[1][i], o = []; for (let j = 0; j < m.length; j += 2) o.push([m[j], 900 - m[j + 1]]); return o; };
  function arrows() {
    if (!D) return;
    svg.querySelectorAll('.gs').forEach(p => { const i = +p.dataset.i; p.setAttribute('class', 'gs' + (i < K0 ? ' pre' : i < k ? ' done' : i === k ? ' cur' : '')); });
    box.classList.toggle('hint', miss > 0);
    const g = svg.querySelector('.arrows');
    if (k >= N) { g.innerHTML = ''; return; }
    const m = med(k), a = m[m.length - 1], b = m[Math.max(0, m.length - 2)];
    const ang = Math.atan2(a[1] - b[1], a[0] - b[0]), L = 70, sp = .5;
    const head = `M${a[0] + Math.cos(ang) * 30} ${a[1] + Math.sin(ang) * 30}L${a[0] - Math.cos(ang - sp) * L} ${a[1] - Math.sin(ang - sp) * L}L${a[0] - Math.cos(ang + sp) * L} ${a[1] - Math.sin(ang + sp) * L}Z`;
    g.innerHTML = `<polyline class="arr" points="${m.map(p => p.join(',')).join(' ')}"/><path class="arrh" d="${head}"/>` +
      `<circle class="num" cx="${m[0][0]}" cy="${m[0][1]}" r="50"/><text class="numt" x="${m[0][0]}" y="${m[0][1] + 20}">${k + 1}</text>`;
  }
  function tell(msg) { onStep && onStep(D ? k : (ink.length ? 1 : 0), N, L10(msg), tm); }
  /* ---- ink: width from pen pressure; for a finger, from speed (slow = wider, like a brush) ---- */
  function seg(a, b, c) { // quadratic from mid(a,b) to mid(b,c) through b
    ctx.lineWidth = Math.max(1, (a.w + b.w + c.w) / 3 * BASE);
    ctx.beginPath(); ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); ctx.stroke();
  }
  function dot(p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(.5, p.w * BASE / 2), 0, 7); ctx.fill(); }
  /* finished stroke: the brush lifts off — the last points get thinner, a sharp tip like a real brush */
  function taper(s) {
    const n = s.length, T = Math.min(8, Math.floor(n / 2));
    return s.map((p, j) => { const e = n - 1 - j; return e < T ? Object.assign({}, p, { w: p.w * (.15 + .85 * e / T) }) : p; });
  }
  function paintStroke(s) { if (!s.length) return; const t = s.length > 3 ? taper(s) : s; dot(t[0]); for (let j = 1; j < t.length; j++) seg(t[Math.max(0, j - 2)], t[j - 1], t[j]); }
  function repaint() { ctx.clearRect(0, 0, W, W); ink.forEach(paintStroke); }
  function point(e) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = e.timeStamp || performance.now();
    let w;
    if (e.pointerType === 'pen') {
      const pr = e.pressure > 0 ? e.pressure : .5;
      cur.pf = cur.pf == null ? pr : cur.pf * .6 + pr * .4;
      w = .18 + 1.25 * cur.pf;
    } else {
      const last = cur.pts[cur.pts.length - 1];
      const v = last ? Math.hypot(x - last.x, y - last.y) / Math.max(1, t - last.t) : 0;
      cur.v = cur.v == null ? v : cur.v * .7 + v * .3;
      w = Math.max(.55, Math.min(1.15, 1.15 - cur.v * .22));
    }
    const n = cur.pts.length; if (n < 4) w *= .55 + n * .15; // soft start
    return { x: x, y: y, w: w, t: t };
  }
  function add(e) {
    const p = point(e), s = cur.pts, last = s[s.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 1.2) return;
    s.push(p);
    if (s.length === 1) dot(p); else seg(s[Math.max(0, s.length - 3)], s[s.length - 2], p);
  }
  cv.onpointerdown = e => {
    if (e.pointerType === 'pen') lastPen = performance.now();
    if (active != null || (e.pointerType === 'touch' && performance.now() - lastPen < 1500)) return; // palm rejection: the pen is near the screen
    if (D && k >= N) return;
    active = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    cur = { pts: [] }; add(e); e.preventDefault();
  };
  cv.onpointermove = e => {
    if (e.pointerType === 'pen') lastPen = performance.now(); // also while the pen hovers
    if (e.pointerId !== active || !cur) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach(add);
  };
  cv.onpointerup = cv.onpointercancel = e => {
    if (e.pointerId !== active) return;
    active = null; const s = cur ? cur.pts : []; cur = null;
    if (!s.length) return;
    ink.push(s); repaint();
    if (!D) { tell('Хорошо! Можно дорисовать или нажать «Дальше»'); return; }
    judge(s);
  };
  /* ---- check the stroke against the expected one: same place, same direction ---- */
  function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function distLine(p, m) { if (m.length === 1) return Math.hypot(p[0] - m[0][0], p[1] - m[0][1]); let d = 1e9; for (let j = 1; j < m.length; j++) d = Math.min(d, distSeg(p, m[j - 1], m[j])); return d; }
  function len(m) { let l = 0; for (let j = 1; j < m.length; j++) l += Math.hypot(m[j][0] - m[j - 1][0], m[j][1] - m[j - 1][1]); return l; }
  function judge(s) {
    const u = s.map(p => [p.x / sc, p.y / sc]), m = med(k), lm = len(m);
    const tol = 150, avg = (A, B) => A.reduce((t, p) => t + distLine(p, B), 0) / A.length;
    const near = avg(u, m) < tol && avg(m, u.length > 1 ? u : [u[0], u[0]]) < tol * 1.3;
    const st = u[0], dirOk = lm < 160 || Math.hypot(st[0] - m[0][0], st[1] - m[0][1]) < Math.hypot(st[0] - m[m.length - 1][0], st[1] - m[m.length - 1][1]);
    if ((near && dirOk) || miss >= 2) {
      k++; miss = 0; arrows();
      if (k >= N) { box.classList.add('win'); tell(mode === 'mem' && tm > 2 ? 'Знак написан, но с подсказками — по памяти ещё раз' : 'Отлично! Иероглиф нарисован ✓'); sfx('ok'); if (soundOn()) speak(ch, true); }
      else { sfx('brush'); tell(mode === 'mem' ? `Черта ${k + 1} из ${N}` : mode === 'dots' || mode === 'miss' ? `Черта ${k + 1} из ${N}: начни у цифры` : `Черта ${k + 1} из ${N}: начни у цифры, веди по стрелке`); }
    } else {
      miss++; tm++; ink.pop(); repaint(); sfx('bad'); arrows();
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      tell(!near ? `Не та черта. Нужна черта ${k + 1}: от цифры по стрелке` : 'Другое направление: начни у цифры');
    }
  }
  function clear() { ink = []; k = K0; miss = 0; tm = 0; box.classList.remove('win'); repaint(); arrows(); tell(D ? `Черта 1 из ${N}: начни у цифры, веди по стрелке` : 'Обведи серый иероглиф'); }
  arrows(); tell(!D ? 'Обведи серый иероглиф' : mode === 'mem' ? `Напиши знак по памяти: ${N} ${LANG === 'en' ? (N === 1 ? 'stroke' : 'strokes') : plural(N, 'черта', 'черты', 'черт')}` : mode === 'miss' ? `Допиши ${N - K0 === 1 ? 'последнюю черту' : 'последние черты'}: начни у цифры` : mode === 'dots' ? `Черта 1 из ${N}: начни у цифры` : `Черта 1 из ${N}: начни у цифры, веди по стрелке`);
  function setBrush() { BASE = W / BRUSH[brushKey()][1]; repaint(); }
  return { clear: clear, setBrush: setBrush };
}

/* ---------- sound: the phone's own Chinese voice (offline) ---------- */
let ttsState = HAS ? 0 : (('speechSynthesis' in window) ? 0 : 3); // 0 unknown, 1 ok, 2 no Chinese voice, 3 no speech at all
let zhVoice = null;
function webVoices() {
  try {
    const v = speechSynthesis.getVoices();
    zhVoice = v.find(x => /^zh[-_](CN|Hans)/i.test(x.lang)) || v.find(x => /^(zh|cmn)/i.test(x.lang) && !/HK|TW|yue/i.test(x.lang)) || null;
    if (v.length) ttsState = zhVoice ? 1 : 2;
  } catch (e) { ttsState = 3; }
}
if (!HAS && ttsState === 0) { webVoices(); try { speechSynthesis.onvoiceschanged = webVoices; } catch (e) { } }
window.onTts = function (st) { ttsState = +st; };
/* Recorded voices: single characters — Tone Perfect (MSU); words, phrases and stories — Audio-CMN (Yue Tan). Played from audio/. Anything else uses the phone's voice. */
const VOX = { f: ['FV1'], m: ['MV1'], mix: ['FV1', 'FV2', 'MV1', 'MV2'] };
function voxMode() { return S.opts.vox || 'f'; }
function hasRec(t) { return voxMode() !== 'tts' && typeof SYL !== 'undefined' && !!SYL[t]; }
let recAudio = null, recLast = '';
function wordFile(t) { return 'w_' + Array.from(t).map(c => c.codePointAt(0).toString(16)).join('-'); }
function hasWordRec(t) { return voxMode() !== 'tts' && typeof WREC !== 'undefined' && WREC.has(t); }
function storyRecFile(t) {
  if (voxMode() === 'tts' || typeof SREC === 'undefined') return null;
  const st = STORIES.find(s => SREC.has(s.id) && s.lines.map(l => l[0].map(x => x[0]).join('')).join('') === t);
  return st ? 's_' + st.id : null;
}
function playRec(t, slow) {
  let name;
  if (storyRecFile(t)) name = storyRecFile(t);
  else if (hasWordRec(t)) name = wordFile(t);
  else {
    const vs = VOX[voxMode()] || VOX.f;
    let v = vs[Math.floor(Math.random() * vs.length)];
    if (vs.length > 1 && v === recLast) v = vs[(vs.indexOf(v) + 1) % vs.length];
    recLast = v;
    name = SYL[t] + '_' + v;
  }
  if (HAS) { try { return !!(Android.playSyl && Android.playSyl(name, !!slow)); } catch (e) { return false; } }
  try {
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { }
    if (recAudio) recAudio.pause();
    recAudio = new Audio('audio/' + name + '.mp3');
    recAudio.preservesPitch = true; recAudio.webkitPreservesPitch = true;
    recAudio.playbackRate = slow ? .6 : 1;
    const p = recAudio.play(); if (p && p.catch) p.catch(() => { });
    return true;
  } catch (e) { return false; }
}
/* Web version: keep sounds for offline. The next lesson's sounds are saved quietly; "Download all sounds" saves everything for the chosen voice. */
function audioList(all) {
  if (voxMode() === 'tts') return [];
  const vs = VOX[voxMode()] || VOX.f, out = [];
  const chars = all ? Object.keys(SYL) : (() => { const d = currentDay(); return d >= 0 ? DAYS[d].items.map(a => a[0]) : []; })();
  chars.forEach(c => { if (SYL[c]) vs.forEach(v => out.push('audio/' + SYL[c] + '_' + v + '.mp3')); });
  if (all) { if (typeof WREC !== 'undefined') WREC.forEach(w => out.push('audio/' + wordFile(w) + '.mp3')); if (typeof SREC !== 'undefined') SREC.forEach(id => out.push('audio/s_' + id + '.mp3')); }
  return out;
}
async function saveAudio(list, progress) {
  if (HAS || !('caches' in window) || navigator.onLine === false) return 0;
  const c = await caches.open('hanzi7-audio'); let n = 0;
  for (const u of list) {
    if (!(await c.match(u))) { try { const r = await fetch(u); if (r.ok) { await c.put(u, r); } } catch (e) { return n; } }
    n++; if (progress && n % 25 === 0) progress(n, list.length);
  }
  return n;
}
let audioPrefetched = false;
function prefetchLesson() { if (!audioPrefetched && !HAS) { audioPrefetched = true; setTimeout(() => saveAudio(audioList(false)), 4000); } }
function speak(t, auto, slow) {
  if ((hasRec(t) || hasWordRec(t) || storyRecFile(t)) && playRec(t, slow)) return;
  if (HAS) {
    if (!Android.speak) { if (!auto) toast('Звук появится после обновления'); return; }
    try { ttsState = +Android.ttsState(); } catch (e) { }
    if (ttsState === 2) { if (!auto) voiceMissing(); return; }
    if (ttsState === 3) { if (!auto) toast('На телефоне нет синтеза речи'); return; }
    if (slow && Android.speakSlow) Android.speakSlow(t); else Android.speak(t); return;
  }
  if (!('speechSynthesis' in window)) { if (!auto) toast('Этот браузер не умеет читать вслух'); return; }
  webVoices();
  if (!zhVoice) { if (!auto) voiceMissing(); return; }
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = zhVoice; u.lang = zhVoice.lang; u.rate = slow ? .45 : .8; speechSynthesis.speak(u); } catch (e) { }
}
function voiceMissing() {
  sheet(`<h2>Нужен китайский голос</h2><div class="mut">${HAS
    ? 'Приложение читает вслух голосом телефона. Китайский голос нужно один раз скачать: Настройки → Синтез речи (Text-to-speech) → Google → Установить голосовые данные → Китайский (Мандарин). Это бесплатно.'
    : 'Китайский голос нужно один раз скачать: на iPhone — Настройки → Универсальный доступ → Устный контент → Голоса → Китайский (Китай материковый). Это бесплатно.'}</div>
    ${HAS ? '<button class="btn" data-s="installVoice">Открыть настройки голоса</button>' : ''}<button class="btn ghost" data-s="close">Понятно</button>`);
}
function spk(t, inline) {
  return `<button class="spk${inline ? ' inl' : ''}" data-a="say" data-v="${t}" aria-label="Послушать">${ICON.sound}</button>`;
}
function autoSay() {
  if (S.opts.snd === false) return;
  if (screen === 'lesson' && L && L.i < L.q.length) {
    const st = L.q[L.i];
    if (st.t === 'card' || (st.t === 'q' && L.ans)) speak(st.ch, true);
  }
}

/* ---------- answer sounds: synthesized on the phone (no files), Chinese pentatonic scale ---------- */
let AC = null;
function actx() {
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
  return AC;
}
function pluck(c, f, t0, dur, vol) { // guzheng-like pluck: bright attack, soft decay
  const t = c.currentTime + t0, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
  o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = .35;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(c.destination);
  o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
}
function swish(c, vol) { // soft brush sound: filtered noise
  const n = c.sampleRate * .16, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .8; g.gain.value = vol;
  s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
}
function sfx(kind) {
  const o = S.opts.sfx || {}; if (o[kind] === false) return;
  const c = actx(); if (!c) return;
  const D5 = 587.3, E5 = 659.3, F5 = 740, A5 = 880, B5 = 987.8, D6 = 1174.7;
  if (kind === 'ok') { pluck(c, D5, 0, .5, .16); pluck(c, F5, .07, .5, .15); pluck(c, A5, .14, .7, .15); }
  else if (kind === 'bad') { pluck(c, 233, 0, .35, .1); pluck(c, 196, .12, .5, .09); }
  else if (kind === 'brush') swish(c, .05);
  else if (kind === 'combo') { if (o.ok === false) return; [A5, B5, D6, D6 * 1.125].forEach((f, i) => pluck(c, f, i * .06, .6, .13)); }
  else if (kind === 'done') [D5, E5, F5, A5, B5, D6].forEach((f, i) => pluck(c, f, i * .11, i === 5 ? 1.2 : .5, .14));
}
function soundSheet() {
  const o = S.opts.sfx || {};
  const row = (k, t, d, on) => `<button class="menu-item toggle" data-s="tg" data-v="${k}" role="switch" aria-checked="${on}"><span class="grow"><b>${t}</b><br><span class="small mut">${d}</span></span><span class="sw${on ? ' on' : ''}"><i></i></span></button>`;
  sheet(`<div class="row"><h2 class="grow">Звук и голос</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
    <div class="small mut" style="margin:4px 2px">Голос для иероглифов</div>
    <div class="row" style="flex-wrap:wrap;gap:6px">${[['f', 'Женский'], ['m', 'Мужской'], ['mix', 'Разные'], ['tts', 'Голос телефона']].map(([k, t]) => `<button class="btn${voxMode() === k ? '' : ' ghost'}" style="flex:1 1 40%;margin:0" data-s="vox" data-v="${k}">${t}</button>`).join('')}</div>
    <div class="small mut" style="margin:2px 2px 8px">Живые записи носителей: иероглифы — Tone Perfect (Университет штата Мичиган), слова, фразы и истории — Audio-CMN (Yue Tan).</div>
    ${row('snd', 'Произношение сразу', 'иероглиф звучит при показе карточки', S.opts.snd !== false)}
    ${row('ok', 'Верный ответ', 'перебор гучжэна вверх', o.ok !== false)}
    ${row('bad', 'Ошибка', 'мягкий низкий тон', o.bad !== false)}
    ${row('brush', 'Кисть', 'тихий шорох, когда черта засчитана', o.brush !== false)}
    ${row('done', 'Конец урока', 'мелодия из пяти нот', o.done !== false)}
    <button class="menu-item" data-s="testVoice">Проверить голос: 你好</button>
    ${HAS ? '' : `<button class="menu-item" data-s="dlaudio"><b>Скачать все звуки для офлайна</b><br><span class="small mut">≈${Math.max(1, Math.round(audioList(true).length * 9 / 1024))} МБ · один раз, для выбранного голоса</span></button>`}`);
}

/* ---------- backup ---------- */
function b64utf8(s) { return btoa(unescape(encodeURIComponent(s))); }
function stamp() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function backup() {
  const b64 = b64utf8(JSON.stringify(S)), name = 'Hanzi7-backup-' + stamp() + '.json';
  if (HAS && Android.saveFile) Android.saveFile(b64, name);
  else { const a = document.createElement('a'); a.href = 'data:application/json;base64,' + b64; a.download = name; a.click(); window.onSaved(true, name); }
}
window.onSaved = function (ok, msg) { toast(ok ? 'Копия сохранена: ' + (HAS ? 'Download/Hanzi7/' : '') + msg : 'Не удалось сохранить: ' + msg); };
function restore() {
  if (HAS && Android.pickFile) { Android.pickFile(); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => { const f = inp.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => window.onPicked(f.name, String(rd.result).split(',')[1] || ''); rd.readAsDataURL(f); };
  inp.click();
}
window.onPicked = function (name, b64) {
  if (!b64) { toast(name || 'Файл не прочитан'); return; }
  try {
    const s = JSON.parse(decodeURIComponent(escape(atob(b64))));
    if (!valid(s)) throw new Error('bad');
    S = Object.assign(blank(), s); save(); go('home'); toast('Прогресс загружен');
  } catch (e) { toast('Это не копия прогресса этого приложения'); }
};

/* ---------- back key & start ---------- */
window.handleBack = function () {
  if (sheetOpen) { closeSheet(); return true; }
  if (screen === 'story') { go('stories'); return true; }
  if (screen === 'view') { go('list'); return true; }
  if (screen !== 'home') { go('home'); return true; }
  return false;
};
window.onResumeApp = function () { if (screen === 'home') render(); };
document.documentElement.lang = LANG;
render();
setTimeout(() => { flushReports(); checkFixed(); syncClass(); prefetchLesson(); }, 1500);
window.addEventListener('online', syncClass);
