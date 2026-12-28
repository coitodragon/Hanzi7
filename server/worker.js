// Hanzi7 server (Cloudflare Worker + D1). Free tier, no accounts, no names, no emails.
// POST /report  { id, ch, kind, note, ver, lang, did }  → stored in D1, grouped into one GitHub issue per character + kind
// GET  /status?ids=a,b,c  → which of my reports are fixed (issue closed)
// GET  /health
const KINDS = { meaning: 'Meaning / translation', pinyin: 'Pinyin or tone', audio: 'Audio', strokes: 'Strokes / drawing', picture: 'Picture or hint', answer: 'My answer should be right', other: 'Other' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, ch TEXT, kind TEXT, note TEXT, ver TEXT, lang TEXT, did TEXT, ip TEXT, ts INTEGER, issue INTEGER)`,
  `CREATE TABLE IF NOT EXISTS issues (k TEXT PRIMARY KEY, num INTEGER, n INTEGER, closed INTEGER DEFAULT 0, checked INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS reports_did ON reports (did, ts)`,
  `CREATE INDEX IF NOT EXISTS reports_ip ON reports (ip, ts)`,
  `CREATE TABLE IF NOT EXISTS classes (code TEXT PRIMARY KEY, tkey TEXT, name TEXT, ts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS members (code TEXT, did TEXT, nick TEXT, show INTEGER, ts INTEGER, last INTEGER, PRIMARY KEY (code, did))`,
  `CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, code TEXT, did TEXT, ch TEXT, ok INTEGER, ts INTEGER, day INTEGER)`,
  `CREATE INDEX IF NOT EXISTS events_week ON events (code, ts)`,
  `CREATE INDEX IF NOT EXISTS events_dev ON events (did, day)`,
];
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  try { await db.prepare('ALTER TABLE classes ADD COLUMN chars TEXT').run(); } catch (e) { }   // class program (added build-23); fails when it already exists
  ready = true;
}

async function gh(env, path, method, body) {
  const r = await fetch(`https://api.github.com/repos/${env.REPO}${path}`, {
    method, body: body && JSON.stringify(body),
    headers: { Authorization: `Bearer ${env.ISSUES_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'hanzi7-worker', 'Content-Type': 'application/json' },
  });
  return r.ok ? r.json() : null;
}

async function report(req, env) {
  let b; try { b = await req.json(); } catch (e) { return json({ ok: false, err: 'bad json' }, 400); }
  const id = clean(b.id, 40), ch = clean(b.ch, 12), kind = KINDS[b.kind] ? b.kind : 'other';
  const note = clean(b.note, 500), ver = clean(b.ver, 20), lang = clean(b.lang, 5), did = clean(b.did, 40);
  if (!id || !ch) return json({ ok: false, err: 'missing' }, 400);
  const ip = req.headers.get('CF-Connecting-IP') || '', now = Date.now(), hour = now - 3600e3;
  const db = env.DB; await init(db);
  if (await db.prepare('SELECT 1 FROM reports WHERE id = ?').bind(id).first()) return json({ ok: true, dup: true });
  const byDev = await db.prepare('SELECT COUNT(*) n FROM reports WHERE did = ? AND ts > ?').bind(did, hour).first();
  const byIp = await db.prepare('SELECT COUNT(*) n FROM reports WHERE ip = ? AND ts > ?').bind(ip, hour).first();
  if (byDev.n >= 30 || byIp.n >= 60) return json({ ok: false, err: 'too many' }, 429);
  await db.prepare('INSERT INTO reports (id, ch, kind, note, ver, lang, did, ip, ts) VALUES (?,?,?,?,?,?,?,?,?)').bind(id, ch, kind, note, ver, lang, did, ip, now).run();

  let num = null;
  if (env.ISSUES_TOKEN) {
    const k = ch + '|' + kind, row = await db.prepare('SELECT num, n, closed FROM issues WHERE k = ?').bind(k).first();
    const line = `- ${note ? '“' + note.replace(/[<>@`]/g, '') + '”' : '(no comment)'} · app ${ver || '?'} · ${lang || '?'} · ${new Date(now).toISOString().slice(0, 16)}Z`;
    if (row && !row.closed) {
      num = row.num;
      await gh(env, `/issues/${num}/comments`, 'POST', { body: line });
      await db.prepare('UPDATE issues SET n = n + 1 WHERE k = ?').bind(k).run();
      if ((row.n + 1) % 3 === 0) await gh(env, `/issues/${num}`, 'PATCH', { title: `[${row.n + 1}×] ${ch} — ${KINDS[kind]}` });
    } else {
      const is = await gh(env, '/issues', 'POST', {
        title: `${ch} — ${KINDS[kind]}`, labels: ['report'],
        body: `Report from the app (anonymous).\n\nCharacter: **${ch}**\nProblem: **${KINDS[kind]}**\n\n${line}\n\nClose this issue when it is fixed: the student sees “fixed” in the app.`,
      });
      if (is) { num = is.number; await db.prepare('INSERT OR REPLACE INTO issues (k, num, n, closed) VALUES (?,?,1,0)').bind(k, num).run(); }
    }
    if (num) await db.prepare('UPDATE reports SET issue = ? WHERE id = ?').bind(num, id).run();
  }
  return json({ ok: true, issue: num });
}

async function status(url, env) {
  const ids = (url.searchParams.get('ids') || '').split(',').map(s => clean(s, 40)).filter(Boolean).slice(0, 50);
  if (!ids.length) return json({ fixed: [] });
  const db = env.DB; await init(db);
  const rows = (await db.prepare(`SELECT r.id, r.issue, i.k, i.closed, i.checked FROM reports r LEFT JOIN issues i ON i.num = r.issue WHERE r.id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results;
  const now = Date.now(), fixed = [];
  for (const r of rows) {
    if (!r.issue) continue;
    if (!r.closed && env.ISSUES_TOKEN && now - (r.checked || 0) > 600e3) {   // ask GitHub at most every 10 min per issue
      const is = await gh(env, `/issues/${r.issue}`, 'GET');
      const closed = is && is.state === 'closed' ? 1 : 0;
      await db.prepare('UPDATE issues SET closed = ?, checked = ? WHERE num = ?').bind(closed, now, r.issue).run();
      r.closed = closed;
    }
    if (r.closed) fixed.push(r.id);
  }
  return json({ fixed });
}

/* ---------- classes: code + nickname, no names or emails. Points are counted here from answer events, never sent by the app. ---------- */
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ABC[b % ABC.length]).join('');
const DAY_CAP = 300, GAP_MS = 700;
function weekStart(now) { const d = new Date(now); const wd = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - wd); }
async function body(req) { try { return await req.json(); } catch (e) { return {}; } }
const nickOk = n => clean(n, 20).replace(/[<>&"]/g, '');
// Class program: groups split by "|": "@msu1.3" = lesson 3 of a textbook in the app, or the class's own characters (Chinese only).
const charsOk = v => String(v == null ? '' : v).split('|').map(g => /^@[a-z0-9]{2,8}\.\d{1,2}$/.test(g) ? g : Array.from(new Set(Array.from(g).filter(c => /[\u3400-\u9fff]/.test(c)))).join('')).filter(Boolean).slice(0, 40).join('|').slice(0, 1500);

async function classCreate(req, env) {
  const b = await body(req), name = nickOk(b.name) || 'Class', db = env.DB; await init(db);
  const ip = req.headers.get('CF-Connecting-IP') || '';
  let code = rnd(6); while (await db.prepare('SELECT 1 FROM classes WHERE code = ?').bind(code).first()) code = rnd(6);
  const tkey = rnd(16), chars = charsOk(b.chars);
  await db.prepare('INSERT INTO classes (code, tkey, name, ts, chars) VALUES (?,?,?,?,?)').bind(code, tkey, name, Date.now(), chars).run();
  return json({ ok: true, code, tkey, name, chars });
}
async function classChars(req, env) {          // the teacher changes the class program
  const b = await body(req), code = clean(b.code, 6), db = env.DB; await init(db);
  const c = await db.prepare('SELECT tkey FROM classes WHERE code = ?').bind(code).first();
  if (!c || c.tkey !== clean(b.tkey, 16)) return json({ ok: false }, 403);
  const chars = charsOk(b.chars);
  await db.prepare('UPDATE classes SET chars = ? WHERE code = ?').bind(chars, code).run();
  return json({ ok: true, chars });
}
async function classJoin(req, env) {
  const b = await body(req), code = clean(b.code, 6).toUpperCase(), did = clean(b.did, 40), nick = nickOk(b.nick), db = env.DB; await init(db);
  if (!did || !nick) return json({ ok: false, err: 'missing' }, 400);
  const c = await db.prepare('SELECT name, chars FROM classes WHERE code = ?').bind(code).first();
  if (!c) return json({ ok: false, err: 'no class' }, 404);
  const n = await db.prepare('SELECT COUNT(*) n FROM members WHERE code = ?').bind(code).first();
  if (n.n >= 300) return json({ ok: false, err: 'full' }, 403);
  await db.prepare('INSERT INTO members (code, did, nick, show, ts, last) VALUES (?,?,?,?,?,?) ON CONFLICT(code, did) DO UPDATE SET nick = excluded.nick, show = excluded.show').bind(code, did, nick, b.show ? 1 : 0, Date.now(), Date.now()).run();
  return json({ ok: true, name: c.name, chars: c.chars || '' });
}
async function classSet(req, env) {
  const b = await body(req), code = clean(b.code, 6), did = clean(b.did, 40), db = env.DB; await init(db);
  await db.prepare('UPDATE members SET show = ? WHERE code = ? AND did = ?').bind(b.show ? 1 : 0, code, did).run();
  return json({ ok: true });
}
async function classLeave(req, env) {          // "Leave the class and delete my data"
  const b = await body(req), code = clean(b.code, 6), did = clean(b.did, 40), db = env.DB; await init(db);
  await db.batch([db.prepare('DELETE FROM members WHERE code = ? AND did = ?').bind(code, did), db.prepare('DELETE FROM events WHERE code = ? AND did = ?').bind(code, did)]);
  return json({ ok: true });
}
async function classKick(req, env) {
  const b = await body(req), code = clean(b.code, 6), db = env.DB; await init(db);
  const c = await db.prepare('SELECT tkey FROM classes WHERE code = ?').bind(code).first();
  if (!c || c.tkey !== clean(b.tkey, 16)) return json({ ok: false }, 403);
  const m = await db.prepare('SELECT did FROM members WHERE code = ? AND substr(did, 1, 8) = ?').bind(code, clean(b.who, 8)).first();
  if (m) await db.batch([db.prepare('DELETE FROM members WHERE code = ? AND did = ?').bind(code, m.did), db.prepare('DELETE FROM events WHERE code = ? AND did = ?').bind(code, m.did)]);
  return json({ ok: true });
}
async function sync(req, env) {
  const b = await body(req), code = clean(b.code, 6), did = clean(b.did, 40), db = env.DB; await init(db);
  const m = await db.prepare('SELECT 1 FROM members WHERE code = ? AND did = ?').bind(code, did).first();
  if (!m) return json({ ok: false, err: 'not a member' }, 403);
  const now = Date.now(), evs = (Array.isArray(b.events) ? b.events : []).slice(0, 200)
    .map(e => ({ id: clean(e.id, 40), ch: clean(e.ch, 4), ok: e.ok ? 1 : 0, ts: Math.min(+e.ts || now, now) }))
    .filter(e => e.id && e.ch && e.ts > now - 7 * 864e5).sort((a, b) => a.ts - b.ts);
  let last = 0; const days = {}, ins = [];
  for (const e of evs) {
    const day = Math.floor(e.ts / 864e5);
    if (days[day] === undefined) days[day] = (await db.prepare('SELECT COUNT(*) n FROM events WHERE did = ? AND day = ? AND ok = 1').bind(did, day).first()).n;
    if (e.ts - last < GAP_MS) continue;                       // faster than a person can answer
    if (e.ok && days[day] >= DAY_CAP) e.ok = 0;               // daily cap: later answers still count for mistakes, not points
    if (e.ok) days[day]++;
    last = e.ts;
    ins.push(db.prepare('INSERT OR IGNORE INTO events (id, code, did, ch, ok, ts, day) VALUES (?,?,?,?,?,?,?)').bind(e.id, code, did, e.ch, e.ok, e.ts, day));
  }
  ins.push(db.prepare('UPDATE members SET last = ? WHERE code = ? AND did = ?').bind(now, code, did));
  await db.batch(ins);
  return json({ ok: true, n: ins.length - 1 });
}
async function board(url, env) {
  const code = clean(url.searchParams.get('code'), 6), did = clean(url.searchParams.get('did'), 40), tkey = clean(url.searchParams.get('tkey'), 16), db = env.DB; await init(db);
  const c = await db.prepare('SELECT name, tkey, chars FROM classes WHERE code = ?').bind(code).first();
  if (!c) return json({ ok: false, err: 'no class' }, 404);
  const teacher = tkey && tkey === c.tkey, ws = weekStart(Date.now());
  const rows = (await db.prepare('SELECT m.did, m.nick, m.show, m.last, COALESCE(SUM(e.ok), 0) pts FROM members m LEFT JOIN events e ON e.code = m.code AND e.did = m.did AND e.ts >= ? WHERE m.code = ? GROUP BY m.did ORDER BY pts DESC').bind(ws, code).all()).results;
  const me = rows.find(r => r.did === did);
  if (!teacher && !me) return json({ ok: false, err: 'not a member' }, 403);
  const total = rows.reduce((t, r) => t + r.pts, 0);
  const list = rows.filter(r => teacher || r.show || r.did === did).map(r => ({ nick: r.nick, pts: r.pts, me: r.did === did ? 1 : 0, hidden: r.show ? 0 : 1, ...(teacher ? { who: r.did.slice(0, 8), last: r.last } : {}) }));
  const out = { ok: true, name: c.name, week: ws, members: rows.length, total, goal: Math.max(1, rows.length) * 100, list, rank: me ? rows.indexOf(me) + 1 : 0, chars: c.chars || '' };
  if (teacher) out.missed = (await db.prepare('SELECT ch, COUNT(*) n, COUNT(DISTINCT did) s FROM events WHERE code = ? AND ok = 0 AND ts >= ? GROUP BY ch ORDER BY s DESC, n DESC LIMIT 12').bind(code, ws - 7 * 864e5).all()).results;
  return json(out);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (url.pathname === '/report' && req.method === 'POST') return await report(req, env);
      if (url.pathname === '/status') return await status(url, env);
      if (req.method === 'POST' && url.pathname === '/class/create') return await classCreate(req, env);
      if (req.method === 'POST' && url.pathname === '/class/join') return await classJoin(req, env);
      if (req.method === 'POST' && url.pathname === '/class/show') return await classSet(req, env);
      if (req.method === 'POST' && url.pathname === '/class/leave') return await classLeave(req, env);
      if (req.method === 'POST' && url.pathname === '/class/kick') return await classKick(req, env);
      if (req.method === 'POST' && url.pathname === '/class/chars') return await classChars(req, env);
      if (req.method === 'POST' && url.pathname === '/sync') return await sync(req, env);
      if (url.pathname === '/class/board') return await board(url, env);
      if (url.pathname === '/health') return json({ ok: true, issues: !!env.ISSUES_TOKEN });
      return json({ ok: false, err: 'not found' }, 404);
    } catch (e) { return json({ ok: false, err: 'server' }, 500); }
  },
};
