// Step 14: export, import, backup / restore. Integration tests against the local dev server. Synthetic data only.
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
const clean = () => sql("DELETE FROM sms_reminded; DELETE FROM sms_msgs; DELETE FROM sms_sends; DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM expenses; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'dt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
let owner, office, teacher, am, pm, st = [];
const admit = async (batch, name, gphone) => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone, adm_date: today }, office)).json()).id;
const ver = async (id) => (await (await get('/api/fees/student?id=' + id, office)).json()).student.ver;
const pj = async (path, body, h = owner) => { const r = await post(path, body, h); return [r.status, await r.json()]; };

test.before(async () => {
  clean();
  for (const [e, r] of [['dt-owner', 'owner'], ['dt-office', 'office'], ['dt-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['dt-owner', 'dt-office', 'dt-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'ক =SUM(A1)', '01711000001'), await admit(am, 'খ', '01711000002'), await admit(pm, 'গ', '01711000003')];
  await post('/api/fees/rate', { batch: am, from: M, amount: 500 }, owner);
  const r = await (await post('/api/fees/pay', { student: st[0], amount: 500, method: 'cash', ver: await ver(st[0]) }, office)).json();
  await post('/api/fees/void', { id: r.id, reason: 'ভুল' }, owner);
  await post('/api/att/save', { batch: am, date: today, marks: [{ id: st[0], status: 'present' }, { id: st[1], status: 'absent' }] }, teacher);
});
test.after(clean);

test('access: owner only', async () => {
  for (const h of [office, teacher]) {
    assert.equal((await get('/api/export?type=admissions', h)).status, 403);
    assert.equal((await get('/api/backup', h)).status, 403);
    assert.equal((await get('/api/backup/download', h)).status, 403);
    assert.equal((await post('/api/import/check', { batch: am, rows: [{}] }, h)).status, 403);
    assert.equal((await post('/api/restore', { confirm: 'RESTORE' }, h)).status, 403);
  }
  assert.equal((await post('/api/backup/snapshot', {}, { ...owner, Origin: 'https://evil.example' })).status, 403);
});

test('export: Bangla columns, filters and inclusive dates; voids kept; bad input refused', async () => {
  let d = await (await get('/api/export?type=admissions', owner)).json();
  assert.equal(d.rows.length, 3); assert.ok(d.fields.includes('SRS ID') && d.fields.includes('অভিভাবকের ফোন'));
  assert.equal(d.rows[0][d.fields.indexOf('অভিভাবকের ফোন')], '01711000001', 'phone stays text');
  d = await (await get(`/api/export?type=admissions&batch=${pm}`, owner)).json(); assert.equal(d.rows.length, 1);
  d = await (await get(`/api/export?type=admissions&from=${today}&to=${today}`, owner)).json(); assert.equal(d.rows.length, 3, 'same-day range is inclusive');
  d = await (await get(`/api/export?type=admissions&to=2000-01-01`, owner)).json(); assert.equal(d.rows.length, 0); assert.ok(d.fields.length > 5, 'fields shown even when empty');
  d = await (await get('/api/export?type=receipts', owner)).json(); assert.equal(d.rows[0][d.fields.indexOf('বাতিল')], 'বাতিল');
  d = await (await get('/api/export?type=attendance', owner)).json(); assert.deepEqual(d.rows.map((r) => r[d.fields.indexOf('অবস্থা')]).sort(), ['অনুপস্থিত', 'উপস্থিত']);
  assert.equal((await get('/api/export?type=staff', owner)).status, 400);
  assert.equal((await get(`/api/export?type=admissions&from=${today}&to=2000-01-01`, owner)).status, 400);
  assert.equal((await get('/api/export?type=admissions&batch=x', owner)).status, 400);
});

test('import: check flags problems and duplicates; commit keeps valid old IDs and free rolls', async () => {
  const sidK = (await (await get('/api/export?type=admissions', owner)).json()).rows[0][0];
  const rows = [
    { sid: `SRS-15-B09-007`, roll: '7', name_bn: 'পুরোনো এক', gphone: '01811000001', adm_date: '2015-01-10', gender: 'ছেলে' },
    { name_bn: 'পুরোনো দুই', gphone: '01811000002', adm_date: '2016-02-01', roll: '7' },
    { name_bn: '', gphone: '01811000003', adm_date: '2016-02-01' },
    { name_bn: 'ভুল ফোন', gphone: '12345', adm_date: '2016-02-01' },
    { name_bn: 'খ', gphone: '01711000002', adm_date: '2016-02-01' },
    { sid: sidK, name_bn: 'নতুন', gphone: '01811000009', adm_date: '2016-02-01' },
    { name_bn: 'পুরোনো দুই', gphone: '01811000002', adm_date: '2016-02-01' },
    { name_bn: 'ভবিষ্যৎ', gphone: '01811000004', adm_date: '2999-01-01' },
  ];
  const [s, c] = await pj('/api/import/check', { batch: am, rows });
  assert.equal(s, 200);
  assert.deepEqual(c.rows.map((r) => [r.err, r.dup]), [[[], []], [[], []], [['name'], []], [['gphone'], []], [[], ['person_in_srs']], [[], ['sid_in_srs']], [[], ['person_in_file']], [['adm_date'], []]]);
  assert.equal(sql('SELECT COUNT(*) AS n FROM students')[0].n, 3, 'check writes nothing');
  const [, k] = await pj('/api/import/commit', { batch: am, rows: [rows[0], rows[1], rows[5]] });
  assert.equal(k.saved, 2); assert.deepEqual(k.rows[0], { ok: true, sid: 'SRS-15-B09-007', roll: 7 });
  assert.equal(k.rows[1].roll, 7, 'roll 7 is free in 2016'); assert.deepEqual(k.rows[2], { ok: false, err: ['sid_taken'] });
  const [, k2] = await pj('/api/import/commit', { batch: am, rows: [{ name_bn: 'আরেক', gphone: '01811000005', adm_date: '2016-03-01', roll: '7' }] });
  assert.equal(k2.rows[0].roll, 8, 'taken roll → next roll'); assert.match(k2.rows[0].sid, /^SRS-16-B\d{2}-008$/);
  sql("DELETE FROM students WHERE adm_date < '2020-01-01'");
});

test('backup → restore: no secrets in the file; broken files refused; restore brings data back with a safety snapshot', async () => {
  const r = await get('/api/backup/download', owner); assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition'), /srs-backup-/);
  const txt = await r.text(), bk = JSON.parse(txt);
  assert.equal(bk.app, 'srs-academy'); assert.equal(bk.tables.students.length, 3);
  for (const bad of ['password', 'token_hash', 'key_enc', 'mfa_secret', 'sessions', '"staff"']) assert.ok(!txt.includes(bad), 'no ' + bad);
  let [s, c] = await pj('/api/restore/check', { ...bk, app: 'other' }); assert.equal(s, 400);
  const broken = JSON.parse(txt); broken.tables.students[0].batch_id = 999999; broken.tables.students[1].evil = 1;
  [s, c] = await pj('/api/restore/check', broken); assert.equal(c.ok, false); assert.ok(c.problems.some((p) => p.includes('batch_id')) && c.problems.some((p) => p.includes('evil')));
  [s, c] = await pj('/api/restore/check', bk); assert.equal(c.ok, true); assert.equal(c.counts.students, 3);
  assert.equal((await pj('/api/restore', { confirm: 'yes', backup: bk }))[0], 400);
  assert.equal((await pj('/api/restore', { confirm: 'RESTORE', backup: broken }))[0], 400);
  // change data after the backup, then restore
  await admit(pm, 'পরে যোগ', '01711000099'); sql('DELETE FROM att_marks');
  const staffBefore = sql('SELECT COUNT(*) AS n FROM staff')[0].n;
  const [s2, done] = await pj('/api/restore', { confirm: 'RESTORE', backup: bk });
  assert.equal(s2, 200); assert.match(done.safety, /^bk\/prerestore\//);
  assert.equal(sql('SELECT COUNT(*) AS n FROM students')[0].n, 3); assert.equal(sql('SELECT COUNT(*) AS n FROM att_marks')[0].n, 2);
  assert.equal(sql("SELECT COUNT(*) AS n FROM students WHERE name_bn = 'পরে যোগ'")[0].n, 0);
  assert.equal(sql('SELECT COUNT(*) AS n FROM staff')[0].n, staffBefore, 'staff untouched');
  assert.equal(sql(`SELECT name_bn FROM students WHERE id = ${st[0]}`)[0].name_bn, 'ক =SUM(A1)');
  assert.equal(sql("SELECT COUNT(*) AS n FROM audit WHERE action = 'restore'")[0].n, 1);
  // a new admission after restore still gets the next id/roll
  assert.ok(await admit(am, 'নতুন পরে', '01711000098'));
});

test('snapshots: take, list, download, restore from one', async () => {
  const [s, r] = await pj('/api/backup/snapshot', {}); assert.equal(s, 200);
  const l = (await (await get('/api/backup', owner)).json()).snapshots; assert.ok(l.some((x) => x.key === r.key && x.kind === 'manual' && x.rows > 0));
  const g = await get('/api/backup/snapshot?key=' + encodeURIComponent(r.key), owner); assert.equal(g.status, 200); assert.equal((await g.json()).app, 'srs-academy');
  assert.equal((await get('/api/backup/snapshot?key=' + encodeURIComponent('p/x.jpg'), owner)).status, 404);
  const n0 = sql('SELECT COUNT(*) AS n FROM students')[0].n; await admit(pm, 'আরও একজন', '01711000097');
  assert.equal((await pj('/api/restore', { confirm: 'RESTORE', key: r.key }))[0], 200);
  assert.equal(sql('SELECT COUNT(*) AS n FROM students')[0].n, n0);
});
