// Step 4: owner MFA. Integration tests against the local dev server (npm run dev, with MFA_KEY in .dev.vars). Synthetic accounts only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const OWNER = 'mfa-owner@example.test', OFFICE = 'mfa-office@example.test', PW = 'Synthetic-Mfa-2026';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env }))[0].results;
const seed = (email, role) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...env, DEV_EMAIL: email, DEV_PASSWORD: PW, DEV_ROLE: role } });
const post = (path, body, headers = {}) => fetch(B + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...headers }, body: JSON.stringify(body),
});
const cookieOf = (res, name) => (res.headers.get('set-cookie') || '').match(new RegExp(`${name}=([^;]*)`))?.[1];
const login = async (email = OWNER) => {
  const r = await post('/api/login', { email, password: PW });
  return { r, body: await r.json(), h: { Cookie: `__Host-srs_mfa=${cookieOf(r, '__Host-srs_mfa')}` } };
};
const verify = (h, code) => post('/api/mfa/verify', { code }, h);

// RFC 6238 reference implementation for the test side.
const unb32 = (s) => {
  let bits = 0, val = 0; const out = [];
  for (const c of s) { val = (val << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
};
const totp = (secret, step = Math.floor(Date.now() / 30000)) => {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', unb32(secret)).update(msg).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
};
const wrongCode = (secret) => { let c = '000000'; const real = [-1, 0, 1].map((d) => totp(secret, Math.floor(Date.now() / 30000) + d)); while (real.includes(c)) c = String(+c + 1).padStart(6, '0'); return c; };

let secret = '', recovery = [];
const reset = () => sql("DELETE FROM login_fails; DELETE FROM mfa_pending");
test.before(() => { seed(OWNER, 'owner'); seed(OFFICE, 'office'); reset(); });
test.after(() => { reset(); sql(`DELETE FROM staff WHERE email IN ('${OWNER}','${OFFICE}')`); });

test('owner password alone gives no session, only a 5-minute pending step', async () => {
  const { r, body, h } = await login();
  assert.equal(r.status, 200); assert.deepEqual(body, { mfa: 'setup' });
  assert.equal(cookieOf(r, '__Host-srs_sid'), undefined, 'no session yet');
  const sc = r.headers.get('set-cookie');
  for (const f of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=300']) assert.ok(sc.includes(f), f);
  assert.equal((await fetch(B + '/api/session', { headers: h })).status, 401);
});

test('setup: key shown once per pending step, stored only encrypted', async () => {
  const { h } = await login();
  const s = await post('/api/mfa/setup', {}, h);
  assert.equal(s.status, 200);
  const d = await s.json();
  assert.match(d.secret, /^[A-Z2-7]{32}$/);
  assert.equal(d.uri, `otpauth://totp/SRS%20Academy%3A${encodeURIComponent(OWNER)}?secret=${d.secret}&issuer=SRS%20Academy&algorithm=SHA1&digits=6&period=30`);
  const [p] = sql('SELECT setup_secret FROM mfa_pending');
  assert.match(p.setup_secret, /^v1\$/); assert.ok(!p.setup_secret.includes(d.secret));
  assert.equal(sql(`SELECT mfa_secret FROM staff WHERE email='${OWNER}'`)[0].mfa_secret, null, 'not on until a code is confirmed');

  assert.equal((await verify(h, wrongCode(d.secret))).status, 401);
  const ok = await verify(h, totp(d.secret));
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.user.role, 'owner'); assert.equal(body.recovery.length, 8);
  assert.ok(body.recovery.every((c) => /^[A-Z2-7]{10}$/.test(c)) && new Set(body.recovery).size === 8);
  const sid = cookieOf(ok, '__Host-srs_sid'); assert.equal(sid.length, 43);
  assert.match(ok.headers.get('set-cookie'), /__Host-srs_mfa=; .*Max-Age=0/);
  assert.equal((await fetch(B + '/api/session', { headers: { Cookie: `__Host-srs_sid=${sid}` } })).status, 200);
  const [st] = sql(`SELECT mfa_secret, mfa_recovery FROM staff WHERE email='${OWNER}'`);
  assert.match(st.mfa_secret, /^v1\$/); assert.ok(!st.mfa_secret.includes(d.secret));
  assert.ok(body.recovery.every((c) => !st.mfa_recovery.includes(c)), 'recovery codes stored only as hashes');
  assert.equal(sql('SELECT COUNT(*) n FROM mfa_pending')[0].n, 0, 'pending step used up');
  secret = d.secret; recovery = body.recovery;
});

test('after setup: code screen, setup key never shown again', async () => {
  const { body, h } = await login();
  assert.deepEqual(body, { mfa: 'code' });
  assert.equal((await post('/api/mfa/setup', {}, h)).status, 401);
});

test('a code works once (no replay), the next one works', async () => {
  reset();
  const cur = Math.floor(Date.now() / 30000);
  sql(`UPDATE staff SET mfa_last_step = ${cur} WHERE email='${OWNER}'`); // as if the current code was just used
  const { h } = await login();
  assert.equal((await verify(h, totp(secret, cur))).status, 401, 'same code again');
  assert.equal((await verify(h, totp(secret, cur + 1))).status, 200, 'next code (clock drift ±30 s allowed)');
});

test('recovery code works once, with or without the dash', async () => {
  reset();
  let { h } = await login();
  const c = recovery[0];
  assert.equal((await verify(h, c.slice(0, 5) + '-' + c.slice(5).toLowerCase())).status, 200);
  ({ h } = await login());
  assert.equal((await verify(h, c)).status, 401, 'used code');
  assert.equal(JSON.parse(sql(`SELECT mfa_recovery FROM staff WHERE email='${OWNER}'`)[0].mfa_recovery).length, 7);
});

test('4 wrong codes lock the account for 15 min, even for the right password', async () => {
  reset();
  for (let i = 0; i < 3; i++) await post('/api/login', { email: OWNER, password: 'bad' + i }); // earlier typos don't use up code tries
  const { h } = await login();
  for (let i = 0; i < 3; i++) assert.equal((await verify(h, wrongCode(secret))).status, 401);
  const r = await verify(h, wrongCode(secret));
  assert.equal(r.status, 429); assert.ok(Number(r.headers.get('retry-after')) > 800);
  assert.equal((await verify(h, totp(secret))).status, 401, 'pending step was dropped');
  assert.equal((await post('/api/login', { email: OWNER, password: PW })).status, 429);
  assert.ok(sql('SELECT key FROM login_fails').every((x) => /^[eim]:[0-9a-f]{64}$/.test(x.key)), 'only hashes stored');
  reset();
});

test('the right code clears the counters', async () => {
  reset(); sql(`UPDATE staff SET mfa_last_step = 0 WHERE email='${OWNER}'`);
  const { h } = await login();
  await verify(h, wrongCode(secret));
  assert.equal((await verify(h, totp(secret))).status, 200);
  assert.equal(sql("SELECT COUNT(*) n FROM login_fails WHERE key NOT LIKE 'i:%'")[0].n, 0);
});

test('parallel burst of wrong codes gets at most 3 tries', async () => {
  reset();
  const { h } = await login();
  const rs = await Promise.all(Array.from({ length: 12 }, () => verify(h, wrongCode(secret))));
  const errs = await Promise.all(rs.map(async (r) => (await r.json()).error));
  assert.equal(errs.filter((e) => e === 'wrong').length, 3, errs.join()); // 4th check ends in the lock
  assert.ok(errs.every((e) => ['wrong', 'locked', 'expired'].includes(e)), errs.join());
  reset();
});

test('expired, missing or forged pending step → sign in again', async () => {
  reset();
  const { h } = await login();
  sql('UPDATE mfa_pending SET expires_at = 1');
  assert.equal((await verify(h, totp(secret))).status, 401);
  assert.equal((await post('/api/mfa/verify', { code: totp(secret) })).status, 401);
  assert.equal((await verify({ Cookie: '__Host-srs_mfa=' + 'A'.repeat(43) }, totp(secret))).status, 401);
  const r = await verify({ Cookie: "__Host-srs_mfa=' OR 1=1 --" }, totp(secret));
  assert.equal(r.status, 401); assert.equal((await r.json()).error, 'expired');
});

test('cross-site and non-JSON MFA requests are refused', async () => {
  reset();
  const { h } = await login();
  assert.equal((await post('/api/mfa/verify', { code: totp(secret) }, { ...h, Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(B + '/api/mfa/setup', { method: 'POST', headers: { ...h, 'Content-Type': 'text/plain', Origin: B }, body: '{}' })).status, 403);
  assert.equal((await verify(h, '')).status, 400);
});

test('deactivated owner cannot finish the code step', async () => {
  reset();
  const { h } = await login();
  sql(`UPDATE staff SET active = 0 WHERE email='${OWNER}'`);
  try { const r = await verify(h, totp(secret)); assert.equal(r.status, 401); assert.equal((await r.json()).error, 'expired'); }
  finally { sql(`UPDATE staff SET active = 1 WHERE email='${OWNER}'`); }
});

test('office staff sign in without MFA', async () => {
  const { r, body } = await login(OFFICE);
  assert.equal(r.status, 200); assert.equal(body.user.role, 'office'); assert.ok(cookieOf(r, '__Host-srs_sid'));
});

test('mfa:reset turns MFA off and ends sessions; next sign-in asks for setup', async () => {
  reset();
  const out = execFileSync('node', ['scripts/mfa-reset.mjs'], { encoding: 'utf8', env: { ...env, RESET_EMAIL: OWNER } });
  assert.match(out, /MFA reset/);
  const [st] = sql(`SELECT mfa_secret, mfa_recovery, (SELECT COUNT(*) FROM sessions WHERE staff_id = staff.id) n FROM staff WHERE email='${OWNER}'`);
  assert.deepEqual(st, { mfa_secret: null, mfa_recovery: null, n: 0 });
  assert.deepEqual((await login()).body, { mfa: 'setup' });
});

test('MFA scripts and vendor files do not leak secrets', async () => {
  for (const p of ['/scripts/mfa-reset.mjs', '/migrations/0004_mfa.sql', '/.dev.vars']) assert.doesNotMatch(await (await fetch(B + p)).text(), /MFA_KEY|mfa_secret/);
  assert.equal((await fetch(B + '/vendor/qrcode.js')).status, 200);
});
