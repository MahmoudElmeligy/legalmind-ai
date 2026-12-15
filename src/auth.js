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

function hexToB64(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return b64(bytes.buffer);
}

/* ------------------------------------------------------------------ encryption at rest */
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

export function randomHex(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return toHex(a.buffer);
}
export async function deriveKeyFromPassword(password, saltHex) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(password)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(hexToB64(saltHex)), iterations: 100000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
export async function deriveSessionKey(token) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(token)), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new TextEncoder().encode('legalmind-dek'), info: new TextEncoder().encode('session') },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
export function newDek() {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  return raw;
}
export async function importDek(raw) {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function aesEncrypt(key, bytes) {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  const out = new Uint8Array(iv.length + ct.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ct), iv.length);
  return b64(out.buffer);
}
export async function aesDecrypt(key, payload) {
  const all = unb64(payload);
  const iv = all.slice(0, 12);
  const ct = all.slice(12);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new Uint8Array(pt);
}
export const encText = async (dekKey, text) => aesEncrypt(dekKey, new TextEncoder().encode(String(text)));
export const decText = async (dekKey, payload) => new TextDecoder().decode(await aesDecrypt(dekKey, payload));

/* ---- per-member keypair, so a workspace key can be handed to a member
   without either side ever seeing the other's password ---- */
const RSA = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };

export async function newMemberKeypair() {
  const pair = await crypto.subtle.generateKey(RSA, true, ['encrypt', 'decrypt']);
  const pub = b64(await crypto.subtle.exportKey('spki', pair.publicKey));
  const priv = b64(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  return { pub, priv };
}

export async function importMemberPublic(pubB64) {
  return crypto.subtle.importKey('spki', unb64(pubB64), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
}

export async function importMemberPrivate(privB64) {
  return crypto.subtle.importKey('pkcs8', unb64(privB64), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
}

/* wrap a workspace key for one member with their public key */
export async function wrapKeyFor(pubB64, rawKeyBytes) {
  const pub = await importMemberPublic(pubB64);
  const ct = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, rawKeyBytes);
  return b64(ct);
}

/* unwrap it again with the member's private key (already unlocked this session) */
export async function unwrapKeyWith(privKey, wrappedB64) {
  const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privKey, unb64(wrappedB64));
  return new Uint8Array(raw);
}
