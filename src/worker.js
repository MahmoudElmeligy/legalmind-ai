// LegalMind AI — Worker: auth, per-account data in D1, corpus retrieval, analysis.
import { meta, search, ask, analyze, templateText } from './legal.js';
import { hashPassword, verifyPassword, sha256, randomToken, sessionCookie, clearCookie, readCookie, validEmail, SESSION_COOKIE, SESSION_DAYS } from './auth.js';

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const uid = (p) => `${p}_${randomToken(12).replace(/[-_]/g, '').slice(0, 18)}`;
const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ auth helpers */
async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const hash = await sha256(token);
  const row = await env.DB.prepare(
    'SELECT u.id, u.email, u.name, u.role, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(hash).first();
  if (!row) return null;
  if (row.expires_at < now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

async function startSession(env, user, request) {
  const token = randomToken(32);
  const hash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent) VALUES (?,?,?,?,?)')
    .bind(hash, user.id, now(), expires, (request.headers.get('User-Agent') || '').slice(0, 180)).run();
  return token;
}

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });
const changed = (res) => (res && res.meta && typeof res.meta.changes === 'number') ? res.meta.changes : 0;

/* ------------------------------------------------------------------ workspace read */
async function workspace(env, user) {
  const [clients, cases, tasks, documents, analyses, searches] = await Promise.all([
    env.DB.prepare('SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
    env.DB.prepare('SELECT * FROM cases WHERE user_id = ? ORDER BY opened_at DESC').bind(user.id).all(),
    env.DB.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at ASC').bind(user.id).all(),
    env.DB.prepare('SELECT id, case_id, name, mime, chars, created_at FROM documents WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
    env.DB.prepare('SELECT id, document_id, summary, summary_mode, clauses, high, medium, low, entities, stats, created_at FROM analyses WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
    env.DB.prepare('SELECT q, results, created_at FROM searches WHERE user_id = ? ORDER BY created_at DESC LIMIT 40').bind(user.id).all(),
  ]);
  const analysisByDoc = {};
  for (const a of analyses.results || []) analysisByDoc[a.document_id] = a;
  return {
    user: publicUser(user),
    clients: clients.results || [],
    cases: (cases.results || []).map((c) => ({ ...c, tasks: (tasks.results || []).filter((t) => t.case_id === c.id) })),
    tasks: tasks.results || [],
    documents: (documents.results || []).map((d) => ({ ...d, analysis: analysisByDoc[d.id] || null })),
    analyses: analyses.results || [],
    searches: searches.results || [],
  };
}

async function analytics(env, user) {
  const one = async (sql, ...args) => (await env.DB.prepare(sql).bind(user.id, ...args).first()) || {};
  const docs = await one('SELECT COUNT(*) AS n FROM documents WHERE user_id = ?');
  const cases = await one('SELECT COUNT(*) AS n FROM cases WHERE user_id = ?');
  const openCases = await one("SELECT COUNT(*) AS n FROM cases WHERE user_id = ? AND status != 'closed'");
  const findings = await one('SELECT SUM(high) AS high, SUM(medium) AS medium, SUM(low) AS low FROM analyses WHERE user_id = ?');
  const searches = await one('SELECT COUNT(*) AS n FROM searches WHERE user_id = ?');
  const byStatus = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM cases WHERE user_id = ? GROUP BY status').bind(user.id).all();
  const byDay = await env.DB.prepare(
    "SELECT substr(created_at,1,10) AS day, COUNT(*) AS n FROM searches WHERE user_id = ? AND created_at >= ? GROUP BY day"
  ).bind(user.id, new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).all();
  const topics = await env.DB.prepare(
    'SELECT q, COUNT(*) AS n FROM searches WHERE user_id = ? GROUP BY q ORDER BY n DESC, q ASC LIMIT 6'
  ).bind(user.id).all();
  const avgMs = await env.DB.prepare("SELECT AVG(CAST(json_extract(stats, '$.ms') AS INTEGER)) AS ms FROM analyses WHERE user_id = ?").bind(user.id).first();
  return {
    documents: docs.n || 0,
    cases: cases.n || 0,
    open_cases: openCases.n || 0,
    findings: { high: findings.high || 0, medium: findings.medium || 0, low: findings.low || 0 },
    searches: searches.n || 0,
    by_status: byStatus.results || [],
    by_day: byDay.results || [],
    top_topics: topics.results || [],
    avg_analysis_ms: Math.round((avgMs && avgMs.ms) || 0),
  };
}

/* ------------------------------------------------------------------ router */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const body = async () => { try { return await request.json(); } catch (e) { return {}; } };

    try {
      if (path === '/api/health') {
        return json({ ok: true, db: !!env.DB, ai: !!env.AI, articles: meta().totals.articles, docs: meta().totals.docs });
      }
      if (path === '/api/meta') return json(meta());
      if (path === '/api/template') {
        const t = templateText(url.searchParams.get('id'));
        return t ? json(t) : json({ error: 'not-found' }, 404);
      }

      /* ---- auth ---- */
      if (path === '/api/auth/signup' && method === 'POST') {
        const { email, password, name } = await body();
        if (!validEmail(email)) return json({ error: 'invalid-email' }, 400);
        if (String(password || '').length < 8) return json({ error: 'weak-password' }, 400);
        if (!String(name || '').trim()) return json({ error: 'missing-name' }, 400);
        const norm = String(email).trim().toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(norm).first();
        if (existing) return json({ error: 'email-taken' }, 409);
        const user = { id: uid('usr'), email: norm, name: String(name).trim().slice(0, 80), role: 'lawyer' };
        await env.DB.prepare('INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?,?,?,?,?,?)')
          .bind(user.id, user.email, user.name, user.role, await hashPassword(String(password)), now()).run();
        const token = await startSession(env, user, request);
        return json({ user: publicUser(user) }, 201, { 'set-cookie': sessionCookie(token) });
      }
      if (path === '/api/auth/signin' && method === 'POST') {
        const { email, password } = await body();
        const norm = String(email || '').trim().toLowerCase();
        const row = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(norm).first();
        if (!row || !(await verifyPassword(String(password || ''), row.password_hash))) {
          return json({ error: 'bad-credentials' }, 401);
        }
        await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(now(), row.id).run();
        const token = await startSession(env, row, request);
        return json({ user: publicUser(row) }, 200, { 'set-cookie': sessionCookie(token) });
      }
      if (path === '/api/auth/signout' && method === 'POST') {
        const token = readCookie(request, SESSION_COOKIE);
        if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
        return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
      }

      /* ---- static assets are served before any session check ---- */
      if (!path.startsWith('/api/')) {
        if (env && env.ASSETS) return env.ASSETS.fetch(request);
        return new Response('Not found', { status: 404 });
      }

      /* ---- everything below needs a session ---- */
      const user = await currentUser(request, env);
      if (!user) return json({ error: 'unauthorized' }, 401);

      if (path === '/api/me' && method === 'GET') return json({ user: publicUser(user) });
      if (path === '/api/me' && method === 'DELETE') {
        const admins = await env.DB.prepare("SELECT count(*) AS n FROM users WHERE role = 'admin'").first();
        if (user.role === 'admin' && ((admins && admins.n) || 0) <= 1) return json({ error: 'last-admin' }, 409);
        for (const table of ['findings', 'analyses', 'documents', 'tasks', 'cases', 'clients', 'searches', 'sessions']) {
          await env.DB.prepare('DELETE FROM ' + table + ' WHERE user_id = ?').bind(user.id).run();
        }
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
        return json({ deleted: true }, 200, { 'set-cookie': clearCookie() });
      }
      if (path === '/api/workspace') return json(await workspace(env, user));
      if (path === '/api/analytics') return json(await analytics(env, user));

      if (path === '/api/clients' && method === 'POST') {
        const b = await body();
        if (!String(b.name || '').trim()) return json({ error: 'missing-name' }, 400);
        const row = { id: uid('cli'), name: String(b.name).trim().slice(0, 120), email: (b.email || '').slice(0, 160), phone: (b.phone || '').slice(0, 40), notes: (b.notes || '').slice(0, 2000) };
        await env.DB.prepare('INSERT INTO clients (id, user_id, name, email, phone, notes, created_at) VALUES (?,?,?,?,?,?,?)')
          .bind(row.id, user.id, row.name, row.email, row.phone, row.notes, now()).run();
        return json({ client: { ...row, user_id: user.id } }, 201);
      }
      if (path.startsWith('/api/clients/')) {
        const id = path.split('/')[3];
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM clients WHERE id = ? AND user_id = ?').bind(id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'PATCH') {
          const b = await body();
          const res = await env.DB.prepare('UPDATE clients SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), notes = COALESCE(?, notes) WHERE id = ? AND user_id = ?')
            .bind(b.name ?? null, b.email ?? null, b.phone ?? null, b.notes ?? null, id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
      }

      if (path === '/api/cases' && method === 'POST') {
        const b = await body();
        if (!String(b.title || '').trim()) return json({ error: 'missing-title' }, 400);
        const row = { id: uid('case'), title: String(b.title).trim().slice(0, 200), client_id: b.client_id || null, status: ['open', 'active', 'closed'].includes(b.status) ? b.status : 'open', matter: (b.matter || '').slice(0, 80), due_at: b.due_at || null, notes: (b.notes || '').slice(0, 4000) };
        await env.DB.prepare('INSERT INTO cases (id, user_id, client_id, title, status, matter, opened_at, due_at, notes) VALUES (?,?,?,?,?,?,?,?,?)')
          .bind(row.id, user.id, row.client_id, row.title, row.status, row.matter, now().slice(0, 10), row.due_at, row.notes).run();
        return json({ case: { ...row, opened_at: now().slice(0, 10) } }, 201);
      }
      if (path.startsWith('/api/cases/')) {
        const parts = path.split('/');
        const id = parts[3];
        if (parts[4] === 'tasks' && method === 'POST') {
          const b = await body();
          if (!String(b.title || '').trim()) return json({ error: 'missing-title' }, 400);
          const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND user_id = ?').bind(id, user.id).first();
          if (!owned) return json({ error: 'not-found' }, 404);
          const row = { id: uid('task'), title: String(b.title).trim().slice(0, 200), due_at: b.due_at || null };
          await env.DB.prepare('INSERT INTO tasks (id, user_id, case_id, title, done, due_at, created_at) VALUES (?,?,?,?,0,?,?)')
            .bind(row.id, user.id, id, row.title, row.due_at, now()).run();
          return json({ task: { ...row, case_id: id, done: 0 } }, 201);
        }
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM cases WHERE id = ? AND user_id = ?').bind(id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          await env.DB.prepare('DELETE FROM tasks WHERE case_id = ? AND user_id = ?').bind(id, user.id).run();
          return json({ ok: true });
        }
        if (method === 'PATCH') {
          const b = await body();
          if (b.client_id) {
            const ownedClient = await env.DB.prepare('SELECT id FROM clients WHERE id = ? AND user_id = ?').bind(b.client_id, user.id).first();
            if (!ownedClient) return json({ error: 'not-found' }, 404);
          }
          const res = await env.DB.prepare('UPDATE cases SET title = COALESCE(?, title), status = COALESCE(?, status), due_at = COALESCE(?, due_at), client_id = COALESCE(?, client_id), notes = COALESCE(?, notes) WHERE id = ? AND user_id = ?')
            .bind(b.title ?? null, b.status ?? null, b.due_at ?? null, b.client_id ?? null, b.notes ?? null, id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
      }

      if (path.startsWith('/api/tasks/')) {
        const id = path.split('/')[3];
        if (method === 'PATCH') {
          const b = await body();
          const res = await env.DB.prepare('UPDATE tasks SET done = COALESCE(?, done), title = COALESCE(?, title) WHERE id = ? AND user_id = ?')
            .bind(b.done === undefined ? null : (b.done ? 1 : 0), b.title ?? null, id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').bind(id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
      }

      /* ---- documents + analysis ---- */
      if (path === '/api/documents' && method === 'POST') {
        const b = await body();
        const text = String(b.text || '');
        if (text.trim().length < 80) return json({ error: 'text-too-short' }, 400);
        if (text.length > 120000) return json({ error: 'text-too-long' }, 413);
        let caseId = b.case_id || null;
        if (caseId) {
          const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND user_id = ?').bind(caseId, user.id).first();
          if (!owned) caseId = null;
        }
        const result = await analyze(env, text, b.lang === 'en' ? 'en' : 'ar');
        const docId = uid('doc');
        const analysisId = uid('ana');
        await env.DB.prepare('INSERT INTO documents (id, user_id, case_id, name, mime, chars, text, created_at) VALUES (?,?,?,?,?,?,?,?)')
          .bind(docId, user.id, caseId, String(b.name || 'document').slice(0, 160), String(b.mime || '').slice(0, 80), text.length, text.slice(0, 100000), now()).run();
        await env.DB.prepare('INSERT INTO analyses (id, user_id, document_id, summary, summary_mode, clauses, high, medium, low, entities, stats, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(analysisId, user.id, docId, result.summary, result.summary_mode, result.clauses, result.counts.high, result.counts.medium, result.counts.low, JSON.stringify(result.entities), JSON.stringify(result.stats), now()).run();
        for (const f of result.flags) {
          await env.DB.prepare('INSERT INTO findings (id, user_id, analysis_id, rule, severity, title, reason, questions, clause_index, clause_text) VALUES (?,?,?,?,?,?,?,?,?,?)')
            .bind(uid('fnd'), user.id, analysisId, f.rule, f.severity, f.title, f.reason, JSON.stringify(f.questions || []), f.clause ? f.clause.i : null, f.clause ? f.clause.text.slice(0, 1200) : null).run();
        }
        return json({ document: { id: docId, name: b.name || 'document', chars: text.length, case_id: caseId }, analysis: { id: analysisId, ...result } }, 201);
      }
      if (path.startsWith('/api/documents/')) {
        const id = path.split('/')[3];
        if (method === 'PATCH') {
          const b = await body();
          let caseId = b.case_id || null;
          if (caseId) {
            const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND user_id = ?').bind(caseId, user.id).first();
            if (!owned) return json({ error: 'not-found' }, 404);
          }
          const res = await env.DB.prepare('UPDATE documents SET case_id = ?, name = COALESCE(?, name) WHERE id = ? AND user_id = ?')
            .bind(caseId, b.name ?? null, id, user.id).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'GET') {
          const doc = await env.DB.prepare('SELECT id, case_id, name, mime, chars, text, created_at FROM documents WHERE id = ? AND user_id = ?').bind(id, user.id).first();
          if (!doc) return json({ error: 'not-found' }, 404);
          const ana = await env.DB.prepare('SELECT * FROM analyses WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC').bind(id, user.id).first();
          const findings = ana ? (await env.DB.prepare('SELECT * FROM findings WHERE analysis_id = ? AND user_id = ?').bind(ana.id, user.id).all()).results : [];
          return json({ document: doc, analysis: ana, findings });
        }
        if (method === 'DELETE') {
          const ana = await env.DB.prepare('SELECT id FROM analyses WHERE document_id = ? AND user_id = ?').bind(id, user.id).all();
          for (const a of ana.results || []) {
            await env.DB.prepare('DELETE FROM findings WHERE analysis_id = ? AND user_id = ?').bind(a.id, user.id).run();
          }
          await env.DB.prepare('DELETE FROM analyses WHERE document_id = ? AND user_id = ?').bind(id, user.id).run();
          await env.DB.prepare('DELETE FROM documents WHERE id = ? AND user_id = ?').bind(id, user.id).run();
          return json({ ok: true });
        }
      }

      /* ---- corpus search + ask + search log ---- */
      if (path === '/api/search') {
        return json(search(url.searchParams.get('q') || '', {
          category: url.searchParams.get('category') || 'all',
          doc: url.searchParams.get('doc') || 'all',
          limit: url.searchParams.get('limit') || '12',
          offset: url.searchParams.get('offset') || '0',
        }));
      }
      if (path === '/api/searches' && method === 'POST') {
        const b = await body();
        const q = String(b.q || '').trim().slice(0, 300);
        if (q) await env.DB.prepare('INSERT INTO searches (id, user_id, q, results, created_at) VALUES (?,?,?,?,?)')
          .bind(uid('sch'), user.id, q, parseInt(b.results || 0, 10) || 0, now()).run();
        return json({ ok: true });
      }
      if (path === '/api/ask' && method === 'POST') {
        const b = await body();
        if (!b.question || String(b.question).length > 800) return json({ error: 'bad-question' }, 400);
        const answer = await ask(env, b.question, b.lang === 'en' ? 'en' : 'ar', b.mode === 'open' ? 'open' : 'grounded');
        await env.DB.prepare('INSERT INTO searches (id, user_id, q, results, created_at) VALUES (?,?,?,?,?)')
          .bind(uid('sch'), user.id, String(b.question).slice(0, 300), (answer.citations || []).length, now()).run();
        return json(answer);
      }

      /* ---- admin ---- */
      if (path === '/api/admin/users' && method === 'GET') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const rows = await env.DB.prepare('SELECT id, email, name, role, created_at, last_login_at FROM users ORDER BY created_at ASC').all();
        return json({ users: rows.results || [] });
      }
      if (path.startsWith('/api/admin/users/') && method === 'PATCH') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const id = path.split('/')[4];
        const b = await body();
        if (!['admin', 'lawyer', 'researcher'].includes(b.role)) return json({ error: 'bad-role' }, 400);
        await env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(b.role, id).run();
        return json({ ok: true });
      }

      if (path.startsWith('/api/')) return json({ error: 'not-found' }, 404);
    } catch (e) {
      return json({ error: 'server', message: String((e && e.message) || e).slice(0, 300) }, 500);
    }
    if (env && env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
