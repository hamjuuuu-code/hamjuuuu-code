// SRS Academy Worker: staff session check, sign-in (with cooldown), owner MFA, sign-out, invite activation, password reset by email,
// owner staff management + audit log (step 7), programs/batches/admission (step 8), and static assets with security headers.
const COOKIE = '__Host-srs_sid', MFA_COOKIE = '__Host-srs_mfa';
const SESSION_MS = 12 * 60 * 60 * 1000;
const PBKDF2_ITER = 100000; // Workers WebCrypto maximum
const enc = new TextEncoder();
const FAIL_WINDOW = 15 * 60 * 1000, LOCK_MS = 15 * 60 * 1000;
const MAX_EMAIL_FAILS = 4, MAX_IP_FAILS = 30; // IP limit is high so one shared Wi-Fi isn't locked by one person

const SEC_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; manifest-src 'self'; worker-src 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow',
};

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${PBKDF2_ITER}$${b64(salt)}$${b64(await pbkdf2(password, salt, PBKDF2_ITER))}`;
}

// Fixed dummy hash so unknown emails cost the same time as real ones.
const DUMMY = 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

async function verifyPassword(password, stored) {
  const [alg, iter, salt, hash] = String(stored).split('$');
  if (alg !== 'pbkdf2') return false;
  const a = new Uint8Array(await pbkdf2(password, unb64(salt), Number(iter)));
  const b = unb64(hash);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  });
}

function withSecurity(res) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(SEC_HEADERS)) r.headers.set(k, v);
  return r;
}

function readCookie(req, name = COOKIE) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]{43})(?:;|$)`));
  return m ? m[1] : null;
}

const cookie = (val, maxAge, name = COOKIE) => `${name}=${val}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const newToken = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Audit log row (owner-only view). Never pass passwords, tokens or codes here.
const audit = (env, actorId, action, target = null) =>
  env.DB.prepare('INSERT INTO audit (at, actor_id, action, target) VALUES (?, ?, ?, ?)').bind(Date.now(), actorId, action, target);
const who = (s) => `${s.name} <${s.email}>`;

async function currentStaff(req, env) {
  const token = readCookie(req);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT s.id, s.name, s.role FROM sessions x JOIN staff s ON s.id = x.staff_id
     WHERE x.token_hash = ? AND x.expires_at > ? AND s.active = 1`
  ).bind(await sha256(token), Date.now()).first();
}

// Blocks cross-site POSTs (CSRF) on top of SameSite=Strict.
function sameOrigin(req) {
  const origin = req.headers.get('Origin');
  return origin === new URL(req.url).origin && (req.headers.get('Content-Type') || '').startsWith('application/json');
}

// Cooldown. Each attempt is counted BEFORE the password check, so parallel bursts can't slip past the limit.
// Returns [emailRow, ipRow] with the new count and current lock time.
async function countAttempt(env, keys, now) {
  const up = (key) => env.DB.prepare(
    `INSERT INTO login_fails (key, count, first_at) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN first_at <= ?2 - ?3 AND locked_until <= ?2 THEN 1 ELSE count + 1 END,
       first_at = CASE WHEN first_at <= ?2 - ?3 AND locked_until <= ?2 THEN ?2 ELSE first_at END
     RETURNING count, locked_until`
  ).bind(key, now, FAIL_WINDOW);
  const r = await env.DB.batch([
    env.DB.prepare('DELETE FROM login_fails WHERE first_at <= ? AND locked_until <= ?').bind(now - FAIL_WINDOW, now),
    up(keys[0]), up(keys[1]),
  ]);
  return [r[1].results[0], r[2].results[0]];
}

const lockedReply = (ms) => json({ error: 'locked', retry_after: Math.ceil(ms / 1000) }, 429, { 'Retry-After': String(Math.ceil(ms / 1000)) });

async function login(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) return json({ error: 'missing' }, 400); // not counted as a failed attempt
  if (email.length > 120 || password.length > 200) return json({ error: 'invalid' }, 401);

  const now = Date.now();
  // Keys are hashes: emails and IPs are never stored plain. Same path for real and unknown emails (no enumeration).
  const keys = ['e:' + await sha256(email), 'i:' + await sha256(req.headers.get('CF-Connecting-IP') || 'unknown')];
  const [e, i] = await countAttempt(env, keys, now);
  const lockEnd = Math.max(e.locked_until, i.locked_until);
  if (lockEnd > now) return lockedReply(lockEnd - now);
  if (e.count > MAX_EMAIL_FAILS || i.count > MAX_IP_FAILS) return lockedReply(LOCK_MS); // burst past the limit

  const staff = await env.DB.prepare('SELECT id, name, role, pass_hash, active, mfa_secret FROM staff WHERE email = ?').bind(email).first();
  const ok = await verifyPassword(password, staff?.pass_hash || DUMMY);
  if (!staff || !staff.active || !ok) {
    const hit = [e.count >= MAX_EMAIL_FAILS && keys[0], i.count >= MAX_IP_FAILS && keys[1]].filter(Boolean);
    if (!hit.length) return json({ error: 'invalid' }, 401); // same reply: no account enumeration
    await env.DB.batch(hit.map((k) => env.DB.prepare('UPDATE login_fails SET locked_until = ?, count = 0, first_at = ? WHERE key = ?').bind(now + LOCK_MS, now, k)));
    return lockedReply(LOCK_MS);
  }

  const ipOk = env.DB.prepare('UPDATE login_fails SET count = MAX(count - 1, 0) WHERE key = ?').bind(keys[1]); // successes don't count against shared Wi-Fi
  // Owner: password alone is not enough. The email counter is cleared only once the code is right.
  if (staff.role === 'owner') return startMfa(env, staff, now, ipOk);
  const [token, ins] = await newSession(env, staff.id, now);
  await env.DB.batch([env.DB.prepare('DELETE FROM login_fails WHERE key = ?').bind(keys[0]), ipOk, ...ins, audit(env, staff.id, 'login')]);
  return json({ user: { name: staff.name, role: staff.role } }, 200, { 'Set-Cookie': cookie(token, SESSION_MS / 1000) });
}

async function newSession(env, staffId, now) {
  const token = newToken();
  return [token, [
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now),
    env.DB.prepare('INSERT INTO sessions (token_hash, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await sha256(token), staffId, now, now + SESSION_MS),
  ]];
}

// ---- Step 4: owner MFA (TOTP, RFC 6238: SHA-1, 6 digits, 30 s) ----
const PENDING_MS = 5 * 60 * 1000;
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const base32 = (bytes) => {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  return bits ? out + B32[(val << (5 - bits)) & 31] : out;
};

// AES-GCM with the MFA_KEY secret (32 random bytes, base64). Bound to the staff id so a value can't be moved to another account.
async function mfaKey(env) {
  const raw = env.MFA_KEY ? unb64(env.MFA_KEY) : null;
  if (!raw || raw.length !== 32) throw new Error('MFA_KEY missing'); // fail closed
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, id, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('staff:' + id) }, await mfaKey(env), bytes);
  return `v1$${b64(iv)}$${b64(ct)}`;
}
async function unseal(env, id, s) {
  const [v, iv, ct] = String(s).split('$');
  if (v !== 'v1') throw new Error('bad secret');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv), additionalData: enc.encode('staff:' + id) }, await mfaKey(env), unb64(ct)));
}

async function totp(secret, step) {
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(4, step);
  new DataView(msg.buffer).setUint32(0, Math.floor(step / 2 ** 32));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0');
}

// Returns the matching step (now ±1, newer than lastStep), or 0.
async function matchTotp(secret, code, lastStep, now) {
  const cur = Math.floor(now / 30000);
  for (const s of [cur, cur - 1, cur + 1]) if (s > lastStep && (await totp(secret, s)) === code) return s;
  return 0;
}

async function startMfa(env, staff, now, ipOk) {
  const token = newToken();
  const setup = staff.mfa_secret ? null : await seal(env, staff.id, crypto.getRandomValues(new Uint8Array(20)));
  await env.DB.batch([
    ipOk,
    env.DB.prepare('DELETE FROM mfa_pending WHERE staff_id = ? OR expires_at <= ?').bind(staff.id, now),
    env.DB.prepare('INSERT INTO mfa_pending (token_hash, staff_id, expires_at, setup_secret) VALUES (?, ?, ?, ?)')
      .bind(await sha256(token), staff.id, now + PENDING_MS, setup),
  ]);
  return json({ mfa: setup ? 'setup' : 'code' }, 200, { 'Set-Cookie': cookie(token, PENDING_MS / 1000, MFA_COOKIE) });
}

const pendingFor = async (req, env, now) => {
  const t = readCookie(req, MFA_COOKIE);
  return t && env.DB.prepare(
    `SELECT p.token_hash, p.setup_secret, s.id, s.email, s.name, s.role, s.mfa_secret, s.mfa_last_step, s.mfa_recovery FROM mfa_pending p
     JOIN staff s ON s.id = p.staff_id WHERE p.token_hash = ? AND p.expires_at > ? AND s.active = 1`
  ).bind(await sha256(t), now).first();
};
const expired = () => json({ error: 'expired' }, 401, { 'Set-Cookie': cookie('', 0, MFA_COOKIE) });

async function mfaSetup(req, env) {
  const p = await pendingFor(req, env, Date.now());
  if (!p?.setup_secret) return expired();
  const secret = base32(await unseal(env, p.id, p.setup_secret));
  const label = encodeURIComponent('SRS Academy:' + p.email);
  return json({ secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=SRS%20Academy&algorithm=SHA1&digits=6&period=30` });
}

async function mfaVerify(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const now = Date.now();
  const p = await pendingFor(req, env, now);
  if (!p) return expired();
  const code = typeof body?.code === 'string' ? body.code.replace(/[\s-]/g, '').toUpperCase() : '';
  if (!code) return json({ error: 'missing' }, 400);
  // Own counter for codes ('m:'), counted BEFORE the check so a parallel burst can't get more than 4 tries.
  // 4 wrong codes lock the email for sign-in too. Wrong passwords before it don't use up the code tries.
  const h = await sha256(p.email), ekey = 'e:' + h, mkey = 'm:' + h;
  const [, [f], [e]] = (await env.DB.batch([
    env.DB.prepare('DELETE FROM login_fails WHERE first_at <= ? AND locked_until <= ?').bind(now - FAIL_WINDOW, now),
    env.DB.prepare(
      `INSERT INTO login_fails (key, count, first_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count, locked_until`
    ).bind(mkey, now),
    env.DB.prepare('SELECT locked_until FROM login_fails WHERE key = ?').bind(ekey),
  ])).map((r) => r.results);
  const dropPending = env.DB.prepare('DELETE FROM mfa_pending WHERE token_hash = ?').bind(p.token_hash);
  const lockNow = async () => {
    const lock = (k) => env.DB.prepare(
      `INSERT INTO login_fails (key, count, first_at, locked_until) VALUES (?1, 0, ?2, ?3)
       ON CONFLICT(key) DO UPDATE SET count = 0, first_at = ?2, locked_until = ?3`
    ).bind(k, now, now + LOCK_MS);
    await env.DB.batch([dropPending, lock(ekey), lock(mkey)]);
    return lockedReply(LOCK_MS);
  };
  const lockEnd = Math.max(f.locked_until, e?.locked_until || 0);
  if (lockEnd > now) { await dropPending.run(); return lockedReply(lockEnd - now); }
  if (f.count > MAX_EMAIL_FAILS) return lockNow();

  let ok = false, recovery = null;
  if (p.setup_secret) {
    const step = /^\d{6}$/.test(code) && await matchTotp(await unseal(env, p.id, p.setup_secret), code, 0, now);
    if (step) {
      recovery = Array.from({ length: 8 }, () => base32(crypto.getRandomValues(new Uint8Array(7))).slice(0, 10));
      const hashes = JSON.stringify(await Promise.all(recovery.map(sha256)));
      ok = (await env.DB.prepare('UPDATE staff SET mfa_secret = ?, mfa_last_step = ?, mfa_recovery = ? WHERE id = ? AND mfa_secret IS NULL')
        .bind(p.setup_secret, step, hashes, p.id).run()).meta.changes === 1;
    }
  } else if (p.mfa_secret && /^\d{6}$/.test(code)) {
    const step = await matchTotp(await unseal(env, p.id, p.mfa_secret), code, p.mfa_last_step, now);
    // Conditional update: the same code (or an older one) can't be used twice, even in parallel.
    ok = !!step && (await env.DB.prepare('UPDATE staff SET mfa_last_step = ? WHERE id = ? AND mfa_last_step < ?').bind(step, p.id, step).run()).meta.changes === 1;
  } else if (p.mfa_secret && /^[A-Z2-7]{10}$/.test(code)) {
    const list = JSON.parse(p.mfa_recovery || '[]'), h = await sha256(code);
    // Conditional on the old list: a recovery code works once, even in parallel.
    ok = list.includes(h) && (await env.DB.prepare('UPDATE staff SET mfa_recovery = ? WHERE id = ? AND mfa_recovery = ?')
      .bind(JSON.stringify(list.filter((x) => x !== h)), p.id, p.mfa_recovery).run()).meta.changes === 1;
  }

  if (!ok) return f.count >= MAX_EMAIL_FAILS ? lockNow() : json({ error: 'wrong' }, 401);

  const [token, ins] = await newSession(env, p.id, now);
  await env.DB.batch([dropPending, env.DB.prepare('DELETE FROM login_fails WHERE key IN (?, ?)').bind(ekey, mkey), ...ins,
    ...(recovery ? [audit(env, p.id, 'mfa_on')] : []), audit(env, p.id, 'login')]);
  const res = json({ user: { name: p.name, role: p.role }, ...(recovery && { recovery }) });
  res.headers.append('Set-Cookie', cookie(token, SESSION_MS / 1000));
  res.headers.append('Set-Cookie', cookie('', 0, MFA_COOKIE));
  return res;
}

// ---- Step 3: invite activation ----
const MAX_ACT_TRIES = 20; // per IP per 15 min, for link checks + activation together
const COMMON = new Set(['password123', 'password1234', '1234567890', '12345678910', 'qwertyuiop', 'abcdefghij', '0123456789',
  '1111111111', 'iloveyou123', 'bangladesh', 'bangladesh1', 'bangladesh123', 'srsacademy', 'srsacademy1', 'srsacademy123',
  'thakurgaon', 'thakurgaon1', 'thakurgaon123', 'admin12345', 'welcome123', 'qwerty12345', 'asdfghjkl1', 'pass@12345']);

// Same rules as the activation page. Returns an error code or ''.
export function passwordProblem(pw, email) {
  if (pw.length < 10) return 'short';
  if (pw.length > 200) return 'long';
  const low = pw.toLowerCase(), local = email.split('@')[0].toLowerCase();
  if (local.length >= 3 && low.includes(local)) return 'email';
  if (COMMON.has(low) || /^(.)\1+$/.test(pw)) return 'common';
  return '';
}

const tokenOk = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);
const badLink = () => json({ error: 'invalid_link' }, 410);

// Counts every check/activate request per hashed IP; returns ms to wait while over the limit, else 0.
async function actLimited(req, env, now) {
  const key = 'a:' + await sha256(req.headers.get('CF-Connecting-IP') || 'unknown');
  const r = await env.DB.prepare(
    `INSERT INTO login_fails (key, count, first_at) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN first_at <= ?2 - ?3 THEN 1 ELSE count + 1 END,
       first_at = CASE WHEN first_at <= ?2 - ?3 THEN ?2 ELSE first_at END
     RETURNING count, first_at`
  ).bind(key, now, FAIL_WINDOW).first();
  return r.count > MAX_ACT_TRIES ? r.first_at + FAIL_WINDOW - now : 0;
}

const liveInvite = (env, hash, now) => env.DB.prepare(
  `SELECT i.email, i.name, i.role FROM invites i WHERE i.token_hash = ? AND i.used_at IS NULL AND i.expires_at > ?
   AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.email = i.email)`
).bind(hash, now).first();

async function inviteCheck(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const now = Date.now();
  const wait = await actLimited(req, env, now);
  if (wait) return lockedReply(wait);
  if (!tokenOk(body?.token)) return badLink();
  const inv = await liveInvite(env, await sha256(body.token), now);
  return inv ? json({ invite: { name: inv.name, email: inv.email, role: inv.role } }) : badLink();
}

async function activate(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const now = Date.now();
  const wait = await actLimited(req, env, now);
  if (wait) return lockedReply(wait);
  if (!tokenOk(body?.token)) return badLink();
  const password = typeof body?.password === 'string' ? body.password : '';
  const hash = await sha256(body.token);
  const inv = await liveInvite(env, hash, now);
  if (!inv) return badLink();
  const problem = passwordProblem(password, inv.email);
  if (problem) return json({ error: 'weak', reason: problem }, 400);

  // One transaction: create the account only if the link is still unused, then void every open link for that email.
  const r = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO staff (email, name, role, pass_hash, active, created_at)
       SELECT i.email, i.name, i.role, ?, 1, ? FROM invites i
       WHERE i.token_hash = ? AND i.used_at IS NULL AND i.expires_at > ?
       AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.email = i.email)`
    ).bind(await hashPassword(password), now, hash, now),
    env.DB.prepare('UPDATE invites SET used_at = ?1 WHERE used_at IS NULL AND email = ?2 AND EXISTS (SELECT 1 FROM staff WHERE email = ?2)').bind(now, inv.email),
    env.DB.prepare("INSERT INTO audit (at, actor_id, action) SELECT ?1, id, 'activate' FROM staff WHERE email = ?2 AND created_at = ?1").bind(now, inv.email),
  ]);
  if (!r[0].meta.changes) return badLink();
  return json({ ok: true, email: inv.email });
}

// ---- Step 5: password reset by email ----
const RESET_MS = 30 * 60 * 1000, HOUR = 60 * 60 * 1000;
const MAX_RESET_EMAIL = 3, MAX_RESET_IP = 10; // requests per hour

// Sends through Resend (https://resend.com). Without RESEND_API_KEY nothing is sent; with DEV_MAIL=1 (local only)
// the message is printed to the dev console instead. Never throws, so a mail outage can't reveal which emails exist.
async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) {
    if (env.DEV_MAIL === '1') { console.log(`[dev mail] to=${to} subject=${subject}\n${text}`); return true; }
    console.error('mail not configured');
    return false;
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text }),
    });
    if (!r.ok) console.error('mail failed', r.status);
    return r.ok;
  } catch { console.error('mail failed'); return false; }
}

// Hourly counter in login_fails; returns the new count.
const hourCount = (env, key, now) => env.DB.prepare(
  `INSERT INTO login_fails (key, count, first_at) VALUES (?1, 1, ?2)
   ON CONFLICT(key) DO UPDATE SET
     count = CASE WHEN first_at <= ?2 - ?3 THEN 1 ELSE count + 1 END,
     first_at = CASE WHEN first_at <= ?2 - ?3 THEN ?2 ELSE first_at END
   RETURNING count, first_at`
).bind(key, now, HOUR).first();

const appBase = (env, req) => env.APP_URL || (env.DEV_MAIL === '1' && new URL(req.url).origin); // never trust the Host header in production

