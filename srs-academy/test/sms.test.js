// Step 13c: Messages / SMS (dry run only). Integration tests against the local dev server. Synthetic data only; nothing is sent.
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
const clean = () => sql("DELETE FROM sms_reminded; DELETE FROM sms_msgs; DELETE FROM sms_sends; DELETE FROM sms_templates; UPDATE sms_settings SET provider='', sender='', key_enc=NULL, key_tail='', remind=0; DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'sm-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7);
let owner, office, teacher, am, pm, st = [], other;
const admit = async (batch, name, gphone) => (await (await post('/api/admit', { batch_id: batch, name_bn: name, gphone, adm_date: today }, office)).json()).id;
const ver = async (id) => (await (await get('/api/fees/student?id=' + id, office)).json()).student.ver;
const pay = async (id, amount) => post('/api/fees/pay', { student: id, amount, method: 'cash', ver: await ver(id) }, office);
const prev = async (b, h = office) => { const r = await post('/api/sms/preview', b, h); return [r.status, await r.json()]; };

test.before(async () => {
  clean();
  for (const [e, r] of [['sm-owner', 'owner'], ['sm-office', 'office'], ['sm-teacher', 'teacher']]) seed(e + '@example.test', r);
  [owner, office, teacher] = ['sm-owner', 'sm-office', 'sm-teacher'].map((e) => session(e + '@example.test'));
  const p = (await (await post('/api/program', { name: 'নিয়মিত', classes: ['3'] }, owner)).json()).id;
  am = (await (await post('/api/batch', { program_id: p, class: '3', name: 'সকাল' }, owner)).json()).id;
  pm = (await (await post('/api/batch', { program_id: p, class: '3', name: 'বিকাল' }, owner)).json()).id;
  st = [await admit(am, 'ক', '01711000001'), await admit(am, 'খ', '+8801811000002'), await admit(am, 'গ', '01711000003')];
  other = await admit(pm, 'ঘ', '01911000004');
  sql(`UPDATE students SET gphone = '12345', phone = '' WHERE id = ${st[2]}`); // an old record with a broken number
  await post('/api/fees/rate', { batch: am, from: M, amount: 500 }, owner); await post('/api/fees/rate', { batch: pm, from: M, amount: 300 }, owner);
  await pay(st[0], 500); await pay(st[1], 200);
});
test.after(clean);

test('access: owner and office write messages; teacher blocked; settings and reminders owner only; cross-site blocked', async () => {
  assert.equal((await get('/api/sms', teacher)).status, 403);
  assert.equal((await post('/api/sms/preview', { kind: 'custom', text: 'x', batches: [am] }, teacher)).status, 403);
  const o = await (await get('/api/sms', office)).json();
  assert.equal(o.live, false); assert.equal(o.settings.key, undefined, 'office sees no provider details');
  assert.equal((await post('/api/sms/settings', { provider: 'x', remind: false }, office)).status, 403);
  assert.equal((await post('/api/sms/remind', {}, office)).status, 403);
  assert.equal((await post('/api/sms/send', { kind: 'custom', text: 'x', batches: [am], confirm: 2 }, { ...owner, Origin: 'https://evil.example' })).status, 403);
});

test('due preview: only who owes, partial included, bad phone left out, Bangla segments; no everyone default', async () => {
  const [s0, e0] = await prev({ kind: 'due', text: 'x' }); assert.deepEqual([s0, e0.field], [400, 'batches']);
  const [, r] = await prev({ kind: 'due', text: 'SRS: {name} বকেয়া ৳{due} ({months} মাস)', batches: [am, pm] });
  assert.equal(r.n, 2); assert.deepEqual(r.skipped, ['গ']);
  assert.deepEqual(r.sample.map((m) => m.text), ['SRS: খ বকেয়া ৳৩০০ (১ মাস)', 'SRS: ঘ বকেয়া ৳৩০০ (১ মাস)']);
  assert.ok(r.sample.every((m) => m.phone.includes('•••')), 'phones masked in preview');
  const [, l] = await prev({ kind: 'custom', text: 'অ'.repeat(71), student: other });
  assert.deepEqual([l.n, l.segments], [1, 2]);
  const [, e] = await prev({ kind: 'custom', text: 'a'.repeat(160), student: other }); assert.equal(e.segments, 1);
  assert.equal((await prev({ kind: 'custom', text: 'x'.repeat(1001), student: other }))[1].field, 'text');
});

test('send = dry run only: count must match the preview; history lists every message', async () => {
  const b = { kind: 'custom', text: 'আগামীকাল ক্লাস বন্ধ, {name}।', batches: [am] };
  assert.equal((await post('/api/sms/send', { ...b, confirm: 5 }, office)).status, 409);
  const r = await (await post('/api/sms/send', { ...b, confirm: 2 }, office)).json();
  assert.deepEqual([r.status, r.n], ['dry_run', 2]);
  const h = await (await get('/api/sms', owner)).json(); assert.equal(h.history[0].status, 'dry_run');
  const d = await (await get('/api/sms/send?id=' + r.id, office)).json();
  assert.deepEqual(d.msgs.map((m) => [m.phone, m.status]), [['01711000001', 'dry_run'], ['01811000002', 'dry_run']]);
  assert.equal(sql("SELECT COUNT(*) AS n FROM audit WHERE action = 'sms_dry'")[0].n, 1);
});

test('exam result: all guardians or one, with total, GPA and merit; notice prefill uses its batches', async () => {
  const ex = await (await post('/api/exam/save', { batch: am, kind: 'weekly', name: 'সাপ্তাহিক ১', date: today, papers: [{ n: 'গণিত', m: 50 }, { n: 'বাংলা', m: 50 }] }, owner)).json();
  await post('/api/exam/marks', { id: ex.id, marks: [{ s: st[0], p: 0, v: 40 }, { s: st[0], p: 1, v: 45 }, { s: st[1], p: 0, v: 45 }, { s: st[1], p: 1, v: 45 }, { s: st[2], p: 0, v: 30 }] }, teacher);
  const tpl = (await (await get('/api/sms', office)).json()).templates.result;
  const [, all] = await prev({ kind: 'result', exam: ex.id, text: tpl });
  assert.equal(all.n, 2); assert.match(all.sample[0].text, /ক পেয়েছে ৮৫\/১০০, GPA ৫\.০০, মেধাক্রম ২/); assert.match(all.sample[1].text, /খ পেয়েছে ৯০\/১০০, GPA ৫\.০০, মেধাক্রম ১/);
  const [, one] = await prev({ kind: 'result', exam: ex.id, student: st[0], text: tpl }); assert.equal(one.n, 1);
  assert.equal((await prev({ kind: 'result', exam: ex.id, student: other, text: tpl }))[1].field, 'student');
  const n = await (await post('/api/notice/save', { kind: 'notice', date: today, title: 'ছুটি', body: 'কাল বন্ধ', sign: '', urgent: true, batches: [pm] }, office)).json();
  const [, nr] = await prev({ kind: 'notice', notice: n.id, batches: [pm], text: 'SRS নোটিশ: {title}। {body}' });
  assert.deepEqual([nr.n, nr.sample[0].text], [1, 'SRS নোটিশ: ছুটি। কাল বন্ধ']);
});

test('templates: edit and reset; settings: key sealed and masked, never returned', async () => {
  let r = await (await post('/api/sms/template', { key: 'due', body: 'নতুন {name}' }, office)).json(); assert.equal(r.templates.due, 'নতুন {name}');
  r = await (await post('/api/sms/template', { key: 'due', reset: true }, office)).json(); assert.match(r.templates.due, /বকেয়া/);
  assert.equal((await post('/api/sms/settings', { provider: 'P', sender: 'SRS', key: 'short' }, owner)).status, 400);
  const secret = 'TEST-KEY-abcdef123456';
  const s = await (await post('/api/sms/settings', { provider: 'Test provider', sender: 'SRSAcademy', key: secret, remind: false }, owner)).json();
  assert.equal(s.settings.key, '••••3456'); assert.ok(!JSON.stringify(s).includes(secret));
  const row = sql('SELECT key_enc FROM sms_settings')[0]; assert.ok(row.key_enc.startsWith('v1$') && !row.key_enc.includes(secret));
  assert.ok(!sql('SELECT target FROM audit').some((a) => (a.target || '').includes(secret)), 'key not in the audit log');
  const s2 = await (await post('/api/sms/settings', { provider: 'Test provider', sender: 'SRSAcademy', key: '', remind: true }, owner)).json();
  assert.deepEqual([s2.settings.key, s2.settings.remind], ['••••3456', true], 'blank key keeps the old one');
});

test('reminders: owe only (partial yes, paid no), once per day, no repeat', async () => {
  const a = await (await post('/api/sms/remind', {}, owner)).json();
  assert.deepEqual([a.status, a.n], ['dry_run', 2]); // খ (partial) and ঘ; ক paid; গ has no valid phone
  assert.deepEqual(a.skipped, ['গ']);
  const b = await (await post('/api/sms/remind', {}, owner)).json(); assert.equal(b.n, 0, 'no duplicate the same day');
  await pay(other, 300);
  sql('DELETE FROM sms_reminded');
  const c = await (await post('/api/sms/remind', {}, owner)).json(); assert.equal(c.n, 1, 'paid in full → skipped');
});
