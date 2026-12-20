// Step 13a: notices (pad, reference numbers, urgent batches, roles). Integration tests against the local dev server. Synthetic data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';

const B = process.env.BASE || 'http://localhost:8787';
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;
const seed = (email, role) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role } });
const sha = (s) => createHash('sha256').update(s).digest('hex');
const session = (email) => {
  const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${sha(tok)}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`);
  return { Cookie: '__Host-srs_sid=' + tok };
};
const get = (path, h) => fetch(B + path, { headers: h });
const post = (path, body, h = {}) => fetch(B + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...h }, body: JSON.stringify(body) });
const clean = () => sql("DELETE FROM notices; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'nt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
let owner, office, teacher, am;
const n0 = { kind: 'notice', date: today, title: 'শীতকালীন ছুটি', body: 'আগামী সপ্তাহে ক্লাস বন্ধ।\nবিস্তারিত অফিসে।', sign: '', urgent: false, batches: [] };
const save = (b, h = office) => post('/api/notice/save', b, h);

test.before(async () => {
  clean();
  for (const [e, r] of [['nt-owner', 'owner'], ['nt-office', 'office'], ['nt-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['nt-owner', 'nt-office', 'nt-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
});
test.after(clean);

test('access: teachers read only; only the owner deletes; cross-site blocked', async () => {
  assert.equal((await get('/api/notices', {})).status, 401);
  assert.equal((await get('/api/notices', teacher)).status, 200);
  assert.equal((await save(n0, teacher)).status, 403);
  assert.equal((await save(n0, { ...office, Origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('/api/notice/delete', { id: 1 }, office)).status, 403);
});

test('save: validation, per-year reference numbers, line breaks kept, urgent batches only when urgent', async () => {
  const f = async (x) => (await (await save({ ...n0, ...x })).json()).field;
  assert.equal(await f({ title: ' ' }), 'title'); assert.equal(await f({ body: '' }), 'body'); assert.equal(await f({ body: 'x'.repeat(4001) }), 'body');
  assert.equal(await f({ kind: 'memo' }), 'kind'); assert.equal(await f({ date: '2026-02-30' }), 'date'); assert.equal(await f({ urgent: true, batches: [999999] }), 'batches');
  const a = await (await save(n0)).json(), b = await (await save({ ...n0, kind: 'event', urgent: true, batches: [am] }, owner)).json();
  const c = await (await save({ ...n0, date: '2025-12-31', batches: [am] })).json();
  assert.deepEqual([a.ref, b.ref, c.ref], [[+today.slice(0, 4), 1], [+today.slice(0, 4), 2], [2025, 1]]);
  const l = (await (await get('/api/notices', teacher)).json()).notices;
  const nb = l.find((x) => x.id === b.id), nc = l.find((x) => x.id === c.id), na = l.find((x) => x.id === a.id);
  assert.deepEqual(nb.batches, [am]); assert.equal(nb.urgent, true); assert.deepEqual(nc.batches, [], 'not urgent: no batch list kept');
  assert.equal(na.body, n0.body, 'line breaks kept');
  assert.equal((await save({ ...n0, id: a.id, title: 'বদলানো শিরোনাম' })).status, 200);
  assert.equal((await (await get('/api/notices', teacher)).json()).notices.find((x) => x.id === a.id).title, 'বদলানো শিরোনাম');
  assert.equal((await post('/api/notice/delete', { id: c.id }, owner)).status, 200);
  assert.equal((await (await get('/api/notices', teacher)).json()).notices.length, 2);
  assert.deepEqual(sql("SELECT action FROM audit WHERE action LIKE 'notice_%' ORDER BY id").map((r) => r.action), ['notice_add', 'notice_add', 'notice_add', 'notice_edit', 'notice_delete']);
});
