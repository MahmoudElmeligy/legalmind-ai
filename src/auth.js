// Password hashing (PBKDF2-SHA256 via WebCrypto) and session tokens.
// Workers caps PBKDF2 at 100,000 iterations, so the cost is raised with two chained rounds.
const ITERATIONS = 100000;
const ROUNDS = 2;
const enc = new TextEncoder();

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

export function randomToken(bytes = 32) {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function pbkdf2(password, salt, iterations, rounds = ROUNDS) {
  let material = enc.encode(password);
  let out = null;
  for (let r = 0; r < rounds; r++) {
    const key = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
    out = new Uint8Array(bits);
    material = out;
  }
  return toHex(out);
}

export async function hashPassword(password) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hash = await pbkdf2(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${ROUNDS}$${toHex(salt)}$${hash}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [scheme, iter, rounds, saltHex, hashHex] = String(stored).split('$');
    if (scheme !== 'pbkdf2') return false;
    const candidate = await pbkdf2(password, fromHex(saltHex), parseInt(iter, 10), parseInt(rounds, 10));
    if (candidate.length !== hashHex.length) return false;
    let diff = 0;
    for (let i = 0; i < candidate.length; i++) diff |= candidate.charCodeAt(i) ^ hashHex.charCodeAt(i);
    return diff === 0;
  } catch (e) {
    return false;
  }
}

export async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return toHex(d);
}

export const SESSION_COOKIE = 'lm_session';
export const SESSION_DAYS = 30;

export function sessionCookie(token, maxAgeSeconds = SESSION_DAYS * 86400) {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}
export function clearCookie() {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
export function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}
export function validEmail(email) {
  return /^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$/.test(String(email || '').trim());
}
