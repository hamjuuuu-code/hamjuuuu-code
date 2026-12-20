// Students list + detail corrections, teacher directory. Integration tests against the local dev server. Synthetic data only.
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
const clean = () => sql("DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'pp-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7);
let owner, office, teacher, am, pm, st = [], other;
const admit = async (batch, name, gphone = '01711000000') => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone, adm_date: today }, office)).json()).id;
test.before(async () => {
  clean(); sql('DELETE FROM teachers');
  for (const [e, r] of [['pp-owner', 'owner'], ['pp-office', 'office'], ['pp-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['pp-owner', 'pp-office', 'pp-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'করিম', '01711000001'), await admit(am, 'রহিম', '01711000002'), await admit(pm, 'সুমি', '01811000003')];
});
test.after(() => { clean(); sql('DELETE FROM teachers'); });

test('students list: owner + office only; batch filter, search by name, roll, phone, SRS ID; bad batch rejected', async () => {
  assert.equal((await get('/api/students', {})).status, 401);
  assert.equal((await get('/api/students', teacher)).status, 403);
  let d = await (await get('/api/students', office)).json();
  assert.deepEqual([d.total, d.students.map((s) => s.name)], [3, ['সুমি', 'রহিম', 'করিম']]);
  d = await (await get('/api/students?batch=' + am, owner)).json();
  assert.deepEqual(d.students.map((s) => s.name).sort(), ['করিম', 'রহিম']);
  d = await (await get('/api/students?q=' + encodeURIComponent('সুমি'), office)).json(); assert.deepEqual(d.students.map((s) => s.id), [st[2]]);
  d = await (await get('/api/students?q=01711000002', office)).json(); assert.deepEqual(d.students.map((s) => s.id), [st[1]]);
  const sid = d.students[0].sid;
  d = await (await get('/api/students?q=' + sid, office)).json(); assert.deepEqual(d.students.map((s) => s.id), [st[1]]);
  d = await (await get(`/api/students?batch=${am}&q=${encodeURIComponent('০০১')}`, office)).json(); assert.deepEqual(d.students.map((s) => s.name), ['করিম']);
  d = await (await get('/api/students?q=' + encodeURIComponent('%'), office)).json(); assert.equal(d.total, 0);
  assert.equal((await get('/api/students?batch=abc', office)).status, 400);
});

test('student edit: reason required, phones checked, SRS ID/batch/roll untouched, audited; teacher blocked', async () => {
  const base = { id: st[0], name_bn: 'করিম উদ্দিন', name_en: 'Karim', phone: '', guardian: 'আব্দুল', gphone: '01911000009', dob: '2015-02-03', address: 'ঠাকুরগাঁও', school: 'সরকারি স্কুল', gender: 'Male', blood: 'O+' };
  assert.equal((await post('/api/student/edit', { ...base, reason: 'নাম' }, teacher)).status, 403);
  assert.equal((await post('/api/student/edit', { ...base, reason: 'নাম' })).status, 401);
  assert.equal((await (await post('/api/student/edit', { ...base, reason: 'x' }, office)).json()).field, 'reason');
  assert.equal((await (await post('/api/student/edit', { ...base, gphone: '12345', reason: 'ফোন' }, office)).json()).field, 'gphone');
  assert.equal((await (await post('/api/student/edit', { ...base, gphone: '', phone: '', reason: 'ফোন' }, office)).json()).field, 'gphone');
  assert.equal((await (await post('/api/student/edit', { ...base, name_bn: '', name_en: '', reason: 'নাম' }, office)).json()).field, 'name');
  assert.equal((await (await post('/api/student/edit', { ...base, dob: '2099-01-01', reason: 'জন্ম' }, office)).json()).field, 'dob');
  assert.equal((await post('/api/student/edit', { ...base, id: 999999, reason: 'নাম' }, office)).status, 404);
  const before = sql(`SELECT sid, batch_id, roll, adm_date FROM students WHERE id = ${st[0]}`)[0];
  const r = await (await post('/api/student/edit', { ...base, gphone: '+880 1911-000009', sid: 'SRS-99-B99-999', batch_id: pm, roll: 77, reason: 'অভিভাবকের তথ্য ভুল ছিল' }, office)).json();
  assert.deepEqual(r, { ok: true, changed: 9 });
  const s = (await (await get('/api/student?id=' + st[0], office)).json()).student;
  assert.deepEqual([s.name_bn, s.gphone, s.guardian, s.blood, s.gender, s.dob], ['করিম উদ্দিন', '01911000009', 'আব্দুল', 'O+', 'Male', '2015-02-03']);
  assert.deepEqual(sql(`SELECT sid, batch_id, roll, adm_date FROM students WHERE id = ${st[0]}`)[0], before);
  const a = sql("SELECT target FROM audit WHERE action = 'student_edit'");
  assert.equal(a.length, 1); assert.match(a[0].target, /অভিভাবকের তথ্য ভুল ছিল/); assert.match(a[0].target, /gphone/);
  assert.deepEqual(await (await post('/api/student/edit', { ...base, reason: 'আবার' }, owner)).json(), { ok: true, changed: 0 });
  assert.equal(sql("SELECT COUNT(*) n FROM audit WHERE action = 'student_edit'")[0].n, 1);
});

test('teacher directory: owner + office add/edit, only owner removes; teacher blocked; validation; app-account flag', async () => {
  assert.equal((await get('/api/teachers', teacher)).status, 403);
  assert.equal((await post('/api/teacher/save', { name: 'রাশেদ' }, teacher)).status, 403);
  for (const [b, f] of [[{ name: '' }, 'name'], [{ name: 'ক', phone: '0123' }, 'phone'], [{ name: 'ক', email: 'nope' }, 'email'], [{ name: '<b>' }, 'name']])
    assert.equal((await (await post('/api/teacher/save', b, owner)).json()).field, f);
  const id = (await (await post('/api/teacher/save', { name: 'রাশেদ স্যার', subject: 'গণিত', phone: '01712 345678', email: 'PP-Teacher@example.test', address: 'ঠাকুরগাঁও' }, owner)).json()).id;
  const id2 = (await (await post('/api/teacher/save', { name: 'অতিথি শিক্ষক' }, owner)).json()).id;
  let d = await (await get('/api/teachers', office)).json();
  assert.deepEqual(d.teachers.map((x) => [x.name, x.phone, x.email, x.has_login]), [['অতিথি শিক্ষক', '', '', 0], ['রাশেদ স্যার', '01712345678', 'pp-teacher@example.test', 1]]);
  assert.equal((await post('/api/teacher/save', { id, name: 'রাশেদ হাসান', subject: 'উচ্চতর গণিত' }, owner)).status, 200);
  assert.equal((await post('/api/teacher/save', { id: id2, name: 'অতিথি শিক্ষক', subject: 'ইংরেজি' }, office)).status, 200);
  assert.equal((await post('/api/teacher/remove', { id: id2 }, office)).status, 403);
  assert.equal((await post('/api/teacher/remove', { id: id2 }, owner)).status, 200);
  assert.equal((await post('/api/teacher/remove', { id: id2 }, owner)).status, 404);
  assert.equal((await post('/api/teacher/save', { id: id2, name: 'ফেরত' }, owner)).status, 404);
  d = await (await get('/api/teachers', owner)).json();
  assert.deepEqual(d.teachers.map((x) => [x.name, x.subject, x.email]), [['রাশেদ হাসান', 'উচ্চতর গণিত', '']]);
  assert.deepEqual(sql("SELECT action FROM audit WHERE action LIKE 'teacher_%' ORDER BY rowid").map((x) => x.action), ['teacher_add', 'teacher_add', 'teacher_edit', 'teacher_edit', 'teacher_remove']);
  assert.equal((await post('/api/teacher/save', { name: 'x' }, { ...owner, Origin: 'https://evil.example' })).status, 403);
});

test('backup includes the teacher directory', async () => {
  const r = await get('/api/backup/download', owner); assert.equal(r.status, 200);
  const bk = await r.json(); assert.equal(bk.tables.teachers.length, 2);
  assert.ok(!('staff' in bk.tables));
});
