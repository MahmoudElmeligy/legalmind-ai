// LegalMind AI — Worker: auth, per-account data in D1, corpus retrieval, analysis.
import { meta, search, ask, analyze, templateText, compareToTemplate, splitClauses, diffDocuments } from './legal.js';
import { hashPassword, verifyPassword, sha256, randomToken, sessionCookie, clearCookie, readCookie, validEmail, SESSION_COOKIE, SESSION_DAYS } from './auth.js';
import { randomHex, deriveKeyFromPassword, deriveSessionKey, newDek, importDek, aesEncrypt, aesDecrypt, encText, decText, newMemberKeypair, importMemberPrivate, wrapKeyFor, unwrapKeyWith } from './auth.js';

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const uid = (p) => `${p}_${randomToken(12).replace(/[-_]/g, '').slice(0, 18)}`;

/* ------------------------------------------------------------------ security */
const SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'geolocation=(), microphone=(), camera=()',
  'content-security-policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};
function withSec(res) {
  if (!res || !res.headers) return res;
  const h = new Headers(res.headers);
  for (const k of Object.keys(SEC_HEADERS)) h.set(k, SEC_HEADERS[k]);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
const clientIp = (request) => request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
const str = (v, max) => String(v == null ? '' : v).slice(0, max);
const SHARE_STATUS = { open: ['مفتوحة', 'Open'], active: ['قيد العمل', 'In progress'], closed: ['مغلقة', 'Closed'] };
function esc2(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
function sharePageHtml(view, errorCode) {
  const head = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer"><title>LegalMind AI — مشاركة قضية</title><style>
  :root{--paper:#FCFAF3;--ink:#1B2C26;--muted:#6B7A72;--line:#DED8C8;--brass:#8A6A2F}
  *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:"Segoe UI",Tahoma,system-ui,sans-serif;line-height:1.8}
  .wrap{max-width:680px;margin:0 auto;padding:28px 20px 60px}
  .brand{font-size:13px;letter-spacing:.12em;color:var(--brass);text-transform:uppercase}
  h1{font-size:24px;margin:10px 0 4px}
  .sub{color:var(--muted);font-size:14px}
  .card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-top:18px}
  .row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line);font-size:15px}
  .row:last-child{border-bottom:0}
  .k{color:var(--muted);font-size:13px}
  .note{font-size:13px;color:var(--muted);margin-top:16px}
  .bad{background:#FBEDEA;border-color:#E4B4A8}
  </style></head><body><div class="wrap"><div class="brand">LegalMind AI</div>`;
  if (!view) {
    const msg = errorCode === 'expired' ? 'انتهت صلاحية هذا الرابط.' : 'هذا الرابط غير صالح أو تم إلغاؤه.';
    return `${head}<h1>${esc2(msg)}</h1><p class="sub">اطلب من المحامي المسؤول رابطًا جديدًا إن كنت تحتاجه.</p><div class="card note">هذه الصفحة لا تعرض أي بيانات عن أي قضية.</div></div></body></html>`;
  }
  const st = SHARE_STATUS[view.status] || [view.status || '', view.status || ''];
  return `${head}<h1>${esc2(view.title)}</h1><p class="sub">صفحة مشاركة للقراءة فقط، تُنشئها الجهة القانونية المسؤولة عن القضية.</p>
  <div class="card">
    <div class="row"><span class="k">الحالة</span><span>${esc2(st[0])}</span></div>
    ${view.client_name ? `<div class="row"><span class="k">العميل</span><span>${esc2(view.client_name)}</span></div>` : ''}
    ${view.matter ? `<div class="row"><span class="k">نوع المسألة</span><span>${esc2(view.matter)}</span></div>` : ''}
    ${view.due_at ? `<div class="row"><span class="k">أقرب موعد</span><span>${esc2(view.due_at)}</span></div>` : ''}
    <div class="row"><span class="k">عدد المستندات في القضية</span><span>${esc2(String(view.document_count))}</span></div>
    <div class="row"><span class="k">الرابط صالح حتى</span><span>${esc2(String(view.expires_at).replace('T', ' ').slice(0, 16))}</span></div>
  </div>
  <p class="note">هذه الصفحة تعرض بيانات القضية فقط. لا تعرض نصوص المستندات ولا أسماءها، ولا أي قضية أو عميل آخر، ولا يمكن التعديل من هنا. لإيقاف المشاركة يلغي المحامي الرابط فيُغلق فورًا.</p>
  </div></body></html>`;
}

const ENC_PREFIX = 'v1:';
async function encD(dek, text) {
  if (!dek || text == null || text === '') return text == null ? '' : String(text);
  return ENC_PREFIX + await encText(dek, String(text));
}
async function decD(dek, text) {
  if (text == null) return '';
  const v = String(text);
  if (!v.startsWith(ENC_PREFIX)) return v;
  if (!dek) return '';
  try { return await decText(dek, v.slice(ENC_PREFIX.length)); } catch (e) { return ''; }
}

async function audit(env, userId, action, targetType, targetId, meta) {
  try {
    await env.DB.prepare('INSERT INTO audit_log (id, user_id, ts, action, target_type, target_id, meta) VALUES (?,?,?,?,?,?,?)')
      .bind(uid('aud'), userId, now(), action, targetType || null, targetId || null, meta ? String(meta).slice(0, 200) : null).run();
  } catch (e) { /* logging must never break the request */ }
}


/* country / city / region only: never the raw IP */
function geoOf(request) {
  const cf = (request && request.cf) || {};
  const clean = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
  return { country: clean(cf.country, 2), city: clean(cf.city, 64), region: clean(cf.region, 64) };
}

function originOk(request) {
  const method = request.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('origin') || '';
  const host = request.headers.get('host') || new URL(request.url).host;
  if (!origin) {
    const ref = request.headers.get('referer') || '';
    if (!ref) return false;
    try { return new URL(ref).host === host; } catch (e) { return false; }
  }
  try { return new URL(origin).host === host; } catch (e) { return false; }
}

async function rateLimit(env, key, limit, windowSec) {
  const nowSec = Math.floor(Date.now() / 1000);
  try {
    const row = await env.DB.prepare('SELECT window_start, count FROM rate_limits WHERE key = ?').bind(key).first();
    if (!row || nowSec - row.window_start >= windowSec) {
      await env.DB.prepare('INSERT INTO rate_limits (key, window_start, count) VALUES (?,?,1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1')
        .bind(key, nowSec).run();
      return { ok: true, remaining: limit - 1 };
    }
    if (row.count >= limit) return { ok: false, retry: Math.max(1, windowSec - (nowSec - row.window_start)) };
    await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run();
    return { ok: true, remaining: limit - row.count - 1 };
  } catch (e) {
    return { ok: true, degraded: true };
  }
}
async function tooMany(env, key, limit, windowSec) {
  const r = await rateLimit(env, key, limit, windowSec);
  if (r.ok) return null;
  return json({ error: 'rate-limited', retry_after: r.retry }, 429, { 'retry-after': String(r.retry) });
}

const FAIL_LIMIT = 5;
const FAIL_WINDOW = 15 * 60;
const LOCK_SECONDS = 15 * 60;
async function loginBlocked(env, key) {
  try {
    const row = await env.DB.prepare('SELECT count, first_at, locked_until FROM login_failures WHERE key = ?').bind(key).first();
    if (!row) return 0;
    const nowSec = Math.floor(Date.now() / 1000);
    if (row.locked_until && row.locked_until > nowSec) return row.locked_until - nowSec;
    return 0;
  } catch (e) { return 0; }
}
async function recordFailure(env, key) {
  const nowSec = Math.floor(Date.now() / 1000);
  try {
    const row = await env.DB.prepare('SELECT count, first_at FROM login_failures WHERE key = ?').bind(key).first();
    if (!row || nowSec - row.first_at > FAIL_WINDOW) {
      await env.DB.prepare('INSERT INTO login_failures (key, count, first_at, locked_until) VALUES (?,1,?,NULL) ON CONFLICT(key) DO UPDATE SET count = 1, first_at = excluded.first_at, locked_until = NULL')
        .bind(key, nowSec).run();
      return;
    }
    const count = row.count + 1;
    const lock = count >= FAIL_LIMIT ? nowSec + LOCK_SECONDS : null;
    await env.DB.prepare('UPDATE login_failures SET count = ?, locked_until = ? WHERE key = ?').bind(count, lock, key).run();
  } catch (e) {}
}
async function clearFailures(env, key) {
  try { await env.DB.prepare('DELETE FROM login_failures WHERE key = ?').bind(key).run(); } catch (e) {}
}

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ auth helpers */
async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const hash = await sha256(token);
  const row = await env.DB.prepare(
    'SELECT u.id, u.email, u.name, u.role, u.enc_salt, u.dek_pw, u.pub_key, u.priv_pw, u.priv_sess, u.active_ws, u.disabled_at, s.expires_at, s.dek_sess FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(hash).first();
  if (!row) return null;
  if (row.disabled_at) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  row.__token = token;
  if (row.expires_at < now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  return row;
}

async function startSession(env, user, request, dekRaw) {
  const token = randomToken(32);
  const hash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  let dekSess = null;
  if (dekRaw) {
    const sk = await deriveSessionKey(token);
    dekSess = await aesEncrypt(sk, dekRaw);
  }
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent, dek_sess) VALUES (?,?,?,?,?,?)')
    .bind(hash, user.id, now(), expires, (request.headers.get('User-Agent') || '').slice(0, 180), dekSess).run();
  return token;
}

/* ---- workspaces: membership, roles, and the shared workspace key ---- */
const ROLE_WRITE = new Set(['owner', 'admin', 'lawyer']);
async function membershipOf(env, userId, wsId) {
  if (!wsId) return null;
  return env.DB.prepare('SELECT workspace_id, user_id, role, wkey_enc FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND removed_at IS NULL').bind(wsId, userId).first();
}
async function personalWs(env, user) {
  const row = await env.DB.prepare('SELECT id FROM workspaces WHERE owner_user_id = ? ORDER BY created_at ASC').bind(user.id).first();
  return row ? row.id : null;
}
async function activeWs(env, user) {
  const wanted = user.active_ws || null;
  let m = wanted ? await membershipOf(env, user.id, wanted) : null;
  if (!m) {
    const pid = await personalWs(env, user);
    m = pid ? await membershipOf(env, user.id, pid) : null;
  }
  return m;
}
/* the member's private key, unlocked for this session only */
async function memberPriv(user) {
  if (!user || !user.priv_sess || !user.__token) return null;
  try {
    const sk = await deriveSessionKey(user.__token);
    const raw = await aesDecrypt(sk, user.priv_sess);
    return await importMemberPrivate(new TextDecoder().decode(raw));
  } catch (e) {
    return null;
  }
}

/* the workspace key for the signed-in member: RSA-wrapped per member, unwrapped with their session private key */
async function memberWsKey(env, user, membership) {
  try {
    if (!membership) return null;
    const priv = await memberPriv(user);
    if (!priv) return null;
    if (membership.wkey_enc) {
      try {
        const raw = await unwrapKeyWith(priv, membership.wkey_enc);
        return await importDek(raw);
      } catch (e) {
        return null;
      }
    }
    if (membership.role !== 'owner' && membership.role !== 'admin') return null;
    if (!user.pub_key) return null;
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await wrapKeyFor(user.pub_key, raw);
    await env.DB.prepare('UPDATE workspace_members SET wkey_enc = ? WHERE workspace_id = ? AND user_id = ?').bind(wrapped, membership.workspace_id, membership.user_id).run();
    return await importDek(raw);
  } catch (e) {
    try { globalThis.__keyErr = String((e && e.message) || e); } catch (e2) {}
    return null;
  }
}

/* give every member without a wrapped workspace key one, using their public key */
async function handoffKeys(env, user, membership) {
  try { return await handoffKeysInner(env, user, membership); } catch (e) { try { globalThis.__keyErr = 'handoff: ' + String((e && e.message) || e); } catch (e2) {} }
}
async function handoffKeysInner(env, user, membership) {
  if (!membership || (membership.role !== 'owner' && membership.role !== 'admin')) return;
  const priv = await memberPriv(user);
  if (!priv) return;
  let raw = null;
  if (membership.wkey_enc) {
    try { raw = await unwrapKeyWith(priv, membership.wkey_enc); } catch (e) { return; }
  } else {
    raw = crypto.getRandomValues(new Uint8Array(32));
    try {
      const selfWrapped = await wrapKeyFor(user.pub_key, raw);
      await env.DB.prepare('UPDATE workspace_members SET wkey_enc = ? WHERE workspace_id = ? AND user_id = ?').bind(selfWrapped, membership.workspace_id, membership.user_id).run();
    } catch (e) { return; }
  }
  const pending = await env.DB.prepare("SELECT m.user_id, u.pub_key FROM workspace_members m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? AND m.removed_at IS NULL AND m.wkey_enc IS NULL AND u.pub_key IS NOT NULL").bind(membership.workspace_id).all();
  for (const row of pending.results || []) {
    try {
      const wrapped = await wrapKeyFor(row.pub_key, raw);
      await env.DB.prepare('UPDATE workspace_members SET wkey_enc = ? WHERE workspace_id = ? AND user_id = ?').bind(wrapped, membership.workspace_id, row.user_id).run();
    } catch (e) { /* one member failing must not block the others */ }
  }
}
/* the workspace key for the signed-in member, unwrapping with their private key if needed */


/* the account's document key, unwrapped from the live session */
async function userDek(user) {
  if (!user || !user.dek_sess || !user.__token) return null;
  try {
    const sk = await deriveSessionKey(user.__token);
    const raw = await aesDecrypt(sk, user.dek_sess);
    return await importDek(raw);
  } catch (e) {
    return null;
  }
}

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });
const changed = (res) => (res && res.meta && typeof res.meta.changes === 'number') ? res.meta.changes : 0;

/* ------------------------------------------------------------------ workspace read */
async function workspace(env, user) {
  const wm = await activeWs(env, user);
  const W = wm ? wm.workspace_id : '__none__';
  const [clients, cases, tasks, documents, analyses, searches] = await Promise.all([
    env.DB.prepare('SELECT * FROM clients WHERE workspace_id = ? ORDER BY created_at DESC').bind(W).all(),
    env.DB.prepare('SELECT * FROM cases WHERE workspace_id = ? ORDER BY opened_at DESC').bind(W).all(),
    env.DB.prepare('SELECT * FROM tasks WHERE workspace_id = ? ORDER BY created_at ASC').bind(W).all(),
    env.DB.prepare('SELECT id, case_id, name, mime, chars, created_at FROM documents WHERE workspace_id = ? ORDER BY created_at DESC').bind(W).all(),
    env.DB.prepare('SELECT a.id, a.document_id, a.summary, a.summary_mode, a.clauses, a.high, a.medium, a.low, a.entities, a.stats, a.created_at FROM analyses a JOIN documents d ON d.id = a.document_id WHERE d.workspace_id = ? ORDER BY a.created_at DESC').bind(W).all(),
    env.DB.prepare('SELECT q, results, created_at FROM searches WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 40').bind(W).all(),
  ]);
  const dek = await userDek(user);
  const analysisRows = [];
  for (const a of analyses.results || []) {
    analysisRows.push({ ...a, summary: await decD(dek, a.summary) });
  }
  const analysisByDoc = {};
  for (const a of analysisRows) analysisByDoc[a.document_id] = a;
  return {
    user: publicUser(user),
    ws_role: wm ? wm.role : null,
    clients: clients.results || [],
    cases: (cases.results || []).map((c) => ({ ...c, tasks: (tasks.results || []).filter((t) => t.case_id === c.id) })),
    tasks: tasks.results || [],
    documents: (documents.results || []).map((d) => ({ ...d, analysis: analysisByDoc[d.id] || null })),
    analyses: analysisRows,
    searches: await Promise.all((searches.results || []).map(async (r) => ({ ...r, q: await decD(dek, r.q) }))),
  };
}

async function analytics(env, user) {
  const wm = await activeWs(env, user);
  const W = wm ? wm.workspace_id : '__none__';
  const one = async (sql, ...args) => (await env.DB.prepare(sql).bind(W, ...args).first()) || {};
  const docs = await one('SELECT COUNT(*) AS n FROM documents WHERE workspace_id = ?');
  const cases = await one('SELECT COUNT(*) AS n FROM cases WHERE workspace_id = ?');
  const openCases = await one("SELECT COUNT(*) AS n FROM cases WHERE workspace_id = ? AND status != 'closed'");
  const findings = await one('SELECT SUM(high) AS high, SUM(medium) AS medium, SUM(low) AS low FROM analyses WHERE document_id IN (SELECT id FROM documents WHERE workspace_id = ?)');
  const searches = await one('SELECT COUNT(*) AS n FROM searches WHERE workspace_id = ?');
  const byStatus = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM cases WHERE workspace_id = ? GROUP BY status').bind(W).all();
  const byDay = await env.DB.prepare(
    "SELECT substr(created_at,1,10) AS day, COUNT(*) AS n FROM searches WHERE workspace_id = ? AND created_at >= ? GROUP BY day"
  ).bind(W, new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).all();
  const topicRows = await env.DB.prepare(
    "SELECT COALESCE(q_hash, q) AS k, COUNT(*) AS n, MIN(q) AS sample FROM searches WHERE workspace_id = ? GROUP BY COALESCE(q_hash, q) ORDER BY n DESC LIMIT 6"
  ).bind(W).all();
  const dekA = await userDek(user);
  const topics = { results: [] };
  for (const row of topicRows.results || []) topics.results.push({ q: await decD(dekA, row.sample), n: row.n });
  const avgMs = await env.DB.prepare("SELECT AVG(CAST(json_extract(stats, '$.ms') AS INTEGER)) AS ms FROM analyses WHERE document_id IN (SELECT id FROM documents WHERE workspace_id = ?)").bind(W).first();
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
    let res;
    try {
      res = await route(request, env);
    } catch (e) {
      console.error('unhandled', (e && e.message) || e);
      res = json({ error: 'server' }, 500);
    }
    const out = withSec(res);
    try {
      const u = new URL(request.url);
      if (u.pathname === '/admin' || u.pathname.startsWith('/api/admin')) {
        out.headers.set('x-robots-tag', 'noindex, nofollow, noarchive');
        out.headers.set('cache-control', 'no-store');
      }
    } catch (e) { /* header hardening must never break a response */ }
    return out;
  },
};

/* create the session, unlock the account key from the password, refresh the place we saw it from */
async function establishSession(env, request, row, password) {
    const signinGeo = geoOf(request);
    await env.DB.prepare('UPDATE users SET last_login_at = ?, last_country = ?, last_city = ?, last_region = ? WHERE id = ?')
      .bind(now(), signinGeo.country, signinGeo.city, signinGeo.region, row.id).run();
    let dekRaw = null;
    try {
      if (row.enc_salt && row.dek_pw) {
        const kek = await deriveKeyFromPassword(String(password), row.enc_salt);
        dekRaw = await aesDecrypt(kek, row.dek_pw);
      } else {
        const encSalt = randomHex(16);
        dekRaw = newDek();
        const kek = await deriveKeyFromPassword(String(password), encSalt);
        const dekPw = await aesEncrypt(kek, dekRaw);
        await env.DB.prepare('UPDATE users SET enc_salt = ?, dek_pw = ? WHERE id = ?').bind(encSalt, dekPw, row.id).run();
      }
    } catch (e) {
      dekRaw = null;
    }
    const token = await startSession(env, row, request, dekRaw);
    try {
      if (!row.pub_key) {
        const kp = await newMemberKeypair();
        const kek2 = await deriveKeyFromPassword(String(password), row.enc_salt || randomHex(16));
        const privPw = await aesEncrypt(kek2, new TextEncoder().encode(kp.priv));
        const sk2 = await deriveSessionKey(token);
        const privSess = await aesEncrypt(sk2, new TextEncoder().encode(kp.priv));
        await env.DB.prepare('UPDATE users SET pub_key = ?, priv_pw = ?, priv_sess = ? WHERE id = ?').bind(kp.pub, privPw, privSess, row.id).run();
      } else {
        const sk3 = await deriveSessionKey(token);
        const privPw = row.priv_pw;
        if (privPw) {
          const kek3 = await deriveKeyFromPassword(String(password), row.enc_salt || '');
          const privRaw = await aesDecrypt(kek3, privPw);
          const privSess = await aesEncrypt(sk3, privRaw);
          await env.DB.prepare('UPDATE users SET priv_sess = ? WHERE id = ?').bind(privSess, row.id).run();
        }
      }
    } catch (e) { /* key provisioning must never block sign-in */ }
  return token;
}

/* ------------------------------------------------------------------ dedicated admin entrance */
function adminPageHtml() {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">
<title>LegalMind AI — لوحة الإدارة</title>
<style>
:root{--ink:#0F1714;--panel:#16211C;--line:#27362E;--text:#EDE9DC;--muted:#9AA8A0;--brass:#C9A227;--danger:#E0775F}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(1200px 600px at 80% -10%,#1B2A22 0%,var(--ink) 60%);color:var(--text);
 font-family:"Segoe UI",Tahoma,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:28px 18px}
.card{width:100%;max-width:430px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:34px 30px 28px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.brand{display:flex;align-items:center;gap:10px;margin-bottom:22px}
.mark{width:34px;height:34px;border-radius:9px;background:linear-gradient(160deg,var(--brass),#8A6A2F);display:grid;place-items:center;color:#1a1206;font-weight:700}
.brand b{font-size:15px;letter-spacing:.02em}
.brand span{display:block;font-size:11.5px;color:var(--muted);letter-spacing:.12em;text-transform:uppercase}
h1{font-size:21px;margin:0 0 6px;font-weight:600}
p.lead{margin:0 0 22px;color:var(--muted);font-size:13.5px;line-height:1.8}
label{display:block;font-size:12px;color:var(--muted);margin:14px 0 6px;letter-spacing:.03em}
input{width:100%;padding:12px 14px;border-radius:11px;border:1px solid var(--line);background:#101915;color:var(--text);font-size:14.5px;font-family:inherit}
input:focus{outline:none;border-color:var(--brass);box-shadow:0 0 0 3px rgba(201,162,39,.15)}
button{width:100%;margin-top:22px;padding:13px;border:0;border-radius:11px;background:var(--brass);color:#171104;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}
button:disabled{opacity:.55;cursor:default}
.err{margin-top:16px;padding:11px 13px;border-radius:10px;background:rgba(224,119,95,.12);border:1px solid rgba(224,119,95,.35);color:#F3C4B8;font-size:13px;display:none;line-height:1.7}
.foot{margin-top:22px;color:var(--muted);font-size:11.5px;line-height:1.8;border-top:1px solid var(--line);padding-top:14px}
.foot a{color:var(--muted)}
</style></head><body>
<div class="card">
  <div class="brand"><div class="mark">ع</div><div><b>LegalMind AI</b><span>Admin</span></div></div>
  <h1>لوحة الإدارة</h1>
  <p class="lead">دخول مخصّص لمشرفي المنصة فقط. الحسابات العادية تُرفض هنا حتى لو كانت كلمة المرور صحيحة.</p>
  <form id="f" autocomplete="off">
    <label for="e">البريد الإلكتروني</label>
    <input id="e" type="email" dir="ltr" autocomplete="username" required>
    <label for="p">كلمة المرور</label>
    <input id="p" type="password" dir="ltr" autocomplete="current-password" required>
    <label for="c">رمز التهيئة <span style="opacity:.6">(مرة واحدة، للحساب الذي يُرقّى إلى مشرف)</span></label>
    <input id="c" type="text" dir="ltr" autocomplete="one-time-code" placeholder="اتركه فارغًا إن كان حسابك مشرفًا بالفعل">
    <button id="go" type="submit">دخول</button>
  </form>
  <div class="err" id="err"></div>
  <div class="foot">تُسجَّل محاولات الدخول وتُحدَّد سرعتها كما في تسجيل الدخول العادي. هذه الصفحة غير مفهرسة.<br><a href="/">العودة إلى المنصة</a></div>
</div>
<script src="/admin.js?v=20261216n" defer></script>
</body></html>`;
}

