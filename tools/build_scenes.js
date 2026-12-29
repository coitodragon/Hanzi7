// Scene pictures for the sets: node tools/build_scenes.js  →  docs/data/scenes.js (window.SCENES = { char: '<svg elements>' })
// Sources: tools/scene_helpers.js + tools/scenes/part*.js (helpers of src/data.js: PS F C E R EYE, PICS via U(), G()).
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.localStorage = { getItem: () => null }; global.window = global;
const parts = fs.readdirSync(path.join(root, 'tools/scenes')).filter(f => /^part\d+\.js$/.test(f)).sort();
let src = fs.readFileSync(path.join(root, 'src/data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'docs/data/more.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'docs/data/msu.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'tools/scene_helpers.js'), 'utf8');
for (const f of parts) src += '\n' + fs.readFileSync(path.join(root, 'tools/scenes', f), 'utf8');
eval(src + '\n;global.__R = { DAYS, SCENES, W1: window.WEEK1, XTRA: window.XTRA || [] };');
const { DAYS, SCENES, W1, XTRA } = global.__R;
const strict = DAYS.slice(W1).flatMap(d => d.items.map(a => a[0]));            // sets: a scene is required
const want = strict.concat(XTRA.map(a => a[0]).filter(c => SCENES[c]));       // textbook characters (data/msu.js): scenes as they are drawn
const bad = [], out = {};
for (const ch of want) {
  const s = SCENES[ch];
  if (!s) { bad.push(ch + ': нет сцены'); continue; }   // only sets can miss
  if (/<(?!\/?(path|circle|ellipse|rect|g|polygon|polyline|line)\b)/.test(s) || /on\w+=|javascript:|<text|href/i.test(s)) { bad.push(ch + ': недопустимый тег'); continue; }
  out[ch] = s.replace(/\s+/g, ' ');
}
const extra = Object.keys(SCENES).filter(c => want.indexOf(c) < 0);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const js = `/* Scene pictures (memory keys) for the ${want.length} characters of the sets and the textbook lessons; built by tools/build_scenes.js from tools/scenes/. Original drawings. */\nwindow.SCENES = ${JSON.stringify(out)};\n`;
fs.writeFileSync(path.join(root, 'docs/data/scenes.js'), js);
const xs = XTRA.filter(a => !SCENES[a[0]]).map(a => a[0]).join('');
console.log(`docs/data/scenes.js: ${Object.keys(out).length} сцен${xs ? ', знаки учебника без сцены: ' + xs.length : ''}, ${Math.round(js.length / 1024)} КБ${extra.length ? ', лишние: ' + extra.join('') : ''}`);
