// Step 16: integrated QA sweep — every built screen for every role at 320/390/768/1280 px, light and dark:
// no sideways scroll, no console/CSP errors, axe accessibility (WCAG 2 A/AA), plus keyboard and slow-network checks.
// Usage: node test/ui-qa.mjs <shots dir> [axe.min.js path] (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
const B = 'http://localhost:8787', OUT = process.argv[2], AXE = process.argv[3] || `${process.env.HOME}/tools/node_modules/axe-core/axe.min.js`;
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM sms_reminded; DELETE FROM sms_msgs; DELETE FROM sms_sends; DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM expenses; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-qa-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-qa-owner@example.test', 'owner', 'হামজা'); seed('ui-qa-office@example.test', 'office', 'রুমানা'); seed('ui-qa-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'মোহাম্মদ রাকিবুল ইসলাম চৌধুরী', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0),(2,'বৃত্তি প্রস্তুতি (জেলা স্কুল ও সরকারি বালিকা)','["5"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0),(3,2,'5','সন্ধ্যা (বিশেষ)',0);
  INSERT INTO students (id,sid,batch_id,year,roll,adm_date,name_bn,name_en,guardian,gphone,school,created_at) VALUES ${names.map((n, i) => `(${i + 1},'SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','Student ${i + 1}','অভিভাবক ${i + 1}','0171100000${i + 1}','ঠাকুরগাঁও সরকারি বালক উচ্চ বিদ্যালয়',0)`).join(',')},
  (7,'SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','','অভিভাবক','01711000009','',0),(8,'SRS-${yy}-B03-001',3,${Y},1,'${today}','সাকিব','','অভিভাবক','01711000008','',0)`);
const own = session('ui-qa-owner@example.test'), off = session('ui-qa-office@example.test'), tea = session('ui-qa-teacher@example.test');
const api = async (path, body, tok) => { const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Origin: B, Cookie: '__Host-srs_sid=' + tok }, body: body && JSON.stringify(body) }); return r.json(); };
await api('/api/fees/rate', { batch: 1, from: M, amount: 600 }, own);
for (const id of [1, 2, 3]) await api('/api/fees/pay', { student: id, amount: id === 3 ? 300 : 600, method: 'cash', ver: (await api('/api/fees/student?id=' + id, null, off)).student.ver }, off);
await api('/api/expense', { category: 'rent', title: 'ঘর ভাড়া', amount: 3000, method: 'cash', bill_date: today }, own);
await api('/api/expense', { category: 'print', title: 'প্রশ্ন ছাপা', amount: 200, method: 'cash', bill_date: today }, off);
await api('/api/att/save', { batch: 1, date: today, marks: ['present', 'absent', 'late', 'leave', 'present', 'present'].map((s, i) => ({ id: i + 1, status: s })) }, tea);
const ex = await api('/api/exam/save', { batch: 1, kind: 'weekly', name: 'সাপ্তাহিক ১', date: today, papers: [{ n: 'বাংলা ১ম পত্র', m: 50 }, { n: 'English 1st Paper', m: 50 }] }, tea);
await api('/api/exam/marks', { id: ex.id, marks: [1, 2, 3, 4, 5].flatMap((s) => [{ s, p: 0, v: 30 + s }, { s, p: 1, v: 40 - s }]) }, tea);
await api('/api/notice/save', { kind: 'notice', date: today, title: 'শীতকালীন ছুটি', body: 'আগামী সপ্তাহে ক্লাস বন্ধ থাকবে।', sign: '', urgent: true, batches: [1] }, off);
await api('/api/sms/send', { kind: 'custom', text: 'কাল ক্লাস বন্ধ', batches: [2], confirm: 1 }, off);

const SCREENS = {
  owner: ['dash', 'students', 'teachers', 'admit', 'print', 'fees', 'receipts', 'bills', 'accounts', 'attend', 'batches', 'exams', 'reports', 'notices', 'sms', 'backup', 'staff', 'audit'],
  office: ['dash', 'students', 'teachers', 'admit', 'fees', 'receipts', 'bills', 'batches', 'exams', 'reports', 'notices', 'sms'],
  teacher: ['dash', 'attend', 'batches', 'exams', 'monthly', 'reports', 'notices'],
};
const TOK = { owner: own, office: off, teacher: tea };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = [], axeFound = new Map(); const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
const axeSrc = existsSync(AXE) ? readFileSync(AXE, 'utf8') : null;
let checked = 0;
for (const role of Object.keys(SCREENS)) for (const [w, scheme] of [[320, 'light'], [390, 'dark'], [768, 'light'], [1280, 'dark'], [1280, 'light']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, colorScheme: scheme, deviceScaleFactor: 1, bypassCSP: !!axeSrc && (w === 390 || w === 1280) });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: TOK[role], domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(), tag = `${role} ${w} ${scheme}`;
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${tag}: ${m.text()}`)); p.on('pageerror', (e) => errs.push(`${tag}: ${e.message}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && errs.push(`${tag}: ${r.status()} ${r.url()}`));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready);
  const wide = [];
  for (const s of SCREENS[role]) {
    await p.evaluate((k) => { show(k); scrollTo(0, 0); }, s); await p.waitForTimeout(500);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide.push(s);
    if (axeSrc && (w === 390 || w === 1280)) {
      if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: axeSrc });
      const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] })).violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ') })));
      for (const x of v) { const k = `${x.id} (${x.impact}) · ${s} · ${scheme}`; if (!axeFound.has(k)) axeFound.set(k, `${x.n} × ${x.t}`); }
    }
    checked++;
  }
  ok(`${tag}: সব স্ক্রিনে পাশে স্ক্রল নেই${wide.length ? ' → ' + wide.join(', ') : ''}`, !wide.length);
  if (w === 390 && role === 'owner') { await p.evaluate(() => show('dash')); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/qa-owner-390-dark.png`, fullPage: true }); }
  await ctx.close();
}
// keyboard: the dashboard can be used without a mouse (skip to actions, visible focus)
{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: off, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(); await p.goto(B); await p.waitForSelector('#stats .st');
  let reached = false, focusOk = true;
  for (let i = 0; i < 40 && !reached; i++) { await p.keyboard.press('Tab');
    const f = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { go: e.dataset?.go || '', ring: cs.outlineStyle !== 'none' || cs.boxShadow !== 'none' }; });
    if (!f.ring) focusOk = false; if (f.go === 'collect') reached = true; }
  ok('কিবোর্ড: Tab দিয়ে "টাকা নিন" পর্যন্ত যাওয়া যায়, ফোকাস দেখা যায়', reached && focusOk);
  await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  ok('কিবোর্ড: Enter চাপলে টাকা নিন খোলে', await p.evaluate(() => screen === 'fees'));
  await ctx.close(); }
