// Step 12: exams, papers, marks, lock, monthly data. Integration tests against the local dev server. Synthetic data only.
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
const clean = () => sql("DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ex-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
let owner, office, teacher, am, pm, st = [], other;
const admit = async (batch, name, adm_date = today) => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone: '01711000000', adm_date }, office)).json()).id;
const papers = [{ n: 'বাংলা ১ম পত্র', m: 50 }, { n: 'English 1st Paper', m: 50 }];
const mkExam = async (x = {}) => (await (await post('/api/exam/save', { batch: am, kind: 'weekly', name: 'সাপ্তাহিক ১', date: today, papers, ...x }, owner)).json());

test.before(async () => {
  clean();
  for (const [e, r] of [['ex-owner', 'owner'], ['ex-office', 'office'], ['ex-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['ex-owner', 'ex-office', 'ex-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'ক'), await admit(am, 'খ'), await admit(am, 'গ')];
  other = await admit(pm, 'ঘ');
});
test.after(clean);

test('access: owner, office and teacher add exams, enter marks, lock and unlock; cross-site blocked', async () => {
  assert.equal((await get(`/api/exams?batch=${am}`, {})).status, 401);
  assert.equal((await get(`/api/exams?batch=${am}`, office)).status, 200);
  assert.equal((await get(`/api/exams?batch=${am}`, teacher)).status, 200);
  const body = { batch: am, kind: 'weekly', name: 'x', date: today, papers };
  for (const h of [teacher, office]) { const r = await post('/api/exam/save', body, h); assert.equal(r.status, 200); const { id } = await r.json();
    assert.equal((await post('/api/exam/marks', { id, marks: [{ s: st[0], p: 0, v: 10 }] }, h)).status, 200);
    assert.equal((await post('/api/exam/lock', { id, on: true }, h)).status, 200);
    assert.equal((await post('/api/exam/marks', { id, marks: [{ s: st[0], p: 0, v: 11 }] }, h)).status, 200, 'locked marks can be fixed by anyone');
    assert.equal((await post('/api/exam/lock', { id, on: false }, h)).status, 200, 'anyone unlocks'); }
  sql('DELETE FROM exam_marks; DELETE FROM exams'); sql("DELETE FROM audit WHERE action LIKE 'exam_%'");
  assert.equal((await post('/api/exam/save', body, { ...owner, Origin: 'https://evil.example' })).status, 403);
});

test('create: validation; list shows papers; teacher gets no SRS IDs', async () => {
  const f = async (x) => (await (await post('/api/exam/save', { batch: am, kind: 'weekly', name: 'n', date: today, papers, ...x }, owner)).json()).field;
  assert.equal(await f({ kind: 'daily' }), 'kind');
  assert.equal(await f({ name: '' }), 'name');
  assert.equal(await f({ date: '2026-02-30' }), 'date');
  assert.equal(await f({ papers: [] }), 'papers');
  assert.equal(await f({ papers: [{ n: 'গণিত', m: 0 }] }), 'papers');
  assert.equal(await f({ papers: [{ n: '', m: 50 }] }), 'papers');
  const { id } = await mkExam();
  const l = await (await get(`/api/exams?batch=${am}`, teacher)).json();
  assert.equal(l.exams.length, 1); assert.deepEqual(l.exams[0].papers, papers); assert.equal(l.exams[0].entered, 0);
  const t = await (await get(`/api/exam?id=${id}`, teacher)).json();
  assert.equal(t.students.length, 3); assert.equal(t.students[0].sid, undefined);
  const o = await (await get(`/api/exam?id=${id}`, owner)).json(); assert.match(o.students[0].sid, /^SRS-/);
});

test('marks: teacher enters, absent and clear, range and foreign student refused; lock stops teacher, owner fixes (audited)', async () => {
  const id = sql('SELECT id FROM exams')[0].id, mk = (marks, h = teacher) => post('/api/exam/marks', { id, marks }, h);
  assert.equal((await mk([{ s: st[0], p: 0, v: 45 }, { s: st[0], p: 1, v: 40.5 }, { s: st[1], p: 0, v: 'A' }, { s: st[2], p: 0, v: 30 }])).status, 200);
  assert.equal((await mk([{ s: st[0], p: 0, v: 51 }])).status, 400, 'above full marks');
  assert.equal((await mk([{ s: st[0], p: 0, v: -1 }])).status, 400);
  assert.equal((await mk([{ s: st[0], p: 0, v: 10.555 }])).status, 400, 'max two decimals');
  assert.equal((await mk([{ s: st[0], p: 5, v: 10 }])).status, 400, 'no such paper');
  assert.equal((await mk([{ s: other, p: 0, v: 10 }])).status, 400, 'student of another batch');
  assert.equal((await mk([{ s: st[2], p: 0, v: null }])).status, 200, 'clear');
  const d = await (await get(`/api/exam?id=${id}`, teacher)).json();
  assert.deepEqual(d.marks.map((m) => [m.s, m.p, m.v, m.a]).sort(), [[st[0], 0, 45, 0], [st[0], 1, 40.5, 0], [st[1], 0, null, 1]].sort());
  // full marks cannot go below a given mark; a paper with marks cannot be removed
  const edit = (x) => post('/api/exam/save', { id, kind: 'weekly', name: 'সাপ্তাহিক ১', date: today, papers, ...x }, owner);
  assert.equal((await (await edit({ papers: [{ n: 'বাংলা ১ম পত্র', m: 40 }, papers[1]] })).json()).field, 'max_low');
  assert.equal((await (await edit({ papers: [papers[0]] })).json()).field, 'paper_used');
  assert.equal((await edit({ papers: [...papers, { n: 'গণিত', m: 100 }] })).status, 200, 'adding a paper is fine');
  assert.equal((await post('/api/exam/lock', { id, on: true }, owner)).status, 200);
  assert.equal((await mk([{ s: st[2], p: 0, v: 19 }])).status, 200, 'teacher may fix locked marks');
  assert.equal((await edit({})).status, 409, 'locked exam cannot be edited');
  assert.equal((await mk([{ s: st[2], p: 0, v: 20 }], owner)).status, 200, 'owner may fix');
  assert.deepEqual(sql("SELECT action FROM audit WHERE action LIKE 'exam_%' ORDER BY id").map((r) => r.action), ['exam_add', 'exam_edit', 'exam_lock', 'exam_fix', 'exam_fix']);
  const l = await (await get(`/api/exams?batch=${am}`, teacher)).json(); assert.ok(l.exams[0].locked); assert.equal(l.exams[0].papers.length, 3);
});

test('monthly data: exams of the month, marks and attendance per student', async () => {
  const m = today.slice(0, 7);
  sql(`INSERT INTO att_days (batch_id,date,created_at) VALUES (${am},'${today}',0); INSERT INTO att_marks (day_id,student_id,status,marked_at) SELECT id,${st[0]},'present',0 FROM att_days WHERE batch_id=${am}`);
  const d = await (await get(`/api/exams/month?batch=${am}&month=${m}`, teacher)).json();
  assert.equal(d.exams.length, 1); assert.equal(d.students.length, 3); assert.ok(d.marks.length >= 3);
  assert.deepEqual(d.attendance.map((a) => [a.s, a.present, a.days]), [[st[0], 1, 1]]);
  assert.equal((await get(`/api/exams/month?batch=${am}&month=2026-13`, teacher)).status, 400);
  const e = await (await get(`/api/exams/month?batch=${am}&month=2020-01`, teacher)).json(); assert.equal(e.exams.length, 0);
});
