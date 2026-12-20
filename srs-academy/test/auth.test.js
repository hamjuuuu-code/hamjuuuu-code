// Integration tests against the local dev server (npm run dev). Synthetic accounts only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const B = process.env.BASE || 'http://localhost:8787';
const EMAIL = 'office@example.test', PW = 'Synthetic-Pass-2026'; // owner sign-in needs MFA: see mfa.test.js
const post = (path, body, headers = {}) => fetch(B + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body),
});
const sid = (res) => (res.headers.get('set-cookie') || '').match(/__Host-srs_sid=([^;]*)/)?.[1];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });

const seed = (email, role) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: PW, DEV_ROLE: role } });
test.before(() => { seed(EMAIL, 'office'); seed('off@example.test', 'teacher'); sql('DELETE FROM login_fails'); });
test.after(() => sql('DELETE FROM login_fails'));

test('page has strict security headers and no inline script', async () => {
  const r = await fetch(B + '/');
  const csp = r.headers.get('content-security-policy');
  assert.match(csp, /script-src 'self'/); assert.doesNotMatch(csp, /unsafe-inline|'unsafe-eval'/); // 'wasm-unsafe-eval' = WebAssembly only (HEIC decoder), no JS eval
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.doesNotMatch(await r.text(), /<script>(?!<)/);
});

test('source, migrations and config are not served', async () => {
  for (const p of ['/src/worker.js', '/migrations/0001_auth.sql', '/package.json', '/wrangler.jsonc', '/scripts/dev-user.mjs']) {
    const r = await fetch(B + p); const body = await r.text();
    assert.ok(!/pass_hash|PBKDF2|wrangler/.test(body), `${p} leaked`);
  }
});