// New 30-minute reset link (older links for the account stop working), then the email. Resolves true if the mail went out.
async function issueReset(env, staff, base, now) {
  const token = newToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pw_resets WHERE staff_id = ? OR expires_at <= ?').bind(staff.id, now),
    env.DB.prepare('INSERT INTO pw_resets (token_hash, staff_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), staff.id, now + RESET_MS),
  ]);
  return sendMail(env, staff.email, 'SRS Academy: পাসওয়ার্ড রিসেট / Password reset',
    `${staff.name},\n\nআপনার SRS Academy অ্যাকাউন্টের পাসওয়ার্ড বদলাতে ৩০ মিনিটের মধ্যে এই লিংকে যান (একবারই কাজ করবে):\n` +
    `To reset your SRS Academy password, open this link within 30 minutes (works once):\n\n${base}/reset#${token}\n\n` +
    `আপনি না চাইলে এই ইমেইলটি উপেক্ষা করুন, পাসওয়ার্ড বদলাবে না।\nIf you didn't ask for this, ignore this email; your password stays the same.\n`);
}

async function resetRequest(req, env, ctx) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: 'missing' }, 400);
  const now = Date.now();
  const ip = await hourCount(env, 'q:' + await sha256(req.headers.get('CF-Connecting-IP') || 'unknown'), now);
  if (ip.count > MAX_RESET_IP) return lockedReply(ip.first_at + HOUR - now);
  // From here the reply is always the same, whether or not the email has an account (no enumeration).
  const e = await hourCount(env, 'r:' + await sha256(email), now);
  const staff = e.count <= MAX_RESET_EMAIL && await env.DB.prepare('SELECT id, name FROM staff WHERE email = ? AND active = 1').bind(email).first();
  const base = appBase(env, req);
  // Mail is sent after the reply, so response time doesn't show whether the account exists.
  if (staff && base) ctx.waitUntil(issueReset(env, { ...staff, email }, base, now));
  else if (staff) console.error('APP_URL not set');
  return json({ ok: true });
}

const liveReset = (env, hash, now) => env.DB.prepare(
  `SELECT s.id, s.email, s.name, s.role FROM pw_resets r JOIN staff s ON s.id = r.staff_id
   WHERE r.token_hash = ? AND r.expires_at > ? AND s.active = 1`
).bind(hash, now).first();

async function resetCheck(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const now = Date.now();
  const wait = await actLimited(req, env, now);
  if (wait) return lockedReply(wait);
  if (!tokenOk(body?.token)) return badLink();
  const s = await liveReset(env, await sha256(body.token), now);
  return s ? json({ invite: { name: s.name, email: s.email, role: s.role } }) : badLink();
}

async function resetPassword(req, env, ctx) {
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const now = Date.now();
  const wait = await actLimited(req, env, now);
  if (wait) return lockedReply(wait);
  if (!tokenOk(body?.token)) return badLink();
  const password = typeof body?.password === 'string' ? body.password : '';
  const hash = await sha256(body.token);
  const s = await liveReset(env, hash, now);
  if (!s) return badLink();
  const problem = passwordProblem(password, s.email);
  if (problem) return json({ error: 'weak', reason: problem }, 400);
  const h = await sha256(s.email);
  // One transaction (D1 runs batches one at a time): set the password only while the link is still live, then void every
  // reset link for the account, end all sessions and pending MFA steps. The sign-in lock is cleared unless a
  // wrong-MFA-code lock is running (that keeps its 15 minutes). MFA itself stays on.
  const r = await env.DB.batch([
    env.DB.prepare('UPDATE staff SET pass_hash = ? WHERE id = ? AND EXISTS (SELECT 1 FROM pw_resets WHERE token_hash = ? AND staff_id = ? AND expires_at > ?)')
      .bind(await hashPassword(password), s.id, hash, s.id, now),
    env.DB.prepare('DELETE FROM pw_resets WHERE staff_id = ?').bind(s.id),
    env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(s.id),
    env.DB.prepare('DELETE FROM mfa_pending WHERE staff_id = ?').bind(s.id),
    env.DB.prepare('DELETE FROM login_fails WHERE key = ? AND NOT EXISTS (SELECT 1 FROM login_fails WHERE key = ? AND locked_until > ?)').bind('e:' + h, 'm:' + h, now),
  ]);
  if (!r[0].meta.changes) return badLink(); // a parallel request used the link first
  await audit(env, s.id, 'pw_reset').run();
  ctx.waitUntil(sendMail(env, s.email, 'SRS Academy: পাসওয়ার্ড বদলানো হয়েছে / Password changed',
    `${s.name},\n\nআপনার SRS Academy অ্যাকাউন্টের পাসওয়ার্ড এইমাত্র বদলানো হয়েছে, আর সব ডিভাইস থেকে সাইন-আউট করা হয়েছে।\n` +
    `Your SRS Academy password was just changed and all devices were signed out.\n\n` +
    `আপনি না বদলে থাকলে এখনই মালিক বা সহায়তায় জানান।\nIf this wasn't you, tell the owner or support right away.\n`));
  return json({ ok: true, email: s.email });
}

// ---- Step 7: owner manages staff (office/teacher). Every route checks the role on the server. ----
const INVITE_MS = 24 * 60 * 60 * 1000, MAX_OWNER_MAILS = 30; // invite/reset emails the owner can send per hour
const STAFF_ROLES = ['office', 'teacher'];
const ROLE_BN = { office: 'অফিস', teacher: 'শিক্ষক' };
const idOk = (v) => Number.isInteger(v) && v > 0 && v < 2 ** 31;
const mailReady = (env) => (env.RESEND_API_KEY && env.MAIL_FROM && env.APP_URL) || env.DEV_MAIL === '1';

// Returns [user] or [null, errorResponse]. role = required role (or none: any signed-in staff).
async function requireStaff(req, env, role) {
  const user = await currentStaff(req, env);
  if (!user) return [null, json({ error: 'unauthenticated' }, 401)];
  if (role && ![].concat(role).includes(user.role)) return [null, json({ error: 'forbidden' }, 403)];
  return [user];
}

async function staffList(env) {
  const now = Date.now();
  const [staff, invites, locks] = (await env.DB.batch([
    env.DB.prepare("SELECT id, name, email, role, active, mfa_secret IS NOT NULL AS mfa FROM staff ORDER BY role = 'owner' DESC, active DESC, name"),
    env.DB.prepare("SELECT rowid AS id, name, email, role, expires_at FROM invites WHERE used_at IS NULL AND expires_at > ? AND role != 'owner' ORDER BY created_at DESC").bind(now),
    env.DB.prepare("SELECT key FROM login_fails WHERE locked_until > ? AND substr(key, 1, 2) IN ('e:', 'm:')").bind(now),
  ])).map((r) => r.results);
  const locked = new Set(locks.map((l) => l.key.slice(2)));
  for (const s of staff) { s.locked = locked.has(await sha256(s.email.toLowerCase())); s.active = !!s.active; s.mfa = !!s.mfa; }
  return json({ staff, invites });
}

async function auditList(env) {
  const { results } = await env.DB.prepare(
    'SELECT a.at, a.action, a.target, s.name AS actor FROM audit a LEFT JOIN staff s ON s.id = a.actor_id ORDER BY a.id DESC LIMIT 300'
  ).all();
  return json({ rows: results });
}

// Owner's own mail budget, so a stolen owner session can't be used to spam.
async function mailBudget(env, user, now) {
  if (!mailReady(env)) return json({ error: 'mail_off' }, 503);
  const c = await hourCount(env, 'o:' + user.id, now);
  return c.count > MAX_OWNER_MAILS ? lockedReply(c.first_at + HOUR - now) : null;
}

const inviteMail = (env, inv, base, token) => sendMail(env, inv.email, 'SRS Academy: অ্যাকাউন্ট চালু করুন / Activate your account',
  `${inv.name},\n\nSRS Academy-তে আপনাকে "${ROLE_BN[inv.role]}" হিসেবে যোগ করা হয়েছে। ২৪ ঘণ্টার মধ্যে এই লিংকে গিয়ে নিজের পাসওয়ার্ড দিন (একবারই কাজ করবে):\n` +
  `You have been added to SRS Academy as ${inv.role}. Open this link within 24 hours to set your password (works once):\n\n${base}/activate#${token}\n\n` +
  `আপনি এটা আশা না করলে ইমেইলটি উপেক্ষা করুন।\nIf you weren't expecting this, ignore this email.\n`);

const sent = (ok) => ok ? json({ ok: true }) : json({ error: 'mail_failed' }, 502);

async function staffInvite(req, env, user, body) {
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!name || name.length > 80 || /[\u0000-\u001f<>]/.test(name)) return json({ error: 'name' }, 400);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 120) return json({ error: 'email' }, 400);
  if (!STAFF_ROLES.includes(body?.role)) return json({ error: 'role' }, 400);
  if (await env.DB.prepare('SELECT 1 FROM staff WHERE email = ?').bind(email).first()) return json({ error: 'exists' }, 409);
  const now = Date.now(), stop = await mailBudget(env, user, now);
  if (stop) return stop;
  const token = newToken(), inv = { name, email, role: body.role };
  await env.DB.batch([
    env.DB.prepare('DELETE FROM invites WHERE email = ? AND used_at IS NULL').bind(email), // one open invite per email
    env.DB.prepare('INSERT INTO invites (token_hash, email, name, role, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(await sha256(token), email, name, inv.role, now, now + INVITE_MS),
    audit(env, user.id, 'invite', `${who(inv)} · ${inv.role}`),
  ]);
  return sent(await inviteMail(env, inv, appBase(env, req), token));
}

async function inviteAction(req, env, user, body, resend) {
  if (!idOk(body?.id)) return json({ error: 'bad_request' }, 400);
  const now = Date.now();
  const inv = await env.DB.prepare("SELECT name, email, role FROM invites WHERE rowid = ? AND used_at IS NULL AND role != 'owner'").bind(body.id).first();
  if (!inv) return json({ error: 'not_found' }, 404);
  if (!resend) {
    await env.DB.batch([env.DB.prepare('DELETE FROM invites WHERE rowid = ? AND used_at IS NULL').bind(body.id), audit(env, user.id, 'invite_cancel', who(inv))]);
    return json({ ok: true });
  }
  const stop = await mailBudget(env, user, now);
  if (stop) return stop;
  const token = newToken(); // replaces the old link: it stops working
  await env.DB.batch([
    env.DB.prepare('UPDATE invites SET token_hash = ?, created_at = ?, expires_at = ? WHERE rowid = ? AND used_at IS NULL').bind(await sha256(token), now, now + INVITE_MS, body.id),
    audit(env, user.id, 'invite_resend', who(inv)),
  ]);
  return sent(await inviteMail(env, inv, appBase(env, req), token));
}

async function staffUpdate(req, env, user, body) {
  if (!idOk(body?.id)) return json({ error: 'bad_request' }, 400);
  const s = await env.DB.prepare('SELECT id, name, email, role, active FROM staff WHERE id = ?').bind(body.id).first();
  if (!s) return json({ error: 'not_found' }, 404);
  if (s.role === 'owner') return json({ error: 'forbidden' }, 403); // the owner account isn't managed here
  const now = Date.now(), endAll = [ // sign the person out everywhere
    env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(s.id),
    env.DB.prepare('DELETE FROM mfa_pending WHERE staff_id = ?').bind(s.id),
  ];
  switch (body.action) {
    case 'role':
      if (!STAFF_ROLES.includes(body.role) || body.role === s.role) return json({ error: 'role' }, 400);
      await env.DB.batch([env.DB.prepare('UPDATE staff SET role = ? WHERE id = ?').bind(body.role, s.id), ...endAll,
        audit(env, user.id, 'role', `${who(s)} · ${s.role} → ${body.role}`)]);
      return json({ ok: true });
    case 'off':
    case 'on': {
      const on = body.action === 'on';
      await env.DB.batch([env.DB.prepare('UPDATE staff SET active = ? WHERE id = ?').bind(on ? 1 : 0, s.id),
        ...(on ? [] : [...endAll, env.DB.prepare('DELETE FROM pw_resets WHERE staff_id = ?').bind(s.id)]), audit(env, user.id, body.action, who(s))]);
      return json({ ok: true });
    }
    case 'unlock': {
      const h = await sha256(s.email.toLowerCase());
      await env.DB.batch([env.DB.prepare('DELETE FROM login_fails WHERE key IN (?, ?)').bind('e:' + h, 'm:' + h), audit(env, user.id, 'unlock', who(s))]);
      return json({ ok: true });
    }
    case 'reset': {
      if (!s.active) return json({ error: 'inactive' }, 409);
      const stop = await mailBudget(env, user, now);
      if (stop) return stop;
      await audit(env, user.id, 'reset_link', who(s)).run();
      return sent(await issueReset(env, s, appBase(env, req), now));
    }
  }
  return json({ error: 'bad_request' }, 400);
}

// ---- Step 8: programs, batches, admission (owner + office). Rolls/SRS IDs are given by the server at save. ----
const DESK = ['owner', 'office'];
// A class is a number 1–12 or the academy's own short name (e.g. প্লে, নার্সারি). Max 20 classes per program.
const classOf = (v) => { const c = clean(v, 20).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)); return c && c.length <= 20 && !/[<>"]/.test(c) && (!/^\d+$/.test(c) || (+c >= 1 && +c <= 12)) ? String(/^\d+$/.test(c) ? +c : c) : null; };
const classSort = (a, b) => (/^\d+$/.test(a) && /^\d+$/.test(b) ? a - b : /^\d+$/.test(a) ? -1 : /^\d+$/.test(b) ? 1 : a.localeCompare(b));
const uniqCls = (list) => list.filter((c, i) => list.findIndex((x) => x.toLowerCase() === c.toLowerCase()) === i).sort(classSort);
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const MAX_PHOTO = 160 * 1024, MAX_BODY = 300 * 1024;
const clean = (v, max) => typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max + 1) : '';
const dhakaToday = () => new Date(Date.now() + 6 * HOUR).toISOString().slice(0, 10);
const dateOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
const phoneNorm = (v) => clean(v, 20).replace(/[\s-]/g, '').replace(/^\+?880/, '0');
const bad = (field) => json({ error: 'invalid', field }, 400);
const sidOf = (year, batch, roll) => `SRS-${String(year % 100).padStart(2, '0')}-B${String(batch).padStart(2, '0')}-${String(roll).padStart(3, '0')}`;

async function setupList(req, env) {
  const [programs, batches] = (await env.DB.batch([
    env.DB.prepare('SELECT id, name, classes, archived FROM programs ORDER BY archived, id'),
    env.DB.prepare('SELECT id, program_id, class, name, archived FROM batches ORDER BY archived, program_id, CAST(class AS INTEGER) = 0, CAST(class AS INTEGER), class, id'),
  ])).map((r) => r.results);
  return json({ programs: programs.map((p) => ({ ...p, classes: JSON.parse(p.classes) })), batches });
}

async function programAdd(req, env, user, b) {
  const name = clean(b.name, 60);
  if (!name || name.length > 60) return bad('name');
  const list = Array.isArray(b.classes) ? b.classes.map(classOf) : [null];
  if (list.includes(null) || list.length > 20) return bad('classes');
  const classes = uniqCls(list);
  if (await env.DB.prepare('SELECT 1 FROM programs WHERE name = ? COLLATE NOCASE').bind(name).first()) return json({ error: 'exists' }, 409);
  const r = await env.DB.prepare('INSERT INTO programs (name, classes, created_at) VALUES (?, ?, ?) RETURNING id').bind(name, JSON.stringify(classes), Date.now()).first();
  await audit(env, user.id, 'program_add', name).run();
  return json({ ok: true, id: r.id });
}

async function batchAdd(req, env, user, b) {
  const p = idOk(b.program_id) && await env.DB.prepare('SELECT name, classes FROM programs WHERE id = ? AND archived = 0').bind(b.program_id).first();
  if (!p) return bad('program');
  const classes = JSON.parse(p.classes), cls = typeof b.class === 'string' ? b.class : '';
  if (classes.length ? !classes.includes(cls) : cls !== '') return bad('class');
  const name = clean(b.name, 40);
  if (!name || name.length > 40) return bad('name');
  if (await env.DB.prepare('SELECT 1 FROM batches WHERE program_id = ? AND class = ? AND name = ? COLLATE NOCASE').bind(b.program_id, cls, name).first())
    return json({ error: 'exists' }, 409);
  const r = await env.DB.prepare('INSERT INTO batches (program_id, class, name, created_at) VALUES (?, ?, ?, ?) RETURNING id').bind(b.program_id, cls, name, Date.now()).first();
  await audit(env, user.id, 'batch_add', `${p.name}${cls ? ' · ' + cls : ''} · ${name}`).run();
  return json({ ok: true, id: r.id });
}

// {kind: 'program'|'batch', id, name} renames; {kind, id, archived: true|false} archives/restores. IDs and rolls never change.
async function setupEdit(req, env, user, b) {
  const table = { program: 'programs', batch: 'batches' }[b.kind];
  if (!table || !idOk(b.id)) return bad('id');
  const row = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(b.id).first();
  if (!row) return json({ error: 'not_found' }, 404);
  if (b.kind === 'program' && 'add_class' in b) { // classes can be added later, never removed (batches and rolls depend on them)
    const old = JSON.parse(row.classes), c = classOf(b.add_class);
    if (!c || !old.length || old.length >= 20) return bad('class'); // a "no fixed class" program stays that way
    if (old.some((x) => x.toLowerCase() === c.toLowerCase())) return json({ error: 'exists' }, 409);
    await env.DB.batch([env.DB.prepare('UPDATE programs SET classes = ? WHERE id = ?').bind(JSON.stringify(uniqCls([...old, c])), b.id),
      audit(env, user.id, 'class_add', `${row.name} · ${c}`)]);
    return json({ ok: true });
  }
  if (typeof b.archived === 'boolean') {
    await env.DB.batch([env.DB.prepare(`UPDATE ${table} SET archived = ? WHERE id = ?`).bind(b.archived ? 1 : 0, b.id),
      audit(env, user.id, b.archived ? 'archive' : 'restore', row.name)]);
    return json({ ok: true });
  }
  const max = b.kind === 'program' ? 60 : 40, name = clean(b.name, max);
  if (!name || name.length > max) return bad('name');
  const dupe = b.kind === 'program'
    ? env.DB.prepare('SELECT 1 FROM programs WHERE name = ? COLLATE NOCASE AND id != ?').bind(name, b.id)
    : env.DB.prepare('SELECT 1 FROM batches WHERE program_id = ? AND class = ? AND name = ? COLLATE NOCASE AND id != ?').bind(row.program_id, row.class, name, b.id);
  if (await dupe.first()) return json({ error: 'exists' }, 409);
  await env.DB.batch([env.DB.prepare(`UPDATE ${table} SET name = ? WHERE id = ?`).bind(name, b.id), audit(env, user.id, 'rename', `${row.name} → ${name}`)]);
  return json({ ok: true });
}

// Next roll preview only. The real roll is taken at save (see admit).
async function rollPreview(req, env) {
  const q = new URL(req.url).searchParams, batch = Number(q.get('batch')), year = Number(q.get('year'));
  if (!idOk(batch) || !Number.isInteger(year) || year < 2000 || year > 2100) return bad('batch');
  const r = await env.DB.prepare('SELECT COALESCE(MAX(roll), 0) + 1 AS roll FROM students WHERE batch_id = ? AND year = ?').bind(batch, year).first();
  return json({ roll: r.roll, sid: sidOf(year, batch, r.roll) });
}

