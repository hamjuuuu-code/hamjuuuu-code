// Step 6: dashboard API. Integration tests against the local dev server (npm run dev). Synthetic accounts only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
const seed = (email, role) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role } });
// Session made directly in the DB (the owner sign-in path needs MFA, covered in mfa.test.js).
const session = (email) => {
  const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`);
  return { Cookie: '__Host-srs_sid=' + tok };
};
const get = (headers) => fetch(B + '/api/dashboard', { headers });

test.before(() => { seed('dash-owner@example.test', 'owner'); seed('dash-office@example.test', 'office'); seed('dash-teacher@example.test', 'teacher'); });
test.after(() => sql("DELETE FROM staff WHERE email LIKE 'dash-%'"));

test('no session or forged cookie → 401, no data', async () => {
  for (const h of [{}, { Cookie: '__Host-srs_sid=' + 'A'.repeat(43) }]) {
    const r = await get(h); assert.equal(r.status, 401);
    assert.deepEqual(Object.keys(await r.json()), ['error']);
  }
});

test('owner gets summary incl. money, no-store', async () => {
  const r = await get(session('dash-owner@example.test'));
  assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
  const d = await r.json();
  assert.equal(d.students, 0); assert.equal(d.collectedMonth, 0); assert.deepEqual(d.topDues, []);
});

test('office and teacher never receive money figures', async () => {
  for (const e of ['dash-office@example.test', 'dash-teacher@example.test']) {
    const d = await (await get(session(e))).json();
    for (const k of ['collectedMonth', 'collectedToday', 'dues', 'dueStudents', 'topDues']) assert.ok(!(k in d), `${e} got ${k}`);
  }
});

test('expired session → 401', async () => {
  const h = session('dash-office@example.test');
  sql(`UPDATE sessions SET expires_at=1 WHERE staff_id=(SELECT id FROM staff WHERE email='dash-office@example.test')`);
  assert.equal((await get(h)).status, 401);
});

test('dashboard is GET only', async () => {
  const r = await fetch(B + '/api/dashboard', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B }, body: '{}' });
  assert.equal(r.status, 404);
});
