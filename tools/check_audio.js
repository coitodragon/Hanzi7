#!/usr/bin/env node
// Checks that every Chinese word, phrase, story and character in src/data.js has a live recording in docs/audio.
// Usage: node tools/check_audio.js [repo dir] [--json]   (exit 1 and a list of what is missing)
// --json prints what needs a recording (used by tools/build_audio.py).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), json = args.includes('--json');
const root = args.find(a => !a.startsWith('--')) || path.join(__dirname, '..');
const more = path.join(root, 'docs/data/more.js');   // sets after the first week (tools/build_more.py)
const src = fs.readFileSync(path.join(root, 'src/data.js'), 'utf8') + (fs.existsSync(more) ? '\n' + fs.readFileSync(more, 'utf8') : '');
const ctx = { localStorage: { getItem: () => null }, console }; ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src + '\n;this.__d = { DAYS, WORDS, STORIES, SEALS, SYL, WREC: typeof WREC === "undefined" ? new Set() : WREC, SREC: typeof SREC === "undefined" ? new Set() : SREC };', ctx);
const D = ctx.__d;

// Characters that are only read with the light (neutral) tone: Tone Perfect has no such syllables, the phone voice reads them.
const NEUTRAL = new Set(['的', '吗', '们', '了', '呢', '吧', '么', '着']);
const VOICES = ['FV1', 'FV2', 'MV1', 'MV2'];
const isPunct = t => t.length < 2;
const hex = t => Array.from(t).map(c => c.codePointAt(0).toString(16)).join('-');
const wordFile = t => 'w_' + hex(t);
const storyText = st => st.lines.map(l => l[0].map(x => x[0]).join('')).join('');
const audio = path.join(root, 'docs/audio');
const have = f => fs.existsSync(path.join(audio, f + '.mp3'));

const words = new Set(), chars = new Set();
D.WORDS.forEach(w => words.add(w[0]));
D.DAYS.forEach(d => d.items.forEach(it => chars.add(it[0])));
D.SEALS.forEach(s => chars.add(s[0]));
D.STORIES.forEach(st => st.lines.forEach(l => l[0].forEach(t => {
  if (isPunct(t)) return;
  if (Array.from(t[0]).length > 1) words.add(t[0]); else chars.add(t[0]);
})));

if (json) {
  process.stdout.write(JSON.stringify({
    words: [...words],
    stories: D.STORIES.map(st => ({ id: st.id, lines: st.lines.map(l => l[0].map(t => t[0])) }))
  }, null, 1));
  process.exit(0);
}

const miss = [];
for (const w of words) {
  if (!D.WREC.has(w)) miss.push(`слово ${w}: нет в WREC (data.js)`);
  else if (!have(wordFile(w))) miss.push(`слово ${w}: нет файла docs/audio/${wordFile(w)}.mp3`);
}
for (const st of D.STORIES) {
  if (!D.SREC.has(st.id)) miss.push(`история ${st.id} (${storyText(st).slice(0, 12)}…): нет в SREC (data.js)`);
  else if (!have('s_' + st.id)) miss.push(`история ${st.id}: нет файла docs/audio/s_${st.id}.mp3`);
}
for (const c of chars) {
  if (NEUTRAL.has(c)) continue;
  if (!D.SYL[c]) { miss.push(`знак ${c}: нет в SYL (data.js)`); continue; }
  for (const v of VOICES) if (!have(D.SYL[c] + '_' + v)) miss.push(`знак ${c}: нет файла docs/audio/${D.SYL[c]}_${v}.mp3`);
}
if (miss.length) {
  console.error('Нет живой записи (' + miss.length + '):\n  ' + miss.join('\n  '));
  console.error('Сделать: python3 tools/build_audio.py (слова и истории, Audio-CMN); знаки — Tone Perfect.');
  process.exit(1);
}
console.log(`audio ok: ${words.size} слов/фраз, ${D.STORIES.length} историй, ${chars.size} знаков`);