test('no session → 401', async () => {
  const r = await fetch(B + '/api/session');
  assert.equal(r.status, 401); assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('forged or malformed cookie → 401', async () => {
  for (const c of ['__Host-srs_sid=' + 'A'.repeat(43), "__Host-srs_sid=' OR 1=1 --", 'srs_sid=x']) {
    assert.equal((await fetch(B + '/api/session', { headers: { Cookie: c } })).status, 401);
  }
});

test('wrong password and unknown email give identical replies (no enumeration)', async () => {
  const a = await post('/api/login', { email: EMAIL, password: 'wrong-password-x' });
  const b = await post('/api/login', { email: 'nobody@example.test', password: 'wrong-password-x' });
  assert.equal(a.status, 401); assert.equal(b.status, 401);
  assert.equal(await a.text(), await b.text());
  assert.equal(sid(a), undefined);
});

test('SQL-injection style input is rejected safely', async () => {
  const r = await post('/api/login', { email: "' OR '1'='1", password: "' OR '1'='1" });
  assert.equal(r.status, 401);
});

test('oversized, non-string and non-JSON bodies are rejected', async () => {
  assert.equal((await post('/api/login', { email: 'a'.repeat(500) + '@x.test', password: PW })).status, 401);
  assert.equal((await post('/api/login', { email: [EMAIL], password: { a: 1 } })).status, 400);
  assert.equal((await post('/api/login', 'not json')).status, 400);
});

test('cross-site POST is refused (CSRF)', async () => {
  assert.equal((await post('/api/login', { email: EMAIL, password: PW }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(B + '/api/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ email: EMAIL, password: PW }) })).status, 403);
  assert.equal((await fetch(B + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: B }, body: 'email=x' })).status, 403);
});

test('sign-in → secure cookie → session → sign-out revokes server-side', async () => {
  const r = await post('/api/login', { email: ' OFFICE@example.test ', password: PW });
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.deepEqual(Object.keys(body.user).sort(), ['name', 'role']);
  const sc = r.headers.get('set-cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(sc.includes(flag), flag);
  const token = sid(r); assert.equal(token.length, 43);
  const cookie = { Cookie: `__Host-srs_sid=${token}` };

  const s = await fetch(B + '/api/session', { headers: cookie });
  assert.equal(s.status, 200); assert.equal((await s.json()).user.role, 'office');

  const rows = JSON.parse(sql('SELECT token_hash FROM sessions'))[0].results;
  assert.ok(rows.length > 0 && rows.every((x) => x.token_hash !== token && /^[0-9a-f]{64}$/.test(x.token_hash)), 'tokens stored hashed');
  const staff = JSON.parse(sql('SELECT pass_hash FROM staff'))[0].results;
  assert.ok(staff.every((x) => x.pass_hash.startsWith('pbkdf2$100000$') && !x.pass_hash.includes(PW)), 'passwords hashed');

  const out = await post('/api/logout', {}, cookie);
  assert.equal(out.status, 200); assert.match(out.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await fetch(B + '/api/session', { headers: cookie })).status, 401, 'old cookie must stop working');
});

test('deactivated staff cannot sign in and existing sessions stop working', async () => {
  const r = await post('/api/login', { email: 'off@example.test', password: PW });
  const cookie = { Cookie: `__Host-srs_sid=${sid(r)}` };
  sql("UPDATE staff SET active = 0 WHERE email = 'off@example.test'");
  try {
    assert.equal((await fetch(B + '/api/session', { headers: cookie })).status, 401);
    assert.equal((await post('/api/login', { email: 'off@example.test', password: PW })).status, 401);
  } finally { sql("UPDATE staff SET active = 1 WHERE email = 'off@example.test'"); }
});

test('expired session → 401', async () => {
  const r = await post('/api/login', { email: EMAIL, password: PW });
  const cookie = { Cookie: `__Host-srs_sid=${sid(r)}` };
  sql('UPDATE sessions SET expires_at = 1');
  assert.equal((await fetch(B + '/api/session', { headers: cookie })).status, 401);
});

// ---- Step 2: empty fields and cooldown ----
const fails = () => JSON.parse(sql('SELECT * FROM login_fails'))[0].results;
const ip = (a) => ({ 'CF-Connecting-IP': a });

test('empty email or password → 400 missing, not counted as a failure', async () => {
  sql('DELETE FROM login_fails');
  for (const b of [{ email: '', password: PW }, { email: EMAIL, password: '' }, { email: '   ', password: 'x' }, {}]) {
    const r = await post('/api/login', b);
    assert.equal(r.status, 400); assert.equal((await r.json()).error, 'missing');
  }
  assert.equal(fails().length, 0);
});

test('4 wrong passwords in 15 min lock that email for 15 min, even with the right password', async () => {
  sql('DELETE FROM login_fails');
  const h = ip('198.51.100.1');
  for (let i = 1; i <= 3; i++) assert.equal((await post('/api/login', { email: 'off@example.test', password: 'wrong-' + i }, h)).status, 401, `try ${i}`);
  const r4 = await post('/api/login', { email: 'off@example.test', password: 'wrong-4' }, h);
  assert.equal(r4.status, 429);
  const ra = Number(r4.headers.get('retry-after'));
  assert.ok(ra > 890 && ra <= 900, 'retry-after ~15 min');
  assert.deepEqual(Object.keys(await r4.json()).sort(), ['error', 'retry_after']);
  const r5 = await post('/api/login', { email: 'OFF@example.test ', password: PW }, ip('198.51.100.2'));
  assert.equal(r5.status, 429, 'right password still refused while locked (any IP, any case)');
  assert.equal(sid(r5), undefined);
});

test('unknown email locks the same way (no enumeration)', async () => {
  sql('DELETE FROM login_fails');
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await post('/api/login', { email: 'ghost@example.test', password: 'x' + i }, ip('198.51.100.3'))).status);
  assert.deepEqual(codes, [401, 401, 401, 429, 429]);
});

test('shared Wi-Fi: one person locked does not block others on the same IP', async () => {
  sql('DELETE FROM login_fails');
  const h = ip('198.51.100.4');
  for (let i = 0; i < 4; i++) await post('/api/login', { email: 'off@example.test', password: 'bad' + i }, h);
  assert.equal((await post('/api/login', { email: EMAIL, password: PW }, h)).status, 200);
});

test('success clears the email counter; old failures outside 15 min do not count', async () => {
  sql('DELETE FROM login_fails');
  const h = ip('198.51.100.5');
  for (let i = 0; i < 3; i++) await post('/api/login', { email: EMAIL, password: 'bad' + i }, h);
  assert.equal((await post('/api/login', { email: EMAIL, password: PW }, h)).status, 200);
  assert.equal((await post('/api/login', { email: EMAIL, password: 'bad-again' }, h)).status, 401, 'counter restarted');
  sql(`UPDATE login_fails SET first_at = first_at - ${16 * 60 * 1000}`);
  for (let i = 0; i < 3; i++) assert.equal((await post('/api/login', { email: EMAIL, password: 'old' + i }, h)).status, 401);
});

test('lock ends after 15 min and the right password works again', async () => {
  sql('DELETE FROM login_fails');
  for (let i = 0; i < 4; i++) await post('/api/login', { email: EMAIL, password: 'bad' + i }, ip('198.51.100.6'));
  assert.equal((await post('/api/login', { email: EMAIL, password: PW })).status, 429);
  sql(`UPDATE login_fails SET locked_until = locked_until - ${15 * 60 * 1000 + 1}`);
  assert.equal((await post('/api/login', { email: EMAIL, password: PW })).status, 200);
});

test('30 failures from one IP (many emails) lock that IP only', async () => {
  sql('DELETE FROM login_fails');
  const h = ip('203.0.113.50');
  for (let i = 0; i < 29; i++) assert.equal((await post('/api/login', { email: `spray${i}@example.test`, password: 'x' }, h)).status, 401);
  assert.equal((await post('/api/login', { email: 'spray29@example.test', password: 'x' }, h)).status, 429);
  assert.equal((await post('/api/login', { email: EMAIL, password: PW }, h)).status, 429, 'IP locked');
  assert.equal((await post('/api/login', { email: EMAIL, password: PW }, ip('203.0.113.51'))).status, 200, 'other IP fine');
});

test('parallel burst cannot exceed 4 password checks', async () => {
  sql('DELETE FROM login_fails');
  const rs = await Promise.all(Array.from({ length: 12 }, (_, k) => post('/api/login', { email: 'off@example.test', password: 'burst' + k }, ip('198.51.100.7'))));
  const codes = rs.map((r) => r.status);
  assert.equal(codes.filter((c) => c === 401).length, 3, codes.join());
  assert.equal(codes.filter((c) => c === 429).length, 9);
});

test('successful sign-ins do not use up the shared Wi-Fi limit', async () => {
  sql('DELETE FROM login_fails');
  for (let k = 0; k < 35; k++) assert.equal((await post('/api/login', { email: EMAIL, password: PW }, ip('198.51.100.8'))).status, 200);
});

test('cooldown table stores only hashes, never emails or IPs', async () => {
  for (const r of fails()) {
    assert.match(r.key, /^[ei]:[0-9a-f]{64}$/);
    assert.ok(!JSON.stringify(r).includes('@') && !JSON.stringify(r).includes('203.0.113'));
  }
  sql('DELETE FROM login_fails');
});
