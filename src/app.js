'use strict';
/* Иероглифы за неделю: lessons (card → mini quiz), constructor questions, spaced repetition (Leitner), words. */
const HAS = typeof window.Android !== 'undefined';
const ALL = [];
DAYS.forEach((d, di) => d.items.forEach(a => ALL.push({ ch: a[0], py: a[1], ru: a[2], story: a[3], pic: a[4] || null, parts: a[5] || null, day: di })));
const BY = {}; ALL.forEach(x => { BY[x.ch] = x; });
const KEY = 'hanzi7.v1';
const INTERVAL = [0, 1, 2, 4, 7, 15, 30];
const $app = document.getElementById('app');

/* ---------- state ---------- */
function blank() { return { v: 1, items: {}, days: {}, streak: { last: 0, n: 0 }, opts: { py: true } }; }
function valid(s) { return s && s.v === 1 && typeof s.items === 'object' && typeof s.days === 'object'; }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return Object.assign(blank(), s); } catch (e) { } return blank(); }
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function today() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
function rec(ch) { return S.items[ch] || (S.items[ch] = { box: 0, due: 0, r: 0, w: 0 }); }
function isLearned(ch) { const r = S.items[ch]; return !!(r && r.box > 0); }
function learnedCount() { return ALL.filter(x => isLearned(x.ch)).length; }
function dueList() { const t = today(); return ALL.filter(x => { const r = S.items[x.ch]; return r && r.box > 0 && r.due <= t; }); }
function markActive() {
  const t = today();
  if (S.streak.last === t) return;
  S.streak.n = S.streak.last === t - 1 ? S.streak.n + 1 : 1;
  S.streak.last = t;
}
function streakNow() { const t = today(); return (S.streak.last === t || S.streak.last === t - 1) ? S.streak.n : 0; }
function learn(ch) { const r = rec(ch); if (r.box === 0) { r.box = 1; r.due = today() + 1; } markActive(); save(); }
function grade(ch, ok) {
  const r = rec(ch);
  if (ok) { r.box = Math.min(r.box + 1, 6); r.r++; } else { r.box = 1; r.w++; }
  r.due = today() + INTERVAL[r.box];
  markActive(); save();
}
function dayDone(i) { return !!S.days[i]; }
function currentDay() { for (let i = 0; i < DAYS.length; i++) if (!dayDone(i)) return i; return -1; }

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
  const p = x.parts.map(c => `<div class="part">${hz(c)}</div>`).join('<div class="op">+</div>');
  return `<div class="parts">${p}${withResult ? `<div class="op">=</div><div class="part res">${withResult === true ? hz(x.ch) : withResult}</div>` : ''}</div>`;
}
function partsNames(x) {
  return x.parts.map(c => BY[c] ? `${c} ${BY[c].ru.split(',')[0]}` : c).join(' + ');
}
function seenIn(ch) { return ALL.filter(y => y.parts && y.parts.indexOf(ch) >= 0).slice(0, 4); }
function wordsWith(ch) { return WORDS.filter(w => w[0].indexOf(ch) >= 0); }
function wordOpen(w) { return Array.from(w[0]).every(c => isLearned(c)); }
function toast(t) { if (window.Engine) Engine.toast(t); }

/* ---------- screens ---------- */
let screen = 'home', L = null, sheetOpen = false;
function go(s) { screen = s; closeSheet(); render(); window.scrollTo(0, 0); }
function render() {
  const f = { home: home, lesson: lessonView, words: wordsView, list: listView, view: viewCard }[screen] || home;
  $app.innerHTML = f();
  $app.firstElementChild && $app.firstElementChild.classList.add('fade');
  bind();
  if (screen === 'lesson' && L && L.q[L.i] && L.q[L.i].t === 'draw') initLessonPad(L.q[L.i].ch); else pad = null;
  autoSay();
}
function bind() {
  $app.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a, b.dataset.v, b); });
}