async function admit(req, env, user, b) {
  const v = {}, today = dhakaToday();
  for (const [k, max] of [['name_bn', 80], ['name_en', 80], ['guardian', 80], ['address', 200], ['school', 120]]) {
    v[k] = clean(b[k], max);
    if (v[k].length > max) return bad(k);
  }
  if (!v.name_bn && !v.name_en) return bad('name');
  for (const k of ['phone', 'gphone']) {
    v[k] = phoneNorm(b[k]);
    if (v[k] && !/^01[3-9]\d{8}$/.test(v[k])) return bad(k);
  }
  if (!v.phone && !v.gphone) return bad('gphone');
  v.adm_date = typeof b.adm_date === 'string' && b.adm_date ? b.adm_date : today;
  if (!dateOk(v.adm_date) || v.adm_date > today || v.adm_date < `${+today.slice(0, 4) - 1}${today.slice(4)}`) return bad('adm_date');
  v.dob = typeof b.dob === 'string' ? b.dob : '';
  if (v.dob && (!dateOk(v.dob) || v.dob >= today || v.dob < '1950-01-01')) return bad('dob');
  v.gender = ['Male', 'Female'].includes(b.gender) ? b.gender : '';
  v.blood = BLOOD.includes(b.blood) ? b.blood : '';
  const pay = b.pay === '' || b.pay == null ? 0 : Number(b.pay);
  if (!Number.isFinite(pay) || pay < 0 || pay > 1e6) return bad('pay');
  v.pay = Math.round(pay * 100);
  const batch = idOk(b.batch_id) && await env.DB.prepare(
    'SELECT x.id FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id = ? AND x.archived = 0 AND p.archived = 0').bind(b.batch_id).first();
  if (!batch) return bad('batch');
  let photo = null;
  if (b.photo != null) {
    try { photo = typeof b.photo === 'string' && b.photo.length <= MAX_PHOTO * 1.4 ? unb64(b.photo) : null; } catch { photo = null; }
    const n = photo?.length; // optimized JPEG only (the browser makes it)
    if (!n || n > MAX_PHOTO || photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff || photo[n - 2] !== 0xff || photo[n - 1] !== 0xd9) return bad('photo');
  }
  const key = photo && `p/${newToken()}.jpg`;
  if (photo) await env.PHOTOS.put(key, photo, { httpMetadata: { contentType: 'image/jpeg' } });
  const year = +v.adm_date.slice(0, 4), yy = year % 100;
  // One statement: the roll is computed and taken atomically (D1 runs writes one at a time); UNIQUE(batch, year, roll) guards it too.
  const ins = () => env.DB.prepare(
    `INSERT INTO students (sid, batch_id, year, roll, adm_date, name_bn, name_en, phone, guardian, gphone, dob, address, school, gender, blood, pay, photo_key, created_by, created_at)
     SELECT printf('SRS-%02d-B%02d-%03d', ?1, ?2, n), ?2, ?3, n, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18
     FROM (SELECT COALESCE(MAX(roll), 0) + 1 AS n FROM students WHERE batch_id = ?2 AND year = ?3) RETURNING id, sid, roll`
  ).bind(yy, batch.id, year, v.adm_date, v.name_bn, v.name_en, v.phone, v.guardian, v.gphone, v.dob, v.address, v.school, v.gender, v.blood, v.pay, key, user.id, Date.now()).first();
  let row;
  for (let i = 0; i < 3 && !row; i++) {
    try { row = await ins(); } catch (e) { if (i === 2 || !/UNIQUE/i.test(String(e?.message))) { if (key) await env.PHOTOS.delete(key); throw e; } }
  }
  if (v.pay) await receiptIns(env, { tok: null, student: row.id, kind: 'admission', method: 'cash', amount: v.pay, paid_on: v.adm_date, by: user.id, ver: 0 }).run(); // admission money → receipt
  await audit(env, user.id, 'admit', `${v.name_bn || v.name_en} · ${row.sid}`).run();
  return json({ ok: true, id: row.id, sid: row.sid, roll: row.roll });
}

async function photo(req, env) {
  const id = Number(new URL(req.url).searchParams.get('id'));
  const s = idOk(id) && await env.DB.prepare('SELECT photo_key FROM students WHERE id = ?').bind(id).first();
  const obj = s?.photo_key && await env.PHOTOS.get(s.photo_key);
  if (!obj) return json({ error: 'not_found' }, 404);
  return new Response(obj.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } });
}

// One student's record for printing (form, slip, ID card). ?id= or ?sid= (SRS ID).
async function student(req, env) {
  const q = new URL(req.url).searchParams, id = Number(q.get('id')), sid = clean(q.get('sid') || '', 40).toUpperCase();
  if (!idOk(id) && !/^SRS-\d{2}-B\d{2,}-\d{3,}$/.test(sid)) return bad('id');
  const s = await env.DB.prepare(
    `SELECT s.id, s.sid, s.roll, s.adm_date, s.name_bn, s.name_en, s.phone, s.guardian, s.gphone, s.dob, s.address, s.school, s.gender, s.blood, s.pay,
       s.photo_key IS NOT NULL AS photo, x.class, x.name AS batch, p.name AS program
     FROM students s JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id WHERE ${idOk(id) ? 's.id = ?' : 's.sid = ?'}`).bind(idOk(id) ? id : sid).first();
  return s ? json({ student: { ...s, pay: s.pay / 100 } }) : json({ error: 'not_found' }, 404);
}

// ---- Step 9: batches and student attendance. Any teacher may take any batch's attendance (owner's decision); office only views batches. ----
const ATT = ['owner', 'teacher'], ALL3 = ['owner', 'office', 'teacher'];
const STATUS = ['present', 'absent', 'late', 'leave'];
const attDate = (v) => { const today = dhakaToday(); return typeof v === 'string' && dateOk(v) && v <= today && v >= `${+today.slice(0, 4) - 1}${today.slice(4)}` ? v : null; };
const batchLabel = (b) => `${b.program}${b.class ? ' · ' + b.class : ''} · ${b.name}`;
const batchRow = (env, id) => env.DB.prepare('SELECT x.id, x.name, x.class, x.archived OR p.archived AS archived, p.name AS program FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id = ?').bind(id).first();

// Live batches with student counts and the attendance state for ?date= (default today).
async function batchList(req, env) {
  const date = attDate(new URL(req.url).searchParams.get('date') || dhakaToday());
  if (!date) return bad('date');
  const { results } = await env.DB.prepare(
    `SELECT x.id, x.name, x.class, p.id AS program_id, p.name AS program,
       (SELECT COUNT(*) FROM students s WHERE s.batch_id = x.id) AS n,
       (SELECT COUNT(*) FROM students s WHERE s.batch_id = x.id AND s.adm_date <= ?1) AS due,
       d.id IS NOT NULL AS taken, d.locked_at IS NOT NULL AS locked,
       (SELECT COUNT(*) FROM att_marks m WHERE m.day_id = d.id) AS marked,
       (SELECT COUNT(*) FROM att_marks m WHERE m.day_id = d.id AND m.status IN ('present', 'late')) AS present,
       (SELECT COUNT(*) FROM att_marks m WHERE m.day_id = d.id AND m.status = 'absent') AS absent,
       (SELECT COUNT(*) FROM att_marks m WHERE m.day_id = d.id AND m.status = 'leave') AS leave
     FROM batches x JOIN programs p ON p.id = x.program_id LEFT JOIN att_days d ON d.batch_id = x.id AND d.date = ?1
     WHERE x.archived = 0 AND p.archived = 0
     ORDER BY p.id, CAST(x.class AS INTEGER) = 0, CAST(x.class AS INTEGER), x.class, x.id`).bind(date).all();
  return json({ date, batches: results });
}

// Students of one batch. Teachers get roll and name only (no SRS ID, phones or money).
async function roster(req, env, user) {
  const id = Number(new URL(req.url).searchParams.get('batch'));
  const b = idOk(id) && await batchRow(env, id);
  if (!b) return json({ error: 'not_found' }, 404);
  const desk = user.role !== 'teacher';
  const { results } = await env.DB.prepare(
    `SELECT id, roll, year, COALESCE(NULLIF(name_bn, ''), name_en) AS name${desk ? ', sid, name_en' : ''} FROM students WHERE batch_id = ? ORDER BY year DESC, roll`).bind(id).all();
  return json({ batch: b, students: results });
}

async function attDay(env, batch, date) {
  const day = await env.DB.prepare('SELECT d.id, d.locked_at, s.name AS locked_by FROM att_days d LEFT JOIN staff s ON s.id = d.locked_by WHERE d.batch_id = ? AND d.date = ?').bind(batch, date).first();
  const [st, ch] = (await env.DB.batch([
    env.DB.prepare(`SELECT s.id, s.roll, s.year, COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS name, m.status
      FROM students s LEFT JOIN att_marks m ON m.student_id = s.id AND m.day_id = ? WHERE s.batch_id = ? AND s.adm_date <= ? ORDER BY s.year DESC, s.roll`).bind(day?.id ?? 0, batch, date),
    env.DB.prepare(`SELECT c.at, c.old, c.new, c.reason, f.name AS by, s.roll, COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS name
      FROM att_changes c JOIN students s ON s.id = c.student_id LEFT JOIN staff f ON f.id = c.by WHERE c.day_id = ? ORDER BY c.id DESC LIMIT 200`).bind(day?.id ?? 0),
  ])).map((r) => r.results);
  return { date, locked: !!day?.locked_at, locked_at: day?.locked_at ?? null, locked_by: day?.locked_by ?? null, taken: !!day, students: st, changes: ch };
}

async function attGet(req, env) {
  const q = new URL(req.url).searchParams, id = Number(q.get('batch')), date = attDate(q.get('date'));
  if (!date) return bad('date');
  const b = idOk(id) && await batchRow(env, id);
  if (!b) return json({ error: 'not_found' }, 404);
  return json({ batch: b, ...(await attDay(env, id, date)) });
}

// {batch, date, marks: [{id, status}], reason?, lock?}. Changing a saved mark needs a reason (kept in att_changes).
// After lock only the owner can change marks. Lock needs every student of that date marked.
async function attSave(req, env, user, b) {
  const date = attDate(b.date);
  if (!date) return bad('date');
  const bt = idOk(b.batch) && await batchRow(env, b.batch);
  if (!bt) return bad('batch');
  const marks = Array.isArray(b.marks) ? b.marks : null;
  if (!marks || marks.length > 1000 || marks.some((m) => !m || !idOk(m.id) || !STATUS.includes(m.status))) return bad('marks');
  const reason = clean(b.reason, 200), owner = user.role === 'owner';
  if (reason.length > 200) return bad('reason');
  const cur = await attDay(env, bt.id, date);
  if (cur.locked && !owner) return json({ error: 'locked' }, 409);
  if (!cur.taken && bt.archived) return bad('batch');
  const have = new Map(cur.students.map((s) => [s.id, s]));
  if (marks.some((m) => !have.has(m.id))) return bad('marks');
  const changes = marks.filter((m) => have.get(m.id).status && have.get(m.id).status !== m.status);
  if (changes.length && reason.length < 3) return bad('reason');
  const now = Date.now(), DB = env.DB;
  await DB.prepare('INSERT OR IGNORE INTO att_days (batch_id, date, created_at) VALUES (?, ?, ?)').bind(bt.id, date, now).run();
  const day = '(SELECT id FROM att_days WHERE batch_id = ?1 AND date = ?2)', open = `(?3 OR (SELECT locked_at FROM att_days WHERE batch_id = ?1 AND date = ?2) IS NULL)`;
  const stmts = [];
  for (const m of changes) { // logged first, while the old value is still in place; only if the row really changes now
    stmts.push(DB.prepare(`INSERT INTO att_changes (day_id, student_id, old, new, reason, by, at)
      SELECT m.day_id, m.student_id, m.status, ?5, ?6, ?7, ?8 FROM att_marks m WHERE m.day_id = ${day} AND m.student_id = ?4 AND m.status != ?5 AND ${open}`)
      .bind(bt.id, date, owner ? 1 : 0, m.id, m.status, reason, user.id, now));
  }
  for (const m of marks.filter((x) => have.get(x.id).status !== x.status)) {
    stmts.push(DB.prepare(`INSERT INTO att_marks (day_id, student_id, status, marked_by, marked_at) SELECT ${day}, ?4, ?5, ?6, ?7 WHERE ${open}
      ON CONFLICT (day_id, student_id) DO UPDATE SET status = excluded.status, marked_by = excluded.marked_by, marked_at = excluded.marked_at`)
      .bind(bt.id, date, owner ? 1 : 0, m.id, m.status, user.id, now));
  }
  if (b.lock === true && !cur.locked) {
    stmts.push(DB.prepare(`UPDATE att_days SET locked_at = ?3, locked_by = ?4 WHERE batch_id = ?1 AND date = ?2 AND locked_at IS NULL
      AND (SELECT COUNT(*) FROM students WHERE batch_id = ?1 AND adm_date <= ?2) = (SELECT COUNT(*) FROM att_marks WHERE day_id = ${day})`).bind(bt.id, date, now, user.id));
  }
  if (changes.length) stmts.push(audit(env, user.id, cur.locked ? 'att_fix' : 'att_change', `${batchLabel(bt)} · ${date} · ${changes.length}`));
  if (b.lock === true && !cur.locked) { // logged only if the lock above really happened
    stmts.push(DB.prepare(`INSERT INTO audit (at, actor_id, action, target) SELECT ?3, ?4, 'att_lock', ?5
      WHERE (SELECT locked_at FROM att_days WHERE batch_id = ?1 AND date = ?2) = ?3`).bind(bt.id, date, now, user.id, `${batchLabel(bt)} · ${date}`));
  }
  if (stmts.length) await DB.batch(stmts);
  const after = await attDay(env, bt.id, date);
  if (!owner && !cur.locked && after.locked && b.lock !== true) return json({ error: 'locked' }, 409); // locked by the owner meanwhile
  if (b.lock === true && !after.locked) return json({ error: 'unmarked', n: after.students.filter((s) => !s.status).length }, 400); // marks are saved, lock is not
  return json({ ok: true, batch: bt, ...after });
}

// ---- Step 10: fees, receipts, expenses, accounts. Owner + office collect; only the owner sets fees, waives, voids and approves. ----
// Money is kept in poisha; the API speaks taka. Dues run from the admission month; a payment covers the oldest due month first,
// then up to 12 months in advance. Nothing is deleted: voids, waivers and decisions keep who/when/why.
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const addM = (m, n) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
const curMonth = () => dhakaToday().slice(0, 7);
const monthOk = (v, back = 600, ahead = 12) => typeof v === 'string' && MONTH_RE.test(v) && v >= addM(curMonth(), -back) && v <= addM(curMonth(), ahead) ? v : null;
const poisha = (v) => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+(\.\d{1,2})?$/.test(v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 1e7 && Math.abs(Math.round(n * 100) - n * 100) < 1e-6 ? Math.round(n * 100) : null; };
const tk100 = (p) => p / 100;
const METHODS = ['cash', 'bank'];
const EXP_CATS = ['salary', 'guest', 'rent', 'utility', 'print', 'office', 'other'];
const rateAt = (list, m) => { let r; for (const x of list || []) if (x.from_month <= m) r = x.amount; return r; }; // list sorted by from_month
const nameSql = "COALESCE(NULLIF(s.name_bn, ''), s.name_en)";

