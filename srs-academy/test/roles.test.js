// Step 7: role access, owner staff management, audit log. Integration tests against the local dev server (npm run dev, DEV_MAIL=1). Synthetic data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const PW = 'Synthetic-Pass-2026';
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;
const seed = (email, role) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: PW, DEV_ROLE: role } });
const sha = (s) => createHash('sha256').update(s).digest('hex');
const session = (email) => {
  const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${sha(tok)}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`);
  return { Cookie: '__Host-srs_sid=' + tok };
};
const get = (path, h) => fetch(B + path, { headers: h });
const post = (path, body, h = {}) => fetch(B + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...h }, body: JSON.stringify(body) });
const idOf = (email) => sql(`SELECT id FROM staff WHERE email='${email}'`)[0].id;
const clean = () => sql("DELETE FROM audit; DELETE FROM invites WHERE email LIKE 'ro-%'; DELETE FROM staff WHERE email LIKE 'ro-%'; DELETE FROM login_fails WHERE key LIKE 'o:%'");

let owner, office, teacher;
test.before(() => {
  clean();
  seed('ro-owner@example.test', 'owner'); seed('ro-office@example.test', 'office'); seed('ro-teacher@example.test', 'teacher');
  owner = session('ro-owner@example.test'); office = session('ro-office@example.test'); teacher = session('ro-teacher@example.test');
});
test.after(clean);

test('owner-only routes: 401 without session, 403 for office and teacher', async () => {
  const routes = [['GET', '/api/staff'], ['GET', '/api/audit'], ['POST', '/api/staff/invite'], ['POST', '/api/staff/update'],
    ['POST', '/api/staff/invite/resend'], ['POST', '/api/staff/invite/cancel']];
  for (const [m, p] of routes) {
    const call = (h) => m === 'GET' ? get(p, h) : post(p, { id: idOf('ro-office@example.test'), action: 'off', name: 'X', email: 'ro-x@example.test', role: 'office' }, h);
    assert.equal((await call({})).status, 401, p);
    for (const h of [office, teacher]) {
      const r = await call(h);
      assert.equal(r.status, 403, p); assert.deepEqual(await r.json(), { error: 'forbidden' });
    }
  }
  assert.equal(sql("SELECT active FROM staff WHERE email='ro-office@example.test'")[0].active, 1);
  assert.equal(sql("SELECT COUNT(*) n FROM invites WHERE email='ro-x@example.test'")[0].n, 0);
});

test('cross-site POST is refused even for the owner', async () => {
  const r = await post('/api/staff/update', { id: idOf('ro-office@example.test'), action: 'off' }, { ...owner, Origin: 'https://evil.example' });
  assert.equal(r.status, 403);
});

test('owner lists staff without secrets', async () => {
  const r = await get('/api/staff', owner);
  assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
  const d = await r.json(), txt = JSON.stringify(d);
  for (const k of ['pass_hash', 'mfa_secret', 'mfa_recovery', 'token_hash']) assert.ok(!txt.includes(k), k);
  const me = d.staff.find((s) => s.email === 'ro-owner@example.test');
  assert.deepEqual(Object.keys(me).sort(), ['active', 'email', 'id', 'locked', 'mfa', 'name', 'role']);
});

test('invite: validation, duplicate account, success with audit, one open link per email', async () => {
  for (const [b, e] of [[{ name: '', email: 'ro-n@example.test', role: 'office' }, 'name'], [{ name: 'A<b>', email: 'ro-n@example.test', role: 'office' }, 'name'],
    [{ name: 'A', email: 'bad', role: 'office' }, 'email'], [{ name: 'A', email: 'ro-n@example.test', role: 'owner' }, 'role']]) {
    const r = await post('/api/staff/invite', b, owner);
    assert.equal(r.status, 400); assert.equal((await r.json()).error, e);
  }
  const dup = await post('/api/staff/invite', { name: 'Dup', email: 'RO-OFFICE@example.test', role: 'teacher' }, owner);
  assert.equal(dup.status, 409);
  for (let i = 0; i < 2; i++) assert.equal((await post('/api/staff/invite', { name: 'New Teacher', email: 'ro-new@example.test', role: 'teacher' }, owner)).status, 200);
  const inv = sql("SELECT rowid id, role, expires_at - created_at life FROM invites WHERE email='ro-new@example.test' AND used_at IS NULL");
  assert.equal(inv.length, 1); assert.equal(inv[0].role, 'teacher'); assert.equal(inv[0].life, 24 * 3600e3);
  const log = sql("SELECT a.action, a.target, s.email FROM audit a JOIN staff s ON s.id=a.actor_id WHERE action='invite'");
  assert.equal(log.length, 2); assert.equal(log[0].email, 'ro-owner@example.test'); assert.match(log[0].target, /ro-new@example\.test.*teacher/);
});

test('resend replaces the link, cancel removes it', async () => {
  const [{ id, token_hash: before }] = sql("SELECT rowid id, token_hash FROM invites WHERE email='ro-new@example.test' AND used_at IS NULL");
  assert.equal((await post('/api/staff/invite/resend', { id }, owner)).status, 200);
  assert.notEqual(sql(`SELECT token_hash FROM invites WHERE rowid=${id}`)[0].token_hash, before);
  assert.equal((await post('/api/staff/invite/cancel', { id }, owner)).status, 200);
  assert.equal(sql(`SELECT COUNT(*) n FROM invites WHERE rowid=${id}`)[0].n, 0);
  assert.equal((await post('/api/staff/invite/cancel', { id }, owner)).status, 404);
  assert.equal((await post('/api/staff/invite/resend', { id: 'x' }, owner)).status, 400);
});

test('owner invite can be activated and appears as staff with the chosen role', async () => {
  const token = randomBytes(32).toString('base64url');
  assert.equal((await post('/api/staff/invite', { name: 'Act Office', email: 'ro-act@example.test', role: 'office' }, owner)).status, 200);
  sql(`UPDATE invites SET token_hash='${sha(token)}' WHERE email='ro-act@example.test' AND used_at IS NULL`); // the real token only goes by email
  const r = await post('/api/activate', { token, password: 'Fresh-Synthetic-81' }, { 'CF-Connecting-IP': '203.0.113.77' });
  assert.equal(r.status, 200);
  assert.equal(sql("SELECT role FROM staff WHERE email='ro-act@example.test'")[0].role, 'office');
  assert.equal(sql("SELECT COUNT(*) n FROM audit a JOIN staff s ON s.id=a.actor_id WHERE a.action='activate' AND s.email='ro-act@example.test'")[0].n, 1);
});

test('role change and turning off end the person\'s sessions; owner account is protected', async () => {
  const tid = idOf('ro-teacher@example.test');
  assert.equal((await post('/api/staff/update', { id: tid, action: 'role', role: 'teacher' }, owner)).status, 400); // same role
  assert.equal((await post('/api/staff/update', { id: tid, action: 'role', role: 'owner' }, owner)).status, 400);
  assert.equal((await post('/api/staff/update', { id: tid, action: 'role', role: 'office' }, owner)).status, 200);
  assert.equal((await get('/api/session', teacher)).status, 401); // signed out: new menus at next sign-in
  assert.equal(sql(`SELECT role FROM staff WHERE id=${tid}`)[0].role, 'office');

  const oid = idOf('ro-office@example.test');
  assert.equal((await get('/api/session', office)).status, 200);
  assert.equal((await post('/api/staff/update', { id: oid, action: 'off' }, owner)).status, 200);
  assert.equal((await get('/api/session', office)).status, 401);
  const login = await post('/api/login', { email: 'ro-office@example.test', password: PW }, { 'CF-Connecting-IP': '203.0.113.78' });
  assert.equal(login.status, 401);
  assert.equal((await post('/api/staff/update', { id: oid, action: 'reset' }, owner)).status, 409); // off → no reset link
  assert.equal((await post('/api/staff/update', { id: oid, action: 'on' }, owner)).status, 200);
  assert.equal((await post('/api/login', { email: 'ro-office@example.test', password: PW }, { 'CF-Connecting-IP': '203.0.113.78' })).status, 200);

  const own = idOf('ro-owner@example.test');
  for (const action of ['off', 'role', 'unlock', 'reset']) assert.equal((await post('/api/staff/update', { id: own, action, role: 'office' }, owner)).status, 403, action);
  assert.equal((await post('/api/staff/update', { id: oid, action: 'delete' }, owner)).status, 400);
  assert.equal((await post('/api/staff/update', { id: 999999, action: 'off' }, owner)).status, 404);
});

test('unlock clears the sign-in lock; reset link creates a reset row', async () => {
  const email = 'ro-office@example.test', h = sha(email);
  sql(`INSERT OR REPLACE INTO login_fails (key,count,first_at,locked_until) VALUES ('e:${h}',0,${Date.now()},${Date.now() + 900e3})`);
  const listed = (await (await get('/api/staff', owner)).json()).staff.find((s) => s.email === email);
  assert.equal(listed.locked, true);
  assert.equal((await post('/api/staff/update', { id: idOf(email), action: 'unlock' }, owner)).status, 200);
  assert.equal(sql(`SELECT COUNT(*) n FROM login_fails WHERE key='e:${h}'`)[0].n, 0);
  assert.equal((await post('/api/staff/update', { id: idOf(email), action: 'reset' }, owner)).status, 200);
  assert.equal(sql(`SELECT COUNT(*) n FROM pw_resets WHERE staff_id=${idOf(email)}`)[0].n, 1);
});

test('audit log: owner sees actions in order, no secrets; sign-in is logged', async () => {
  const r = await get('/api/audit', owner);
  assert.equal(r.status, 200);
  const { rows } = await r.json(), acts = rows.map((x) => x.action);
  for (const a of ['invite', 'invite_resend', 'invite_cancel', 'activate', 'role', 'off', 'on', 'unlock', 'reset_link', 'login']) assert.ok(acts.includes(a), a);
  assert.ok(rows[0].at >= rows[rows.length - 1].at);
  assert.ok(!/pbkdf2|token|secret|Synthetic-Pass/i.test(JSON.stringify(rows)));
});

test('owner mail budget: more than 30 emails an hour is refused', async () => {
  sql(`INSERT OR REPLACE INTO login_fails (key,count,first_at) VALUES ('o:${idOf('ro-owner@example.test')}',30,${Date.now()})`);
  const r = await post('/api/staff/invite', { name: 'Spam', email: 'ro-spam@example.test', role: 'office' }, owner);
  assert.equal(r.status, 429);
  assert.equal(sql("SELECT COUNT(*) n FROM invites WHERE email='ro-spam@example.test'")[0].n, 0);
});