function home() {
  const cur = currentDay(), n = learnedCount(), due = dueList(), st = streakNow();
  const days = DAYS.map((d, i) => {
    const state = dayDone(i) ? 'done' : (i === cur ? 'now' : 'lock');
    const label = state === 'done' ? 'Готово' : (state === 'now' ? 'Сегодня' : 'Скоро');
    return `<button class="day ${state}" data-a="day" data-v="${i}"><div class="chip">${i + 1}</div><div class="grow"><div class="t">${d.title}</div><div class="c">${hz(d.items.map(a => a[0]).join(' '))}</div></div><div class="s">${label}</div></button>`;
  }).join('');
  const rev = due.length
    ? `<button class="review" data-a="review"><div class="grow"><b>Повторить сейчас: ${due.length}</b><br><span>Иероглифы, которые пора освежить</span></div><span style="font-size:22px;opacity:1">›</span></button>`
    : (n ? `<div class="soft small mut">Повторение на сегодня сделано ✓</div>` : '');
  const nextLabel = cur < 0 ? 'Повторить всё' : (cur === 0 && n === 0 ? 'Начать день 1' : `Продолжить день ${cur + 1}`);
  return `<div style="display:contents">
  <div class="row"><div class="grow"><div class="small mut">${cur < 0 ? 'Неделя пройдена!' : `День ${cur + 1} из 7`}</div><h1>Иероглифы за неделю</h1></div>
  <div class="pill" aria-label="Дней подряд: ${st}">${ICON.flame}${st}</div>
  <button class="icon" data-a="menu" aria-label="Меню">${ICON.menu}</button></div>
  <div class="card"><div class="row small" style="justify-content:space-between;margin-bottom:8px"><span>Выучено</span><span>${n} из ${ALL.length}</span></div><div class="bar"><i style="width:${Math.round(n / ALL.length * 100)}%"></i></div></div>
  ${rev}
  <div style="display:flex;flex-direction:column;gap:8px">${days}</div>
  <div class="bottom"><button class="btn" data-a="${cur < 0 ? 'reviewAll' : 'day'}" data-v="${cur}">${nextLabel}</button></div>
  </div>`;
}

