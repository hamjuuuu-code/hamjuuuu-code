// Step 9: batches list, rosters and student attendance (once per batch/date, lock, corrections). Integration tests against the local dev server (npm run dev). Synthetic data only.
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
const clean = () => sql("DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'at-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
const yest = new Date(Date.now() + 6 * 3600e3 - 86400e3).toISOString().slice(0, 10);
const tomorrow = new Date(Date.now() + 6 * 3600e3 + 86400e3).toISOString().slice(0, 10);
let owner, office, teacher, t2, am, pm, st;
const admit = async (batch, name, adm_date = today) => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone: '01711000000', adm_date }, office)).json()).id;
const save = (b, h = teacher) => post('/api/att/save', b, h);

test.before(async () => {
  clean();
  for (const [e, r] of [['at-owner', 'owner'], ['at-office', 'office'], ['at-teacher', 'teacher'], ['at-t2', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher, t2] = ['at-owner', 'at-office', 'at-teacher', 'at-t2'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'ক', yest), await admit(am, 'খ', yest), await admit(am, 'গ')];
  await admit(pm, 'ঘ');
});
test.after(clean);

test('access: signed out 401; office can view batches but not take attendance; cross-site blocked', async () => {
  for (const p of ['/api/batches', `/api/roster?batch=${am}`, `/api/att?batch=${am}&date=${today}`]) assert.equal((await get(p, {})).status, 401, p);
  assert.equal((await get('/api/batches', office)).status, 200);
  assert.equal((await get(`/api/roster?batch=${am}`, office)).status, 200);
  assert.equal((await get(`/api/att?batch=${am}&date=${today}`, office)).status, 403);
  assert.equal((await save({ batch: am, date: today, marks: [] }, office)).status, 403);
  assert.equal((await save({ batch: am, date: today, marks: [] }, {})).status, 401);
  assert.equal((await save({ batch: am, date: today, marks: [] }, { ...teacher, Origin: 'https://evil.example' })).status, 403);
});

test('batches list and rosters: counts; teacher sees roll + name only', async () => {
  const d = await (await get('/api/batches', teacher)).json();
  assert.deepEqual(d.batches.map((b) => [b.name, b.n, b.taken]), [['সকাল', 3, 0], ['বিকাল', 1, 0]]);
  const r = await (await get(`/api/roster?batch=${am}`, teacher)).json();
  assert.deepEqual(Object.keys(r.students[0]).sort(), ['id', 'name', 'roll', 'year']);
  const o = await (await get(`/api/roster?batch=${am}`, office)).json();
  assert.match(o.students[0].sid, /^SRS-/);
  assert.equal((await get('/api/roster?batch=99999', teacher)).status, 404);
});

test('date rules: no future, valid format; students admitted later are not listed for earlier dates', async () => {
  assert.equal((await get(`/api/att?batch=${am}&date=${tomorrow}`, teacher)).status, 400);
  assert.equal((await save({ batch: am, date: tomorrow, marks: [] })).status, 400);
  assert.equal((await save({ batch: am, date: '2026-02-30', marks: [] })).status, 400);
  const y = await (await get(`/api/att?batch=${am}&date=${yest}`, teacher)).json();
  assert.equal(y.students.length, 2);
});

test('any teacher can take any batch; one day per batch/date; changes need a reason', async () => {
  let r = await save({ batch: pm, date: today, marks: [] }, t2); assert.equal(r.status, 200); // another teacher, another batch
  r = await save({ batch: am, date: today, marks: [{ id: st[0], status: 'present' }, { id: st[1], status: 'absent' }] });
  assert.equal(r.status, 200);
  r = await save({ batch: am, date: today, marks: [{ id: st[2], status: 'late' }] }, t2); assert.equal(r.status, 200);
  assert.equal(sql(`SELECT COUNT(*) n FROM att_days WHERE batch_id=${am} AND date='${today}'`)[0].n, 1);
  assert.equal((await save({ batch: am, date: today, marks: [{ id: st[1], status: 'present' }] })).status, 400); // no reason
  assert.equal((await save({ batch: am, date: today, marks: [{ id: st[0], status: 'gone' }] })).status, 400);
  const other = sql(`SELECT id FROM students WHERE batch_id=${pm}`)[0].id;
  assert.equal((await save({ batch: am, date: today, marks: [{ id: other, status: 'present' }] })).status, 400); // not in this batch
  r = await save({ batch: am, date: today, marks: [{ id: st[1], status: 'present' }], reason: 'দেরিতে এসেছে' });
  const d = await r.json();
  assert.deepEqual(d.students.map((s) => s.status).sort(), ['late', 'present', 'present']);
  assert.equal(d.changes.length, 1); assert.equal(d.changes[0].old, 'absent'); assert.equal(d.changes[0].reason, 'দেরিতে এসেছে');
  assert.equal(sql("SELECT COUNT(*) n FROM audit WHERE action='att_change'")[0].n, 1);
});

test('lock: needs every student marked; then teachers cannot change; owner corrects with a reason', async () => {
  let r = await save({ batch: pm, date: today, marks: [], lock: true }, t2);
  assert.equal(r.status, 400); assert.equal((await r.json()).n, 1);
  r = await save({ batch: am, date: today, marks: [], lock: true }); assert.equal(r.status, 200); assert.equal((await r.json()).locked, true);
  assert.equal(sql("SELECT COUNT(*) n FROM audit WHERE action='att_lock'")[0].n, 1);
  assert.equal((await save({ batch: am, date: today, marks: [{ id: st[0], status: 'absent' }], reason: 'ভুল ছিল' })).status, 409);
  assert.equal((await save({ batch: am, date: today, marks: [{ id: st[0], status: 'absent' }] }, owner)).status, 400); // owner also needs a reason
  r = await save({ batch: am, date: today, marks: [{ id: st[0], status: 'absent' }], reason: 'ভুল ছিল' }, owner);
  assert.equal(r.status, 200); assert.equal((await r.json()).changes.length, 2);
  assert.equal(sql("SELECT COUNT(*) n FROM audit WHERE action='att_fix'")[0].n, 1);
  const b = await (await get('/api/batches', teacher)).json();
  assert.deepEqual(b.batches.map((x) => [x.taken, x.locked, x.marked, x.present, x.absent, x.leave]), [[1, 1, 3, 2, 1, 0], [1, 0, 0, 0, 0, 0]]);
});

test('dashboard shows today\'s real attendance', async () => {
  const d = await (await get('/api/dashboard', teacher)).json();
  assert.equal(d.attendance, 67); assert.equal(d.attDays, 2); assert.equal(d.attBatches, 2);
});
