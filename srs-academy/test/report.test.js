// Step 13b: reports (dues list, monthly attendance grid, student history). Integration tests against the local dev server. Synthetic data only.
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
const clean = () => sql("DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'rp-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7);
let owner, office, teacher, am, pm, st = [], other;
const admit = async (batch, name, gphone = '01711000000') => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone, adm_date: today }, office)).json()).id;
const ver = async (id) => (await (await get('/api/fees/student?id=' + id, office)).json()).student.ver;

test.before(async () => {
  clean();
  for (const [e, r] of [['rp-owner', 'owner'], ['rp-office', 'office'], ['rp-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['rp-owner', 'rp-office', 'rp-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'ক', '01711000001'), await admit(am, 'খ', '01711000002'), await admit(am, 'গ', '01711000003')];
  other = await admit(pm, 'ঘ');
  assert.equal((await post('/api/fees/rate', { batch: am, from: M, amount: 500 }, owner)).status, 200);
  assert.equal((await post('/api/fees/rate', { batch: pm, from: M, amount: 300 }, owner)).status, 200);
});
test.after(clean);

test('access: dues and student history for owner and office; attendance report for all three; cross-role blocked', async () => {
  for (const p of ['/api/report/dues', `/api/report/student?id=${st[0]}`, `/api/report/att?batch=${am}&month=${M}`]) assert.equal((await get(p, {})).status, 401);
  assert.equal((await get('/api/report/dues', teacher)).status, 403);
  assert.equal((await get(`/api/report/student?id=${st[0]}`, teacher)).status, 403);
  for (const h of [owner, office, teacher]) assert.equal((await get(`/api/report/att?batch=${am}&month=${M}`, h)).status, 200);
  assert.equal((await get('/api/report/dues', office)).status, 200);
  assert.equal((await get('/api/report/att?batch=' + am + '&month=2026-13', teacher)).status, 400);
  assert.equal((await get('/api/report/att?batch=999999&month=' + M, teacher)).status, 404);
  assert.equal((await get('/api/report/student?id=999999', office)).status, 404);
});

test('dues: only students who owe, per batch filter, partial payments, guardian phone; void brings the due back', async () => {
  const pay = async (id, amount) => (await post('/api/fees/pay', { student: id, amount, method: 'cash', ver: await ver(id) }, office)).json();
  await pay(st[0], 500); const r = await pay(st[1], 200);
  let d = await (await get('/api/report/dues', office)).json();
  assert.deepEqual(d.students.map((s) => [s.name, s.balance, s.months, s.from]).sort(), [['খ', 300, 1, M], ['গ', 500, 1, M], ['ঘ', 300, 1, M]]);
  assert.equal(d.students.find((s) => s.name === 'গ').phone, '01711000003');
  d = await (await get('/api/report/dues?batch=' + pm, owner)).json();
  assert.deepEqual([d.batches.length, d.students.map((s) => s.name)], [1, ['ঘ']]);
  assert.equal((await post('/api/fees/void', { id: r.id, reason: 'ভুল এন্ট্রি' }, owner)).status, 200);
  d = await (await get('/api/report/dues?batch=' + am, office)).json();
  assert.equal(d.students.find((s) => s.name === 'খ').balance, 500);
  assert.equal((await get('/api/report/dues?batch=abc', office)).status, 400);
});

test('attendance grid: days of the month and every mark; teacher gets no SRS IDs', async () => {
  assert.equal((await post('/api/att/save', { batch: am, date: today, marks: [{ id: st[0], status: 'present' }, { id: st[1], status: 'absent' }, { id: st[2], status: 'late' }] }, teacher)).status, 200);
  const d = await (await get(`/api/report/att?batch=${am}&month=${M}`, teacher)).json();
  assert.equal(d.days.length, 1); assert.equal(d.days[0].date, today);
  assert.equal(d.students.length, 3); assert.equal(d.students[0].sid, undefined);
  assert.deepEqual(d.marks.map((m) => m.v).sort(), ['absent', 'late', 'present']);
  assert.ok((await (await get(`/api/report/att?batch=${am}&month=${M}`, office)).json()).students[0].sid);
  const e = await (await get(`/api/report/att?batch=${pm}&month=${M}`, teacher)).json();
  assert.deepEqual([e.days.length, e.marks.length], [0, 0]);
});

test('student history: profile, monthly attendance and the batch exams with classmates marks', async () => {
  const ex = await (await post('/api/exam/save', { batch: am, kind: 'weekly', name: 'সাপ্তাহিক ১', date: today, papers: [{ n: 'গণিত', m: 50 }] }, owner)).json();
  assert.equal((await post('/api/exam/marks', { id: ex.id, marks: [{ s: st[0], p: 0, v: 40 }, { s: st[1], p: 0, v: 45 }] }, teacher)).status, 200);
  await post('/api/exam/save', { batch: pm, kind: 'weekly', name: 'অন্য ব্যাচ', date: today, papers: [{ n: 'গণিত', m: 50 }] }, owner);
  const d = await (await get('/api/report/student?id=' + st[0], office)).json();
  assert.equal(d.student.name, 'ক'); assert.equal(d.student.batch.id, am); assert.equal(d.student.gphone, '01711000001');
  assert.deepEqual(d.attendance, [{ m: M, days: 1, present: 1, late: 0, absent: 0, leave: 0 }]);
  assert.deepEqual(d.exams.map((e) => e.name), ['সাপ্তাহিক ১'], 'only own batch exams');
  assert.equal(d.mates.length, 3); assert.equal(d.marks.length, 2);
});