/* ---------- lesson & review sessions ---------- */
function soundOn() { return S.opts.snd !== false && ttsState !== 3 && ttsState !== 2; }
function pickKind(x) {
  if (soundOn() && Math.random() < .25) return 'listen';
  return x.parts ? (Math.random() < .6 ? 'build' : 'char') : (Math.random() < .5 ? 'meaning' : 'char');
}
function startLesson(d) {
  const items = DAYS[d].items.map(a => BY[a[0]]);
  const q = [];
  for (let i = 0; i < items.length; i += 4) {
    const chunk = items.slice(i, i + 4);
    chunk.forEach(x => { q.push({ t: 'card', ch: x.ch }); q.push({ t: 'draw', ch: x.ch }); });
    shuffle(chunk).forEach(x => q.push({ t: 'q', ch: x.ch, kind: x.parts ? 'build' : 'meaning' }));
  }
  shuffle(items).forEach(x => q.push({ t: 'q', ch: x.ch, kind: soundOn() && Math.random() < .3 ? 'listen' : (x.parts ? (Math.random() < .5 ? 'build' : 'char') : 'char') }));
  L = { mode: 'lesson', day: d, q: q, i: 0, total: q.length, wrong: 0, ans: null, before: learnedCount() };
  go('lesson');
}
function startReview(list, practiceDay) {
  const items = shuffle(list).slice(0, 20);
  if (!items.length) { toast('Пока нечего повторять'); return; }
  L = { mode: practiceDay === undefined ? 'review' : 'practice', day: practiceDay, q: items.map(x => ({ t: 'q', ch: x.ch, kind: pickKind(x) })), i: 0, wrong: 0, ans: null, graded: {} };
  L.total = L.q.length;
  go('lesson');
}
function lessonView() {
  if (L.i >= L.q.length) return finishView();
  const step = L.q[L.i], x = BY[step.ch];
  const head = `<div class="row"><button class="icon" data-a="home" aria-label="Закрыть">${ICON.close}</button>
    <div class="grow"><div class="small mut">${L.mode === 'lesson' ? `День ${L.day + 1} · ${DAYS[L.day].title}` : (L.mode === 'practice' ? `Тренировка · ${DAYS[L.day].title}` : 'Повторение')}</div>
    <div class="bar" style="margin-top:6px;height:8px"><i style="width:${Math.round(L.i / L.q.length * 100)}%"></i></div></div>
    <div class="small mut">${Math.min(L.i + 1, L.q.length)}/${L.q.length}</div></div>`;
  return `<div style="display:contents">${head}${step.t === 'card' ? cardHtml(x, true) : step.t === 'draw' ? drawStepHtml(x) : quizHtml(step, x)}</div>`;
}
function cardHtml(x, inLesson) {
  const first = inLesson && L.i === 0 && L.mode === 'lesson' ? `<div class="soft small">${DAYS[L.day].intro}</div>` : '';
  const stage = x.pic
    ? `<div class="stage" id="stage"><svg class="pic" viewBox="0 0 100 100" role="img" aria-label="Рисунок: ${x.ru}">${PICS[x.pic]}</svg><div class="over hz" lang="zh-Hans" aria-hidden="true">${x.ch}</div></div>`
    : `<div class="center" style="min-height:170px;justify-content:center">${partsHtml(x, true)}<div class="small mut">${partsNames(x)}</div></div>`;
  const tags = seenIn(x.ch).map(y => `<span class="tag">${hz(y.ch)} ${y.ru.split(',')[0]}</span>`)
    .concat(wordsWith(x.ch).slice(0, 2).map(w => `<span class="tag">${hz(w[0])} ${w[2]}</span>`));
  const pyLine = S.opts.py !== false ? `<div class="row" style="justify-content:center;gap:10px"><span class="py">${x.py}</span><span class="tone">${tone(x.py)}</span>${spk(x.ch)}<button class="spk" data-a="slow" data-v="${x.ch}" aria-label="Медленно">${ICON.slow}</button></div>${toneSvg(x.py)}` : `<div class="row" style="justify-content:center">${spk(x.ch)}</div>`;
  const snd = SOUND[x.ch], real = snd ? null : REAL[x.ch];
  const notes = (snd ? `<div class="soft small"><b>Подсказка звука:</b> ${hz(snd[0])} ${snd[1]} → ${hz(x.ch)} ${x.py}. Часть иероглифа подсказывает чтение — так устроено большинство иероглифов.</div>` : '')
    + (real ? `<div class="small mut"><b>На самом деле:</b> ${real}</div>` : (x.pic ? '<div class="small mut"><b>На самом деле:</b> это настоящий древний рисунок.</div>' : ''));
  const actions = inLesson
    ? `<div class="btns"><button class="btn grey" data-a="again">Ещё раз</button><button class="btn green" data-a="got" ${x.pic ? 'id="gotBtn"' : ''}>Запомнил</button></div>`
    : `<button class="btn" data-a="list">К списку</button>`;
  return `${first}<div class="card center">${stage}${x.pic ? `<button class="btn ghost" id="morph" data-a="morph" style="min-height:44px;width:auto;padding:0 18px">Превратить в иероглиф</button>` : ''}
    ${pyLine}<div class="mean">${x.ru}</div></div>
    <div class="soft" style="font-size:15px;line-height:1.45"><b>${REAL[x.ch] ? 'Запоминалка' : 'Подсказка'}:</b> ${x.story}</div>${notes}
    ${tags.length ? `<div class="tags"><span class="small mut">Встретишь в:</span>${tags.join('')}</div>` : ''}
    <div class="bottom">${inLesson ? '' : `<button class="btn ghost" data-a="draw" data-v="${x.ch}">Нарисовать</button>`}${actions}</div>`;
}
function optionsFor(x, n, bySound) {
  const sameDay = shuffle(ALL.filter(y => y.ch !== x.ch && y.day === x.day && y.ru !== x.ru));
  const known = shuffle(ALL.filter(y => y.ch !== x.ch && y.day !== x.day && isLearned(y.ch)));
  const pool = sameDay.concat(known, shuffle(ALL.filter(y => y.ch !== x.ch)));
  const out = [], used = { [x.ru]: 1 }, usedPy = { [x.py.toLowerCase()]: 1 };
  for (const y of pool) {
    if (out.length >= n - 1) break;
    if (used[y.ru] || out.indexOf(y) >= 0 || (bySound && usedPy[y.py.toLowerCase()])) continue;
    used[y.ru] = 1; usedPy[y.py.toLowerCase()] = 1; out.push(y);
  }
  return shuffle(out.concat([x]));
}
function quizHtml(step, x) {
  if (!step.opts) step.opts = optionsFor(x, 4, step.kind === 'listen').map(y => y.ch);
  const a = L.ans, done = !!a;
  const cls = c => !done ? '' : (c === x.ch ? 'ok' : (c === a.pick ? 'bad' : ''));
  let prompt, opts;
  if (step.kind === 'char') {
    prompt = `<div class="q">Какой иероглиф значит «${x.ru}»?</div><div class="card center">${x.pic ? pic(x.pic) : partsHtml(x, '?')}</div>`;
    opts = step.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  } else if (step.kind === 'build') {
    prompt = `<div class="q">Собери смысл</div><div class="card center">${partsHtml(x, done ? true : '?')}<div class="small mut">${partsNames(x)}</div></div>`;
    opts = step.opts.map(c => `<button class="opt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''}>${BY[c].ru}</button>`).join('');
  } else if (step.kind === 'listen') {
    prompt = `<div class="q">Послушай и выбери иероглиф</div><div class="card center"><button class="spk big-spk" data-a="say" data-v="${x.ch}" aria-label="Послушать ещё раз">${ICON.sound}</button>${done ? `<div class="mut small">${x.py} — ${x.ru}</div>` : ''}</div>`;
    opts = step.opts.map(c => `<button class="opt hzopt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''} lang="zh-Hans">${hz(c)}</button>`).join('');
  } else {
    prompt = `<div class="q">Что значит этот иероглиф?</div><div class="card center">${hz(x.ch, 'big')}${S.opts.py !== false ? `<div class="mut small">${x.py}</div>` : ''}</div>`;
    opts = step.opts.map(c => { const y = BY[c]; return `<button class="opt ${cls(c)}" data-a="pick" data-v="${c}" ${done ? 'disabled' : ''}>${y.pic ? pic(y.pic) : ''}<span>${y.ru}</span></button>`; }).join('');
  }
  const fb = !done ? '' : (a.ok
    ? `<div class="fb ok"><b>Верно!</b> ${hz(x.ch)} ${x.py} — ${x.ru} ${spk(x.ch, 'inline')}</div>`
    : `<div class="fb bad"><b>Почти.</b> ${hz(x.ch)} ${x.py} — ${x.ru}. ${x.story} ${spk(x.ch, 'inline')}</div>`);
  return `${prompt}<div class="grid2">${opts}</div>${fb}<div class="bottom">${done ? '<button class="btn" data-a="next">Дальше</button>' : ''}</div>`;
}
function finishView() {
  if (L.mode === 'lesson') {
    const d = L.day, gained = learnedCount() - L.before;
    const words = WORDS.filter(w => wordOpen(w) && Array.from(w[0]).some(c => BY[c] && BY[c].day === d));
    return `<div class="card center" style="margin-top:24px"><div class="done-big hz" lang="zh-Hans">好</div><h2>День ${d + 1} пройден!</h2>
      <div class="mut">Новых иероглифов: ${Math.max(gained, 0)}. Ошибок: ${L.wrong}.<br>Завтра приложение напомнит повторить их.</div></div>
      ${words.length ? `<div class="small mut">Ты уже можешь прочитать:</div><div style="display:flex;flex-direction:column;gap:8px">${words.slice(0, 6).map(wordRow).join('')}</div>` : ''}
      <div class="bottom">${d < DAYS.length - 1 ? `<button class="btn" data-a="day" data-v="${d + 1}">Следующий день</button>` : ''}<button class="btn ghost" data-a="home">На главную</button></div>`;
  }
  return `<div class="card center" style="margin-top:24px"><div class="done-big hz" lang="zh-Hans">明</div><h2>${L.mode === 'practice' ? 'Тренировка готова' : 'Повторение готово'}</h2>
    <div class="mut">Вопросов: ${L.total}. Ошибок: ${L.wrong}.${L.mode === 'practice' ? '' : ' Иероглифы с ошибками вернутся завтра.'}</div></div>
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
function listView() {
  const cells = DAYS.map((d, i) => { const n = d.items.filter(a => isLearned(a[0])).length; return `<div class="row" style="margin-top:6px"><div class="small mut grow">День ${i + 1} · ${d.title} · выучено ${n} из ${d.items.length}</div>${n >= 2 ? `<button class="btn ghost" style="width:auto;min-height:44px;padding:0 14px;font-size:14px" data-a="practice" data-v="${i}">Повторить тему</button>` : ''}</div><div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${d.items.map(a =>
    `<button class="opt hzopt" style="min-height:64px;font-size:34px;${isLearned(a[0]) ? 'border-color:#2E6B4F' : 'opacity:.75'}" data-a="view" data-v="${a[0]}" aria-label="${a[2]}" lang="zh-Hans">${hz(a[0])}</button>`).join('')}</div>`; }).join('');
  return `<div style="display:contents"><div class="row"><button class="icon" data-a="home" aria-label="Назад">${ICON.back}</button><h2>Все иероглифы</h2></div>
    <div class="soft small">Зелёная рамка — выучено. Нажми на иероглиф, чтобы открыть карточку, или «Повторить тему» — тренировка без влияния на расписание.</div>${cells}</div>`;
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
      if (!dayDone(d) && d !== cur && cur >= 0 && d > cur) { askLocked(d); return; }
      startLesson(d); break;
    }
    case 'review': startReview(dueList()); break;
    case 'reviewAll': startReview(dueList().length ? dueList() : ALL.filter(x => isLearned(x.ch))); break;
    case 'morph': { const s = document.getElementById('stage'); if (s) { s.classList.add('shown'); el.remove(); } break; }
    case 'got': learn(L.q[L.i].ch); L.i++; L.ans = null; render(); break;
    case 'again': L.q.push({ t: 'card', ch: L.q[L.i].ch }, { t: 'draw', ch: L.q[L.i].ch }); L.i++; L.ans = null; render(); break;
    case 'pick': {
      if (L.ans) return;
      const step = L.q[L.i], ok = v === step.ch;
      L.ans = { pick: v, ok: ok };
      sfx(ok ? 'ok' : 'bad');
      if (!ok) { L.wrong++; L.q.push({ t: 'q', ch: step.ch, kind: step.kind }); }
      if (L.mode === 'review' && !L.graded[step.ch]) { L.graded[step.ch] = 1; grade(step.ch, ok); }
      if (L.mode === 'lesson' && L.i === L.q.length - 1 && ok) finishLesson();
      render(); break;
    }
    case 'next': L.i++; L.ans = null; if (L.mode === 'lesson' && L.i >= L.q.length) finishLesson(); render(); break;
    case 'draw': openDraw(v); break;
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
  if (!L.finished) { L.finished = true; sfx('done'); }
  DAYS[L.day].items.forEach(a => learn(a[0]));
  S.days[L.day] = true; markActive(); save();
}

/* ---------- sheets ---------- */
function sheet(html) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet';
  s.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`;
  s.onclick = e => { if (e.target === s) closeSheet(); };
  document.body.appendChild(s); sheetOpen = true;
  s.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => sheetAct(b.dataset.s, b.dataset.v); });
  const f = s.querySelector('button'); if (f) f.focus();
  return s;
}
function closeSheet() { const s = document.getElementById('sheet'); if (s) s.remove(); sheetOpen = false; }
function openMenu() {
  sheet(`<h2>Меню</h2>
    <button class="menu-item" data-s="list">Все иероглифы и темы</button>
    <button class="menu-item" data-s="words">Слова и фразы</button>
    <button class="menu-item" data-s="py">Пиньинь (чтение латиницей): ${S.opts.py !== false ? 'показывать' : 'скрыт'}</button>
    <button class="menu-item" data-s="sound">Звук и голос</button>
    <button class="menu-item" data-s="backup">Сохранить копию прогресса</button>
    <button class="menu-item" data-s="restore">Загрузить копию</button>
    <button class="menu-item" data-s="reset">Начать заново</button>
    <button class="menu-item" data-s="about">О приложении</button>
    <button class="menu-item" data-s="lic">Лицензии</button>`);
}
function askLocked(d) {
  sheet(`<h2>День ${d + 1} ещё впереди</h2><div class="mut">Лучше идти по порядку: каждый день опирается на предыдущий. Открыть всё равно?</div>
    <button class="btn" data-s="close">Вернуться</button><button class="btn ghost" data-s="force" data-v="${d}">Открыть день ${d + 1}</button>`);
}
function sheetAct(a, v) {
  switch (a) {
    case 'close': closeSheet(); break;
    case 'force': closeSheet(); startLesson(+v); break;
    case 'list': go('list'); break;
    case 'words': go('words'); break;
    case 'py': S.opts.py = S.opts.py === false; save(); closeSheet(); render(); break;
    case 'backup': closeSheet(); backup(); break;
    case 'restore': closeSheet(); restore(); break;
    case 'reset': sheet(`<h2>Начать заново?</h2><div class="mut">Весь прогресс сотрётся. Сначала можно сохранить копию.</div>
      <button class="btn" data-s="close">Отмена</button><button class="btn ghost" data-s="resetYes">Стереть прогресс</button>`); break;
    case 'resetYes': S = blank(); save(); go('home'); toast('Прогресс сброшен'); break;
    case 'about': closeSheet(); if (window.Engine) Engine.about(); break;
    case 'sound': soundSheet(); break;
    case 'tg': if (v === 'snd') S.opts.snd = S.opts.snd === false; else { S.opts.sfx = S.opts.sfx || {}; S.opts.sfx[v] = S.opts.sfx[v] === false; if (S.opts.sfx[v] !== false) sfx(v); } save(); soundSheet(); break;
    case 'testVoice': closeSheet(); speak('你好'); break;
    case 'installVoice': closeSheet(); if (HAS && Android.installVoice) Android.installVoice(); break;
    case 'lic': sheet(`<div class="row"><h2 class="grow">Лицензии</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
      <div class="small">Рисунки и тексты — собственные. Порядок черт: данные Make Me a Hanzi (Shaunak Kishore) и hanzi-writer-data (David Chanin), получены из шрифтов Arphic Technology и распространяются по лицензии ARPHIC PUBLIC LICENSE:</div>
      <pre style="white-space:pre-wrap;font-size:11px;max-height:45vh;overflow:auto;background:#fff;border-radius:12px;padding:10px;margin:0">${ARPHIC_LICENSE.replace(/</g, '&lt;')}</pre>`); break;
  }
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
  return `<div class="chips" role="group" aria-label="Толщина кисти">${Object.keys(BRUSH).map(k => `<button class="chip${k === brushKey() ? ' on' : ''}" data-brush="${k}" aria-pressed="${k === brushKey()}">${BRUSH[k][0]}</button>`).join('')}</div>`;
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
function openDraw(ch) {
  const s = sheet(`<div class="row"><h2 class="grow">Нарисуй ${hz(ch)}</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
    <div class="draw" id="draw"></div><div class="padhint" id="sHint"></div>${brushChips()}
    <div class="btns"><button class="btn grey" id="clr">Стереть</button><button class="btn green" data-s="close">Готово</button></div>`);
  const p = makePad(s.querySelector('#draw'), ch, (k, n, msg) => { const h = s.querySelector('#sHint'); h.textContent = msg; h.classList.toggle('ok', k >= n); });
  s.querySelector('#clr').onclick = () => p.clear();
  bindBrush(s, () => p);
}
/* box: square .draw element. onStep(k, n, message) after every stroke. */
function makePad(box, ch, onStep) {
  const D = STROKES[ch], N = D ? D[1].length : 1;
  const R0 = box.getBoundingClientRect(), W = Math.min(R0.width, R0.height || R0.width) || 300, sc = W / 1024;
  box.style.width = box.style.height = W + 'px'; box.style.margin = '0 auto';
  const grid = 'M0 512H1024M512 0V1024M0 0L1024 1024M1024 0L0 1024';
  box.innerHTML = `<svg class="guide" viewBox="0 0 1024 1024" aria-hidden="true"><path class="grid" d="${grid}"/>` +
    (D ? `<g transform="translate(0,900) scale(1,-1)">${D[0].map((p, i) => `<path class="gs" data-i="${i}" d="${p}"/>`).join('')}</g><g class="arrows"></g>` : '') +
    `</svg>${D ? '' : `<div class="ghost hz" lang="zh-Hans">${ch}</div>`}<canvas aria-label="Поле для рисования"></canvas>`;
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
  let ink = [], cur = null, k = 0, miss = 0, lastPen = -1e9, active = null;
  const med = i => { const m = D[1][i], o = []; for (let j = 0; j < m.length; j += 2) o.push([m[j], 900 - m[j + 1]]); return o; };
  function arrows() {
    if (!D) return;
    svg.querySelectorAll('.gs').forEach(p => { const i = +p.dataset.i; p.setAttribute('class', 'gs' + (i < k ? ' done' : i === k ? ' cur' : '')); });
    const g = svg.querySelector('.arrows');
    if (k >= N) { g.innerHTML = ''; return; }
    const m = med(k), a = m[m.length - 1], b = m[Math.max(0, m.length - 2)];
    const ang = Math.atan2(a[1] - b[1], a[0] - b[0]), L = 70, sp = .5;
    const head = `M${a[0] + Math.cos(ang) * 30} ${a[1] + Math.sin(ang) * 30}L${a[0] - Math.cos(ang - sp) * L} ${a[1] - Math.sin(ang - sp) * L}L${a[0] - Math.cos(ang + sp) * L} ${a[1] - Math.sin(ang + sp) * L}Z`;
    g.innerHTML = `<polyline class="arr" points="${m.map(p => p.join(',')).join(' ')}"/><path class="arrh" d="${head}"/>` +
      `<circle class="num" cx="${m[0][0]}" cy="${m[0][1]}" r="50"/><text class="numt" x="${m[0][0]}" y="${m[0][1] + 20}">${k + 1}</text>`;
  }
  function tell(msg) { onStep && onStep(D ? k : (ink.length ? 1 : 0), N, msg); }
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
      if (k >= N) { box.classList.add('win'); tell('Отлично! Иероглиф нарисован ✓'); sfx('ok'); if (soundOn()) speak(ch, true); }
      else { sfx('brush'); tell(`Черта ${k + 1} из ${N}: начни у цифры, веди по стрелке`); }
    } else {
      miss++; ink.pop(); repaint(); sfx('bad');
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      tell(!near ? `Не та черта. Нужна черта ${k + 1}: от цифры по стрелке` : 'Другое направление: начни у цифры');
    }
  }
  function clear() { ink = []; k = 0; miss = 0; box.classList.remove('win'); repaint(); arrows(); tell(D ? `Черта 1 из ${N}: начни у цифры, веди по стрелке` : 'Обведи серый иероглиф'); }
  arrows(); tell(D ? `Черта 1 из ${N}: начни у цифры, веди по стрелке` : 'Обведи серый иероглиф');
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
function speak(t, auto, slow) {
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
  if (S.opts.snd === false || ttsState === 2 || ttsState === 3) return;
  if (screen === 'lesson' && L && L.i < L.q.length) {
    const st = L.q[L.i];
    if (st.t === 'card' || (st.t === 'q' && st.kind === 'listen' && !L.ans) || (st.t === 'q' && L.ans)) speak(st.ch, true);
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
  else if (kind === 'done') [D5, E5, F5, A5, B5, D6].forEach((f, i) => pluck(c, f, i * .11, i === 5 ? 1.2 : .5, .14));
}
function soundSheet() {
  const o = S.opts.sfx || {};
  const row = (k, t, d, on) => `<button class="menu-item toggle" data-s="tg" data-v="${k}" role="switch" aria-checked="${on}"><span class="grow"><b>${t}</b><br><span class="small mut">${d}</span></span><span class="sw${on ? ' on' : ''}"><i></i></span></button>`;
  sheet(`<div class="row"><h2 class="grow">Звук и голос</h2><button class="icon" data-s="close" aria-label="Закрыть">${ICON.close}</button></div>
    ${row('snd', 'Произношение сразу', 'иероглиф звучит при показе карточки', S.opts.snd !== false)}
    ${row('ok', 'Верный ответ', 'перебор гучжэна вверх', o.ok !== false)}
    ${row('bad', 'Ошибка', 'мягкий низкий тон', o.bad !== false)}
    ${row('brush', 'Кисть', 'тихий шорох, когда черта засчитана', o.brush !== false)}
    ${row('done', 'Конец урока', 'мелодия из пяти нот', o.done !== false)}
    <button class="menu-item" data-s="testVoice">Проверить голос: 你好</button>`);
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
  if (screen === 'view') { go('list'); return true; }
  if (screen !== 'home') { go('home'); return true; }
  return false;
};
window.onResumeApp = function () { if (screen === 'home') render(); };
render();
