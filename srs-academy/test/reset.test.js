// Step 5: password reset by email. Integration tests against the local dev server (npm run dev, DEV_MAIL=1). Synthetic data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const PW = 'Synthetic-Pass-2026', NEW = 'Brand-New-Synthetic-77';
const post = (path, body, headers = {}) => fetch(B + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...headers }, body: JSON.stringify(body),
});
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;
const seed = (email, active = 1) => {
  execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: PW, DEV_ROLE: 'office' } });
  if (!active) sql(`UPDATE staff SET active=0 WHERE email='${email}'`);
};
const sha = (s) => createHash('sha256').update(s).digest('hex');
let n = 0;
const ipH = () => ({ 'CF-Connecting-IP': `198.51.100.${++n}` });
// Creates a reset row and returns the raw token (the DB keeps only its hash).
function link(email, expiresIn = 1800e3) {
  const token = randomBytes(32).toString('base64url');
  sql(`INSERT INTO pw_resets (token_hash,staff_id,expires_at) SELECT '${sha(token)}', id, ${Date.now() + expiresIn} FROM staff WHERE email='${email}'`);
  return token;
}
const rows = (email) => sql(`SELECT r.token_hash FROM pw_resets r JOIN staff s ON s.id=r.staff_id WHERE s.email='${email}'`);
const clean = () => sql("DELETE FROM pw_resets; DELETE FROM staff WHERE email LIKE 'rs%@example.test'; DELETE FROM login_fails WHERE key LIKE 'q:%' OR key LIKE 'r:%' OR key LIKE 'a:%'");
test.before(() => { clean(); for (const e of ['rs1', 'rs2', 'rs3', 'rs4', 'rs5', 'rs6']) seed(`${e}@example.test`); seed('rsoff@example.test', 0); });
test.after(clean);

test('/reset serves the app shell with the same security headers', async () => {
  const r = await fetch(B + '/reset');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<script src="\/app.js" defer><\/script>/);
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
});

test('request: same reply for real, unknown and disabled emails; a link is stored only for the real one', async () => {
  const replies = [];
  for (const email of ['RS1@example.test ', 'nobody@example.test', 'rsoff@example.test']) {
    const r = await post('/api/reset/request', { email }, ipH());
    replies.push(`${r.status} ${await r.text()} ${r.headers.get('set-cookie')}`);
  }
  assert.ok(replies.every((x) => x === '200 {"ok":true} null'), replies.join('\n'));
  assert.equal(rows('rs1@example.test').length, 1);
  assert.equal(rows('rsoff@example.test').length, 0);
  assert.ok(sql("SELECT key FROM login_fails WHERE key LIKE 'r:%'").every((x) => !x.key.includes('@')), 'emails stored only as hashes');
});

test('request: bad input and cross-site posts are refused', async () => {
  for (const email of ['', 'not-an-email', ['a@b.c'], 'x'.repeat(120) + '@a.bd']) assert.equal((await post('/api/reset/request', { email }, ipH())).status, 400);
  const r = await post('/api/reset/request', { email: 'rs1@example.test' }, { ...ipH(), Origin: 'https://evil.example' });
  assert.equal(r.status, 403);
});

test('a new request voids the older link; 4th request in an hour sends nothing (same reply)', async () => {
  const ip = ipH();
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const r = await post('/api/reset/request', { email: 'rs2@example.test' }, ip);
    assert.equal(r.status, 200);
    const now = rows('rs2@example.test');
    assert.equal(now.length, 1, 'only the newest link lives');
    seen.push(now[0].token_hash);
  }
  assert.equal(new Set(seen.slice(0, 3)).size, 3);
  assert.equal(seen[3], seen[2], '4th request made no new link');
});

