// Exports characters that split into two parts, with the layout from Make Me a Hanzi: node tools/parts_layout.js <mmah dir> > out.json
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
global.window = global; global.localStorage = { getItem: () => JSON.stringify({ v: 1, items: {}, days: {}, opts: { lang: 'ru' } }) };
require('vm').runInThisContext(['src/data.js', 'docs/data/more.js', 'docs/data/msu.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n') + '\n;global.__D={D:DAYS,X:window.XTRA,W1:window.WEEK1,P:PICS};');
const G = global.__D, D = {};
fs.readFileSync(path.join(process.argv[2], 'dictionary.txt'), 'utf8').split('\n').filter(Boolean).forEach(l => { const j = JSON.parse(l); D[j.character] = j.decomposition || ''; });
const out = {}, items = [];
G.D.forEach(d => d.items.forEach(a => { if (!(a[4] && G.P[a[4]])) items.push(a); }));   // characters with an ancient picture (Week 1) keep it
G.X.forEach(a => items.push(a));
items.forEach(a => { if (!a[5] || a[5].length !== 2 || out[a[0]]) return; const dec = D[a[0]] || ''; out[a[0]] = [dec[0] || '⿰', a[5][0], a[5][1]]; });
console.log(JSON.stringify(out));