// slow network (≈3G: +1.5 s on every API call): loading spinner shows, then data, no errors
{ const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: off, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(); await p.route('**/api/**', async (r) => { await new Promise((z) => setTimeout(z, 1500)); await r.continue(); });
  await p.goto(B); await p.waitForSelector('#stats .st', { timeout: 20000 });
  await p.evaluate(() => show('fees')); await p.waitForTimeout(300);
  const spin = await p.isVisible('#fmain .spin');
  await p.waitForSelector('#fmain .srow', { timeout: 20000 });
  ok('ধীর নেটওয়ার্ক: আগে লোডিং চিহ্ন, পরে তালিকা', spin);
  await ctx.close(); }
await browser.close(); clean();
ok(`কনসোল/CSP/নেটওয়ার্ক ত্রুটি নেই (${checked}টি স্ক্রিন-দেখা)`, errs.length === 0);
ok(`axe অ্যাক্সেসিবিলিটি (WCAG 2 A/AA): গুরুতর সমস্যা নেই${axeSrc ? '' : ' — axe পাওয়া যায়নি'}`, !!axeSrc && ![...axeFound.keys()].some((k) => /\((critical|serious)\)/.test(k)));
console.log(res.join('\n')); if (errs.length) console.log(errs.slice(0, 20).join('\n'));
if (axeFound.size) console.log('axe:\n' + [...axeFound].map(([k, v]) => `  ${k}: ${v}`).join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