test('one IP gets 10 requests an hour, then 429', async () => {
  const ip = ipH();
  for (let i = 0; i < 10; i++) assert.equal((await post('/api/reset/request', { email: `x${i}@example.test` }, ip)).status, 200);
  const r = await post('/api/reset/request', { email: 'x@example.test' }, ip);
  assert.equal(r.status, 429); assert.ok(Number(r.headers.get('retry-after')) > 0);
});

test('check: live link shows the account; wrong, expired, malformed links give the same 410', async () => {
  const tk = link('rs3@example.test');
  const r = await post('/api/reset/check', { token: tk }, ipH());
  assert.deepEqual(await r.json(), { invite: { name: 'Test Staff', email: 'rs3@example.test', role: 'office' } });
  const exp = link('rs3@example.test', -1);
  const replies = [];
  for (const b of [{ token: exp }, { token: randomBytes(32).toString('base64url') }, { token: "' OR 1=1 --" }, {}]) {
    const x = await post('/api/reset/check', b, ipH()); replies.push(`${x.status} ${await x.text()}`);
  }
  assert.ok(replies.every((x) => x === '410 {"error":"invalid_link"}'), replies.join('\n'));
});

test('weak passwords are refused and the link stays usable', async () => {
  const tk = link('rs4@example.test');
  for (const [reason, password] of Object.entries({ short: 'Abc-12345', email: 'my-RS4-pass-2026', common: 'Bangladesh123' })) {
    const r = await post('/api/reset', { token: tk, password }, ipH());
    assert.equal(r.status, 400); assert.deepEqual(await r.json(), { error: 'weak', reason });
  }
  assert.equal((await post('/api/reset/check', { token: tk }, ipH())).status, 200);
});

test('reset sets a hashed password once, signs out every device, clears the sign-in lock; link dies', async () => {
  const email = 'rs5@example.test';
  const login = await post('/api/login', { email, password: PW }, ipH());
  const sid = login.headers.get('set-cookie').split(';')[0];
  sql(`INSERT OR REPLACE INTO login_fails (key,count,first_at,locked_until) VALUES ('e:${sha(email)}',0,${Date.now()},${Date.now() + 9e5})`);
  const tk = link(email), other = link(email);
  const r = await post('/api/reset', { token: tk, password: NEW }, ipH());
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true, email });
  assert.equal(r.headers.get('set-cookie'), null, 'no automatic sign-in');
  assert.ok(!sql(`SELECT pass_hash FROM staff WHERE email='${email}'`)[0].pass_hash.includes(NEW));
  assert.equal((await fetch(B + '/api/session', { headers: { Cookie: sid } })).status, 401, 'old session ended');
  for (const t of [tk, other]) assert.equal((await post('/api/reset', { token: t, password: 'Another-Synthetic-88' }, ipH())).status, 410);
  assert.equal((await post('/api/login', { email, password: PW }, ipH())).status, 401, 'old password dead');
  assert.equal((await post('/api/login', { email, password: NEW }, ipH())).status, 200, 'lock cleared, new password works');
});

test('a running wrong-MFA-code lock is kept after a reset', async () => {
  const email = 'rs6@example.test', now = Date.now();
  sql(`INSERT OR REPLACE INTO login_fails (key,count,first_at,locked_until) VALUES ('e:${sha(email)}',0,${now},${now + 9e5}), ('m:${sha(email)}',0,${now},${now + 9e5})`);
  assert.equal((await post('/api/reset', { token: link(email), password: NEW }, ipH())).status, 200);
  assert.equal((await post('/api/login', { email, password: NEW }, ipH())).status, 429);
  sql(`DELETE FROM login_fails WHERE key IN ('e:${sha(email)}','m:${sha(email)}')`);
});

test('parallel resets with one link: exactly one succeeds', async () => {
  const tk = link('rs3@example.test');
  const rs = await Promise.all(['Parallel-One-2026x', 'Parallel-Two-2026y', 'Parallel-Three-2026z'].map((password) => post('/api/reset', { token: tk, password }, ipH())));
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 410, 410]);
});