async function route(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const body = async () => { try { return await request.json(); } catch (e) { return {}; } };
    if (!originOk(request)) return json({ error: 'bad-origin' }, 403);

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
        const limited = await tooMany(env, 'signup:' + clientIp(request), 5, 3600);
        if (limited) return limited;
        const { email, password, name } = await body();
        if (String(email || '').length > 254 || !validEmail(email)) return json({ error: 'invalid-email' }, 400);
        if (String(password || '').length < 8) return json({ error: 'weak-password' }, 400);
        if (String(password || '').length > 200) return json({ error: 'password-too-long' }, 400);
        if (!String(name || '').trim()) return json({ error: 'missing-name' }, 400);
        if (String(name || '').length > 80) return json({ error: 'name-too-long' }, 400);
        const norm = String(email).trim().toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(norm).first();
        if (existing) return json({ error: 'email-taken' }, 409);
        const user = { id: uid('usr'), email: norm, name: String(name).trim().slice(0, 80), role: 'lawyer' };
        const encSalt = randomHex(16);
        const dekRaw = newDek();
        const kek = await deriveKeyFromPassword(String(password), encSalt);
        const dekPw = await aesEncrypt(kek, dekRaw);
        const geo = geoOf(request);
        await env.DB.prepare('INSERT INTO users (id, email, name, role, password_hash, created_at, enc_salt, dek_pw, signup_country, signup_city, signup_region) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
          .bind(user.id, user.email, user.name, user.role, await hashPassword(String(password)), now(), encSalt, dekPw, geo.country, geo.city, geo.region).run();
        const token = await startSession(env, user, request, dekRaw);
        try {
          const kp = await newMemberKeypair();
          const kekS = await deriveKeyFromPassword(String(password), encSalt);
          const privPw = await aesEncrypt(kekS, new TextEncoder().encode(kp.priv));
          const skS = await deriveSessionKey(token);
          const privSess = await aesEncrypt(skS, new TextEncoder().encode(kp.priv));
          await env.DB.prepare('UPDATE users SET pub_key = ?, priv_pw = ?, priv_sess = ? WHERE id = ?').bind(kp.pub, privPw, privSess, user.id).run();
        } catch (e) { /* key provisioning must never block signup */ }
        try {
          const wsId = uid('ws');
          await env.DB.prepare('INSERT INTO workspaces (id, name, owner_user_id, created_at) VALUES (?,?,?,?)').bind(wsId, (user.name || 'مساحة العمل') + ' — مساحة العمل', user.id, now()).run();
          await env.DB.prepare("INSERT INTO workspace_members (workspace_id, user_id, role, wkey_enc, joined_at) VALUES (?,?,'owner',NULL,?)").bind(wsId, user.id, now()).run();
          await env.DB.prepare('UPDATE users SET active_ws = ? WHERE id = ?').bind(wsId, user.id).run();
        } catch (e) { /* workspace provisioning must never block signup */ }
        await audit(env, user.id, 'account.create', 'user', user.id);
        return json({ user: publicUser(user) }, 201, { 'set-cookie': sessionCookie(token) });
      }
      if (path === '/api/auth/signin' && method === 'POST') {
        const ip = clientIp(request);
        const limited = await tooMany(env, 'signin:' + ip, 20, 900);
        if (limited) return limited;
        const { email, password } = await body();
        const norm = String(email || '').trim().toLowerCase().slice(0, 254);
        const failKey = 'fail:' + ip + ':' + norm;
        const blocked = await loginBlocked(env, failKey);
        if (blocked) return json({ error: 'too-many-attempts', retry_after: blocked }, 429, { 'retry-after': String(blocked) });
        const row = norm ? await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(norm).first() : null;
        if (!row || String(password || '').length > 200 || !(await verifyPassword(String(password || ''), row.password_hash))) {
          await recordFailure(env, failKey);
          return json({ error: 'bad-credentials' }, 401);
        }
        if (row.disabled_at) return json({ error: 'account-disabled' }, 403);
        await clearFailures(env, failKey);
        const token = await establishSession(env, request, row, String(password || ''));
        await audit(env, row.id, 'auth.signin', 'user', row.id);
        return json({ user: publicUser(row) }, 200, { 'set-cookie': sessionCookie(token) });
      }
      if (path === '/api/admin/signin' && method === 'POST') {
        /* dedicated admin entrance: same password check, same session, but only platform admins get in */
        const ip = clientIp(request);
        const limited = await tooMany(env, 'admin-signin:' + ip, 10, 900);
        if (limited) return limited;
        const b = await body();
        const norm = String(b.email || '').trim().toLowerCase().slice(0, 254);
        const failKey = 'fail:admin:' + ip + ':' + norm;
        const blocked = await loginBlocked(env, failKey);
        if (blocked) return json({ error: 'too-many-attempts', retry_after: blocked }, 429, { 'retry-after': String(blocked) });
        const row = norm ? await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(norm).first() : null;
        if (!row || String(b.password || '').length > 200 || !(await verifyPassword(String(b.password || ''), row.password_hash))) {
          await recordFailure(env, failKey);
          return json({ error: 'bad-credentials' }, 401);
        }
        if (row.disabled_at) return json({ error: 'account-disabled' }, 403);
        if (row.role !== 'admin') {
          /* one-time elevation: the setup code proves the person is the one being promoted */
          const code = String(b.code || '').trim().toUpperCase().replace(/\s+/g, '');
          if (!code) {
            await recordFailure(env, failKey);
            return json({ error: 'not-admin' }, 403);
          }
          const rec = await env.DB.prepare('SELECT id, expires_at, used_at FROM admin_setup_codes WHERE code_hash = ?').bind(await sha256(code)).first();
          if (!rec || rec.used_at || String(rec.expires_at) <= now()) {
            await recordFailure(env, failKey);
            return json({ error: 'bad-code' }, 403);
          }
          await env.DB.prepare('UPDATE admin_setup_codes SET used_at = ?, used_by = ? WHERE id = ?').bind(now(), row.id, rec.id).run();
          await env.DB.prepare("UPDATE users SET role = 'admin' WHERE id = ?").bind(row.id).run();
          await audit(env, row.id, 'admin.elevate', 'user', row.id, 'setup-code');
          row.role = 'admin';
        }
        await clearFailures(env, failKey);
        const token = await establishSession(env, request, row, String(b.password || ''));
        await audit(env, row.id, 'auth.signin', 'user', row.id, 'admin-console');
        return json({ ok: true, user: publicUser(row) }, 200, { 'set-cookie': sessionCookie(token) });
      }
      if ((path === '/admin' || path === '/admin/') && method === 'GET') {
        const limitedPage = await tooMany(env, 'admin-page:' + clientIp(request), 120, 600);
        if (limitedPage) return limitedPage;
        return new Response(adminPageHtml(), {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow, noarchive', 'referrer-policy': 'no-referrer' },
        });
      }
      if (path === '/api/auth/signout' && method === 'POST') {
        const token = readCookie(request, SESSION_COOKIE);
        if (token) {
          const sess = await env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash = ?').bind(await sha256(token)).first();
          await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
          if (sess && sess.user_id) await audit(env, sess.user_id, 'auth.signout', 'user', sess.user_id);
        }
        return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
      }

      /* ---- public, signed-out case share (no session, no other data) ---- */
      if (path.startsWith('/share/') || path.startsWith('/api/public/case/')) {
        const raw = decodeURIComponent((path.split('/')[path.startsWith('/share/') ? 2 : 4] || '').trim());
        const wantsJson = path.startsWith('/api/public/');
        const denied = (msg, code) => (wantsJson
          ? json({ error: msg }, code, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' })
          : new Response(sharePageHtml(null, msg), { status: code, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } }));
        if (!/^[a-f0-9]{64}$/.test(raw)) return denied('not-found', 404);
        const limited = await tooMany(env, 'share:' + clientIp(request), 120, 600);
        if (limited) return denied('too-many-requests', 429);
        const hash = await sha256(raw);
        const link = await env.DB.prepare('SELECT id, user_id, case_id, expires_at, revoked_at FROM share_links WHERE token_hash = ?').bind(hash).first();
        if (!link || link.revoked_at) return denied('not-found', 404);
        if (String(link.expires_at) <= now()) return denied('expired', 410);
        const row = await env.DB.prepare('SELECT c.title, c.status, c.matter, c.due_at, c.opened_at, cl.name AS client_name FROM cases c LEFT JOIN clients cl ON cl.id = c.client_id WHERE c.id = ?').bind(link.case_id).first();
        if (!row) return denied('not-found', 404);
        const counts = await env.DB.prepare('SELECT count(*) AS n FROM documents WHERE case_id = ? AND user_id = ?').bind(link.case_id, link.user_id).first();
        await env.DB.prepare('UPDATE share_links SET visits = visits + 1, last_visit_at = ? WHERE id = ?').bind(now(), link.id).run();
        const view = {
          title: row.title, status: row.status, matter: row.matter, due_at: row.due_at, opened_at: row.opened_at,
          client_name: row.client_name || null, document_count: (counts && counts.n) || 0,
          expires_at: link.expires_at,
        };
        if (wantsJson) return json({ share: view }, 200, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
        return new Response(sharePageHtml(view, null), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } });
      }

      /* ---- static assets are served before any session check ---- */
      if (!path.startsWith('/api/')) {
        if (env && env.ASSETS) return env.ASSETS.fetch(request);
        return new Response('Not found', { status: 404 });
      }

      /* ---- everything below needs a session ---- */
      const user = await currentUser(request, env);
      if (!user) return json({ error: 'unauthorized' }, 401);
      const __wsRow = await activeWs(env, user);
      const WID = __wsRow ? __wsRow.workspace_id : '__none__';

      if (path === '/api/me' && method === 'GET') {
        const dk = await userDek(user);
        return json({ user: publicUser(user), enc: { sess: !!user.dek_sess, dek: !!dk } });
      }
      if (path === '/api/me' && method === 'DELETE') {
        const admins = await env.DB.prepare("SELECT count(*) AS n FROM users WHERE role = 'admin'").first();
        if (user.role === 'admin' && ((admins && admins.n) || 0) <= 1) return json({ error: 'last-admin' }, 409);
        for (const table of ['findings', 'analyses', 'documents', 'tasks', 'cases', 'clients', 'searches', 'sessions', 'audit_log', 'memos', 'share_links']) {
          await env.DB.prepare('DELETE FROM ' + table + ' WHERE user_id = ?').bind(user.id).run();
        }
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
        return json({ deleted: true }, 200, { 'set-cookie': clearCookie() });
      }
      if (path === '/api/audit') {
        const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50)));
        const rows = await env.DB.prepare('SELECT ts, action, target_type, target_id, meta FROM audit_log WHERE user_id = ? ORDER BY ts DESC LIMIT ?').bind(user.id, limit).all();
        return json({ events: rows.results || [] });
      }
      if (path === '/api/workspace') {
        const wsmW = await activeWs(env, user);
        if (wsmW) await handoffKeys(env, user, wsmW);
        return json(await workspace(env, user));
      }
      if (path === '/api/analytics') return json(await analytics(env, user));

      if (path === '/api/shares' && method === 'GET') {
        const rows = await env.DB.prepare('SELECT s.id, s.case_id, s.created_at, s.expires_at, s.revoked_at, s.visits, s.last_visit_at, c.title AS case_title FROM share_links s LEFT JOIN cases c ON c.id = s.case_id WHERE s.workspace_id = ? ORDER BY s.created_at DESC LIMIT 100').bind(WID).all();
        return json({ shares: rows.results || [] });
      }
      if (path.startsWith('/api/shares/') && method === 'DELETE') {
        const sid = path.split('/')[3];
        const res = await env.DB.prepare('UPDATE share_links SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL').bind(now(), sid, user.id).run();
        if (!changed(res)) return json({ error: 'not-found' }, 404);
        await audit(env, user.id, 'share.revoke', 'share', sid);
        return json({ ok: true });
      }
      if (path === '/api/team' && method === 'GET') {
        const m = await activeWs(env, user);
        if (!m) return json({ error: 'no-workspace' }, 409);
        await handoffKeys(env, user, m);
        const ws = await env.DB.prepare('SELECT id, name, owner_user_id, created_at, rotation_state, rotation_cursor, rotation_total FROM workspaces WHERE id = ?').bind(m.workspace_id).first();
        const members = await env.DB.prepare('SELECT m.user_id, m.role, m.joined_at, m.wkey_enc, u.name, u.email FROM workspace_members m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? AND m.removed_at IS NULL ORDER BY m.joined_at ASC').bind(m.workspace_id).all();
        const invites = await env.DB.prepare('SELECT id, email, role, expires_at, accepted_at FROM workspace_invites WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 50').bind(m.workspace_id).all();
        return json({
          workspace: ws ? { id: ws.id, name: ws.name, owner_user_id: ws.owner_user_id } : null,
          rotation: ws ? { state: ws.rotation_state || null, cursor: ws.rotation_cursor || null, total: ws.rotation_total || 0 } : null,
          me: { role: m.role, user_id: user.id },
          members: (members.results || []).map((x) => ({ user_id: x.user_id, name: x.name, email: x.email, role: x.role, joined_at: x.joined_at, key_ready: !!x.wkey_enc })),
          invites: invites.results || [],
          key_error: globalThis.__keyErr || null,
        });
      }
      if (path === '/api/team/invites' && method === 'POST') {
        const m = await activeWs(env, user);
        if (!m) return json({ error: 'no-workspace' }, 409);
        if (m.role !== 'owner' && m.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const b = await body();
        const email = String(b.email || '').trim().toLowerCase().slice(0, 254);
        const role = ['admin', 'lawyer', 'viewer'].includes(b.role) ? b.role : 'viewer';
        if (!validEmail(email)) return json({ error: 'invalid-email' }, 400);
        const token = randomHex(32);
        const id = uid('inv');
        const exp = new Date(Date.now() + 7 * 864e5).toISOString();
        await env.DB.prepare('INSERT INTO workspace_invites (id, workspace_id, email, role, token_hash, expires_at, created_at) VALUES (?,?,?,?,?,?,?)')
          .bind(id, m.workspace_id, email, role, await sha256(token), exp, now()).run();
        await audit(env, user.id, 'team.invite', 'workspace', m.workspace_id, email + ' ' + role);
        return json({ invite: { id, email, role, expires_at: exp, token, url: new URL(request.url).origin + '/?invite=' + token } }, 201);
      }
      if (path.startsWith('/api/team/members/') && method === 'PATCH') {
        const m = await activeWs(env, user);
        if (!m) return json({ error: 'no-workspace' }, 409);
        if (m.role !== 'owner' && m.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const targetId = path.split('/')[4];
        const b = await body();
        const role = ['admin', 'lawyer', 'viewer'].includes(b.role) ? b.role : null;
        if (!role) return json({ error: 'bad-role' }, 400);
        const target = await env.DB.prepare('SELECT user_id, role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND removed_at IS NULL').bind(m.workspace_id, targetId).first();
        if (!target) return json({ error: 'not-found' }, 404);
        if (target.role === 'owner') return json({ error: 'cannot-change-owner' }, 409);
        await env.DB.prepare('UPDATE workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?').bind(role, m.workspace_id, targetId).run();
        await audit(env, user.id, 'team.role', 'workspace', m.workspace_id, targetId + ' -> ' + role);
        return json({ ok: true, role });
      }
      if (path.startsWith('/api/team/members/') && method === 'DELETE') {
        const m = await activeWs(env, user);
        if (!m) return json({ error: 'no-workspace' }, 409);
        if (m.role !== 'owner' && m.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const targetId = path.split('/')[4];
        const target = await env.DB.prepare('SELECT user_id, role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND removed_at IS NULL').bind(m.workspace_id, targetId).first();
        if (!target) return json({ error: 'not-found' }, 404);
        if (target.role === 'owner') return json({ error: 'cannot-remove-owner' }, 409);
        // 1. cut access now, and start a re-keying pass that runs in chunks
        await env.DB.prepare('UPDATE workspace_members SET removed_at = ?, wkey_enc = NULL WHERE workspace_id = ? AND user_id = ?').bind(now(), m.workspace_id, targetId).run();
        const priv = await memberPriv(user);
        const mine = await env.DB.prepare('SELECT wkey_enc FROM workspace_members WHERE workspace_id = ? AND user_id = ?').bind(m.workspace_id, user.id).first();
        if (!priv || !mine || !mine.wkey_enc || !user.pub_key) {
          await env.DB.prepare('UPDATE workspaces SET rotation_state = ? WHERE id = ?').bind('failed:no-key', m.workspace_id).run();
          return json({ error: 'rotation-failed', detail: 'owner-key-unavailable' }, 409);
        }
        const newRaw = crypto.getRandomValues(new Uint8Array(32));
        const newWrappedForOwner = await wrapKeyFor(user.pub_key, newRaw);
        const total = await env.DB.prepare('SELECT count(*) AS n FROM documents WHERE workspace_id = ?').bind(m.workspace_id).first();
        await env.DB.prepare("UPDATE workspaces SET rotation_state = 'rotating', rotation_new_key = ?, rotation_cursor = '', rotation_total = ? WHERE id = ?")
          .bind(newWrappedForOwner, (total && total.n) || 0, m.workspace_id).run();
        await audit(env, user.id, 'team.remove', 'workspace', m.workspace_id, targetId + ' re-keying ' + ((total && total.n) || 0) + ' documents');
        return json({ ok: true, removed: targetId, rotation: { state: 'rotating', total: (total && total.n) || 0, done: 0 } });
      }
      if (path === '/api/team/rotation/step' && method === 'POST') {
        const m = await activeWs(env, user);
        if (!m) return json({ error: 'no-workspace' }, 409);
        if (m.role !== 'owner' && m.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const ws = await env.DB.prepare('SELECT rotation_state, rotation_new_key, rotation_cursor, rotation_total FROM workspaces WHERE id = ?').bind(m.workspace_id).first();
        if (!ws || ws.rotation_state !== 'rotating') return json({ ok: true, rotation: { state: ws ? ws.rotation_state : null, done: 0, total: 0 } });
        const priv = await memberPriv(user);
        if (!priv) return json({ error: 'locked' }, 409);
        const oldMine = await env.DB.prepare('SELECT wkey_enc FROM workspace_members WHERE workspace_id = ? AND user_id = ?').bind(m.workspace_id, user.id).first();
        let oldKey = null;
        if (oldMine && oldMine.wkey_enc) {
          try { oldKey = await importDek(await unwrapKeyWith(priv, oldMine.wkey_enc)); } catch (e) { oldKey = null; }
        }
        const newRaw = await unwrapKeyWith(priv, ws.rotation_new_key);
        const newKey = await importDek(newRaw);
        const batch = await env.DB.prepare('SELECT id, text_enc FROM documents WHERE workspace_id = ? AND id > ? ORDER BY id ASC LIMIT 5').bind(m.workspace_id, ws.rotation_cursor || '').all();
        const rows = batch.results || [];
        let last = ws.rotation_cursor || '';
        for (const d of rows) {
          if (d.text_enc) {
            try {
              const plain = await decText(oldKey, d.text_enc);
              const re = await encText(newKey, plain);
              await env.DB.prepare('UPDATE documents SET text_enc = ? WHERE id = ?').bind(re, d.id).run();
            } catch (e) {
              await env.DB.prepare('UPDATE workspaces SET rotation_state = ? WHERE id = ?').bind('failed:document-' + d.id, m.workspace_id).run();
              return json({ error: 'rotation-incomplete', failed: d.id }, 409);
            }
          }
          last = d.id;
        }
        await env.DB.prepare('UPDATE workspaces SET rotation_cursor = ? WHERE id = ?').bind(last, m.workspace_id).run();
        const doneRow = await env.DB.prepare('SELECT count(*) AS n FROM documents WHERE workspace_id = ? AND id <= ?').bind(m.workspace_id, last).first();
        const done = (doneRow && doneRow.n) || 0;
        const total = ws.rotation_total || 0;
        if (rows.length < 5 || done >= total) {
          // last chunk landed: hand the new key to every remaining member, then call it done
          const remaining = await env.DB.prepare("SELECT m.user_id, u.pub_key FROM workspace_members m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? AND m.removed_at IS NULL AND u.pub_key IS NOT NULL").bind(m.workspace_id).all();
          for (const row of remaining.results || []) {
            const wrapped = await wrapKeyFor(row.pub_key, newRaw);
            await env.DB.prepare('UPDATE workspace_members SET wkey_enc = ? WHERE workspace_id = ? AND user_id = ?').bind(wrapped, m.workspace_id, row.user_id).run();
          }
          await env.DB.prepare("UPDATE workspaces SET rotation_state = NULL, rotation_new_key = NULL, rotation_cursor = NULL WHERE id = ?").bind(m.workspace_id).run();
          await audit(env, user.id, 'team.rotation', 'workspace', m.workspace_id, done + ' documents re-keyed');
          return json({ ok: true, rotation: { state: 'done', done, total } });
        }
        return json({ ok: true, rotation: { state: 'rotating', done, total } });
      }

      if (path === '/api/team/accept' && method === 'POST') {
        const b = await body();
        const token = String(b.token || '').trim();
        if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: 'bad-invite' }, 400);
        const inv = await env.DB.prepare('SELECT * FROM workspace_invites WHERE token_hash = ?').bind(await sha256(token)).first();
        if (!inv || inv.accepted_at) return json({ error: 'bad-invite' }, 404);
        if (String(inv.expires_at) <= now()) return json({ error: 'expired' }, 410);
        if (String(user.email).toLowerCase() !== String(inv.email).toLowerCase()) return json({ error: 'wrong-account' }, 403);
        const exists = await env.DB.prepare('SELECT user_id FROM workspace_members WHERE workspace_id = ? AND user_id = ?').bind(inv.workspace_id, user.id).first();
        if (exists) {
          await env.DB.prepare('UPDATE workspace_members SET removed_at = NULL, role = ? WHERE workspace_id = ? AND user_id = ?').bind(inv.role, inv.workspace_id, user.id).run();
        } else {
          await env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, wkey_enc, joined_at) VALUES (?,?,?,NULL,?)').bind(inv.workspace_id, user.id, inv.role, now()).run();
        }
        await env.DB.prepare('UPDATE workspace_invites SET accepted_at = ?, accepted_by = ? WHERE id = ?').bind(now(), user.id, inv.id).run();
        await env.DB.prepare('UPDATE users SET active_ws = ? WHERE id = ?').bind(inv.workspace_id, user.id).run();
        await audit(env, user.id, 'team.join', 'workspace', inv.workspace_id, inv.role);
        return json({ ok: true, workspace_id: inv.workspace_id, role: inv.role });
      }
      if (path === '/api/memos' && method === 'GET') {
        const rows = await env.DB.prepare('SELECT id, title, case_id, created_at, updated_at FROM memos WHERE workspace_id = ? ORDER BY updated_at DESC LIMIT 200').bind(WID).all();
        return json({ memos: rows.results || [] });
      }
      if (path === '/api/memos' && method === 'POST') {
        const mw = await activeWs(env, user);
        if (!mw || !ROLE_WRITE.has(mw.role)) return json({ error: 'forbidden' }, 403);
        const b = await body();
        const title = str(b.title, 160).trim();
        if (!title) return json({ error: 'missing-title' }, 400);
        const dek = await userDek(user);
        if (!dek) return json({ error: 'locked' }, 409);
        let caseId = b.case_id || null;
        if (caseId) {
          const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND workspace_id = ?').bind(caseId, WID).first();
          if (!owned) return json({ error: 'not-found' }, 404);
        }
        const id = uid('memo');
        const bodyEnc = await encText(dek, String(b.body || '').slice(0, 20000));
        await env.DB.prepare('INSERT INTO memos (id, user_id, title, body_enc, case_id, created_at, updated_at, workspace_id) VALUES (?,?,?,?,?,?,?,?)')
          .bind(id, user.id, title, bodyEnc, caseId, now(), now(), WID).run();
        await audit(env, user.id, 'memo.create', 'memo', id, title);
        return json({ memo: { id, title, case_id: caseId, created_at: now(), updated_at: now() } }, 201);
      }
      if (path.startsWith('/api/memos/')) {
        const id = path.split('/')[3];
        if (method === 'GET') {
          const row = await env.DB.prepare('SELECT id, title, body_enc, case_id, created_at, updated_at FROM memos WHERE id = ? AND workspace_id = ?').bind(id, WID).first();
          if (!row) return json({ error: 'not-found' }, 404);
          const dek = await userDek(user);
          let body = '';
          if (row.body_enc) {
            try { body = dek ? await decText(dek, row.body_enc) : ''; } catch (e) { body = ''; }
          }
          await audit(env, user.id, 'memo.view', 'memo', id, row.title ? String(row.title).slice(0, 120) : null);
          return json({ memo: { id: row.id, title: row.title, body, case_id: row.case_id, created_at: row.created_at, updated_at: row.updated_at } });
        }
        if (method === 'PATCH') {
          const mw2 = await activeWs(env, user);
          if (!mw2 || !ROLE_WRITE.has(mw2.role)) return json({ error: 'forbidden' }, 403);
          const b = await body();
          const row = await env.DB.prepare('SELECT id, title FROM memos WHERE id = ? AND workspace_id = ?').bind(id, WID).first();
          if (!row) return json({ error: 'not-found' }, 404);
          let caseId = b.case_id === undefined ? undefined : (b.case_id || null);
          if (caseId) {
            const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND workspace_id = ?').bind(caseId, WID).first();
            if (!owned) return json({ error: 'not-found' }, 404);
          }
          let bodyEnc = null;
          if (b.body !== undefined) {
            const dek = await userDek(user);
            if (!dek) return json({ error: 'locked' }, 409);
            bodyEnc = await encText(dek, String(b.body || '').slice(0, 20000));
          }
          const res = await env.DB.prepare('UPDATE memos SET title = COALESCE(?, title), body_enc = COALESCE(?, body_enc), case_id = CASE WHEN ? IS NULL THEN case_id ELSE ? END, updated_at = ? WHERE id = ? AND workspace_id = ?')
            .bind(b.title === undefined ? null : str(b.title, 160).trim(), bodyEnc, caseId === undefined ? null : String(caseId), caseId === undefined ? null : caseId, now(), id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          await audit(env, user.id, 'memo.update', 'memo', id, Object.keys(b).join(',').slice(0, 80));
          return json({ ok: true });
        }
        if (method === 'DELETE') {
          const mw3 = await activeWs(env, user);
          if (!mw3 || !ROLE_WRITE.has(mw3.role)) return json({ error: 'forbidden' }, 403);
          const res = await env.DB.prepare('DELETE FROM memos WHERE id = ? AND workspace_id = ?').bind(id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          await audit(env, user.id, 'memo.delete', 'memo', id);
          return json({ ok: true });
        }
      }
      if (path === '/api/clients' && method === 'POST') {
        const b = await body();
        if (!String(b.name || '').trim()) return json({ error: 'missing-name' }, 400);
        const row = { id: uid('cli'), name: String(b.name).trim().slice(0, 120), email: (b.email || '').slice(0, 160), phone: (b.phone || '').slice(0, 40), notes: (b.notes || '').slice(0, 2000) };
        await env.DB.prepare('INSERT INTO clients (id, user_id, name, email, phone, notes, created_at, workspace_id) VALUES (?,?,?,?,?,?,?,?)')
          .bind(row.id, user.id, row.name, row.email, row.phone, row.notes, now(), WID).run();
        return json({ client: { ...row, user_id: user.id } }, 201);
      }
      if (path.startsWith('/api/clients/')) {
        const id = path.split('/')[3];
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM clients WHERE id = ? AND workspace_id = ?').bind(id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'PATCH') {
          const b = await body();
          const res = await env.DB.prepare('UPDATE clients SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), notes = COALESCE(?, notes) WHERE id = ? AND workspace_id = ?')
            .bind(b.name ?? null, b.email ?? null, b.phone ?? null, b.notes ?? null, id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
      }

      if (path === '/api/cases' && method === 'POST') {
        const cw = await activeWs(env, user);
        if (!cw || !ROLE_WRITE.has(cw.role)) return json({ error: 'forbidden' }, 403);
        const b = await body();
        if (!String(b.title || '').trim()) return json({ error: 'missing-title' }, 400);
        const row = { id: uid('case'), title: String(b.title).trim().slice(0, 200), client_id: b.client_id || null, status: ['open', 'active', 'closed'].includes(b.status) ? b.status : 'open', matter: (b.matter || '').slice(0, 80), due_at: b.due_at || null, notes: (b.notes || '').slice(0, 4000) };
        await env.DB.prepare('INSERT INTO cases (id, user_id, client_id, title, status, matter, opened_at, due_at, notes, workspace_id) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .bind(row.id, user.id, row.client_id, row.title, row.status, row.matter, now().slice(0, 10), row.due_at, row.notes, WID).run();
        await audit(env, user.id, 'case.create', 'case', row.id, row.title);
        return json({ case: { ...row, opened_at: now().slice(0, 10) } }, 201);
      }
      if (path.startsWith('/api/cases/')) {
        const parts = path.split('/');
        const id = parts[3];
        if (parts[4] === 'tasks' && method === 'POST') {
          const b = await body();
          if (!String(b.title || '').trim()) return json({ error: 'missing-title' }, 400);
          const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND workspace_id = ?').bind(id, WID).first();
          if (!owned) return json({ error: 'not-found' }, 404);
          const row = { id: uid('task'), title: String(b.title).trim().slice(0, 200), due_at: b.due_at || null };
          await env.DB.prepare('INSERT INTO tasks (id, user_id, case_id, title, done, due_at, created_at, workspace_id) VALUES (?,?,?,?,0,?,?,?)')
            .bind(row.id, user.id, id, row.title, row.due_at, now(), WID).run();
          return json({ task: { ...row, case_id: id, done: 0 } }, 201);
        }
        if (parts[4] === 'shares' && method === 'POST') {
          const sw = await activeWs(env, user);
          if (!sw || !ROLE_WRITE.has(sw.role)) return json({ error: 'forbidden' }, 403);
          const b = await body();
          const owned = await env.DB.prepare('SELECT id, title FROM cases WHERE id = ? AND workspace_id = ?').bind(id, WID).first();
          if (!owned) return json({ error: 'not-found' }, 404);
          const hours = Math.min(24 * 90, Math.max(1, Number(b.hours || 72)));
          const token = randomHex(32);
          const hash = await sha256(token);
          const linkId = uid('shr');
          const exp = new Date(Date.now() + hours * 3600 * 1000).toISOString();
          await env.DB.prepare('INSERT INTO share_links (id, user_id, case_id, token_hash, created_at, expires_at, revoked_at, visits, workspace_id) VALUES (?,?,?,?,?,?,NULL,0,?)')
            .bind(linkId, user.id, id, hash, now(), exp, WID).run();
          await audit(env, user.id, 'share.create', 'case', id, hours + 'h');
          return json({ share: { id: linkId, token, expires_at: exp, url: new URL(request.url).origin + '/share/' + token } }, 201);
        }
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM cases WHERE id = ? AND workspace_id = ?').bind(id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          await env.DB.prepare('DELETE FROM tasks WHERE case_id = ? AND workspace_id = ?').bind(id, WID).run();
          return json({ ok: true });
        }
        if (method === 'PATCH') {
          const b = await body();
          if (b.client_id) {
            const ownedClient = await env.DB.prepare('SELECT id FROM clients WHERE id = ? AND workspace_id = ?').bind(b.client_id, WID).first();
            if (!ownedClient) return json({ error: 'not-found' }, 404);
          }
          const res = await env.DB.prepare('UPDATE cases SET title = COALESCE(?, title), status = COALESCE(?, status), due_at = COALESCE(?, due_at), client_id = COALESCE(?, client_id), notes = COALESCE(?, notes) WHERE id = ? AND workspace_id = ?')
            .bind(b.title ?? null, b.status ?? null, b.due_at ?? null, b.client_id ?? null, b.notes ?? null, id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          await audit(env, user.id, 'case.update', 'case', id, Object.keys(b).join(',').slice(0, 80));
          return json({ ok: true });
        }
      }

      if (path.startsWith('/api/tasks/')) {
        const id = path.split('/')[3];
        if (method === 'PATCH') {
          const b = await body();
          const res = await env.DB.prepare('UPDATE tasks SET done = COALESCE(?, done), title = COALESCE(?, title) WHERE id = ? AND workspace_id = ?')
            .bind(b.done === undefined ? null : (b.done ? 1 : 0), b.title ?? null, id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'DELETE') {
          const res = await env.DB.prepare('DELETE FROM tasks WHERE id = ? AND workspace_id = ?').bind(id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
      }

      /* ---- documents + analysis ---- */
      if (path === '/api/documents' && method === 'POST') {
        const wsmC = await activeWs(env, user);
        if (!wsmC) return json({ error: 'no-workspace' }, 409);
        if (!ROLE_WRITE.has(wsmC.role)) return json({ error: 'forbidden' }, 403);
        const limitedDoc = await tooMany(env, 'doc:' + user.id, 30, 600);
        if (limitedDoc) return limitedDoc;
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
        const wkeyC = await memberWsKey(env, user, wsmC);
        const dek = wkeyC || (await userDek(user));
        const textEnc = dek ? await encText(dek, text.slice(0, 100000)) : null;
        await env.DB.prepare('INSERT INTO documents (id, user_id, case_id, name, mime, chars, text, text_enc, created_at, workspace_id) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .bind(docId, user.id, caseId, String(b.name || 'document').slice(0, 160), String(b.mime || '').slice(0, 80), text.length, textEnc ? '' : text.slice(0, 100000), textEnc, now(), wsmC.workspace_id).run();
        await env.DB.prepare('INSERT INTO analyses (id, user_id, document_id, summary, summary_mode, clauses, high, medium, low, entities, stats, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(analysisId, user.id, docId, await encD(dek, result.summary), result.summary_mode, result.clauses, result.counts.high, result.counts.medium, result.counts.low, JSON.stringify(result.entities), JSON.stringify(result.stats), now()).run();
        for (const f of result.flags) {
          await env.DB.prepare('INSERT INTO findings (id, user_id, analysis_id, rule, severity, title, reason, questions, clause_index, clause_text) VALUES (?,?,?,?,?,?,?,?,?,?)')
            .bind(uid('fnd'), user.id, analysisId, f.rule, f.severity, f.title, f.reason, JSON.stringify(f.questions || []), f.clause ? f.clause.i : null, f.clause ? await encD(dek, f.clause.text.slice(0, 1200)) : null).run();
        }
        await audit(env, user.id, 'document.create', 'document', docId, (b.name || 'document').slice(0, 120));
        return json({ document: { id: docId, name: b.name || 'document', chars: text.length, case_id: caseId }, analysis: { id: analysisId, ...result } }, 201);
      }
      if (path.startsWith('/api/documents/')) {
        const id = path.split('/')[3];
        if (method === 'PATCH' && !path.endsWith('/fields')) {
          const b = await body();
          let caseId = b.case_id || null;
          if (caseId) {
            const owned = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND workspace_id = ?').bind(caseId, WID).first();
            if (!owned) return json({ error: 'not-found' }, 404);
          }
          const res = await env.DB.prepare('UPDATE documents SET case_id = ?, name = COALESCE(?, name) WHERE id = ? AND workspace_id = ?')
            .bind(caseId, b.name ?? null, id, WID).run();
          if (!changed(res)) return json({ error: 'not-found' }, 404);
          return json({ ok: true });
        }
        if (method === 'GET') {
          const wsm = await activeWs(env, user);
          if (!wsm) return json({ error: 'not-found' }, 404);
          const isViewer = wsm.role === 'viewer';
          await handoffKeys(env, user, wsm);
          const doc = await env.DB.prepare('SELECT id, case_id, name, mime, chars, text, text_enc, created_at, workspace_id FROM documents WHERE id = ? AND workspace_id = ?').bind(id, wsm.workspace_id).first();
          if (!doc) return json({ error: 'not-found' }, 404);
          const wkey = await memberWsKey(env, user, wsm);
          if (doc.text_enc) {
            try {
              doc.text = wkey ? await decText(wkey, doc.text_enc) : '';
            } catch (e) {
              doc.text = '';
            }
          }
          delete doc.text_enc;
          const dek2 = wkey || (await userDek(user));
          const ana = await env.DB.prepare('SELECT * FROM analyses WHERE document_id = ? ORDER BY created_at DESC').bind(id).first();
          if (ana) ana.summary = await decD(dek2, ana.summary);
          const findings = ana ? (await env.DB.prepare('SELECT * FROM findings WHERE analysis_id = ?').bind(ana.id).all()).results : [];
          if (isViewer) {
            /* viewers read metadata, the summary and finding titles only: never the document text or quoted clauses */
            delete doc.text;
            for (const f of findings) { delete f.clause_text; delete f.questions; }
            await audit(env, user.id, 'document.summary_view', 'document', id, doc.name ? String(doc.name).slice(0, 120) : null);
            return json({ document: doc, analysis: ana, findings, viewer: true });
          }
          for (const f of findings) f.clause_text = await decD(dek2, f.clause_text);
          await audit(env, user.id, 'document.view', 'document', id, doc.name ? String(doc.name).slice(0, 120) : null);
          return json({ document: doc, analysis: ana, findings });
        }
        if (method === 'POST' && path.endsWith('/diff')) {
          const b = await body();
          const otherId = str(b.other_id, 60);
          if (!otherId || otherId === id) return json({ error: 'bad-request' }, 400);
          const load = async (docId) => {
            const row = await env.DB.prepare('SELECT id, name, text, text_enc FROM documents WHERE id = ? AND user_id = ?').bind(docId, user.id).first();
            if (!row) return null;
            let t = row.text || '';
            if (row.text_enc) {
              const dek = await userDek(user);
              try { t = dek ? await decText(dek, row.text_enc) : ''; } catch (e) { t = ''; }
            }
            return { id: row.id, name: row.name, text: t };
          };
          const a = await load(id);
          const c = await load(otherId);
          if (!a || !c) return json({ error: 'not-found' }, 404);
          if (!a.text || !c.text) return json({ error: 'no-text' }, 409);
          const diff = diffDocuments(a.text, c.text);
          diff.old_name = a.name;
          diff.new_name = c.name;
          const ana = await env.DB.prepare('SELECT id, stats FROM analyses WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC').bind(id, user.id).first();
          if (ana) {
            let stats = {};
            try { stats = JSON.parse(ana.stats || '{}'); } catch (e) { stats = {}; }
            stats.diff = diff;
            await env.DB.prepare('UPDATE analyses SET stats = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(stats), ana.id, user.id).run();
          }
          return json({ ok: true, diff });
        }
        if (method === 'POST' && path.endsWith('/compare')) {
          const b = await body();
          const tplId = str(b.template_id, 40);
          const tpl = templateText(tplId);
          if (!tpl) return json({ error: 'unknown-template' }, 400);
          const doc = await env.DB.prepare('SELECT id, text, text_enc FROM documents WHERE id = ? AND user_id = ?').bind(id, user.id).first();
          if (!doc) return json({ error: 'not-found' }, 404);
          let docText = doc.text || '';
          if (doc.text_enc) {
            const dek = await userDek(user);
            try { docText = dek ? await decText(dek, doc.text_enc) : ''; } catch (e) { docText = ''; }
          }
          if (!docText) return json({ error: 'no-text' }, 409);
          const ana = await env.DB.prepare('SELECT id, stats FROM analyses WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC').bind(id, user.id).first();
          if (!ana) return json({ error: 'not-found' }, 404);
          const result = compareToTemplate(splitClauses(docText), tpl);
          let stats = {};
          try { stats = JSON.parse(ana.stats || '{}'); } catch (e) { stats = {}; }
          stats.compare = result;
          await env.DB.prepare('UPDATE analyses SET stats = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(stats), ana.id, user.id).run();
          return json({ ok: true, compare: result });
        }
        if (method === 'PATCH' && path.endsWith('/fields')) {
          const b = await body();
          const doc = await env.DB.prepare('SELECT id FROM documents WHERE id = ? AND user_id = ?').bind(id, user.id).first();
          if (!doc) return json({ error: 'not-found' }, 404);
          const ana = await env.DB.prepare('SELECT id, stats FROM analyses WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC').bind(id, user.id).first();
          if (!ana) return json({ error: 'not-found' }, 404);
          let stats = {};
          try { stats = JSON.parse(ana.stats || '{}'); } catch (e) { stats = {}; }
          const fields = Array.isArray(b.fields) ? b.fields.slice(0, 20).map((f) => ({
            field: str(f.field, 40),
            value: str(f.value, 220),
            clause_index: f.clause_index == null ? null : Number(f.clause_index),
            clause_text: str(f.clause_text, 240),
            basis: str(f.basis, 120),
          })) : [];
          stats.fields = fields;
          await env.DB.prepare('UPDATE analyses SET stats = ? WHERE id = ? AND user_id = ?').bind(JSON.stringify(stats), ana.id, user.id).run();
          await audit(env, user.id, 'document.fields', 'document', id, fields.length + ' fields');
          return json({ ok: true, fields });
        }
        if (method === 'DELETE') {
          const ana = await env.DB.prepare('SELECT id FROM analyses WHERE document_id = ? AND user_id = ?').bind(id, user.id).all();
          for (const a of ana.results || []) {
            await env.DB.prepare('DELETE FROM findings WHERE analysis_id = ? AND user_id = ?').bind(a.id, user.id).run();
          }
          await env.DB.prepare('DELETE FROM analyses WHERE document_id = ? AND user_id = ?').bind(id, user.id).run();
          await env.DB.prepare('DELETE FROM documents WHERE id = ? AND user_id = ?').bind(id, user.id).run();
          await audit(env, user.id, 'document.delete', 'document', id);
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
        if (q) {
          const dekS = await userDek(user);
          const qh = (await sha256(String(q).trim().toLowerCase())).slice(0, 32);
          await env.DB.prepare('INSERT INTO searches (id, user_id, q, q_hash, results, created_at, workspace_id) VALUES (?,?,?,?,?,?,?)')
            .bind(uid('sch'), user.id, await encD(dekS, q), qh, parseInt(b.results || 0, 10) || 0, now(), WID).run();
        }
        return json({ ok: true });
      }
      if (path === '/api/ask' && method === 'POST') {
        const limitedAsk = await tooMany(env, 'ask:' + user.id, 30, 600);
        if (limitedAsk) return limitedAsk;
        const b = await body();
        if (!b.question || String(b.question).length > 800) return json({ error: 'bad-question' }, 400);
        const answer = await ask(env, b.question, b.lang === 'en' ? 'en' : 'ar', b.mode === 'open' ? 'open' : 'grounded');
        await env.DB.prepare('INSERT INTO searches (id, user_id, q, results, created_at) VALUES (?,?,?,?,?)')
          .bind(uid('sch'), user.id, String(b.question).slice(0, 300), (answer.citations || []).length, now()).run();
        return json(answer);
      }

      /* ---- admin: accounts, roles, counts and places. never document text, analyses or client details ---- */
      if (path === '/api/admin/users' && method === 'GET') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const rows = await env.DB.prepare(
          'SELECT u.id, u.email, u.name, u.role, u.created_at, u.last_login_at, u.disabled_at, ' +
          'u.signup_country, u.signup_city, u.signup_region, u.last_country, u.last_city, u.last_region, ' +
          "(SELECT w.name FROM workspaces w WHERE w.id = COALESCE(u.active_ws, (SELECT w2.id FROM workspaces w2 WHERE w2.owner_user_id = u.id ORDER BY w2.created_at ASC LIMIT 1))) AS workspace_name, " +
          "(SELECT count(*) FROM workspace_members m WHERE m.user_id = u.id AND m.removed_at IS NULL) AS workspace_count, " +
          "(SELECT count(*) FROM documents d WHERE d.user_id = u.id) AS documents, " +
          "(SELECT count(*) FROM cases c WHERE c.user_id = u.id) AS cases, " +
          "(SELECT count(*) FROM memos mm WHERE mm.user_id = u.id) AS memos " +
          'FROM users u ORDER BY u.created_at ASC'
        ).all();
        const totals = await env.DB.prepare(
          'SELECT (SELECT count(*) FROM users) AS accounts, (SELECT count(*) FROM workspaces) AS workspaces, ' +
          '(SELECT count(*) FROM documents) AS documents, (SELECT count(*) FROM cases) AS cases, ' +
          '(SELECT count(*) FROM memos) AS memos, (SELECT count(*) FROM users WHERE disabled_at IS NOT NULL) AS disabled'
        ).first();
        return json({ users: rows.results || [], totals: totals || {} });
      }
      if (path.startsWith('/api/admin/users/') && method === 'PATCH') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const id = path.split('/')[4];
        const b = await body();
        if (!['admin', 'lawyer', 'researcher'].includes(b.role)) return json({ error: 'bad-role' }, 400);
        await env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(b.role, id).run();
        return json({ ok: true });
      }
      if (path.startsWith('/api/admin/users/') && path.endsWith('/disable') && method === 'POST') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const id = path.split('/')[4];
        if (id === user.id) return json({ error: 'cannot-disable-self' }, 409);
        const target = await env.DB.prepare('SELECT id, email, role, disabled_at FROM users WHERE id = ?').bind(id).first();
        if (!target) return json({ error: 'not-found' }, 404);
        if (target.role === 'admin') {
          const admins = await env.DB.prepare("SELECT count(*) AS n FROM users WHERE role = 'admin' AND disabled_at IS NULL").first();
          if (((admins && admins.n) || 0) <= 1) return json({ error: 'last-admin' }, 409);
        }
        await env.DB.prepare('UPDATE users SET disabled_at = ? WHERE id = ?').bind(now(), id).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
        await audit(env, user.id, 'admin.disable', 'user', id, target.email);
        return json({ ok: true, disabled_at: now() });
      }
      if (path.startsWith('/api/admin/users/') && path.endsWith('/enable') && method === 'POST') {
        if (user.role !== 'admin') return json({ error: 'forbidden' }, 403);
        const id = path.split('/')[4];
        const target = await env.DB.prepare('SELECT id, email FROM users WHERE id = ?').bind(id).first();
        if (!target) return json({ error: 'not-found' }, 404);
        await env.DB.prepare('UPDATE users SET disabled_at = NULL WHERE id = ?').bind(id).run();
        await audit(env, user.id, 'admin.enable', 'user', id, target.email);
        return json({ ok: true });
      }

      if (path.startsWith('/api/')) return json({ error: 'not-found' }, 404);
    } catch (e) {
      console.error('route', (e && e.message) || e);
      return json({ error: 'server' }, 500);
    }
    if (env && env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
}
