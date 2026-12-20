// Step 3: invite activation. Integration tests against the local dev server (npm run dev). Synthetic data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const PW = 'Fresh-Synthetic-2026';
const post = (path, body, headers = {}) => fetch(B + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body),
});
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;
let n = 0;
const ipH = () => ({ 'CF-Connecting-IP': `192.0.2.${++n}` }); // fresh IP per test so the activation limit doesn't interfere
// Creates an invite row and returns the raw token (the DB keeps only its hash).
function invite(email, { role = 'office', expiresIn = 3600e3 } = {}) {
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('hex');
  sql(`INSERT INTO invites (token_hash,email,name,role,created_at,expires_at) VALUES ('${hash}','${email}','Synthetic <b>Name</b>','${role}',${Date.now()},${Date.now() + expiresIn})`);
  return token;
}
const clean = () => sql("DELETE FROM invites; DELETE FROM staff WHERE email LIKE 'inv%@example.test'; DELETE FROM login_fails WHERE key LIKE 'a:%'");
test.before(clean);
test.after(clean);

test('/activate serves the app shell with the same security headers', async () => {
  const r = await fetch(B + '/activate');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<script src="\/app.js" defer><\/script>/);
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
});

test('valid link shows name, email and role only', async () => {
  const tk = invite('inv1@example.test');
  const r = await post('/api/invite/check', { token: tk }, ipH());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { invite: { name: 'Synthetic <b>Name</b>', email: 'inv1@example.test', role: 'office' } });
});

test('wrong, malformed, expired and missing tokens all give the same 410', async () => {
  const exp = invite('inv2@example.test', { expiresIn: -1 });
  const bodies = [{ token: exp }, { token: randomBytes(32).toString('base64url') }, { token: "' OR 1=1 --" }, { token: ['x'] }, {}];
  const replies = [];
  for (const b of bodies) { const r = await post('/api/invite/check', b, ipH()); replies.push(`${r.status} ${await r.text()}`); }
  assert.ok(replies.every((x) => x === '410 {"error":"invalid_link"}'), replies.join('\n'));
  assert.equal((await post('/api/activate', { token: exp, password: PW }, ipH())).status, 410);
});

test('weak passwords are refused on the server and the link stays usable', async () => {
  const tk = invite('inv3@example.test');
  const cases = { short: 'Abc-12345', email: 'my-INV3-pass-2026', common: 'Bangladesh123', long: 'x'.repeat(201) };
  for (const [reason, password] of Object.entries(cases)) {
    const r = await post('/api/activate', { token: tk, password }, ipH());
    assert.equal(r.status, 400); assert.deepEqual(await r.json(), { error: 'weak', reason });
  }
  assert.equal((await post('/api/activate', { token: tk, password: 12345678901 }, ipH())).status, 400);
  assert.equal(sql("SELECT COUNT(*) c FROM staff WHERE email='inv3@example.test'")[0].c, 0);
  assert.equal((await post('/api/invite/check', { token: tk }, ipH())).status, 200);
});

test('activation creates a hashed account once; the link then dies and sign-in works', async () => {
  const tk = invite('inv4@example.test', { role: 'owner' });
  const old = invite('inv4@example.test'); // an older open link for the same email
  const r = await post('/api/activate', { token: tk, password: PW }, ipH());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, email: 'inv4@example.test' });
  assert.equal(r.headers.get('set-cookie'), null, 'no automatic sign-in');
  const [s] = sql("SELECT role, active, pass_hash FROM staff WHERE email='inv4@example.test'");
  assert.equal(s.role, 'owner'); assert.equal(s.active, 1);
  assert.ok(s.pass_hash.startsWith('pbkdf2$100000$') && !s.pass_hash.includes(PW));
  for (const t of [tk, old]) {
    assert.equal((await post('/api/activate', { token: t, password: 'Another-Pass-2026' }, ipH())).status, 410, 'single use, other links void');
    assert.equal((await post('/api/invite/check', { token: t }, ipH())).status, 410);
  }
  assert.ok(sql("SELECT used_at FROM invites WHERE email='inv4@example.test'").every((x) => x.used_at > 0));
  assert.equal((await post('/api/login', { email: 'inv4@example.test', password: PW })).status, 200);
});

test('parallel activations of one link create exactly one account', async () => {
  const tk = invite('inv5@example.test');
  const rs = await Promise.all(Array.from({ length: 8 }, (_, k) => post('/api/activate', { token: tk, password: `Parallel-Pass-${k}x` }, ipH())));
  const codes = rs.map((r) => r.status);
  assert.equal(codes.filter((c) => c === 200).length, 1, codes.join());
  assert.equal(codes.filter((c) => c === 410).length, 7);
  assert.equal(sql("SELECT COUNT(*) c FROM staff WHERE email='inv5@example.test'")[0].c, 1);
});

test('a link for an email that already has an account does not work', async () => {
  const tk = invite('office@example.test', { role: 'owner' }); // account seeded by auth.test.js
  assert.equal((await post('/api/invite/check', { token: tk }, ipH())).status, 410);
  assert.equal((await post('/api/activate', { token: tk, password: PW }, ipH())).status, 410);
});

test('cross-site requests are refused (CSRF)', async () => {
  const tk = invite('inv6@example.test');
  assert.equal((await post('/api/activate', { token: tk, password: PW }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(B + '/api/invite/check', { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: B }, body: JSON.stringify({ token: tk }) })).status, 403);
  assert.equal((await post('/api/activate', 'not json', ipH())).status, 400);
});

test('more than 20 link checks from one IP in 15 min are refused; other IPs unaffected', async () => {
  const h = { 'CF-Connecting-IP': '203.0.113.77' };
  const fake = randomBytes(32).toString('base64url');
  for (let i = 0; i < 20; i++) assert.equal((await post('/api/invite/check', { token: fake }, h)).status, 410);
  const r = await post('/api/invite/check', { token: invite('inv7@example.test') }, h);
  assert.equal(r.status, 429); assert.ok(Number(r.headers.get('retry-after')) > 0);
  assert.equal((await post('/api/invite/check', { token: fake }, ipH())).status, 410);
  const keys = sql("SELECT key FROM login_fails WHERE key LIKE 'a:%'").map((x) => x.key);
  assert.ok(keys.every((k) => /^a:[0-9a-f]{64}$/.test(k)), 'IPs stored hashed');
});

test('invites table stores only token hashes', async () => {
  const tk = invite('inv8@example.test');
  const rows = sql('SELECT token_hash FROM invites');
  assert.ok(rows.every((x) => /^[0-9a-f]{64}$/.test(x.token_hash) && x.token_hash !== tk));
});
