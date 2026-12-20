// Step 8: programs, batches, admission, rolls/SRS IDs, photos. Integration tests against the local dev server (npm run dev). Synthetic data only.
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
const clean = () => sql("DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ad-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
// smallest valid-looking JPEG body (SOI … EOI); the server checks markers and size only
const jpeg = (n = 200) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n), Buffer.from([0xff, 0xd9])]).toString('base64');

let owner, office, teacher, prog, am, pm;
test.before(async () => {
  clean();
  seed('ad-owner@example.test', 'owner'); seed('ad-office@example.test', 'office'); seed('ad-teacher@example.test', 'teacher');
  owner = session('ad-owner@example.test'); office = session('ad-office@example.test'); teacher = session('ad-teacher@example.test');
});
test.after(clean);

test('teacher and signed-out users get nothing; cross-site POST blocked', async () => {
  for (const p of ['/api/setup', '/api/roll?batch=1&year=2026', '/api/photo?id=1', '/api/student?id=1']) {
    assert.equal((await get(p, {})).status, 401, p); assert.equal((await get(p, teacher)).status, 403, p);
  }
  for (const p of ['/api/program', '/api/batch', '/api/setup/edit', '/api/admit']) {
    assert.equal((await post(p, {}, {})).status, 401, p); assert.equal((await post(p, {}, teacher)).status, 403, p);
    assert.equal((await post(p, { name: 'X', classes: [] }, { ...office, Origin: 'https://evil.example' })).status, 403, p);
  }
  assert.equal(sql('SELECT COUNT(*) n FROM programs')[0].n, 0);
});

test('programs: fixed / multiple / no class; validation; duplicates', async () => {
  let r = await post('/api/program', { name: '  নিয়মিত   ক্লাস ', classes: ['7', '3', '7'] }, office);
  assert.equal(r.status, 200); prog = (await r.json()).id;
  assert.equal((await post('/api/program', { name: 'নিয়মিত ক্লাস', classes: [] }, owner)).status, 409);
  assert.equal((await post('/api/program', { name: '', classes: [] }, owner)).status, 400);
  assert.equal((await post('/api/program', { name: 'X'.repeat(61), classes: [] }, owner)).status, 400);
  assert.equal((await post('/api/program', { name: 'Bad', classes: ['13'] }, owner)).status, 400);
  assert.equal((await post('/api/program', { name: '<b>SSC</b>', classes: [] }, owner)).status, 200); // stored as text, escaped in UI
  const d = await (await get('/api/setup', office)).json();
  assert.equal(d.programs[0].name, 'নিয়মিত ক্লাস'); assert.deepEqual(d.programs[0].classes, ['3', '7']);
  assert.deepEqual(d.programs[1].classes, []);
});

test('batches: class must belong to the program', async () => {
  assert.equal((await post('/api/batch', { program_id: prog, class: '5', name: 'সকাল' }, office)).status, 400);
  assert.equal((await post('/api/batch', { program_id: prog, class: '', name: 'সকাল' }, office)).status, 400);
  am = (await (await post('/api/batch', { program_id: prog, class: '3', name: 'সকাল' }, office)).json()).id;
  pm = (await (await post('/api/batch', { program_id: prog, class: '3', name: 'বিকাল' }, owner)).json()).id;
  assert.equal((await post('/api/batch', { program_id: prog, class: '3', name: 'সকাল' }, owner)).status, 409);
  assert.equal((await post('/api/batch', { program_id: 999999, class: '3', name: 'X' }, owner)).status, 400);
});

const base = () => ({ batch_id: am, name_en: 'Sample Student', name_bn: 'নমুনা', gphone: '01700000001', pay: '' });

test('admission: roll 001 per batch, different SRS IDs, payment ৳0 when blank', async () => {
  const p = await (await get(`/api/roll?batch=${am}&year=${Y}`, office)).json();
  assert.equal(p.roll, 1);
  const a = await (await post('/api/admit', base(), office)).json();
  const b = await (await post('/api/admit', { ...base(), batch_id: pm, pay: 500.5 }, owner)).json();
  assert.equal(a.roll, 1); assert.equal(b.roll, 1);
  assert.equal(a.sid, `SRS-${yy}-B${String(am).padStart(2, '0')}-001`); assert.notEqual(a.sid, b.sid);
  const rows = sql(`SELECT pay, adm_date FROM students ORDER BY id`);
  assert.deepEqual(rows.map((x) => x.pay), [0, 50050]); assert.equal(rows[0].adm_date, today);
});

test('20 parallel admissions get 20 distinct rolls with no gaps', async () => {
  const rs = await Promise.all(Array.from({ length: 20 }, () => post('/api/admit', base(), office).then((r) => r.json())));
  const rolls = rs.map((r) => r.roll).sort((x, y) => x - y);
  assert.deepEqual(rolls, Array.from({ length: 20 }, (_, i) => i + 2));
  assert.equal(new Set(rs.map((r) => r.sid)).size, 20);
});

test('failed admission does not use up a roll', async () => {
  const before = (await (await get(`/api/roll?batch=${am}&year=${Y}`, office)).json()).roll;
  for (const bad of [{ gphone: '123' }, { gphone: '', phone: '' }, { name_en: '', name_bn: '' }, { dob: '2999-01-01' }, { dob: '2020-02-30' },
    { adm_date: '2999-01-01' }, { pay: -1 }, { pay: 'abc' }, { batch_id: 999999 }, { photo: 'notbase64!!' }, { photo: Buffer.from('GIF89a').toString('base64') },
    { photo: jpeg(170 * 1024) }, { address: 'x'.repeat(201) }]) {
    const r = await post('/api/admit', { ...base(), ...bad }, office);
    assert.equal(r.status, 400, JSON.stringify(bad).slice(0, 60));
  }
  assert.equal((await (await get(`/api/roll?batch=${am}&year=${Y}`, office)).json()).roll, before);
});

