// Step 11: routine (one notebook per batch, owner edits, teacher clash check, today on dashboard). Integration tests against the local dev server. Synthetic data only.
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
const clean = () => sql("DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'rt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
let owner, office, teacher, t2, tid, t2id, am, pm;
const save = (b, h = owner) => post('/api/routine/save', b, h);
const dow = (new Date(today + 'T00:00:00Z').getUTCDay() + 1) % 7; // 0 = Sat … 6 = Fri
const cellsAll = (c) => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, c]));

test.before(async () => {
  clean();
  for (const [e, r] of [['rt-owner', 'owner'], ['rt-office', 'office'], ['rt-teacher', 'teacher'], ['rt-t2', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher, t2] = ['rt-owner', 'rt-office', 'rt-teacher', 'rt-t2'].map((e) => session(e + '@example.test'));
  [tid, t2id] = ['rt-teacher', 'rt-t2'].map((e) => sql(`SELECT id FROM staff WHERE email='${e}@example.test'`)[0].id);
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
});
test.after(clean);

test('access: signed out 401; office and teacher view only; owner saves; cross-site blocked', async () => {
  assert.equal((await get(`/api/routine?batch=${am}`, {})).status, 401);
  for (const h of [office, teacher]) {
    const r = await (await get(`/api/routine?batch=${am}`, h)).json();
    assert.equal(r.routine, null); assert.equal(r.teachers, undefined); assert.equal(r.busy, undefined); // no edit data for viewers
  }
  const body = { batch: am, ver: 0, routine: { pattern: 'all', fri: 1, periods: [{ s: '08:00', e: '09:00', c: {} }] } };
  assert.equal((await save(body, office)).status, 403);
  assert.equal((await save(body, teacher)).status, 403);
  assert.equal((await save(body, {})).status, 401);
  assert.equal((await save(body, { ...owner, Origin: 'https://evil.example' })).status, 403);
  assert.equal((await get('/api/routine?batch=99999', owner)).status, 404);
  const o = await (await get(`/api/routine?batch=${am}`, owner)).json();
  assert.ok(o.teachers.some((x) => x.id === tid)); assert.ok(!o.teachers.some((x) => x.name === 'rt-office')); assert.deepEqual(o.busy, []);
});

test('validation: pattern, times, overlap, period limit, unknown teacher', async () => {
  const r = (x) => ({ batch: am, ver: 0, routine: { pattern: 'all', fri: 1, periods: [{ s: '08:00', e: '09:00', c: {} }], ...x } });
  const field = async (b) => (await (await save(b)).json()).field;
  assert.equal(await field(r({ pattern: 'odd' })), 'routine');
  assert.equal(await field(r({ periods: [{ s: '09:00', e: '08:30', c: {} }] })), 'time');
  assert.equal(await field(r({ periods: [{ s: '25:00', e: '26:00', c: {} }] })), 'time');
  assert.equal(await field(r({ periods: [{ s: '08:00', e: '09:00', c: {} }, { s: '08:30', e: '09:30', c: {} }] })), 'overlap');
  assert.equal(await field(r({ periods: Array.from({ length: 13 }, (_, i) => ({ s: `${String(i + 6).padStart(2, '0')}:00`, e: `${String(i + 6).padStart(2, '0')}:50`, c: {} })) })), 'periods');
  assert.equal(await field(r({ periods: [{ s: '08:00', e: '09:00', c: { 0: { sub: 'গণিত', t: 999999 } } }] })), 'teacher');
  assert.equal(sql('SELECT COUNT(*) AS n FROM routines')[0].n, 0);
});

test('save: off days dropped, teacher name from account, Bangla/English papers kept distinct, sorted periods, version guard, audit', async () => {
  const routine = { pattern: 'all', fri: 1, shift: 'সকাল', periods: [
    { s: '09:00', e: '10:00', c: cellsAll({ sub: 'English 1st Paper', t: tid, tn: 'ignored' }) },
    { s: '08:00', e: '09:00', c: { ...cellsAll({ sub: 'বাংলা ১ম পত্র', t: 0, tn: 'অতিথি স্যার' }), 1: { sub: 'বাংলা ২য় পত্র', t: 0, tn: '' } } }] };
  const res = await save({ batch: am, ver: 0, routine });
  assert.equal(res.status, 200);
  const r = await (await get(`/api/routine?batch=${am}`, teacher)).json();
  assert.equal(r.ver, 1); assert.equal(r.routine.shift, 'সকাল');
  assert.deepEqual(r.routine.periods.map((p) => p.s), ['08:00', '09:00']);
  assert.equal(r.routine.periods[0].c[6], undefined, 'Friday closed: no class kept');
  assert.equal(r.routine.periods[0].c[1].sub, 'বাংলা ২য় পত্র'); assert.equal(r.routine.periods[0].c[0].sub, 'বাংলা ১ম পত্র');
  assert.equal(r.routine.periods[1].c[0].tn, sql(`SELECT name FROM staff WHERE id=${tid}`)[0].name, 'name comes from the account, not the browser');
  assert.equal((await save({ batch: am, ver: 0, routine })).status, 409, 'second create loses');
  const stale = await save({ batch: am, ver: 5, routine }); assert.equal(stale.status, 409); assert.equal((await stale.json()).error, 'changed');
  assert.equal((await save({ batch: am, ver: 1, routine: { ...routine, pattern: 'smw' } })).status, 200);
  const r2 = await (await get(`/api/routine?batch=${am}`, office)).json();
  assert.equal(r2.ver, 2); assert.deepEqual(Object.keys(r2.routine.periods[0].c).sort(), ['0', '2', '4']);
  assert.equal(sql("SELECT COUNT(*) AS n FROM audit WHERE action='routine_save'")[0].n, 2);
});

test('clash: same teacher, same day, overlapping time in two batches is refused; other day or other teacher is fine', async () => {
  // am (smw = Sat, Mon, Wed) has rt-teacher 09:00–10:00
  const pmR = (d, s, e, t) => ({ batch: pm, ver: 0, routine: { pattern: 'all', fri: 0, periods: [{ s, e, c: { [d]: { sub: 'গণিত', t } } }] } });
  const c = await save(pmR(2, '09:30', '10:30', tid));
  assert.equal(c.status, 409); const j = await c.json(); assert.equal(j.error, 'clash'); assert.equal(j.clashes[0].d, 2); assert.equal(j.clashes[0].b.name, 'সকাল');
  assert.equal((await save(pmR(1, '09:30', '10:30', tid))).status, 200, 'Sunday: am does not meet');
  const o = await (await get(`/api/routine?batch=${pm}`, owner)).json();
  assert.ok(o.busy.some((b) => b.k === 's' + tid && b.d === 0), 'busy slots of other batches sent to the owner');
  assert.equal((await save({ ...pmR(2, '10:00', '11:00', tid), ver: 1 })).status, 200, 'touching end/start is not a clash');
  assert.equal((await save({ ...pmR(2, '09:00', '10:00', t2id), ver: 2 })).status, 200, 'another teacher');
  // free-text names clash too (case-insensitive)
  const name = (b, ver, tn) => save({ batch: b, ver, routine: { pattern: 'all', fri: 0, periods: [{ s: '16:00', e: '17:00', c: { 3: { sub: 'রসায়ন', t: 0, tn } } }] } });
  assert.equal((await name(pm, 3, 'Rahim Sir')).status, 200);
  const am3 = await (await get(`/api/routine?batch=${am}`, owner)).json();
  assert.equal((await save({ batch: am, ver: am3.ver, routine: { pattern: 'all', fri: 0, periods: [{ s: '16:30', e: '17:30', c: { 3: { sub: 'রসায়ন', t: 0, tn: 'rahim sir' } } }] } })).status, 409);
});

test("dashboard: today's classes; a teacher sees only their own", async () => {
  sql('DELETE FROM routines');
  const r = (b, t, s) => save({ batch: b, ver: 0, routine: { pattern: 'all', fri: 0, periods: [{ s, e: s.replace(':00', ':50'), c: { [dow]: { sub: 'গণিত', t } } }] } });
  assert.equal((await r(am, tid, '08:00')).status, 200); assert.equal((await r(pm, t2id, '07:00')).status, 200);
  const all = await (await get('/api/dashboard', owner)).json();
  assert.deepEqual(all.classes.map((c) => [c.s, c.name]), [['07:00', 'বিকাল'], ['08:00', 'সকাল']]);
  const mine = await (await get('/api/dashboard', teacher)).json();
  assert.deepEqual(mine.classes.map((c) => c.name), ['সকাল']);
});