// Month-by-month fee state for the students matched by `where`. One student → only that student's rows are read.
async function feeState(env, where, binds, one) {
  const f = one ? ' WHERE student_id = ?' : '';
  const [students, rates, waivers, paid] = (await env.DB.batch([
    env.DB.prepare(`SELECT s.id, s.sid, s.roll, s.year, s.batch_id, s.adm_date, s.fee_ver, ${nameSql} AS name FROM students s WHERE ${where} ORDER BY s.year DESC, s.roll`).bind(...binds),
    one ? env.DB.prepare('SELECT batch_id, student_id, from_month, amount FROM fee_rates WHERE student_id = ?1 OR batch_id = (SELECT batch_id FROM students WHERE id = ?1) ORDER BY from_month').bind(one)
      : env.DB.prepare('SELECT batch_id, student_id, from_month, amount FROM fee_rates ORDER BY from_month'),
    env.DB.prepare('SELECT student_id, month, reason FROM waivers' + f).bind(...(one ? [one] : [])),
    env.DB.prepare(`SELECT r.student_id, l.month, SUM(l.amount) AS amt FROM receipt_lines l JOIN receipts r ON r.id = l.receipt_id WHERE r.void_at IS NULL${one ? ' AND r.student_id = ?' : ''} GROUP BY r.student_id, l.month`).bind(...(one ? [one] : [])),
  ])).map((r) => r.results);
  const bR = new Map(), sR = new Map(), W = new Map(), P = new Map(), last = new Map();
  for (const r of rates) { const [m, k] = r.batch_id != null ? [bR, r.batch_id] : [sR, r.student_id]; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  for (const w of waivers) W.set(w.student_id + '|' + w.month, w.reason);
  for (const p of paid) { P.set(p.student_id + '|' + p.month, p.amt); if (p.month > (last.get(p.student_id) || '')) last.set(p.student_id, p.month); }
  const cur = curMonth();
  const feeAt = (s, m) => rateAt(sR.get(s.id), m) ?? rateAt(bR.get(s.batch_id), m) ?? 0; // own fee (null = batch fee) → batch fee → 0
  const monthOf = (s, m) => { const k = s.id + '|' + m, fee = feeAt(s, m), pd = P.get(k) || 0, w = W.has(k);
    return { m, fee, paid: pd, waived: w, reason: w ? W.get(k) : undefined, due: w ? 0 : Math.max(fee - pd, 0) }; };
  for (const s of students) {
    s.start = s.adm_date.slice(0, 7); s.months = []; s.balance = 0;
    const end = (last.get(s.id) || '') > cur ? last.get(s.id) : cur;
    for (let m = s.start; m <= end; m = addM(m, 1)) { const x = monthOf(s, m); s.months.push(x); if (m <= cur) s.balance += x.due; }
    s.at = (m) => (m < s.start ? null : monthOf(s, m));
    s.own = sR.get(s.id) || [];
  }
  return { students, feeAt, monthOf, bR };
}
const statusOf = (x) => !x ? 'na' : x.waived ? 'waived' : !x.fee && !x.paid ? 'nofee' : x.paid >= x.fee ? 'paid' : x.paid ? 'partial' : 'due';
const pubMonth = (x) => ({ m: x.m, fee: tk100(x.fee), paid: tk100(x.paid), due: tk100(x.due), waived: x.waived, reason: x.reason });

// GET /api/fees?month= → paid/partial/due counts per live batch for that month.
async function feeBatches(req, env) {
  const month = monthOk(new URL(req.url).searchParams.get('month') || curMonth(), 24);
  return month ? json({ month, batches: await batchSummary(env, month) }) : bad('month');
}
async function batchSummary(env, month) {
  const { results: batches } = await env.DB.prepare(`SELECT x.id, x.name, x.class, p.id AS program_id, p.name AS program FROM batches x JOIN programs p ON p.id = x.program_id
    WHERE x.archived = 0 AND p.archived = 0 ORDER BY p.id, CAST(x.class AS INTEGER) = 0, CAST(x.class AS INTEGER), x.class, x.id`).all();
  const { students, bR } = await feeState(env, '1', []);
  const by = new Map(batches.map((b) => [b.id, Object.assign(b, { fee: tk100(rateAt(bR.get(b.id), month) ?? 0), n: 0, paid: 0, partial: 0, due: 0, waived: 0, nofee: 0, collected: 0, dueAmt: 0 })]));
  for (const s of students) {
    const b = by.get(s.batch_id), x = s.at(month); if (!b || !x) continue;
    b.n++; b[statusOf(x)]++; b.collected += x.paid; b.dueAmt += x.due;
  }
  for (const b of batches) { b.collected = tk100(b.collected); b.dueAmt = tk100(b.dueAmt); }
  return batches;
}

// GET /api/fees/batch?batch=&month= → one batch's students with that month's status and their total due.
async function feeBatch(req, env) {
  const q = new URL(req.url).searchParams, id = Number(q.get('batch')), month = monthOk(q.get('month') || curMonth(), 24);
  if (!month) return bad('month');
  const b = idOk(id) && await batchRow(env, id);
  if (!b) return json({ error: 'not_found' }, 404);
  const { students, bR } = await feeState(env, 's.batch_id = ?', [id]);
  return json({ month, batch: { ...b, fee: tk100(rateAt(bR.get(id), month) ?? 0), from: (bR.get(id) || []).at(-1)?.from_month || null },
    students: students.filter((s) => s.start <= month).map((s) => { const x = s.at(month);
      return { id: s.id, sid: s.sid, roll: s.roll, name: s.name, status: statusOf(x), fee: tk100(x.fee), paid: tk100(x.paid), balance: tk100(s.balance) }; }) });
}

// GET /api/fees/student?id= → months, receipts and own-fee history of one student.
async function feeStudent(req, env) {
  const id = Number(new URL(req.url).searchParams.get('id'));
  if (!idOk(id)) return bad('id');
  const { students, feeAt } = await feeState(env, 's.id = ?', [id], id);
  const s = students[0]; if (!s) return json({ error: 'not_found' }, 404);
  const [b, rc] = await Promise.all([batchRow(env, s.batch_id), env.DB.prepare(`SELECT r.id, r.no, r.kind, r.method, r.amount, r.paid_on, r.note, r.void_at, r.void_reason, f.name AS by
    FROM receipts r LEFT JOIN staff f ON f.id = r.by_id WHERE r.student_id = ? ORDER BY r.id DESC LIMIT 200`).bind(id).all()]);
  const cur = curMonth(), ahead = [];
  for (let m = addM(s.months.at(-1).m, 1); m <= addM(cur, 12); m = addM(m, 1)) { const x = s.at(m); if (x.due) ahead.push(pubMonth(x)); }
  return json({ student: { id: s.id, sid: s.sid, roll: s.roll, name: s.name, adm_date: s.adm_date, batch: b, fee: tk100(feeAt(s, cur)),
    own: s.own.length && s.own.at(-1).amount != null ? tk100(s.own.at(-1).amount) : null, ver: s.fee_ver },
    months: s.months.map(pubMonth), ahead, balance: tk100(s.balance),
    receipts: rc.results.map((r) => ({ ...r, amount: tk100(r.amount) })) });
}

// GET /api/fees/find?q= → students by name, roll, phone or SRS ID across batches (max 20).
async function feeFind(req, env) {
  const q = clean(new URL(req.url).searchParams.get('q') || '', 40).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  if (!q || q.length > 40) return json({ students: [] });
  const like = '%' + q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
  const { results } = await env.DB.prepare(`SELECT s.id, s.sid, s.roll, ${nameSql} AS name, x.name AS batch, x.class, p.name AS program
    FROM students s JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id
    WHERE s.sid LIKE ?1 ESCAPE '\\' OR s.name_bn LIKE ?1 ESCAPE '\\' OR s.name_en LIKE ?1 ESCAPE '\\' OR s.gphone LIKE ?1 ESCAPE '\\' OR s.phone LIKE ?1 ESCAPE '\\' OR CAST(s.roll AS TEXT) = ?2
    ORDER BY s.id DESC LIMIT 20`).bind(like, q.replace(/^0+/, '')).all();
  return json({ students: results });
}

const receiptIns = (env, o) => env.DB.prepare(
  `INSERT INTO receipts (year, seq, no, tok, student_id, kind, method, amount, paid_on, note, by_id, at)
   SELECT ?1, n, printf('R%02d-%05d', ?1 % 100, n), ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10
   FROM (SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM receipts WHERE year = ?1) WHERE (SELECT fee_ver FROM students WHERE id = ?3) = ?11`
).bind(+o.paid_on.slice(0, 4), o.tok, o.student, o.kind, o.method, o.amount, o.paid_on, o.note || '', o.by, Date.now(), o.ver);

// POST {student, amount, method, note?, ver} → receipt. ver = the fee_ver the screen was showing; if anything changed meanwhile → 409.
async function feePay(req, env, user, b) {
  const amount = poisha(b.amount), note = clean(b.note, 120);
  if (!amount) return bad('amount');
  if (!METHODS.includes(b.method)) return bad('method');
  if (note.length > 120) return bad('note');
  if (!idOk(b.student) || !Number.isInteger(b.ver)) return bad('student');
  const { students } = await feeState(env, 's.id = ?', [b.student], b.student);
  const s = students[0]; if (!s) return json({ error: 'not_found' }, 404);
  if (s.fee_ver !== b.ver) return json({ error: 'changed' }, 409);
  const lines = []; let left = amount, max = 0;
  for (let m = s.start; m <= addM(curMonth(), 12); m = addM(m, 1)) { // oldest due first, then advance (≤ 12 months ahead)
    const x = s.at(m); max += x.due;
    if (x.due && left) { const a = Math.min(x.due, left); lines.push({ m, a }); left -= a; }
  }
  if (left) return json({ error: 'too_much', max: tk100(max) }, 400);
  const tok = newToken();
  const [ins] = await env.DB.batch([
    receiptIns(env, { tok, student: s.id, kind: 'fee', method: b.method, amount, paid_on: dhakaToday(), note, by: user.id, ver: s.fee_ver }),
    env.DB.prepare('UPDATE students SET fee_ver = fee_ver + 1 WHERE id = ? AND EXISTS (SELECT 1 FROM receipts WHERE tok = ?)').bind(s.id, tok),
    env.DB.prepare(`INSERT INTO receipt_lines (receipt_id, month, amount) SELECT r.id, json_extract(j.value, '$.m'), json_extract(j.value, '$.a') FROM receipts r, json_each(?) j WHERE r.tok = ?`).bind(JSON.stringify(lines), tok),
  ]);
  if (!ins.meta.changes) return json({ error: 'changed' }, 409);
  const r = await env.DB.prepare('SELECT id, no FROM receipts WHERE tok = ?').bind(tok).first();
  await audit(env, user.id, 'fee_pay', `${s.name} · ${s.sid} · ${r.no} · ৳${tk100(amount)}`).run();
  return json({ ok: true, id: r.id, no: r.no, lines: lines.map((l) => ({ m: l.m, amount: tk100(l.a) })) });
}

const ownerOnly = (user) => user.role !== 'owner' && json({ error: 'forbidden' }, 403);
const reasonOf = (v) => { const r = clean(v, 200); return r.length >= 3 && r.length <= 200 ? r : null; };

// POST {batch, from, amount} or {student, from, amount|null} (owner). A new fee counts from `from` on; earlier months keep the old fee.
async function feeRate(req, env, user, b) {
  const no = ownerOnly(user); if (no) return no;
  const from = monthOk(b.from, 600, 12); if (!from) return bad('from');
  const own = 'student' in b, amount = own && b.amount === null ? null : poisha(b.amount);
  if (amount === null && !own) return bad('amount');
  if (amount === null && b.amount !== null) return bad('amount');
  const target = own ? idOk(b.student) && await env.DB.prepare(`SELECT s.id, s.sid, ${nameSql} AS name FROM students s WHERE s.id = ?`).bind(b.student).first()
    : idOk(b.batch) && await batchRow(env, b.batch);
  if (!target) return json({ error: 'not_found' }, 404);
  const col = own ? 'student_id' : 'batch_id';
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM fee_rates WHERE ${col} = ? AND from_month = ?`).bind(target.id, from),
    env.DB.prepare(`INSERT INTO fee_rates (${col}, from_month, amount, by_id, at) VALUES (?, ?, ?, ?, ?)`).bind(target.id, from, amount, user.id, Date.now()),
    env.DB.prepare(`UPDATE students SET fee_ver = fee_ver + 1 WHERE ${own ? 'id' : 'batch_id'} = ?`).bind(target.id),
    audit(env, user.id, own ? 'fee_own' : 'fee_rate', `${own ? target.name + ' · ' + target.sid : batchLabel(target)} · ${from} · ${amount === null ? '—' : '৳' + tk100(amount)}`),
  ]);
  return json({ ok: true });
}

// POST {student, month, on, reason} (owner). on=true waives the month's remaining due; on=false takes the waiver back.
async function feeWaive(req, env, user, b) {
  const no = ownerOnly(user); if (no) return no;
  const reason = reasonOf(b.reason); if (!reason) return bad('reason');
  const month = monthOk(b.month); if (!month || typeof b.on !== 'boolean') return bad('month');
  const s = idOk(b.student) && await env.DB.prepare(`SELECT s.id, s.sid, s.adm_date, ${nameSql} AS name FROM students s WHERE s.id = ?`).bind(b.student).first();
  if (!s) return json({ error: 'not_found' }, 404);
  if (month < s.adm_date.slice(0, 7)) return bad('month');
  const [ch] = await env.DB.batch([
    b.on ? env.DB.prepare('INSERT OR IGNORE INTO waivers (student_id, month, reason, by_id, at) VALUES (?, ?, ?, ?, ?)').bind(s.id, month, reason, user.id, Date.now())
      : env.DB.prepare('DELETE FROM waivers WHERE student_id = ? AND month = ?').bind(s.id, month),
    env.DB.prepare('INSERT INTO waiver_log (student_id, month, waived, reason, by_id, at) SELECT ?, ?, ?, ?, ?, ? WHERE changes() > 0').bind(s.id, month, b.on ? 1 : 0, reason, user.id, Date.now()),
    env.DB.prepare('UPDATE students SET fee_ver = fee_ver + 1 WHERE id = ?').bind(s.id),
  ]);
  if (!ch.meta.changes) return json({ error: 'exists' }, 409);
  await audit(env, user.id, b.on ? 'fee_waive' : 'fee_unwaive', `${s.name} · ${s.sid} · ${month} · ${reason}`).run();
  return json({ ok: true });
}

// POST {id, reason} (owner). The receipt stays findable and printable, marked void; its months become due again.
async function feeVoid(req, env, user, b) {
  const no = ownerOnly(user); if (no) return no;
  const reason = reasonOf(b.reason); if (!reason) return bad('reason');
  const r = idOk(b.id) && await env.DB.prepare(`SELECT r.id, r.no, r.amount, r.student_id, s.sid, ${nameSql} AS name FROM receipts r JOIN students s ON s.id = r.student_id WHERE r.id = ?`).bind(b.id).first();
  if (!r) return json({ error: 'not_found' }, 404);
  const [u] = await env.DB.batch([
    env.DB.prepare('UPDATE receipts SET void_at = ?, void_by = ?, void_reason = ? WHERE id = ? AND void_at IS NULL').bind(Date.now(), user.id, reason, r.id),
    env.DB.prepare('UPDATE students SET fee_ver = fee_ver + 1 WHERE id = ?').bind(r.student_id),
  ]);
  if (!u.meta.changes) return json({ error: 'exists' }, 409);
  await audit(env, user.id, 'receipt_void', `${r.no} · ${r.name} · ${r.sid} · ৳${tk100(r.amount)} · ${reason}`).run();
  return json({ ok: true });
}

// GET /api/receipts?q=&from=&to= → list (max 100, newest first). q: receipt no, SRS ID or name.
async function receiptList(req, env) {
  const p = new URL(req.url).searchParams, q = clean(p.get('q') || '', 40), from = p.get('from') || '', to = p.get('to') || '';
  if (q.length > 40 || (from && !dateOk(from)) || (to && !dateOk(to))) return bad('q');
  const like = '%' + q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
  const { results } = await env.DB.prepare(`SELECT r.id, r.no, r.kind, r.method, r.amount, r.paid_on, r.void_at IS NOT NULL AS void, s.sid, s.roll, ${nameSql} AS name
    FROM receipts r JOIN students s ON s.id = r.student_id
    WHERE (?1 = '' OR r.no LIKE ?2 ESCAPE '\\' OR s.sid LIKE ?2 ESCAPE '\\' OR s.name_bn LIKE ?2 ESCAPE '\\' OR s.name_en LIKE ?2 ESCAPE '\\')
      AND (?3 = '' OR r.paid_on >= ?3) AND (?4 = '' OR r.paid_on <= ?4) ORDER BY r.id DESC LIMIT 100`).bind(q, like, from, to).all();
  return json({ receipts: results.map((r) => ({ ...r, amount: tk100(r.amount) })) });
}

// GET /api/receipt?ids=1,2,3 → full receipts for printing (max 40).
async function receiptPrint(req, env) {
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').map(Number);
  if (!ids.length || ids.length > 40 || !ids.every(idOk)) return bad('ids');
  const qs = ids.map(() => '?').join(',');
  const [rc, ln] = (await env.DB.batch([
    env.DB.prepare(`SELECT r.id, r.no, r.kind, r.method, r.amount, r.paid_on, r.note, r.void_at, r.void_reason, f.name AS by, s.sid, s.roll, s.name_bn, s.name_en, x.name AS batch, x.class, p.name AS program
      FROM receipts r JOIN students s ON s.id = r.student_id JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id LEFT JOIN staff f ON f.id = r.by_id WHERE r.id IN (${qs})`).bind(...ids),
    env.DB.prepare(`SELECT receipt_id, month, amount FROM receipt_lines WHERE receipt_id IN (${qs}) ORDER BY month`).bind(...ids),
  ])).map((r) => r.results);
  const order = new Map(ids.map((id, i) => [id, i]));
  return json({ receipts: rc.sort((a, b) => order.get(a.id) - order.get(b.id)).map((r) => ({ ...r, amount: tk100(r.amount),
    lines: ln.filter((l) => l.receipt_id === r.id).map((l) => ({ m: l.month, amount: tk100(l.amount) })) })) });
}

// Expenses. Office sees and submits its own; the owner sees all, approves or rejects, and the owner's own entries count at once.
async function expenseList(req, env, user) {
  const p = new URL(req.url).searchParams, month = p.get('month') || '', status = p.get('status') || '';
  if ((month && !MONTH_RE.test(month)) || (status && !['pending', 'approved', 'rejected'].includes(status))) return bad('month');
  const own = user.role !== 'owner';
  const { results } = await env.DB.prepare(`SELECT e.id, e.category, e.title, e.amount, e.method, e.bill_date, e.note, e.status, e.at, e.decided_at, e.decision_note, a.name AS by, d.name AS decided_by
    FROM expenses e LEFT JOIN staff a ON a.id = e.by_id LEFT JOIN staff d ON d.id = e.decided_by
    WHERE (?1 = '' OR substr(e.bill_date, 1, 7) = ?1) AND (?2 = '' OR e.status = ?2) AND (?3 = 0 OR e.by_id = ?4)
    ORDER BY e.status = 'pending' DESC, e.id DESC LIMIT 200`).bind(month, status, own ? 1 : 0, user.id).all();
  return json({ expenses: results.map((e) => ({ ...e, amount: tk100(e.amount) })) });
}

async function expenseAdd(req, env, user, b) {
  const title = clean(b.title, 100), note = clean(b.note, 200), amount = poisha(b.amount), today = dhakaToday();
  if (!EXP_CATS.includes(b.category)) return bad('category');
  if (!title || title.length > 100) return bad('title');
  if (!amount) return bad('amount');
  if (!METHODS.includes(b.method)) return bad('method');
  if (typeof b.bill_date !== 'string' || !dateOk(b.bill_date) || b.bill_date > today || b.bill_date < `${+today.slice(0, 4) - 1}${today.slice(4)}`) return bad('bill_date');
  if (note.length > 200) return bad('note');
  const owner = user.role === 'owner', now = Date.now();
  const r = await env.DB.prepare(`INSERT INTO expenses (category, title, amount, method, bill_date, note, by_id, at, status, decided_by, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`)
    .bind(b.category, title, amount, b.method, b.bill_date, note, user.id, now, owner ? 'approved' : 'pending', owner ? user.id : null, owner ? now : null).first();
  await audit(env, user.id, 'expense_add', `#${r.id} · ${title} · ৳${tk100(amount)}`).run();
  return json({ ok: true, id: r.id, status: owner ? 'approved' : 'pending' });
}

async function expenseDecide(req, env, user, b) {
  const no = ownerOnly(user); if (no) return no;
  const note = clean(b.note, 200);
  if (!idOk(b.id) || typeof b.approve !== 'boolean' || note.length > 200) return bad('id');
  if (!b.approve && note.length < 3) return bad('reason');
  const e = await env.DB.prepare('SELECT title, amount FROM expenses WHERE id = ?').bind(b.id).first();
  if (!e) return json({ error: 'not_found' }, 404);
  const u = await env.DB.prepare("UPDATE expenses SET status = ?, decided_by = ?, decided_at = ?, decision_note = ? WHERE id = ? AND status = 'pending'")
    .bind(b.approve ? 'approved' : 'rejected', user.id, Date.now(), note, b.id).run();
  if (!u.meta.changes) return json({ error: 'exists' }, 409);
  await audit(env, user.id, b.approve ? 'expense_ok' : 'expense_no', `#${b.id} · ${e.title} · ৳${tk100(e.amount)}${note ? ' · ' + note : ''}`).run();
  return json({ ok: true });
}

// GET /api/accounts?month= (owner) → cash/bank balances, the month's income/expenses by category, net, batch paid/due, the month's ledger.
async function accounts(req, env) {
  const month = monthOk(new URL(req.url).searchParams.get('month') || curMonth(), 600, 0);
  if (!month) return bad('month');
  const [bal, inc, exp, pend, led] = (await env.DB.batch([
    env.DB.prepare(`SELECT method, SUM(amt) AS amt FROM (SELECT method, amount AS amt FROM receipts WHERE void_at IS NULL
      UNION ALL SELECT method, -amount FROM expenses WHERE status = 'approved') GROUP BY method`),
    env.DB.prepare("SELECT kind, method, SUM(amount) AS amt, COUNT(*) AS n FROM receipts WHERE void_at IS NULL AND substr(paid_on, 1, 7) = ? GROUP BY kind, method").bind(month),
    env.DB.prepare("SELECT category, SUM(amount) AS amt, COUNT(*) AS n FROM expenses WHERE status = 'approved' AND substr(bill_date, 1, 7) = ? GROUP BY category").bind(month),
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amt FROM expenses WHERE status = 'pending'"),
    env.DB.prepare(`SELECT * FROM (SELECT r.paid_on AS d, 'in' AS dir, r.method, r.amount, r.no AS ref, ${nameSql} AS what, r.kind AS cat, r.at FROM receipts r JOIN students s ON s.id = r.student_id
        WHERE r.void_at IS NULL AND substr(r.paid_on, 1, 7) = ?1
      UNION ALL SELECT bill_date, 'out', method, amount, '#' || id, title, category, at FROM expenses WHERE status = 'approved' AND substr(bill_date, 1, 7) = ?1) ORDER BY d DESC, at DESC LIMIT 300`).bind(month),
  ])).map((r) => r.results);
  const B = Object.fromEntries(METHODS.map((m) => [m, tk100(bal.find((x) => x.method === m)?.amt || 0)]));
  const sum = (rows) => tk100(rows.reduce((a, r) => a + r.amt, 0));
  const income = { fee: sum(inc.filter((r) => r.kind === 'fee')), admission: sum(inc.filter((r) => r.kind === 'admission')),
    cash: sum(inc.filter((r) => r.method === 'cash')), bank: sum(inc.filter((r) => r.method === 'bank')) };
  const expense = Object.fromEntries(exp.map((r) => [r.category, tk100(r.amt)]));
  const out = sum(exp), inTotal = sum(inc);
  return json({ month, balance: B, income, inTotal, expense, out, net: Math.round((inTotal - out) * 100) / 100, pending: { n: pend[0].n, amount: tk100(pend[0].amt) },
    batches: (await batchSummary(env, month)).map((b) => ({ id: b.id, program: b.program, class: b.class, name: b.name, n: b.n, paid: b.paid, partial: b.partial, due: b.due, collected: b.collected, dueAmt: b.dueAmt })),
    ledger: led.map((r) => ({ ...r, amount: tk100(r.amount) })) });
}

// Dashboard money (owner only): this month's and today's collection, total due, top dues.
async function dashMoney(env) {
  const today = dhakaToday();
  const c = await env.DB.prepare(`SELECT COALESCE(SUM(CASE WHEN substr(paid_on, 1, 7) = ? THEN amount END), 0) AS m, COALESCE(SUM(CASE WHEN paid_on = ? THEN amount END), 0) AS d
    FROM receipts WHERE void_at IS NULL`).bind(today.slice(0, 7), today).first();
  const { students } = await feeState(env, '1', []);
  const owing = students.filter((s) => s.balance > 0).sort((a, b) => b.balance - a.balance);
  return { collectedMonth: tk100(c.m), collectedToday: tk100(c.d), dues: tk100(owing.reduce((a, s) => a + s.balance, 0)), dueStudents: owing.length,
    topDues: owing.slice(0, 5).map((s) => ({ id: s.id, name: s.name, sid: s.sid, amount: tk100(s.balance), months: s.months.filter((x) => x.due && x.m <= curMonth()).length })) };
}

const FEE_GET = { '/api/fees': feeBatches, '/api/fees/batch': feeBatch, '/api/fees/student': feeStudent, '/api/fees/find': feeFind,
  '/api/receipts': receiptList, '/api/receipt': receiptPrint, '/api/expenses': expenseList };
const FEE_POST = { '/api/fees/pay': feePay, '/api/fees/rate': feeRate, '/api/fees/waive': feeWaive, '/api/fees/void': feeVoid,
  '/api/expense': expenseAdd, '/api/expense/decide': expenseDecide };

const DESK_GET = { '/api/setup': setupList, '/api/roll': rollPreview, '/api/photo': photo, '/api/student': student };
const DESK_POST = { '/api/program': programAdd, '/api/batch': batchAdd, '/api/setup/edit': setupEdit, '/api/admit': admit };

const OWNER_POST = { '/api/staff/invite': staffInvite, '/api/staff/update': staffUpdate,
  '/api/staff/invite/resend': (req, env, u, b) => inviteAction(req, env, u, b, true),
  '/api/staff/invite/cancel': (req, env, u, b) => inviteAction(req, env, u, b, false) };
const OWNER_GET = { '/api/staff': staffList, '/api/audit': auditList };

async function logout(req, env) {
  const token = readCookie(req);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
}

// Step 6 dashboard summary. Routine rows arrive with their module. Money figures are sent to the owner only.
async function dashboard(env, user) {
  const c = await env.DB.prepare('SELECT COUNT(*) AS n, COUNT(CASE WHEN substr(adm_date, 1, 7) = ? THEN 1 END) AS m FROM students').bind(dhakaToday().slice(0, 7)).first();
  const a = await env.DB.prepare(`SELECT COUNT(DISTINCT d.id) AS days, COUNT(m.status) AS marked, COUNT(CASE WHEN m.status IN ('present', 'late') THEN 1 END) AS present,
      (SELECT COUNT(*) FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.archived = 0 AND p.archived = 0) AS batches
    FROM att_days d LEFT JOIN att_marks m ON m.day_id = d.id WHERE d.date = ?`).bind(dhakaToday()).first();
  const d = { students: c.n, admittedMonth: c.m, attendance: a.marked ? Math.round((a.present * 100) / a.marked) : null, attDays: a.days, attBatches: a.batches, classes: await rtToday(env, user) };
  if (user.role === 'owner') Object.assign(d, await dashMoney(env));
  return d;
}


// --- Step 11: routine (weekly notebook per batch). Days 0 = Sat … 6 = Fri. Times are 'HH:MM' (24 h, Bangladesh time).
const RT_PATTERNS = { all: [0, 1, 2, 3, 4, 5, 6], smw: [0, 2, 4], stt: [1, 3, 5] };
const RT_MAX_PERIODS = 12;
const rtDays = (r) => RT_PATTERNS[r.pattern].filter((d) => !(d === 6 && r.fri));
const rtMin = (v) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
const rtKey = (c) => c.t ? 's' + c.t : c.tn ? 'n' + c.tn.toLowerCase() : '';
const dhakaDow = () => (new Date(dhakaToday() + 'T00:00:00Z').getUTCDay() + 1) % 7; // JS Sun=0 → our Sat=0

async function rtTeachers(env) {
  const { results } = await env.DB.prepare("SELECT id, name FROM staff WHERE active = 1 AND role IN ('teacher', 'owner') ORDER BY role = 'owner', name").all();
  return results;
}
// Live routines (archived batches/programs left out), parsed.
async function rtAll(env) {
  const { results } = await env.DB.prepare(`SELECT r.batch_id, r.data, x.name, x.class, p.name AS program FROM routines r
    JOIN batches x ON x.id = r.batch_id JOIN programs p ON p.id = x.program_id WHERE x.archived = 0 AND p.archived = 0`).all();
  return results.map((r) => ({ ...r, data: JSON.parse(r.data) }));
}
// Every teacher slot of the other batches: [{ d, s, e, k, b (batch label), sub, tn }]
function rtBusy(all, skip) {
  const out = [];
  for (const r of all) {
    if (r.batch_id === skip) continue;
    const days = rtDays(r.data), label = { program: r.program, class: r.class, name: r.name };
    for (const p of r.data.periods) for (const d of days) { const c = p.c[d]; const k = c && rtKey(c);
      if (k) out.push({ d, s: p.s, e: p.e, k, b: label, sub: c.sub, tn: c.tn }); }
  }
  return out;
}
function rtClashes(data, busy) {
  const out = [], days = rtDays(data);
  data.periods.forEach((p, pi) => { for (const d of days) { const c = p.c[d], k = c && rtKey(c); if (!k) continue;
    const s = rtMin(p.s), e = rtMin(p.e);
    for (const o of busy) if (o.d === d && o.k === k && rtMin(o.s) < e && s < rtMin(o.e)) out.push({ p: pi, d, tn: c.tn, b: o.b, s: o.s, e: o.e }); } });
  return out;
}
// Clean and check a routine sent by the browser. Returns [data] or [null, field].
function rtClean(v, teachers) {
  if (!v || typeof v !== 'object' || !RT_PATTERNS[v.pattern] || !Array.isArray(v.periods)) return [null, 'routine'];
  if (v.periods.length < 1 || v.periods.length > RT_MAX_PERIODS) return [null, 'periods'];
  const data = { pattern: v.pattern, fri: v.fri ? 1 : 0, shift: clean(v.shift, 20), periods: [] };
  if (data.shift.length > 20) return [null, 'shift'];
  const days = rtDays(data), names = new Map(teachers.map((x) => [x.id, x.name]));
  for (const p of v.periods) {
    if (!p || typeof p !== 'object') return [null, 'routine'];
    const s = rtMin(p.s), e = rtMin(p.e);
    if (s == null || e == null || e <= s) return [null, 'time'];
    const c = {};
    for (const d of days) {
      const x = p.c && p.c[d]; if (!x || typeof x !== 'object') continue;
      const sub = clean(x.sub, 40); if (!sub) continue;
      if (sub.length > 40) return [null, 'subject'];
      let t = 0, tn = '';
      if (x.t) { if (!names.has(x.t)) return [null, 'teacher']; t = x.t; tn = names.get(t); }
      else { tn = clean(x.tn, 40); if (tn.length > 40) return [null, 'teacher']; }
      c[d] = { sub, t, tn };
    }
    data.periods.push({ s: p.s, e: p.e, c });
  }
  data.periods.sort((a, b) => rtMin(a.s) - rtMin(b.s));
  for (let i = 1; i < data.periods.length; i++) if (rtMin(data.periods[i].s) < rtMin(data.periods[i - 1].e)) return [null, 'overlap'];
  return [data];
}

async function routineGet(req, env, user) {
  const id = Number(new URL(req.url).searchParams.get('batch'));
  if (!idOk(id)) return bad('batch');
  const b = await env.DB.prepare(`SELECT x.id, x.name, x.class, p.name AS program FROM batches x JOIN programs p ON p.id = x.program_id
    WHERE x.id = ? AND x.archived = 0 AND p.archived = 0`).bind(id).first();
  if (!b) return json({ error: 'not_found' }, 404);
  const r = await env.DB.prepare('SELECT r.data, r.ver, r.updated_at, s.name AS by FROM routines r LEFT JOIN staff s ON s.id = r.updated_by WHERE r.batch_id = ?').bind(id).first();
  const out = { batch: b, routine: r ? JSON.parse(r.data) : null, ver: r ? r.ver : 0, updated: r ? { at: r.updated_at, by: r.by } : null };
  if (user.role === 'owner') Object.assign(out, { teachers: await rtTeachers(env), busy: rtBusy(await rtAll(env), id) });
  return json(out);
}

async function routineSave(req, env, user, body) {
  const id = body.batch;
  if (!idOk(id)) return bad('batch');
  if (!Number.isInteger(body.ver) || body.ver < 0) return bad('ver');
  if (!await env.DB.prepare('SELECT 1 FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id = ? AND x.archived = 0 AND p.archived = 0').bind(id).first())
    return json({ error: 'not_found' }, 404);
  const [data, field] = rtClean(body.routine, await rtTeachers(env));
  if (!data) return bad(field);
  const clashes = rtClashes(data, rtBusy(await rtAll(env), id));
  if (clashes.length) return json({ error: 'clash', clashes }, 409);
  const now = Date.now(), txt = JSON.stringify(data);
  const res = body.ver === 0
    ? await env.DB.prepare('INSERT INTO routines (batch_id, data, ver, updated_by, updated_at) VALUES (?, ?, 1, ?, ?) ON CONFLICT (batch_id) DO NOTHING').bind(id, txt, user.id, now).run()
    : await env.DB.prepare('UPDATE routines SET data = ?, ver = ver + 1, updated_by = ?, updated_at = ? WHERE batch_id = ? AND ver = ?').bind(txt, user.id, now, id, body.ver).run();
  if (!res.meta.changes) return json({ error: 'changed' }, 409);
  await audit(env, user.id, 'routine_save', String(id)).run();
  return json({ ok: true, ver: body.ver + 1, routine: data });
}

// Today's classes for the dashboard (teachers: only their own).
async function rtToday(env, user) {
  const d = dhakaDow(), out = [];
  for (const r of await rtAll(env)) {
    if (!rtDays(r.data).includes(d)) continue;
    for (const p of r.data.periods) { const c = p.c[d];
      if (c && (user.role !== 'teacher' || c.t === user.id)) out.push({ s: p.s, e: p.e, sub: c.sub, tn: c.tn, batch: r.batch_id, program: r.program, class: r.class, name: r.name }); }
  }
  return out.sort((a, b) => a.s.localeCompare(b.s) || a.batch - b.batch).slice(0, 12);
}


// --- Step 12: exams and results. Owner, office and teachers create exams and enter marks; any of them can lock, unlock and change locked marks (changes to locked marks go to the audit log).
// Totals, grades and merit order are worked out in the browser from these raw marks (one place, same for sheet and cards).
const EX_KINDS = ['weekly', 'monthly', 'model'], EX_STAFF = ['owner', 'office', 'teacher'];
const exRow = (env, id) => env.DB.prepare(`SELECT e.*, s.name AS locked_name FROM exams e LEFT JOIN staff s ON s.id = e.locked_by
  JOIN batches x ON x.id = e.batch_id JOIN programs p ON p.id = x.program_id WHERE e.id = ? AND x.archived = 0 AND p.archived = 0`).bind(id).first();
const exOut = (e) => ({ id: e.id, batch: e.batch_id, kind: e.kind, name: e.name, date: e.date, papers: JSON.parse(e.papers), locked: e.locked_at ? { at: e.locked_at, by: e.locked_name } : null });
function exPapers(v) {
  if (!Array.isArray(v) || v.length < 1 || v.length > 15) return null;
  const out = [];
  for (const p of v) { const n = clean(p && p.n, 40), m = p && p.m;
    if (!n || n.length > 40 || !Number.isInteger(m) || m < 1 || m > 1000) return null; out.push({ n, m }); }
  return out;
}
async function examList(req, env) {
  const q = new URL(req.url).searchParams, id = Number(q.get('batch'));
  const b = idOk(id) && await batchRow(env, id);
  if (!b || b.archived) return json({ error: 'not_found' }, 404);
  const { results } = await env.DB.prepare(`SELECT e.*, s.name AS locked_name, (SELECT COUNT(*) FROM exam_marks m WHERE m.exam_id = e.id) AS n
    FROM exams e LEFT JOIN staff s ON s.id = e.locked_by WHERE e.batch_id = ? ORDER BY e.date DESC, e.id DESC`).bind(id).all();
  const r = await env.DB.prepare('SELECT data FROM routines WHERE batch_id = ?').bind(id).first(); // paper names suggested from the routine
  const subs = r ? [...new Set(JSON.parse(r.data).periods.flatMap((p) => Object.values(p.c).map((c) => c.sub)))] : [];
  return json({ batch: b, exams: results.map((e) => ({ ...exOut(e), entered: e.n })), subjects: subs });
}
async function examStudents(env, e, user) {
  const desk = user.role !== 'teacher';
  const [st, mk] = (await env.DB.batch([
    env.DB.prepare(`SELECT id, roll, year, COALESCE(NULLIF(name_bn, ''), name_en) AS name${desk ? ', sid' : ''} FROM students WHERE batch_id = ? AND adm_date <= ? ORDER BY year DESC, roll`).bind(e.batch_id, e.date),
    env.DB.prepare('SELECT student_id AS s, paper AS p, marks AS v, absent AS a FROM exam_marks WHERE exam_id = ?').bind(e.id),
  ])).map((x) => x.results);
  return { students: st, marks: mk };
}
async function examGet(req, env, user) {
  const id = Number(new URL(req.url).searchParams.get('id'));
  const e = idOk(id) && await exRow(env, id);
  if (!e) return json({ error: 'not_found' }, 404);
  return json({ exam: exOut(e), batch: await batchRow(env, e.batch_id), ...await examStudents(env, e, user) });
}
// Monthly card data: every exam of the batch in that month plus the month's attendance per student.
async function examMonth(req, env, user) {
  const q = new URL(req.url).searchParams, id = Number(q.get('batch')), m = q.get('month') || '';
  const b = idOk(id) && await batchRow(env, id);
  if (!b || b.archived) return json({ error: 'not_found' }, 404);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return bad('month');
  const desk = user.role !== 'teacher';
  const [ex, st, mk, at] = (await env.DB.batch([
    env.DB.prepare("SELECT * FROM exams WHERE batch_id = ? AND substr(date, 1, 7) = ? ORDER BY date, id").bind(id, m),
    env.DB.prepare(`SELECT id, roll, year, adm_date, COALESCE(NULLIF(name_bn, ''), name_en) AS name${desk ? ', sid' : ''} FROM students WHERE batch_id = ? AND substr(adm_date, 1, 7) <= ? ORDER BY year DESC, roll`).bind(id, m),
    env.DB.prepare(`SELECT m.exam_id AS e, m.student_id AS s, m.paper AS p, m.marks AS v, m.absent AS a FROM exam_marks m JOIN exams x ON x.id = m.exam_id
      WHERE x.batch_id = ? AND substr(x.date, 1, 7) = ?`).bind(id, m),
    env.DB.prepare(`SELECT k.student_id AS s, COUNT(*) AS days, COUNT(CASE WHEN k.status IN ('present', 'late') THEN 1 END) AS present
      FROM att_marks k JOIN att_days d ON d.id = k.day_id WHERE d.batch_id = ? AND substr(d.date, 1, 7) = ? GROUP BY k.student_id`).bind(id, m),
  ])).map((x) => x.results);
  return json({ batch: b, month: m, exams: ex.map(exOut), students: st, marks: mk, attendance: at });
}
async function examSave(req, env, user, b) {
  const papers = exPapers(b.papers), name = clean(b.name, 60);
  if (!EX_KINDS.includes(b.kind)) return bad('kind');
  if (!name || name.length > 60) return bad('name');
  if (!dateOk(b.date) || b.date > dhakaToday().slice(0, 4) + '-12-31' || b.date < '2020-01-01') return bad('date');
  if (!papers) return bad('papers');
  if (b.id) {
    const e = idOk(b.id) && await exRow(env, b.id);
    if (!e) return json({ error: 'not_found' }, 404);
    if (e.locked_at) return json({ error: 'locked' }, 409);
    const { results } = await env.DB.prepare('SELECT paper, MAX(marks) AS top FROM exam_marks WHERE exam_id = ? GROUP BY paper').bind(e.id).all();
    for (const r of results) { if (!papers[r.paper]) return bad('paper_used'); if (r.top != null && r.top > papers[r.paper].m) return bad('max_low'); }
    await env.DB.batch([env.DB.prepare('UPDATE exams SET kind = ?, name = ?, date = ?, papers = ? WHERE id = ?').bind(b.kind, name, b.date, JSON.stringify(papers), e.id),
      audit(env, user.id, 'exam_edit', name)]);
    return json({ ok: true, id: e.id });
  }
  const x = idOk(b.batch) && await batchRow(env, b.batch);
  if (!x || x.archived) return bad('batch');
  const r = await env.DB.prepare('INSERT INTO exams (batch_id, kind, name, date, papers, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(b.batch, b.kind, name, b.date, JSON.stringify(papers), user.id, Date.now()).first();
  await audit(env, user.id, 'exam_add', name).run();
  return json({ ok: true, id: r.id });
}
// marks: [{ s: student id, p: paper index, v: number | null (clear) | 'A' (absent) }]
async function examMarks(req, env, user, b) {
  const e = idOk(b.id) && await exRow(env, b.id);
  if (!e) return json({ error: 'not_found' }, 404);
  if (!Array.isArray(b.marks) || !b.marks.length || b.marks.length > 3000) return bad('marks');
  const papers = JSON.parse(e.papers);
  const ok = new Set((await env.DB.prepare('SELECT id FROM students WHERE batch_id = ? AND adm_date <= ?').bind(e.batch_id, e.date).all()).results.map((r) => r.id));
  const now = Date.now(), stmts = [];
  for (const m of b.marks) {
    if (!m || !ok.has(m.s) || !Number.isInteger(m.p) || !papers[m.p]) return bad('marks');
    if (m.v === null) { stmts.push(env.DB.prepare('DELETE FROM exam_marks WHERE exam_id = ? AND student_id = ? AND paper = ?').bind(e.id, m.s, m.p)); continue; }
    const absent = m.v === 'A';
    if (!absent && !(typeof m.v === 'number' && Number.isFinite(m.v) && m.v >= 0 && m.v <= papers[m.p].m && Math.round(m.v * 100) === m.v * 100)) return bad('value');
    stmts.push(env.DB.prepare(`INSERT INTO exam_marks (exam_id, student_id, paper, marks, absent, by, at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (exam_id, student_id, paper) DO UPDATE SET marks = excluded.marks, absent = excluded.absent, by = excluded.by, at = excluded.at`)
      .bind(e.id, m.s, m.p, absent ? null : m.v, absent ? 1 : 0, user.id, now));
  }
  if (e.locked_at) stmts.push(audit(env, user.id, 'exam_fix', e.name));
  await env.DB.batch(stmts);
  return json({ ok: true });
}
async function examLock(req, env, user, b) {
  const e = idOk(b.id) && await exRow(env, b.id);
  if (!e) return json({ error: 'not_found' }, 404);
  if (b.on && e.locked_at) return json({ ok: true });
  await env.DB.batch([env.DB.prepare('UPDATE exams SET locked_at = ?, locked_by = ? WHERE id = ?').bind(b.on ? Date.now() : null, b.on ? user.id : null, e.id),
    audit(env, user.id, b.on ? 'exam_lock' : 'exam_unlock', e.name)]);
  return json({ ok: true });
}
const EX_GET = { '/api/exams': examList, '/api/exam': examGet, '/api/exams/month': examMonth };
const EX_POST = { '/api/exam/save': [examSave, EX_STAFF], '/api/exam/marks': [examMarks, EX_STAFF], '/api/exam/lock': [examLock, EX_STAFF] };


// --- Step 13a: notices. Owner and office write; teachers read and print; owner deletes.
const NT_STAFF = ['owner', 'office', 'teacher'];
const ntOut = (n) => ({ id: n.id, ref: [n.year, n.seq], kind: n.kind, date: n.date, title: n.title, body: n.body, sign: n.sign, urgent: !!n.urgent, batches: JSON.parse(n.batches), by: n.by, at: n.updated_at });
async function noticeList(req, env) {
  const { results } = await env.DB.prepare('SELECT n.*, s.name AS by FROM notices n LEFT JOIN staff s ON s.id = n.created_by ORDER BY n.date DESC, n.id DESC LIMIT 200').all();
  return json({ notices: results.map(ntOut) });
}
async function noticeSave(req, env, user, b) {
  const title = clean(b.title, 120), sign = clean(b.sign, 80), body = typeof b.body === 'string' ? b.body.replace(/\r\n?/g, '\n').trim() : '';
  if (!['notice', 'event'].includes(b.kind)) return bad('kind');
  if (!dateOk(b.date)) return bad('date');
  if (!title || title.length > 120) return bad('title');
  if (!body || body.length > 4000) return bad('body');
  if (sign.length > 80) return bad('sign');
  const urgent = b.urgent ? 1 : 0, ids = Array.isArray(b.batches) ? [...new Set(b.batches)] : [];
  if (ids.length > 100 || !ids.every(idOk)) return bad('batches');
  if (ids.length) { const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM batches WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).first();
    if (n.n !== ids.length) return bad('batches'); }
  const batches = JSON.stringify(urgent ? ids : []), now = Date.now();
  if (b.id) {
    if (!idOk(b.id)) return bad('id');
    const r = await env.DB.prepare('UPDATE notices SET kind = ?, date = ?, title = ?, body = ?, sign = ?, urgent = ?, batches = ?, updated_at = ? WHERE id = ?')
      .bind(b.kind, b.date, title, body, sign, urgent, batches, now, b.id).run();
    if (!r.meta.changes) return json({ error: 'not_found' }, 404);
    await audit(env, user.id, 'notice_edit', title).run();
    return json({ ok: true, id: b.id });
  }
  const year = +b.date.slice(0, 4);
  const r = await env.DB.prepare(`INSERT INTO notices (year, seq, kind, date, title, body, sign, urgent, batches, created_by, created_at, updated_at)
    SELECT ?1, COALESCE(MAX(seq), 0) + 1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10 FROM notices WHERE year = ?1 RETURNING id, seq`)
    .bind(year, b.kind, b.date, title, body, sign, urgent, batches, user.id, now).first();
  await audit(env, user.id, 'notice_add', title).run();
  return json({ ok: true, id: r.id, ref: [year, r.seq] });
}
async function noticeDelete(req, env, user, b) {
  const n = idOk(b.id) && await env.DB.prepare('SELECT title FROM notices WHERE id = ?').bind(b.id).first();
  if (!n) return json({ error: 'not_found' }, 404);
  await env.DB.batch([env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(b.id), audit(env, user.id, 'notice_delete', n.title)]);
  return json({ ok: true });
}
const NT_POST = { '/api/notice/save': [noticeSave, DESK], '/api/notice/delete': [noticeDelete, 'owner'] };

// --- Step 13b: reports (read-only). Dues and student history: owner + office. Attendance: all three roles. Money totals reuse /api/accounts (owner).
// GET /api/report/dues?batch= (optional) → every student with dues up to this month, oldest due month and guardian phone.
async function reportDues(req, env) {
  const raw = new URL(req.url).searchParams.get('batch'), id = raw ? Number(raw) : 0;
  if (raw && !idOk(id)) return bad('batch');
  const { results: batches } = await env.DB.prepare(`SELECT x.id, x.name, x.class, p.name AS program FROM batches x JOIN programs p ON p.id = x.program_id
    WHERE x.archived = 0 AND p.archived = 0 ORDER BY p.id, CAST(x.class AS INTEGER) = 0, CAST(x.class AS INTEGER), x.class, x.id`).all();
  const live = new Set(batches.map((b) => b.id));
  if (id && !live.has(id)) return json({ error: 'not_found' }, 404);
  const { students } = await feeState(env, id ? 's.batch_id = ?' : '1', id ? [id] : []);
  const cur = curMonth(), owing = students.filter((s) => s.balance > 0 && live.has(s.batch_id));
  const ph = owing.length ? (await env.DB.prepare(`SELECT id, gphone, phone FROM students${id ? ' WHERE batch_id = ?' : ''}`).bind(...(id ? [id] : [])).all()).results : [];
  const P = new Map(ph.map((r) => [r.id, r.gphone || r.phone]));
  return json({ month: cur, batches: id ? batches.filter((b) => b.id === id) : batches,
    students: owing.map((s) => { const due = s.months.filter((x) => x.due && x.m <= cur);
      return { id: s.id, sid: s.sid, roll: s.roll, name: s.name, batch: s.batch_id, phone: P.get(s.id) || '', balance: tk100(s.balance), months: due.length, from: due[0]?.m || null }; }) });
}
// GET /api/report/att?batch=&month= → the batch's attendance days in that month and every mark (one grid).
async function reportAtt(req, env, user) {
  const q = new URL(req.url).searchParams, id = Number(q.get('batch')), m = monthOk(q.get('month') || '', 600, 0);
  if (!m) return bad('month');
  const b = idOk(id) && await batchRow(env, id);
  if (!b || b.archived) return json({ error: 'not_found' }, 404);
  const desk = user.role !== 'teacher';
  const [days, st, mk] = (await env.DB.batch([
    env.DB.prepare('SELECT id, date, locked_at IS NOT NULL AS locked FROM att_days WHERE batch_id = ? AND substr(date, 1, 7) = ? ORDER BY date').bind(id, m),
    env.DB.prepare(`SELECT id, roll, year, COALESCE(NULLIF(name_bn, ''), name_en) AS name${desk ? ', sid' : ''} FROM students WHERE batch_id = ? AND substr(adm_date, 1, 7) <= ? ORDER BY year DESC, roll`).bind(id, m),
    env.DB.prepare(`SELECT k.day_id AS d, k.student_id AS s, k.status AS v FROM att_marks k JOIN att_days d ON d.id = k.day_id WHERE d.batch_id = ? AND substr(d.date, 1, 7) = ?`).bind(id, m),
  ])).map((x) => x.results);
  return json({ batch: b, month: m, days: days.map((d) => ({ ...d, locked: !!d.locked })), students: st, marks: mk });
}
// GET /api/report/student?id= → profile, attendance per month and every exam of the student's batch (with the batch's marks so merit is worked out the same way as the result sheet).
async function reportStudent(req, env) {
  const id = Number(new URL(req.url).searchParams.get('id'));
  if (!idOk(id)) return bad('id');
  const s = await env.DB.prepare(`SELECT id, sid, batch_id, year, roll, adm_date, COALESCE(NULLIF(name_bn, ''), name_en) AS name, name_en, guardian, gphone, phone, school FROM students WHERE id = ?`).bind(id).first();
  if (!s) return json({ error: 'not_found' }, 404);
  const [att, ex, mates, mk] = (await env.DB.batch([
    env.DB.prepare(`SELECT substr(d.date, 1, 7) AS m, COUNT(*) AS days, COUNT(CASE WHEN k.status = 'present' THEN 1 END) AS present, COUNT(CASE WHEN k.status = 'late' THEN 1 END) AS late,
      COUNT(CASE WHEN k.status = 'absent' THEN 1 END) AS absent, COUNT(CASE WHEN k.status = 'leave' THEN 1 END) AS leave
      FROM att_marks k JOIN att_days d ON d.id = k.day_id WHERE k.student_id = ? GROUP BY m ORDER BY m DESC`).bind(id),
    env.DB.prepare('SELECT * FROM exams WHERE batch_id = ? AND date >= ? ORDER BY date DESC, id DESC LIMIT 100').bind(s.batch_id, s.adm_date),
    env.DB.prepare('SELECT id, adm_date FROM students WHERE batch_id = ?').bind(s.batch_id),
    env.DB.prepare('SELECT m.exam_id AS e, m.student_id AS s, m.paper AS p, m.marks AS v, m.absent AS a FROM exam_marks m JOIN exams x ON x.id = m.exam_id WHERE x.batch_id = ? AND x.date >= ?').bind(s.batch_id, s.adm_date),
  ])).map((x) => x.results);
  const { batch_id, ...pub } = s;
  return json({ student: { ...pub, batch: await batchRow(env, batch_id) }, attendance: att, exams: ex.map(exOut), mates, marks: mk });
}
const RP_GET = { '/api/report/dues': [reportDues, DESK], '/api/report/att': [reportAtt, ALL3], '/api/report/student': [reportStudent, DESK] };

// --- Step 13c: Messages / SMS. REAL SENDING IS OFF: a "send" only records a dry run; no request ever goes to a provider. Owner + office write messages; settings are owner-only.
const SMS_KINDS = ['due', 'result', 'notice', 'custom'];
const SMS_TPL = {
  due: 'SRS: {name}-এর বকেয়া ৳{due} ({months} মাস)। দ্রুত পরিশোধ করুন।',
  result: 'SRS: {exam}-এ {name} পেয়েছে {total}/{full}, GPA {gpa}, মেধাক্রম {merit}।',
  notice: 'SRS নোটিশ: {title}। {body}',
};
const SMS_MAX = 2000, SMS_TEXT = 1000;
const smsPhone = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('880')) d = d.slice(2); return /^01[3-9]\d{8}$/.test(d) ? d : null; };
// Bangla (or any non-GSM character) → UCS-2: 70 in one SMS, 67 per part when longer. Plain English: 160 / 153. An estimate only (the provider counts).
function smsSegs(text) {
  const n = text.length, uni = /[^\x0A\x0D\x20-\x7E£¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¡ÄÖÑÜ§¿äöñüà]/.test(text);
  return uni ? (n <= 70 ? 1 : Math.ceil(n / 67)) : (n <= 160 ? 1 : Math.ceil(n / 153));
}
const smsFill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)).trim();
const bnNum = (v) => String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const SMS_GRADES = [[80, 5], [70, 4], [60, 3.5], [50, 3], [40, 2], [33, 1], [0, 0]];
async function smsTemplates(env) {
  const { results } = await env.DB.prepare('SELECT key, body FROM sms_templates').all();
  return { ...SMS_TPL, ...Object.fromEntries(results.filter((r) => SMS_TPL[r.key]).map((r) => [r.key, r.body])) };
}
// Same merit rule as the result sheet: only complete students are ranked; equal totals share a rank.
function smsExamCalc(papers, students, marks) {
  const by = new Map(marks.map((m) => [`${m.s}:${m.p}`, m.a ? 'A' : m.v])), full = papers.reduce((a, p) => a + p.m, 0);
  const rows = students.map((s) => { const v = papers.map((_, i) => by.get(`${s.id}:${i}`)), complete = v.every((x) => typeof x === 'number');
    const total = v.reduce((a, x) => a + (typeof x === 'number' ? x : 0), 0);
    const gpa = complete ? v.reduce((a, x, i) => a + SMS_GRADES.find(([min]) => x * 100 / papers[i].m >= min)[1], 0) / v.length : null;
    return { s, total, full, complete, gpa }; });
  for (const r of rows) r.rank = r.complete ? 1 + rows.filter((o) => o.complete && o.total > r.total + 1e-9).length : null;
  return rows;
}
const studentSql = `SELECT s.id, s.batch_id, s.adm_date, COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS name, s.gphone, s.phone FROM students s JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id WHERE x.archived = 0 AND p.archived = 0`;
// Works out every recipient and their own text. b = {kind, text, student?, batches?, exam?, notice?}
async function smsBuild(env, b) {
  if (!SMS_KINDS.includes(b.kind)) return { field: 'kind' };
  const text = typeof b.text === 'string' ? b.text.replace(/\r\n?/g, '\n').trim() : '';
  if (!text || text.length > SMS_TEXT) return { field: 'text' };
  const one = b.student != null ? b.student : null, ids = Array.isArray(b.batches) ? [...new Set(b.batches)] : [];
  if (one != null && !idOk(one)) return { field: 'student' };
  if (ids.length > 100 || !ids.every(idOk)) return { field: 'batches' };
  let list = [], target = '', vars = () => ({});
  if (b.kind === 'result') {
    const e = idOk(b.exam) && await env.DB.prepare(`SELECT e.* FROM exams e JOIN batches x ON x.id = e.batch_id JOIN programs p ON p.id = x.program_id WHERE e.id = ? AND x.archived = 0 AND p.archived = 0`).bind(b.exam).first();
    if (!e) return { field: 'exam' };
    const [st, mk] = (await env.DB.batch([env.DB.prepare(`${studentSql} AND s.batch_id = ? AND s.adm_date <= ? ORDER BY s.year DESC, s.roll`).bind(e.batch_id, e.date),
      env.DB.prepare('SELECT student_id AS s, paper AS p, marks AS v, absent AS a FROM exam_marks WHERE exam_id = ?').bind(e.id)])).map((r) => r.results);
    const rows = smsExamCalc(JSON.parse(e.papers), st, mk), R = new Map(rows.map((r) => [r.s.id, r]));
    list = one != null ? st.filter((s) => s.id === one) : st;
    if (one != null && !list.length) return { field: 'student' };
    target = `${e.name}${one != null ? ' · ' + (list[0]?.name || '') : ''}`;
    vars = (s) => { const r = R.get(s.id); return { exam: e.name, total: r.complete ? bnNum(Math.round(r.total * 100) / 100) : 'অসম্পূর্ণ', full: bnNum(r.full),
      gpa: r.gpa == null ? '—' : bnNum(r.gpa.toFixed(2)), merit: r.rank ? bnNum(r.rank) : '—' }; };
  } else {
    let note = null;
    if (b.kind === 'notice') { note = idOk(b.notice) && await env.DB.prepare('SELECT title, body FROM notices WHERE id = ?').bind(b.notice).first(); if (!note) return { field: 'notice' }; }
    if (one == null && !ids.length) return { field: 'batches' }; // no "everyone" default
    if (one != null) list = (await env.DB.prepare(`${studentSql} AND s.id = ?`).bind(one).all()).results;
    else list = (await env.DB.prepare(`${studentSql} AND s.batch_id IN (${ids.map(() => '?').join(',')}) ORDER BY s.batch_id, s.year DESC, s.roll`).bind(...ids).all()).results;
    if (one != null && !list.length) return { field: 'student' };
    if (one == null) { const { results: bs } = await env.DB.prepare(`SELECT x.name, x.class, p.name AS program FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
      if (bs.length !== ids.length) return { field: 'batches' }; target = bs.map(batchLabel).join(', '); }
    else target = list[0].name;
    if (b.kind === 'due') {
      const { students } = await feeState(env, one != null ? 's.id = ?' : `s.batch_id IN (${ids.map(() => '?').join(',')})`, one != null ? [one] : ids, one ?? undefined);
      const cur = curMonth(), D = new Map(students.filter((s) => s.balance > 0).map((s) => [s.id, s]));
      list = list.filter((s) => D.has(s.id)); // fully paid → skipped
      vars = (s) => { const f = D.get(s.id); return { due: bnNum(tk100(f.balance)), months: bnNum(f.months.filter((x) => x.due && x.m <= cur).length) }; };
    } else if (note) vars = () => ({ title: note.title, body: note.body });
  }
  if (list.length > SMS_MAX) return { field: 'too_many' };
  const out = [], skipped = [];
  for (const s of list) { const phone = smsPhone(s.gphone || s.phone);
    if (!phone) { skipped.push(s.name); continue; }
    const t = smsFill(text, { name: s.name, ...vars(s) }).slice(0, 1600); out.push({ id: s.id, name: s.name, phone, text: t, segments: smsSegs(t) }); }
  return { kind: b.kind, text, target, msgs: out, skipped };
}
const smsSum = (r) => ({ n: r.msgs.length, segments: r.msgs.reduce((a, m) => a + m.segments, 0), max: Math.max(0, ...r.msgs.map((m) => m.segments)), skipped: r.skipped,
  sample: r.msgs.slice(0, 5).map(({ name, phone, text, segments }) => ({ name, phone: phone.slice(0, 3) + '•••••' + phone.slice(-3), text, segments })) });
async function smsPreview(req, env, user, b) {
  const r = await smsBuild(env, b);
  return r.field ? bad(r.field) : json({ ok: true, live: false, ...smsSum(r) });
}
// Records the messages as a dry run. b.confirm = the count the person saw; if the list changed meanwhile → 409 (preview again).
async function smsRecord(env, userId, r, kind = r.kind) {
  const sum = smsSum(r), now = Date.now();
  const s = await env.DB.prepare('INSERT INTO sms_sends (kind, target, text, n, segments, status, by_id, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(kind, r.target.slice(0, 300), r.text, sum.n, sum.segments, 'dry_run', userId, now).first();
  const ins = r.msgs.map((m) => env.DB.prepare('INSERT INTO sms_msgs (send_id, student_id, name, phone, text, segments, status) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(s.id, m.id, m.name, m.phone, m.text, m.segments, 'dry_run'));
  for (let i = 0; i < ins.length; i += 50) await env.DB.batch(ins.slice(i, i + 50));
  return { id: s.id, ...sum };
}
async function smsSend(req, env, user, b) {
  const r = await smsBuild(env, b);
  if (r.field) return bad(r.field);
  if (!r.msgs.length) return bad('empty');
  if (b.confirm !== r.msgs.length) return json({ error: 'changed', n: r.msgs.length }, 409);
  const out = await smsRecord(env, user.id, r);
  await audit(env, user.id, 'sms_dry', `${r.target} · ${out.n}`).run();
  return json({ ok: true, status: 'dry_run', id: out.id, n: out.n, segments: out.segments });
}
async function smsHome(req, env, user) {
  const [set, hist] = (await env.DB.batch([env.DB.prepare('SELECT provider, sender, key_tail, key_enc IS NOT NULL AS has_key, remind, updated_at FROM sms_settings WHERE id = 1'),
    env.DB.prepare('SELECT s.id, s.kind, s.target, s.n, s.segments, s.status, s.at, f.name AS by FROM sms_sends s LEFT JOIN staff f ON f.id = s.by_id ORDER BY s.id DESC LIMIT 100')])).map((r) => r.results);
  const st = set[0], own = user.role === 'owner';
  return json({ live: false, templates: await smsTemplates(env), defaults: SMS_TPL, history: hist,
    settings: own ? { provider: st.provider, sender: st.sender, key: st.has_key ? '••••' + st.key_tail : '', remind: !!st.remind, updated_at: st.updated_at } : { remind: !!st.remind } });
}
async function smsSendGet(req, env) {
  const id = Number(new URL(req.url).searchParams.get('id'));
  const s = idOk(id) && await env.DB.prepare('SELECT s.*, f.name AS by FROM sms_sends s LEFT JOIN staff f ON f.id = s.by_id WHERE s.id = ?').bind(id).first();
  if (!s) return json({ error: 'not_found' }, 404);
  const { results } = await env.DB.prepare('SELECT name, phone, text, segments, status FROM sms_msgs WHERE send_id = ? ORDER BY id').bind(id).all();
  const { by_id, ...pub } = s;
  return json({ send: pub, msgs: results });
}
async function smsTemplate(req, env, user, b) {
  if (!SMS_TPL[b.key]) return bad('key');
  const body = typeof b.body === 'string' ? b.body.replace(/\r\n?/g, '\n').trim() : '';
  if (b.reset) await env.DB.prepare('DELETE FROM sms_templates WHERE key = ?').bind(b.key).run();
  else { if (!body || body.length > SMS_TEXT) return bad('body');
    await env.DB.prepare('INSERT INTO sms_templates (key, body, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET body = ?2, updated_by = ?3, updated_at = ?4').bind(b.key, body, user.id, Date.now()).run(); }
  await audit(env, user.id, 'sms_template', b.key).run();
  return json({ ok: true, templates: await smsTemplates(env) });
}
// Owner: provider name, sender and API key. The key is sealed and never sent back (only ••••last4). Blank key = keep; clearKey = remove.
async function smsSettings(req, env, user, b) {
  const provider = clean(b.provider, 60), sender = clean(b.sender, 20), key = typeof b.key === 'string' ? b.key.trim() : '';
  if (provider.length > 60) return bad('provider');
  if (sender.length > 20) return bad('sender');
  if (key && (key.length < 8 || key.length > 300 || /\s/.test(key))) return bad('key');
  const sets = ['provider = ?', 'sender = ?', 'remind = ?', 'updated_by = ?', 'updated_at = ?'], vals = [provider, sender, b.remind ? 1 : 0, user.id, Date.now()];
  if (key) { sets.push('key_enc = ?', 'key_tail = ?'); vals.push(await seal(env, 'sms', enc.encode(key)), key.slice(-4)); }
  else if (b.clearKey) sets.push("key_enc = NULL, key_tail = ''");
  await env.DB.batch([env.DB.prepare(`UPDATE sms_settings SET ${sets.join(', ')} WHERE id = 1`).bind(...vals),
    audit(env, user.id, 'sms_settings', `${key ? 'key changed · ' : b.clearKey ? 'key removed · ' : ''}reminders ${b.remind ? 'on' : 'off'}`)]);
  return smsHome(req, env, user);
}
// Due reminders: every student who still owes (balance re-checked now), once per fee month + day. auto = the 5th/10th schedule (needs the switch on).
async function smsRemind(env, userId, auto) {
  const day = dhakaToday(), period = day.slice(0, 7);
  const st = await env.DB.prepare('SELECT remind FROM sms_settings WHERE id = 1').first();
  if (auto && (!st?.remind || !['05', '10'].includes(day.slice(8)))) return null;
  const { results: live } = await env.DB.prepare(studentSql).all();
  const { students } = await feeState(env, '1', []), cur = curMonth(), D = new Map(students.filter((s) => s.balance > 0).map((s) => [s.id, s]));
  const done = new Set((await env.DB.prepare('SELECT student_id FROM sms_reminded WHERE period = ? AND day = ?').bind(period, day).all()).results.map((r) => r.student_id));
  const tpl = (await smsTemplates(env)).due, msgs = [], skipped = [];
  for (const s of live) { const f = D.get(s.id); if (!f || done.has(s.id)) continue;
    const phone = smsPhone(s.gphone || s.phone); if (!phone) { skipped.push(s.name); continue; }
    const t = smsFill(tpl, { name: s.name, due: bnNum(tk100(f.balance)), months: bnNum(f.months.filter((x) => x.due && x.m <= cur).length) });
    msgs.push({ id: s.id, name: s.name, phone, text: t, segments: smsSegs(t) }); }
  if (msgs.length) {
    const ins = msgs.map((m) => env.DB.prepare('INSERT OR IGNORE INTO sms_reminded (student_id, period, day) VALUES (?, ?, ?)').bind(m.id, period, day));
    for (let i = 0; i < ins.length; i += 50) await env.DB.batch(ins.slice(i, i + 50));
  }
  const out = msgs.length ? await smsRecord(env, userId, { kind: 'remind', text: tpl, target: `বকেয়া রিমাইন্ডার ${day}`, msgs, skipped }, 'remind') : { n: 0, segments: 0 };
  return { day, n: out.n, segments: out.segments, skipped };
}
async function smsRemindNow(req, env, user) {
  const r = await smsRemind(env, user.id, false);
  await audit(env, user.id, 'sms_remind', `${r.day} · ${r.n}`).run();
  return json({ ok: true, status: 'dry_run', ...r });
}
const SMS_GET = { '/api/sms': [smsHome, DESK], '/api/sms/send': [smsSendGet, DESK] };
const SMS_POST = { '/api/sms/preview': [smsPreview, DESK], '/api/sms/send': [smsSend, DESK], '/api/sms/template': [smsTemplate, DESK],
  '/api/sms/settings': [smsSettings, 'owner'], '/api/sms/remind': [smsRemindNow, 'owner'] };

// --- Step 14: data & backup (owner only). Export = readable rows for CSV/XLSX (built in the browser). Import = old admissions, checked first, saved only after the owner approves.
// Backup = every business table as JSON (no passwords, sessions, invites, MFA or SMS key). Restore = checked in full first, a safety snapshot is taken, then everything is replaced in one all-or-nothing batch.
const EXPORTS = {
  admissions: { date: 's.adm_date', sql: `SELECT s.sid AS "SRS ID", s.name_bn AS "নাম (বাংলা)", s.name_en AS "Name (English)", p.name AS "প্রোগ্রাম", x.class AS "শ্রেণি", x.name AS "ব্যাচ",
      s.roll AS "রোল", s.year AS "বছর", s.adm_date AS "ভর্তির তারিখ", s.guardian AS "অভিভাবক", s.gphone AS "অভিভাবকের ফোন", s.phone AS "শিক্ষার্থীর ফোন", s.dob AS "জন্ম তারিখ",
      s.address AS "ঠিকানা", s.school AS "স্কুল/কলেজ", s.gender AS "লিঙ্গ", s.blood AS "রক্তের গ্রুপ", s.pay / 100.0 AS "ভর্তির টাকা"
      FROM students s JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id WHERE 1`, order: 's.adm_date, s.batch_id, s.roll' },
  receipts: { date: 'r.paid_on', sql: `SELECT r.no AS "রসিদ নং", r.paid_on AS "তারিখ", s.sid AS "SRS ID", COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS "নাম", p.name AS "প্রোগ্রাম", x.class AS "শ্রেণি", x.name AS "ব্যাচ",
      CASE r.kind WHEN 'admission' THEN 'ভর্তি' ELSE 'মাসিক ফি' END AS "ধরন", CASE r.method WHEN 'bank' THEN 'ব্যাংক' ELSE 'নগদ' END AS "পদ্ধতি", r.amount / 100.0 AS "টাকা",
      (SELECT group_concat(l.month, ' ') FROM receipt_lines l WHERE l.receipt_id = r.id) AS "মাস", CASE WHEN r.void_at IS NULL THEN '' ELSE 'বাতিল' END AS "বাতিল", r.void_reason AS "বাতিলের কারণ", r.note AS "নোট"
      FROM receipts r JOIN students s ON s.id = r.student_id JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id WHERE 1`, order: 'r.paid_on, r.id' },
  attendance: { date: 'd.date', sql: `SELECT d.date AS "তারিখ", p.name AS "প্রোগ্রাম", x.class AS "শ্রেণি", x.name AS "ব্যাচ", s.sid AS "SRS ID", s.roll AS "রোল", COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS "নাম",
      CASE m.status WHEN 'present' THEN 'উপস্থিত' WHEN 'late' THEN 'দেরি' WHEN 'absent' THEN 'অনুপস্থিত' ELSE 'ছুটি' END AS "অবস্থা"
      FROM att_marks m JOIN att_days d ON d.id = m.day_id JOIN students s ON s.id = m.student_id JOIN batches x ON x.id = d.batch_id JOIN programs p ON p.id = x.program_id WHERE 1`, order: 'd.date, x.id, s.roll' },
  results: { date: 'e.date', sql: `SELECT e.date AS "পরীক্ষার তারিখ", e.name AS "পরীক্ষা", CASE e.kind WHEN 'weekly' THEN 'সাপ্তাহিক' WHEN 'monthly' THEN 'মাসিক' ELSE 'মডেল টেস্ট' END AS "ধরন",
      p.name AS "প্রোগ্রাম", x.class AS "শ্রেণি", x.name AS "ব্যাচ", s.sid AS "SRS ID", s.roll AS "রোল", COALESCE(NULLIF(s.name_bn, ''), s.name_en) AS "নাম",
      json_extract(e.papers, '$[' || m.paper || '].n') AS "পেপার", json_extract(e.papers, '$[' || m.paper || '].m') AS "পূর্ণ নম্বর", CASE WHEN m.absent THEN 'অনুপস্থিত' ELSE m.marks END AS "প্রাপ্ত নম্বর"
      FROM exam_marks m JOIN exams e ON e.id = m.exam_id JOIN students s ON s.id = m.student_id JOIN batches x ON x.id = e.batch_id JOIN programs p ON p.id = x.program_id WHERE 1`, order: 'e.date, e.id, s.roll, m.paper' },
  expenses: { date: 'e.bill_date', nobatch: true, sql: `SELECT e.bill_date AS "তারিখ", e.category AS "খাত", e.title AS "বিবরণ", e.amount / 100.0 AS "টাকা", CASE e.method WHEN 'bank' THEN 'ব্যাংক' ELSE 'নগদ' END AS "পদ্ধতি",
      CASE e.status WHEN 'approved' THEN 'অনুমোদিত' WHEN 'pending' THEN 'অপেক্ষায়' ELSE 'বাতিল' END AS "অবস্থা", e.note AS "নোট" FROM expenses e WHERE 1`, order: 'e.bill_date, e.id' },
};
const EXPORT_MAX = 50000;
// GET /api/export?type=&from=&to=&program=&class=&batch= (dates inclusive, Bangladesh dates as stored)
async function dataExport(req, env) {
  const q = new URL(req.url).searchParams, x = EXPORTS[q.get('type')];
  if (!x) return bad('type');
  const from = q.get('from') || '', to = q.get('to') || '';
  if ((from && !dateOk(from)) || (to && !dateOk(to)) || (from && to && from > to)) return bad('date');
  let sql = x.sql; const binds = [];
  if (from) { sql += ` AND ${x.date} >= ?`; binds.push(from); }
  if (to) { sql += ` AND ${x.date} <= ?`; binds.push(to); }
  if (!x.nobatch) {
    for (const [k, col] of [['program', 'p.id'], ['batch', 'x.id']]) { const v = q.get(k); if (v) { if (!idOk(Number(v))) return bad(k); sql += ` AND ${col} = ?`; binds.push(Number(v)); } }
    const c = q.get('class'); if (c) { if (c.length > 30) return bad('class'); sql += ' AND x.class = ?'; binds.push(c); }
  }
  const { results } = await env.DB.prepare(`${sql} ORDER BY ${x.order} LIMIT ${EXPORT_MAX + 1}`).bind(...binds).all();
  if (results.length > EXPORT_MAX) return json({ error: 'too_many' }, 400);
  const fields = results.length ? Object.keys(results[0]) : [...x.sql.matchAll(/AS "([^"]+)"/g)].map((m) => m[1]);
  return json({ type: q.get('type'), fields, rows: results.map((r) => fields.map((f) => r[f])) });
}

const IMPORT_SID = /^SRS-\d{2}-B\d{2}-\d{3,4}$/;
function importRow(r, today) {
  const v = {}, err = [];
  for (const [k, max] of [['name_bn', 80], ['name_en', 80], ['guardian', 80], ['address', 200], ['school', 120]]) { v[k] = clean(r[k], max); if (v[k].length > max) err.push(k); }
  if (!v.name_bn && !v.name_en) err.push('name');
  for (const k of ['phone', 'gphone']) { v[k] = phoneNorm(r[k]); if (v[k] && !/^01[3-9]\d{8}$/.test(v[k])) err.push(k); }
  if (!v.phone && !v.gphone) err.push('gphone');
  v.adm_date = typeof r.adm_date === 'string' ? r.adm_date.trim() : '';
  if (!dateOk(v.adm_date) || v.adm_date > today || v.adm_date < '2000-01-01') err.push('adm_date');
  v.dob = typeof r.dob === 'string' ? r.dob.trim() : '';
  if (v.dob && (!dateOk(v.dob) || v.dob >= today || v.dob < '1950-01-01')) err.push('dob');
  v.gender = /^(male|ছেলে|m)$/i.test(String(r.gender || '').trim()) ? 'Male' : /^(female|মেয়ে|f)$/i.test(String(r.gender || '').trim()) ? 'Female' : '';
  v.blood = BLOOD.includes(String(r.blood || '').trim().toUpperCase()) ? String(r.blood).trim().toUpperCase() : '';
  v.sid = typeof r.sid === 'string' ? r.sid.trim().toUpperCase() : '';
  if (v.sid && !IMPORT_SID.test(v.sid)) err.push('sid');
  v.roll = r.roll === '' || r.roll == null ? null : Number(String(r.roll).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)));
  if (v.roll != null && !(Number.isInteger(v.roll) && v.roll > 0 && v.roll < 10000)) err.push('roll');
  return { v, err };
}
// POST /api/import/check {batch, rows} → per row: problems and duplicates (in the file and already in SRS). Writes nothing.
async function importCheck(req, env, user, b) {
  const batch = idOk(b.batch) && await env.DB.prepare('SELECT x.id FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id = ? AND x.archived = 0 AND p.archived = 0').bind(b.batch).first();
  if (!batch) return bad('batch');
  if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 2000) return bad('rows');
  const today = dhakaToday(), out = b.rows.map((r) => importRow(r && typeof r === 'object' ? r : {}, today));
  const { results: ex } = await env.DB.prepare(`SELECT sid, ${nameSql} AS name, gphone, batch_id, year, roll FROM students s`).all();
  const sids = new Set(ex.map((s) => s.sid)), people = new Set(ex.map((s) => s.name + '|' + s.gphone)), rolls = new Set(ex.filter((s) => s.batch_id === batch.id).map((s) => s.year + '|' + s.roll));
  const seenSid = new Map(), seenP = new Map();
  return json({ rows: out.map(({ v, err }, i) => { const dup = [], key = (v.name_bn || v.name_en) + '|' + v.gphone;
    if (v.sid && sids.has(v.sid)) dup.push('sid_in_srs');
    if (people.has(key)) dup.push('person_in_srs');
    if (v.sid) { if (seenSid.has(v.sid)) dup.push('sid_in_file'); else seenSid.set(v.sid, i); }
    if (seenP.has(key)) dup.push('person_in_file'); else seenP.set(key, i);
    const rollTaken = v.roll != null && v.adm_date && rolls.has(+v.adm_date.slice(0, 4) + '|' + v.roll);
    return { err, dup, roll_taken: !!rollTaken }; }) });
}
// POST /api/import/commit {batch, rows} → saves the approved rows (max 500 a call). A valid unused old SRS ID / roll is kept; otherwise a new one is given.
async function importCommit(req, env, user, b) {
  const batch = idOk(b.batch) && await env.DB.prepare('SELECT x.id FROM batches x JOIN programs p ON p.id = x.program_id WHERE x.id = ? AND x.archived = 0 AND p.archived = 0').bind(b.batch).first();
  if (!batch) return bad('batch');
  if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 500) return bad('rows');
  const today = dhakaToday(), res = [];
  for (const r of b.rows) {
    const { v, err } = importRow(r && typeof r === 'object' ? r : {}, today);
    if (err.length) { res.push({ ok: false, err }); continue; }
    const year = +v.adm_date.slice(0, 4);
    if (v.sid && await env.DB.prepare('SELECT 1 FROM students WHERE sid = ?').bind(v.sid).first()) { res.push({ ok: false, err: ['sid_taken'] }); continue; }
    const free = v.roll != null && !(await env.DB.prepare('SELECT 1 FROM students WHERE batch_id = ? AND year = ? AND roll = ?').bind(batch.id, year, v.roll).first());
    const rollSql = free ? '?19' : '(SELECT COALESCE(MAX(roll), 0) + 1 FROM students WHERE batch_id = ?2 AND year = ?3)';
    try {
      const row = await env.DB.prepare(`INSERT INTO students (sid, batch_id, year, roll, adm_date, name_bn, name_en, phone, guardian, gphone, dob, address, school, gender, blood, pay, photo_key, created_by, created_at)
        SELECT COALESCE(NULLIF(?20, ''), printf('SRS-%02d-B%02d-%03d', ?1, ?2, n)), ?2, ?3, n, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 0, NULL, ?17, ?18
        FROM (SELECT ${rollSql} AS n) RETURNING sid, roll`).bind(year % 100, batch.id, year, v.adm_date, v.name_bn, v.name_en, v.phone, v.guardian, v.gphone, v.dob, v.address, v.school, v.gender, v.blood, 0, null, user.id, Date.now(), v.roll, v.sid).first();
      res.push({ ok: true, sid: row.sid, roll: row.roll });
    } catch { res.push({ ok: false, err: ['save'] }); }
  }
  const n = res.filter((r) => r.ok).length;
  if (n) await audit(env, user.id, 'import', `${n}`).run();
  return json({ ok: true, saved: n, rows: res });
}

// ---- Students list + correct details (owner + office) and the teacher directory (owner). ----
// GET /api/students?batch=&q= → up to 300 rows, newest first, with the total.
async function studentList(req, env) {
  const p = new URL(req.url).searchParams, rawB = p.get('batch') || '', batch = Number(rawB);
  if (rawB && !idOk(batch)) return bad('batch');
  const q = clean(p.get('q') || '', 40).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  const where = [], args = [];
  if (batch) { where.push('s.batch_id = ?'); args.push(batch); }
  if (q) {
    const like = '%' + q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
    where.push(`(s.sid LIKE ? ESCAPE '\\' OR s.name_bn LIKE ? ESCAPE '\\' OR s.name_en LIKE ? ESCAPE '\\' OR s.gphone LIKE ? ESCAPE '\\' OR s.phone LIKE ? ESCAPE '\\' OR CAST(s.roll AS TEXT) = ?)`);
    args.push(like, like, like, like, like, q.replace(/^0+/, ''));
  }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const from = 'FROM students s JOIN batches x ON x.id = s.batch_id JOIN programs p ON p.id = x.program_id';
  const [{ results }, total] = await Promise.all([
    env.DB.prepare(`SELECT s.id, s.sid, s.roll, s.adm_date, ${nameSql} AS name, s.name_en, s.guardian, s.gphone, s.phone, s.photo_key IS NOT NULL AS photo,
      x.id AS batch_id, x.name AS batch, x.class, p.name AS program ${from} ${w} ORDER BY s.id DESC LIMIT 300`).bind(...args).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n ${from} ${w}`).bind(...args).first()]);
  return json({ students: results, total: total.n });
}