test('phones normalized; photo stored privately and served only to desk staff', async () => {
  const r = await (await post('/api/admit', { ...base(), gphone: '+880 1700-000002', photo: jpeg() }, office)).json();
  const row = sql(`SELECT gphone, photo_key FROM students WHERE id=${r.id}`)[0];
  assert.equal(row.gphone, '01700000002'); assert.match(row.photo_key, /^p\/[A-Za-z0-9_-]{43}\.jpg$/);
  const ph = await get(`/api/photo?id=${r.id}`, owner);
  assert.equal(ph.status, 200); assert.equal(ph.headers.get('content-type'), 'image/jpeg'); assert.match(ph.headers.get('cache-control'), /no-store/);
  assert.equal((await ph.arrayBuffer()).byteLength, 206);
  assert.equal((await get(`/api/photo?id=${r.id}`, teacher)).status, 403);
  assert.equal((await get('/api/photo?id=999999', owner)).status, 404);
});

test('rename/archive keep IDs; archived batch takes no admissions; audit + dashboard', async () => {
  const sid = sql(`SELECT sid FROM students WHERE batch_id=${am} AND roll=1`)[0].sid;
  assert.equal((await post('/api/setup/edit', { kind: 'batch', id: am, name: 'সকাল ৮টা' }, office)).status, 200);
  assert.equal((await post('/api/setup/edit', { kind: 'batch', id: am, name: 'বিকাল' }, office)).status, 409);
  assert.equal((await post('/api/setup/edit', { kind: 'batch', id: am, archived: true }, office)).status, 200);
  assert.equal((await post('/api/admit', base(), office)).status, 400);
  assert.equal(sql(`SELECT sid FROM students WHERE batch_id=${am} AND roll=1`)[0].sid, sid);
  assert.equal((await post('/api/setup/edit', { kind: 'program', id: prog, archived: true }, owner)).status, 200);
  assert.equal((await post('/api/admit', { ...base(), batch_id: pm }, office)).status, 400);
  assert.equal((await post('/api/setup/edit', { kind: 'nope', id: prog }, owner)).status, 400);
  const acts = sql('SELECT action FROM audit').map((x) => x.action);
  for (const a of ['program_add', 'batch_add', 'admit', 'rename', 'archive']) assert.ok(acts.includes(a), a);
  const d = await (await get('/api/dashboard', office)).json();
  assert.equal(d.students, 23); assert.equal(d.admittedMonth, 23);
});

test('student record for printing: by id or SRS ID (any case), payment in taka', async () => {
  const pg = (await (await post('/api/program', { name: 'বৃত্তি পরীক্ষার প্রস্তুতি', classes: ['5', '8'] }, owner)).json()).id;
  const bt = (await (await post('/api/batch', { program_id: pg, class: '5', name: 'সকাল' }, owner)).json()).id;
  const r = await (await post('/api/admit', { ...base(), batch_id: bt, pay: 250.5 }, owner)).json();
  assert.equal(r.roll, 1);
  for (const q of [`id=${r.id}`, `sid=${r.sid.toLowerCase()}`]) {
    const d = await (await get('/api/student?' + q, office)).json();
    assert.equal(d.student.sid, r.sid); assert.equal(d.student.pay, 250.5); assert.equal(d.student.class, '5'); assert.equal(d.student.program, 'বৃত্তি পরীক্ষার প্রস্তুতি');
    assert.equal('photo_key' in d.student, false);
  }
  assert.equal((await get('/api/student?sid=SRS-99-B99-999', office)).status, 404);
  assert.equal((await get("/api/student?sid=' OR 1=1 --", office)).status, 400);
});

test('own class names and adding classes later', async () => {
  let r = await post('/api/program', { name: 'প্রি-স্কুল', classes: [' প্লে ', 'নার্সারি', '১', 'প্লে'] }, office);
  assert.equal(r.status, 200); const id = (await r.json()).id;
  const p = () => sql(`SELECT classes FROM programs WHERE id=${id}`)[0].classes;
  assert.equal(p(), JSON.stringify(['1', 'নার্সারি', 'প্লে']));
  for (const bad of [['13'], ['0'], ['<b>'], ['x'.repeat(21)], ['']]) assert.equal((await post('/api/program', { name: 'Bad ' + bad, classes: bad }, office)).status, 400, String(bad));
  assert.equal((await post('/api/batch', { program_id: id, class: 'প্লে', name: 'সকাল' }, office)).status, 200);
  assert.equal((await post('/api/setup/edit', { kind: 'program', id, add_class: 'কেজি' }, office)).status, 200);
  assert.equal((await post('/api/setup/edit', { kind: 'program', id, add_class: '২' }, office)).status, 200);
  assert.equal(p(), JSON.stringify(['1', '2', 'কেজি', 'নার্সারি', 'প্লে']));
  assert.equal((await post('/api/setup/edit', { kind: 'program', id, add_class: 'প্লে' }, office)).status, 409);
  assert.equal((await post('/api/setup/edit', { kind: 'program', id, add_class: '99' }, office)).status, 400);
  const none = (await (await post('/api/program', { name: 'কোনো শ্রেণি নেই', classes: [] }, office)).json()).id;
  assert.equal((await post('/api/setup/edit', { kind: 'program', id: none, add_class: '3' }, office)).status, 400);
  assert.equal((await post('/api/setup/edit', { kind: 'program', id, add_class: '3' }, teacher)).status, 403);
  assert.ok(sql("SELECT action FROM audit WHERE action='class_add'").length === 2);
});
