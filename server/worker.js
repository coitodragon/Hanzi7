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
];
let ready = false;
async function init(db) { if (!ready) { await db.batch(SCHEMA.map(s => db.prepare(s))); ready = true; } }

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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (url.pathname === '/report' && req.method === 'POST') return await report(req, env);
      if (url.pathname === '/status') return await status(url, env);
      if (url.pathname === '/health') return json({ ok: true, issues: !!env.ISSUES_TOKEN });
      return json({ ok: false, err: 'not found' }, 404);
    } catch (e) { return json({ ok: false, err: 'server' }, 500); }
  },
};
