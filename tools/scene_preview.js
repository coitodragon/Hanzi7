// Contact sheet of scenes: node tools/scene_preview.js tools/scenes/part1.js out.html
// Each char: scene | scene faded + real strokes in red | character. Open out.html in a browser (or screenshot it).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
global.localStorage = { getItem: () => null }; global.window = global;
const src = fs.readFileSync(path.join(root, 'src/data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'docs/data/more.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'docs/data/msu.js'), 'utf8')
  + '\n' + fs.readFileSync(path.join(root, 'tools/scene_helpers.js'), 'utf8')
  + '\n' + fs.readFileSync(process.argv[2], 'utf8') + '\n;global.__R={DAYS:DAYS.concat([{items:window.XTRA||[]}]),STROKES,SCENES};';
eval(src);
const { DAYS, STROKES, SCENES } = global.__R;
const meta = {}; DAYS.forEach(d => d.items.forEach(a => meta[a[0]] = a));
const ov = ch => (STROKES[ch] ? `<g transform="scale(0.09765625,-0.09765625) translate(0,-900)">${STROKES[ch][0].map(d => `<path d="${d}" fill="#B3261E"/>`).join('')}</g>` : '');
const cells = Object.keys(SCENES).map(ch => {
  const m = meta[ch] || [ch, '', '?'];
  return `<div class="c"><div class="h"><b>${ch}</b> ${m[1]} · ${m[2]}</div><div class="r">
  <svg viewBox="0 0 100 100">${SCENES[ch]}</svg>
  <svg viewBox="0 0 100 100"><g opacity=".22">${SCENES[ch]}</g>${ov(ch)}</svg>
  <div class="z">${ch}</div></div></div>`;
}).join('');
fs.writeFileSync(process.argv[3], `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#FBF6EC;font:13px system-ui}
.g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.c{background:#fff;border-radius:10px;padding:8px}.h{margin-bottom:4px}.r{display:flex;gap:6px}
svg{width:110px;height:110px;background:#FFFDF8;border-radius:8px}.z{width:110px;height:110px;font-size:80px;display:flex;align-items:center;justify-content:center;font-family:'Noto Serif CJK SC','Noto Sans CJK SC',serif}</style>
<div class="g">${cells}</div>`);
console.log('scenes:', Object.keys(SCENES).length, '->', process.argv[3]);