// POST {id, reason, name_bn, name_en, phone, guardian, gphone, dob, address, school, gender, blood} → corrects the details.
// SRS ID, batch, roll, admission date, payment and photo stay as they are. The reason and the changed fields go to the audit log.
const ST_FIELDS = ['name_bn', 'name_en', 'phone', 'guardian', 'gphone', 'dob', 'address', 'school', 'gender', 'blood'];
async function studentEdit(req, env, user, b) {
  if (!idOk(b.id)) return bad('id');
  const reason = clean(b.reason, 200);
  if (reason.length < 3 || reason.length > 200) return bad('reason');
  const old = await env.DB.prepare(`SELECT id, sid, ${ST_FIELDS.join(', ')} FROM students WHERE id = ?`).bind(b.id).first();
  if (!old) return json({ error: 'not_found' }, 404);
  const v = {}, today = dhakaToday();
  for (const [k, max] of [['name_bn', 80], ['name_en', 80], ['guardian', 80], ['address', 200], ['school', 120]]) {
    v[k] = clean(b[k], max);
    if (v[k].length > max) return bad(k);
  }
  if (!v.name_bn && !v.name_en) return bad('name');
  for (const k of ['phone', 'gphone']) {
    v[k] = phoneNorm(b[k]);
    if (v[k] && !/^01[3-9]\d{8}$/.test(v[k])) return bad(k);
  }
  if (!v.phone && !v.gphone) return bad('gphone');
  v.dob = typeof b.dob === 'string' ? b.dob : '';
  if (v.dob && (!dateOk(v.dob) || v.dob >= today || v.dob < '1950-01-01')) return bad('dob');
  v.gender = ['Male', 'Female'].includes(b.gender) ? b.gender : '';
  v.blood = BLOOD.includes(b.blood) ? b.blood : '';
  const changed = ST_FIELDS.filter((k) => v[k] !== old[k]);
  if (!changed.length) return json({ ok: true, changed: 0 });
  await env.DB.batch([
    env.DB.prepare(`UPDATE students SET ${changed.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...changed.map((k) => v[k]), old.id),
    audit(env, user.id, 'student_edit', `${old.sid} · ${changed.join(', ')} · ${reason}`)]);
  return json({ ok: true, changed: changed.length });
}

// Teacher directory. GET (owner + office): active teachers; has_login = an active teacher account with the same email exists.
async function teacherList(req, env) {
  const { results } = await env.DB.prepare(`SELECT t.id, t.name, t.phone, t.email, t.address, t.subject,
      EXISTS (SELECT 1 FROM staff s WHERE s.active = 1 AND s.role = 'teacher' AND t.email <> '' AND s.email = t.email) AS has_login
    FROM teachers t WHERE t.active = 1 ORDER BY t.name COLLATE NOCASE`).all();
  return json({ teachers: results });
}
// POST {id?, name, phone, email, address, subject} (owner) → add or edit.
async function teacherSave(req, env, user, b) {
  const v = { name: clean(b.name, 80), address: clean(b.address, 200), subject: clean(b.subject, 80), email: clean(b.email, 120).toLowerCase(), phone: phoneNorm(b.phone) };
  if (!v.name || v.name.length > 80 || /[<>]/.test(v.name)) return bad('name');
  if (v.address.length > 200) return bad('address');
  if (v.subject.length > 80) return bad('subject');
  if (v.phone && !/^01[3-9]\d{8}$/.test(v.phone)) return bad('phone');
  if (v.email && (v.email.length > 120 || !/^[^\s@'"<>]+@[^\s@'"<>]+\.[^\s@'"<>]+$/.test(v.email))) return bad('email');
  if (b.id != null) {
    if (!idOk(b.id)) return bad('id');
    if (!await env.DB.prepare('SELECT 1 FROM teachers WHERE id = ? AND active = 1').bind(b.id).first()) return json({ error: 'not_found' }, 404);
    await env.DB.batch([
      env.DB.prepare('UPDATE teachers SET name = ?, phone = ?, email = ?, address = ?, subject = ? WHERE id = ? AND active = 1').bind(v.name, v.phone, v.email, v.address, v.subject, b.id),
      audit(env, user.id, 'teacher_edit', v.name)]);
    return json({ ok: true, id: b.id });
  }
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM teachers WHERE active = 1').first();
  if (n.n >= 500) return bad('too_many');
  const r = await env.DB.batch([
    env.DB.prepare('INSERT INTO teachers (name, phone, email, address, subject, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id').bind(v.name, v.phone, v.email, v.address, v.subject, Date.now()),
    audit(env, user.id, 'teacher_add', v.name)]);
  return json({ ok: true, id: r[0].results[0].id });
}
// POST {id} (owner) → hides the teacher from the directory.
async function teacherRemove(req, env, user, b) {
  if (!idOk(b.id)) return bad('id');
  const t = await env.DB.prepare('SELECT name FROM teachers WHERE id = ? AND active = 1').bind(b.id).first();
  if (!t) return json({ error: 'not_found' }, 404);
  await env.DB.batch([env.DB.prepare('UPDATE teachers SET active = 0 WHERE id = ?').bind(b.id), audit(env, user.id, 'teacher_remove', t.name)]);
  return json({ ok: true });
}
const SP_GET = { '/api/students': [studentList, DESK], '/api/teachers': [teacherList, DESK] };
const SP_POST = { '/api/student/edit': [studentEdit, DESK], '/api/teacher/save': [teacherSave, DESK], '/api/teacher/remove': [teacherRemove, 'owner'] };

const BK_TABLES = ['programs', 'batches', 'students', 'att_days', 'att_marks', 'att_changes', 'fee_rates', 'waivers', 'waiver_log', 'receipts', 'receipt_lines', 'expenses',
  'routines', 'exams', 'exam_marks', 'notices', 'sms_templates', 'sms_sends', 'sms_msgs', 'sms_reminded', 'teachers'];
const BK_VER = 1;
async function bkMeta(env) {
  const meta = {};
  for (const t of BK_TABLES) {
    const [cols, fks] = (await env.DB.batch([env.DB.prepare(`PRAGMA table_info(${t})`), env.DB.prepare(`PRAGMA foreign_key_list(${t})`)])).map((r) => r.results);
    meta[t] = { cols: cols.map((c) => c.name), notnull: cols.filter((c) => c.notnull && c.dflt_value == null && !c.pk).map((c) => c.name), fks: fks.map((f) => ({ table: f.table, from: f.from, to: f.to || 'id' })) };
  }
  return meta;
}
async function bkMake(env) {
  const tables = {};
  for (const t of BK_TABLES) tables[t] = (await env.DB.prepare(`SELECT * FROM ${t}`).all()).results;
  const mig = await env.DB.prepare("SELECT name FROM d1_migrations ORDER BY id DESC LIMIT 1").first().catch(() => null);
  return { app: 'srs-academy', version: BK_VER, schema: mig?.name || '', created_at: Date.now(), day: dhakaToday(), photos: 'not included (kept in private storage)', tables };
}
async function backupDownload(req, env, user) {
  const bk = await bkMake(env);
  await audit(env, user.id, 'backup_download', bk.day).run();
  return new Response(JSON.stringify(bk), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'Content-Disposition': `attachment; filename="srs-backup-${bk.day}.json"` } });
}
// Snapshots in private R2 under bk/: daily (keep 7), monthly on the 1st (keep 12), manual and pre-restore (keep 10 each).
const SNAP_KEEP = { daily: 7, monthly: 12, manual: 10, prerestore: 10 };
async function snapTake(env, kind) {
  const bk = await bkMake(env), key = `bk/${kind}/${bk.day}-${Date.now()}.json`;
  await env.PHOTOS.put(key, JSON.stringify(bk), { httpMetadata: { contentType: 'application/json' }, customMetadata: { kind, day: bk.day, rows: String(Object.values(bk.tables).reduce((a, r) => a + r.length, 0)) } });
  const list = (await env.PHOTOS.list({ prefix: `bk/${kind}/` })).objects.sort((a, b) => (a.key < b.key ? 1 : -1));
  for (const o of list.slice(SNAP_KEEP[kind])) await env.PHOTOS.delete(o.key);
  return key;
}
async function snapList(env) {
  const out = [];
  for (const k of Object.keys(SNAP_KEEP)) for (const o of (await env.PHOTOS.list({ prefix: `bk/${k}/`, include: ['customMetadata'] })).objects) out.push({ key: o.key, kind: k, size: o.size, at: +o.key.split('-').at(-1).replace('.json', ''), rows: +(o.customMetadata?.rows || 0) });
  return out.sort((a, b) => b.at - a.at);
}
const snapKeyOk = (k) => typeof k === 'string' && /^bk\/(daily|monthly|manual|prerestore)\/\d{4}-\d{2}-\d{2}-\d{13}\.json$/.test(k);
async function backupHome(req, env) { return json({ snapshots: await snapList(env), tables: BK_TABLES }); }
async function snapGet(req, env, user) {
  const key = new URL(req.url).searchParams.get('key');
  const o = snapKeyOk(key) && await env.PHOTOS.get(key);
  if (!o) return json({ error: 'not_found' }, 404);
  return new Response(o.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="srs-${key.split('/')[1]}-${key.split('/')[2]}"` } });
}
async function snapNow(req, env, user) { const key = await snapTake(env, 'manual'); await audit(env, user.id, 'backup_snapshot', key).run(); return json({ ok: true, key, snapshots: await snapList(env) }); }
// Full check of a backup without touching data: right app/version, only known tables/columns, required values present, every link points to a row in the backup.
async function bkCheck(env, bk) {
  if (!bk || bk.app !== 'srs-academy' || bk.version !== BK_VER || !bk.tables || typeof bk.tables !== 'object') return { error: 'format' };
  const meta = await bkMeta(env), counts = {}, problems = [];
  for (const t of Object.keys(bk.tables)) if (!BK_TABLES.includes(t)) problems.push(`unknown table ${t}`);
  const staff = new Set((await env.DB.prepare('SELECT id FROM staff').all()).results.map((r) => r.id)), ids = {};
  for (const t of BK_TABLES) { const rows = bk.tables[t] || []; if (!Array.isArray(rows)) { problems.push(`${t}: not a list`); continue; }
    counts[t] = rows.length; ids[t] = new Set(rows.map((r) => r && r.id)); }
  for (const t of BK_TABLES) {
    const rows = bk.tables[t] || [], m = meta[t];
    for (const [i, r] of rows.entries()) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) { problems.push(`${t} #${i + 1}: bad row`); continue; }
      for (const k of Object.keys(r)) if (!m.cols.includes(k)) { problems.push(`${t}: unknown column ${k}`); break; }
      for (const k of m.notnull) if (r[k] == null) { problems.push(`${t} #${i + 1}: ${k} missing`); break; }
      for (const f of m.fks) { const v = r[f.from]; if (v == null || f.table === 'staff') continue;
        if (!ids[f.table]?.has(v)) { problems.push(`${t} #${i + 1}: ${f.from} → ${f.table} ${v} not in backup`); break; } }
      if (problems.length > 20) break;
    }
  }
  return { counts, problems: problems.slice(0, 20), meta, staff };
}
async function readBody(req) { const t = await req.text(); if (t.length > 40 * 1024 * 1024) throw new Error('too_large'); return JSON.parse(t); }
async function restoreCheck(req, env, user) {
  let bk; try { bk = await readBody(req); } catch { return json({ error: 'format' }, 400); }
  const c = await bkCheck(env, bk);
  if (c.error) return json({ error: c.error }, 400);
  const now = {}; for (const t of BK_TABLES) now[t] = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
  return json({ ok: !c.problems.length, day: bk.day, created_at: bk.created_at, schema: bk.schema, counts: c.counts, current: now, problems: c.problems });
}
// Replace everything with the backup. Body: {confirm: 'RESTORE', backup} or {confirm: 'RESTORE', key} (a saved snapshot).
async function restoreRun(req, env, user) {
  let b; try { b = await readBody(req); } catch { return json({ error: 'format' }, 400); }
  if (!b || b.confirm !== 'RESTORE') return bad('confirm');
  let bk = b.backup;
  if (b.key) { const o = snapKeyOk(b.key) && await env.PHOTOS.get(b.key); if (!o) return json({ error: 'not_found' }, 404); bk = await o.json(); }
  const c = await bkCheck(env, bk);
  if (c.error || c.problems.length) return json({ error: 'check_failed', problems: c.problems || [] }, 400);
  const safety = await snapTake(env, 'prerestore'); // undo point
  const stmts = [...BK_TABLES].reverse().map((t) => env.DB.prepare(`DELETE FROM ${t}`));
  for (const t of BK_TABLES) {
    const rows = bk.tables[t] || [], cols = c.meta[t].cols, staffCols = c.meta[t].fks.filter((f) => f.table === 'staff').map((f) => f.from);
    const fixed = rows.map((r) => Object.fromEntries(cols.map((k) => [k, staffCols.includes(k) && r[k] != null && !c.staff.has(r[k]) ? null : r[k] ?? null])));
    for (let i = 0; i < fixed.length; i += 400) stmts.push(env.DB.prepare(`INSERT INTO ${t} (${cols.join(', ')}) SELECT ${cols.map((k) => `json_extract(value, '$."${k}"')`).join(', ')} FROM json_each(?)`).bind(JSON.stringify(fixed.slice(i, i + 400))));
  }
  stmts.push(audit(env, user.id, 'restore', `${bk.day} · ${b.key || 'file'}`));
  await env.DB.batch(stmts); // one transaction: all or nothing
  return json({ ok: true, safety, counts: c.counts });
}
async function dailySnapshots(env) {
  const day = dhakaToday();
  await snapTake(env, 'daily');
  if (day.endsWith('-01')) await snapTake(env, 'monthly');
}
const DATA_GET = { '/api/export': dataExport, '/api/backup': backupHome, '/api/backup/download': backupDownload, '/api/backup/snapshot': snapGet };
const DATA_POST = { '/api/import/check': importCheck, '/api/import/commit': importCommit, '/api/backup/snapshot': snapNow };

