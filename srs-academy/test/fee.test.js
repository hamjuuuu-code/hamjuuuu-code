// Step 10: fees, receipts, expenses, accounts. Integration tests against the local dev server (npm run dev). Synthetic data only.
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
const get = async (path, h) => { const r = await fetch(B + path, { headers: h }); return [r.status, await r.json()]; };
const post = async (path, body, h = {}) => { const r = await fetch(B + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...h }, body: JSON.stringify(body) }); return [r.status, await r.json()]; };
const clean = () => sql(`DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM expenses;
  DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'fe-%'`);
const addM = (m, n) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), cur = today.slice(0, 7), m2 = addM(cur, -2), m1 = addM(cur, -1);
let owner, office, teacher, bt, a, b, c;
const admit = async (name, adm_date, pay) => (await post('/api/admit', { batch_id: bt, name_bn: name, gphone: '01711000000', adm_date, pay }, office))[1].id;
const stu = async (id, h = office) => (await get('/api/fees/student?id=' + id, h))[1];
const pay = async (id, amount, h = office, method = 'cash') => post('/api/fees/pay', { student: id, amount, method, ver: (await stu(id)).student.ver }, h);

test.before(async () => {
  clean();
  for (const [e, r] of [['fe-owner', 'owner'], ['fe-office', 'office'], ['fe-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['fe-owner', 'fe-office', 'fe-teacher'].map((e) => session(e + '@example.test'));
  const p = (await post('/api/program', { name: 'নিয়মিত', classes: ['5'] }, owner))[1].id;
  bt = (await post('/api/batch', { program_id: p, class: '5', name: 'সকাল' }, owner))[1].id;
  a = await admit('ক', m2 + '-05', 300); b = await admit('খ', m2 + '-20'); c = await admit('গ', today);
});
test.after(() => { if (!process.env.KEEP) clean(); });

test('access: signed out 401; teacher has no fee access; office cannot set fees, waive, void, approve or see accounts; cross-site blocked', async () => {
  for (const p of ['/api/fees', '/api/receipts', '/api/expenses', '/api/accounts']) assert.equal((await get(p, {}))[0], 401, p);
  for (const p of ['/api/fees', `/api/fees/batch?batch=${bt}`, `/api/fees/student?id=${a}`, '/api/receipts', '/api/expenses', '/api/accounts']) assert.equal((await get(p, teacher))[0], 403, p);
  assert.equal((await get('/api/accounts', office))[0], 403);
  assert.equal((await post('/api/fees/pay', { student: a, amount: 1, method: 'cash', ver: 0 }, teacher))[0], 403);
  assert.equal((await post('/api/fees/rate', { batch: bt, from: m2, amount: 500 }, office))[0], 403);
  assert.equal((await post('/api/fees/waive', { student: a, month: m2, on: true, reason: 'test' }, office))[0], 403);
  assert.equal((await post('/api/fees/void', { id: 1, reason: 'test' }, office))[0], 403);
  assert.equal((await post('/api/expense/decide', { id: 1, approve: true }, office))[0], 403);
  assert.equal((await post('/api/fees/rate', { batch: bt, from: m2, amount: 500 }, { ...owner, Origin: 'https://evil.example' }))[0], 403);
});

test('admission payment became a receipt; no monthly fee yet → nothing due', async () => {
  const s = await stu(a);
  assert.deepEqual(s.receipts.map((r) => [r.kind, r.amount, r.paid_on]), [['admission', 300, m2 + '-05']]);
  assert.match(s.receipts[0].no, /^R\d{2}-\d{5}$/);
  assert.equal(s.balance, 0);
  assert.equal((await pay(a, 100))[1].error, 'too_much');
});

test('fees: batch fee from a month on, own fee, dues from admission month, month summary', async () => {
  assert.equal((await post('/api/fees/rate', { batch: bt, from: m2, amount: 500 }, owner))[0], 200);
  assert.equal((await post('/api/fees/rate', { batch: bt, from: 'x', amount: 500 }, owner))[1].field, 'from');
  assert.equal((await post('/api/fees/rate', { batch: bt, from: m2, amount: -1 }, owner))[1].field, 'amount');
  assert.equal((await post('/api/fees/rate', { batch: bt, from: m2, amount: null }, owner))[1].field, 'amount'); // only an own fee can be cleared
  let s = await stu(a);
  assert.deepEqual(s.months.map((x) => [x.m, x.fee, x.due]), [[m2, 500, 500], [m1, 500, 500], [cur, 500, 500]]);
  assert.equal(s.balance, 1500);
  assert.equal((await stu(c)).balance, 500); // admitted this month
  // own fee 300 from this month; earlier months keep the batch fee
  assert.equal((await post('/api/fees/rate', { student: b, from: cur, amount: 300 }, owner))[0], 200);
  s = await stu(b); assert.deepEqual(s.months.map((x) => x.fee), [500, 500, 300]); assert.equal(s.student.own, 300);
  assert.equal((await post('/api/fees/rate', { student: b, from: cur, amount: null }, owner))[0], 200); // back to the batch fee
  assert.equal((await stu(b)).months.at(-1).fee, 500);
  const [, f] = await get('/api/fees?month=' + cur, office);
  assert.deepEqual(f.batches.map((x) => [x.fee, x.n, x.paid, x.partial, x.due]), [[500, 3, 0, 0, 3]]);
  const [, f2] = await get('/api/fees?month=' + m2, office);
  assert.equal(f2.batches[0].n, 2); // গ was not admitted yet
  assert.equal((await get('/api/fees?month=2026-13', office))[0], 400);
});

test('payments: oldest month first, partial, advance ≤ 12 months, too much refused, stale screen refused, numbers unique', async () => {
  let [st, r] = await pay(a, 700);
  assert.equal(st, 200);
  assert.deepEqual(r.lines, [{ m: m2, amount: 500 }, { m: m1, amount: 200 }]);
  let [, bl] = await get(`/api/fees/batch?batch=${bt}&month=${m1}`, office);
  assert.equal(bl.students.find((x) => x.id === a).status, 'partial');
  assert.equal(bl.students.find((x) => x.id === a).balance, 800);
  [st, r] = await pay(a, 800 + 500 * 12 + 1);
  assert.equal(r.error, 'too_much'); assert.equal(r.max, 800 + 500 * 12);
  [st, r] = await pay(a, 1800, office, 'bank'); // clears dues + 2 months ahead
  assert.deepEqual(r.lines.map((l) => l.m), [m1, cur, addM(cur, 1), addM(cur, 2)]);
  const s = await stu(a);
  assert.equal(s.balance, 0); assert.equal(s.months.length, 5); assert.equal(s.ahead[0].m, addM(cur, 3));
  for (const bad of [0, -5, 'abc', 1.234, 1e8]) assert.equal((await post('/api/fees/pay', { student: b, amount: bad, method: 'cash', ver: (await stu(b)).student.ver }, office))[1].field, 'amount', String(bad));
  assert.equal((await post('/api/fees/pay', { student: b, amount: 10, method: 'bkash', ver: 0 }, office))[1].field, 'method');
  // two desks paying from the same screen at once: one wins, the other must reload
  const ver = (await stu(b)).student.ver;
  const both = await Promise.all([1, 2].map(() => post('/api/fees/pay', { student: b, amount: 1500, method: 'cash', ver }, office)));
  assert.deepEqual(both.map((x) => x[0]).sort(), [200, 409]);
  assert.equal((await stu(b)).balance, 0);
  const nos = sql('SELECT no FROM receipts').map((x) => x.no);
  assert.equal(new Set(nos).size, nos.length);
});

test('waiver and void: owner only, need a reason, kept in history; months become due again after void', async () => {
  assert.equal((await post('/api/fees/waive', { student: c, month: cur, on: true, reason: '' }, owner))[1].field, 'reason');
  assert.equal((await post('/api/fees/waive', { student: c, month: m1, on: true, reason: 'গরিব' }, owner))[1].field, 'month'); // before admission
  assert.equal((await post('/api/fees/waive', { student: c, month: cur, on: true, reason: 'বৃত্তি' }, owner))[0], 200);
  assert.equal((await post('/api/fees/waive', { student: c, month: cur, on: true, reason: 'বৃত্তি' }, owner))[0], 409);
  let s = await stu(c); assert.equal(s.balance, 0); assert.equal(s.months[0].reason, 'বৃত্তি');
  assert.equal((await post('/api/fees/waive', { student: c, month: cur, on: false, reason: 'ভুল হয়েছিল' }, owner))[0], 200);
  assert.equal((await stu(c)).balance, 500);
  assert.equal(sql('SELECT COUNT(*) AS n FROM waiver_log')[0].n, 2);
  const rid = (await stu(b)).receipts.find((r) => r.kind === 'fee').id;
  assert.equal((await post('/api/fees/void', { id: rid, reason: 'x' }, owner))[1].field, 'reason');
  assert.equal((await post('/api/fees/void', { id: rid, reason: 'ভুল ছাত্র' }, owner))[0], 200);
  assert.equal((await post('/api/fees/void', { id: rid, reason: 'ভুল ছাত্র' }, owner))[0], 409);
  s = await stu(b); assert.equal(s.balance, 1500); assert.ok(s.receipts.find((r) => r.id === rid).void_at);
  const [, pr] = await get('/api/receipt?ids=' + rid, office);
  assert.equal(pr.receipts[0].void_reason, 'ভুল ছাত্র'); assert.equal(pr.receipts[0].lines.length, 3);
  assert.deepEqual(sql("SELECT action FROM audit WHERE action LIKE 'fee_%' OR action = 'receipt_void' ORDER BY id").map((x) => x.action).slice(-3), ['fee_waive', 'fee_unwaive', 'receipt_void']);
});

test('receipts: search by no, SRS ID, name and date; print data; bad ids refused', async () => {
  const all = (await get('/api/receipts', office))[1].receipts;
  assert.ok(all.length >= 4);
  const one = all[0];
  assert.deepEqual((await get('/api/receipts?q=' + one.no, office))[1].receipts.map((r) => r.id), [one.id]);
  assert.ok((await get('/api/receipts?q=' + encodeURIComponent('খ'), office))[1].receipts.every((r) => r.name === 'খ'));
  assert.equal((await get(`/api/receipts?from=${addM(cur, 1)}-01`, office))[1].receipts.length, 0);
  assert.equal((await get('/api/receipts?q=%25', office))[1].receipts.length, 0); // % is literal
  assert.equal((await get('/api/receipt?ids=1,abc', office))[0], 400);
  const [, p] = await get('/api/receipt?ids=' + all.map((r) => r.id).join(','), office);
  assert.deepEqual(p.receipts.map((r) => r.id), all.map((r) => r.id));
  assert.equal(p.receipts[0].class, '5');
  const [, f] = await get('/api/fees/find?q=' + encodeURIComponent('গ'), office);
  assert.deepEqual(f.students.map((s) => s.id), [c]);
});

test('expenses: office submits (pending, not counted), sees own only; owner approves/rejects; accounts and dashboard', async () => {
  const e = { category: 'rent', title: 'ঘর ভাড়া', amount: 4000, method: 'cash', bill_date: today };
  for (const [k, v] of [['category', 'x'], ['title', ''], ['amount', 0], ['method', 'card'], ['bill_date', addM(cur, 1) + '-01']])
    assert.equal((await post('/api/expense', { ...e, [k]: v }, office))[1].field, k, k);
  const [, x1] = await post('/api/expense', e, office); assert.equal(x1.status, 'pending');
  const [, x2] = await post('/api/expense', { ...e, category: 'print', title: 'প্রিন্ট', amount: 250 }, office);
  const [, x3] = await post('/api/expense', { ...e, category: 'guest', title: 'অতিথি শিক্ষক', amount: 1000, method: 'bank' }, owner); assert.equal(x3.status, 'approved');
  assert.deepEqual((await get('/api/expenses', office))[1].expenses.map((x) => x.id).sort(), [x1.id, x2.id].sort());
  let [, ac] = await get('/api/accounts', owner);
  assert.equal(ac.pending.n, 2); assert.equal(ac.out, 1000);
  assert.equal((await post('/api/expense/decide', { id: x2.id, approve: false }, owner))[1].field, 'reason');
  assert.equal((await post('/api/expense/decide', { id: x2.id, approve: false, note: 'রসিদ নেই' }, owner))[0], 200);
  assert.equal((await post('/api/expense/decide', { id: x1.id, approve: true }, owner))[0], 200);
  assert.equal((await post('/api/expense/decide', { id: x1.id, approve: false, note: 'আবার' }, owner))[0], 409);
  [, ac] = await get('/api/accounts', owner);
  const inc = sql(`SELECT method, SUM(amount)/100.0 AS t FROM receipts WHERE void_at IS NULL GROUP BY method`);
  const cash = inc.find((r) => r.method === 'cash')?.t || 0, bank = inc.find((r) => r.method === 'bank')?.t || 0;
  assert.deepEqual(ac.balance, { cash: cash - 4000, bank: bank - 1000 });
  assert.equal(ac.out, 5000); assert.deepEqual(ac.expense, { guest: 1000, rent: 4000 });
  assert.equal(ac.net, ac.inTotal - 5000);
  assert.ok(ac.ledger.some((l) => l.dir === 'out' && l.what === 'ঘর ভাড়া'));
  assert.equal(ac.batches[0].n, 3);
  const [, d] = await get('/api/dashboard', owner);
  assert.equal(d.dues, 2000); assert.equal(d.dueStudents, 2); assert.deepEqual(d.topDues.map((x) => x.amount), [1500, 500]);
  assert.ok(d.collectedToday > 0);
  assert.equal('dues' in (await get('/api/dashboard', office))[1], false);
});