async function api(req, env, ctx, path) {
  if (path === '/api/session' && req.method === 'GET') {
    const user = await currentStaff(req, env);
    return user ? json({ user: { name: user.name, role: user.role } }) : json({ error: 'unauthenticated' }, 401);
  }
  if (path === '/api/dashboard' && req.method === 'GET') {
    const [user, no] = await requireStaff(req, env);
    return no || json(await dashboard(env, user));
  }
  if (req.method === 'GET' && OWNER_GET[path]) {
    const [, no] = await requireStaff(req, env, 'owner');
    return no || OWNER_GET[path](env);
  }
  if (req.method === 'GET' && (path === '/api/batches' || path === '/api/roster' || path === '/api/att')) {
    const [user, no] = await requireStaff(req, env, path === '/api/att' ? ATT : ALL3);
    return no || { '/api/batches': batchList, '/api/roster': roster, '/api/att': attGet }[path](req, env, user);
  }
  if (DATA_GET[path] && req.method === 'GET') {
    const [user, no] = await requireStaff(req, env, 'owner');
    return no || DATA_GET[path](req, env, user);
  }
  if ((DATA_POST[path] || path === '/api/restore/check' || path === '/api/restore') && req.method === 'POST') {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, 'owner');
    if (no) return no;
    if (path === '/api/restore/check') return restoreCheck(req, env, user);
    if (path === '/api/restore') return restoreRun(req, env, user);
    if (Number(req.headers.get('Content-Length') || 0) > 4 * MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > 4 * MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? DATA_POST[path](req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && SP_GET[path]) {
    const [user, no] = await requireStaff(req, env, SP_GET[path][1]);
    return no || SP_GET[path][0](req, env, user);
  }
  if (req.method === 'POST' && SP_POST[path]) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, SP_POST[path][1]);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? SP_POST[path][0](req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && SMS_GET[path]) {
    const [user, no] = await requireStaff(req, env, SMS_GET[path][1]);
    return no || SMS_GET[path][0](req, env, user);
  }
  if (req.method === 'POST' && SMS_POST[path]) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, SMS_POST[path][1]);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? SMS_POST[path][0](req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && RP_GET[path]) {
    const [user, no] = await requireStaff(req, env, RP_GET[path][1]);
    return no || RP_GET[path][0](req, env, user);
  }
  if (req.method === 'GET' && path === '/api/notices') {
    const [user, no] = await requireStaff(req, env, NT_STAFF);
    return no || noticeList(req, env, user);
  }
  if (req.method === 'POST' && NT_POST[path]) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, NT_POST[path][1]);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? NT_POST[path][0](req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && EX_GET[path]) {
    const [user, no] = await requireStaff(req, env, EX_STAFF);
    return no || EX_GET[path](req, env, user);
  }
  if (req.method === 'POST' && EX_POST[path]) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, EX_POST[path][1]);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? EX_POST[path][0](req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && path === '/api/routine') {
    const [user, no] = await requireStaff(req, env, ALL3);
    return no || routineGet(req, env, user);
  }
  if (req.method === 'POST' && path === '/api/routine/save') {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, 'owner');
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? routineSave(req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'POST' && path === '/api/att/save') {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, ATT);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    return body && typeof body === 'object' ? attSave(req, env, user, body) : json({ error: 'bad_request' }, 400);
  }
  if (req.method === 'GET' && DESK_GET[path]) {
    const [, no] = await requireStaff(req, env, DESK);
    return no || DESK_GET[path](req, env);
  }
  if (req.method === 'GET' && (FEE_GET[path] || path === '/api/accounts')) {
    const [user, no] = await requireStaff(req, env, path === '/api/accounts' ? 'owner' : DESK);
    return no || (FEE_GET[path] || accounts)(req, env, user);
  }
  if (req.method === 'POST' && (DESK_POST[path] || FEE_POST[path])) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, DESK);
    if (no) return no;
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    let body;
    try { const t = await req.text(); if (t.length > MAX_BODY) return json({ error: 'too_large' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
    if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);
    return (DESK_POST[path] || FEE_POST[path])(req, env, user, body);
  }
  if (req.method === 'POST' && OWNER_POST[path]) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    const [user, no] = await requireStaff(req, env, 'owner');
    if (no) return no;
    let body;
    try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
    return OWNER_POST[path](req, env, user, body);
  }
  const post = { '/api/login': login, '/api/logout': logout, '/api/invite/check': inviteCheck, '/api/activate': activate,
    '/api/mfa/setup': mfaSetup, '/api/mfa/verify': mfaVerify,
    '/api/reset/request': resetRequest, '/api/reset/check': resetCheck, '/api/reset': resetPassword }[path];
  if (req.method === 'POST' && post) {
    if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
    return post(req, env, ctx);
  }
  return json({ error: 'not_found' }, 404);
}

// Demo without R2 (wrangler --env demo has no PHOTOS bucket): photos and snapshots are not stored; the backup download still works.
const NO_R2 = { put: async () => {}, get: async () => null, delete: async () => {}, list: async () => ({ objects: [] }) };
const withR2 = (env) => (env.PHOTOS ? env : { ...env, PHOTOS: NO_R2 });
export default {
  // Daily at 10:00 Asia/Dhaka (04:00 UTC): a private backup snapshot (daily, plus monthly on the 1st). Due reminders run only on the 5th and 10th and only when the owner turned them on; a missed day is not replayed. Dry run only.
  async scheduled(ev, env, ctx) { env = withR2(env); ctx.waitUntil(Promise.allSettled([smsRemind(env, null, true), dailySnapshots(env)])); },
  async fetch(req, env, ctx) {
    env = withR2(env);
    const path = new URL(req.url).pathname;
    try {
      const res = path.startsWith('/api/') ? await api(req, env, ctx, path)
        : await env.ASSETS.fetch(path === '/activate' || path === '/reset' ? new Request(new URL('/', req.url), req) : req); // same app shell
      return withSecurity(res);
    } catch {
      return withSecurity(json({ error: 'server_error' }, 500));
    }
  },
};
