// Step 13b: reports UI. Usage: node test/ui-report.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM expenses; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-rp-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-rp-owner@example.test', 'owner', 'হামজা'); seed('ui-rp-office@example.test', 'office', 'রুমানা'); seed('ui-rp-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0);
  INSERT INTO students (id,sid,batch_id,year,roll,adm_date,name_bn,guardian,gphone,school,created_at) VALUES ${names.map((n, i) => `(${i + 1},'SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','অভিভাবক ${i + 1}','0171100000${i + 1}','ঠাকুরগাঁও সরকারি বালক উচ্চ বিদ্যালয়',0)`).join(',')},
  (7,'SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','অভিভাবক','01711000009','',0)`);
const own = session('ui-rp-owner@example.test'), off = session('ui-rp-office@example.test'), tea = session('ui-rp-teacher@example.test');
const api = async (path, body, tok) => { const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Origin: B, Cookie: '__Host-srs_sid=' + tok }, body: body && JSON.stringify(body) }); return r.json(); };
await api('/api/fees/rate', { batch: 1, from: M, amount: 600 }, own); await api('/api/fees/rate', { batch: 2, from: M, amount: 800 }, own);
const pay = async (id, amount) => api('/api/fees/pay', { student: id, amount, method: id % 2 ? 'cash' : 'bank', ver: (await api('/api/fees/student?id=' + id, null, off)).student.ver }, off);
await pay(1, 600); await pay(2, 600); const r3 = await pay(3, 300); await pay(4, 600);
await api('/api/fees/void', { id: r3.id, reason: 'ভুল শিক্ষার্থী' }, own); await pay(3, 200);
await api('/api/expense', { category: 'rent', title: 'ঘর ভাড়া', amount: 3000, method: 'cash', bill_date: today }, own);
await api('/api/expense', { category: 'print', title: 'প্রশ্নপত্র ছাপা', amount: 450, method: 'bank', bill_date: today }, own);
const st = ['present', 'present', 'absent', 'late', 'leave', 'present'];
await api('/api/att/save', { batch: 1, date: today, marks: st.map((s, i) => ({ id: i + 1, status: s })) }, tea);
const ex = await api('/api/exam/save', { batch: 1, kind: 'weekly', name: 'সাপ্তাহিক পরীক্ষা ১', date: today, papers: [{ n: 'বাংলা ১ম পত্র', m: 50 }, { n: 'গণিত', m: 50 }] }, tea);
await api('/api/exam/marks', { id: ex.id, marks: [[1, 40, 45], [2, 45, 48], [3, 30, 33], [4, 42, 43], [5, 20, 25], [6, 45, 48]].flatMap(([s, a, b]) => [{ s, p: 0, v: a }, { s, p: 1, v: b }]) }, tea);

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  await p.evaluate(() => { window.print = () => {}; });
  return { ctx, p };
}
const toReports = async (p, w) => { if (w < 900) await p.click('.tiles [data-go=reports]'); else await p.click('.side [data-go=reports]'); await p.waitForSelector('.rptabs'); await p.waitForTimeout(300); };
const tab = async (p, k) => { await p.click(`.rptabs [data-rt=${k}]`); await p.waitForTimeout(400); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);
const pdf = async (p, name) => { await p.emulateMedia({ media: 'print' }); await p.pdf({ path: `${OUT}/${name}`, preferCSSPageSize: true, printBackground: true }); await p.emulateMedia({ media: 'screen' }); };

{ const { ctx, p } = await open(own, 1280, 'light');
  await toReports(p, 1280);
  ok('মালিক: চারটি রিপোর্ট', (await p.$$('.rptabs [data-rt]')).length === 4);
  await p.waitForSelector('#rpmain .rpsum');
  const m = await txt(p, '#rpmain');
  ok('আয়-খরচ: মোট আয় ২,০০০ (বাতিল বাদে)', m.includes('৳২,০০০') && !m.includes('৳২,৩০০'));
  ok('খরচ খাতভিত্তিক (ভাড়া, প্রিন্টিং) ও নিট', m.includes('ভাড়া') && m.includes('প্রিন্টিং') && m.includes('৳৩,৪৫০') && m.includes('নিট: −৳১,৪৫০'));
  ok('খাতায় বাতিল রসিদ নেই', (await p.$$('#rpmain .rptab tr')).length === 1 + 4 + 2);
  await p.screenshot({ path: `${OUT}/report-money-1280-light.png`, fullPage: true });
  await p.click('#rpgo'); ok('প্রিন্ট শিটে ব্যান্ড ও পরিচালক', !!(await p.$('#rpprint .rsheet .band')) && (await txt(p, '#rpprint')).includes('মো. সারওয়ারে খোদা'));
  await pdf(p, 'report-money.pdf');
  await tab(p, 'dues'); await p.waitForSelector('#rpmain .rptab');
  const d = await txt(p, '#rpmain');
  ok('বকেয়া: ৪ জন, মোট ২,৪০০', /৪ জন · মোট ৳২,৪০০/.test(d));
  ok('বকেয়ায় অভিভাবকের ফোন ও আংশিক বকেয়া', d.includes('01711000003') && d.includes('৳৪০০') && !d.includes('01711000001'));
  ok('নামের HTML লেখা হিসেবেই', d.includes('রাকিব <b>ইসলাম</b>') && !(await p.$('#rpmain td b')));
  await p.selectOption('#rpb', '2'); await p.waitForTimeout(400);
  ok('ব্যাচ বাছলে শুধু সেই ব্যাচ', (await txt(p, '#rpmain')).includes('লামিয়া') && !(await txt(p, '#rpmain')).includes('মিম'));
  await p.selectOption('#rpb', '0'); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/report-dues-1280-light.png`, fullPage: true });
  await p.click('#rpgo'); await pdf(p, 'report-dues.pdf');
  await tab(p, 'att');
  ok('হাজিরা: ব্যাচ না বাছলে খালি', (await txt(p, '#rpmain')).trim() === '');
  await p.selectOption('#rpb', '1'); await p.waitForSelector('#rpmain .rpatt');
  const a = await txt(p, '#rpmain .rpatt');
  ok('হাজিরা গ্রিড: P, A, L, ছুটি ও শতাংশ', (await p.$$('#rpmain .rpatt td.absent')).length === 1 && (await p.$$('#rpmain .rpatt td.leave')).length === 1 && a.includes('১০০%') && a.includes('০%'));
  await p.screenshot({ path: `${OUT}/report-att-1280-light.png`, fullPage: true });
  await p.click('#rpgo'); await pdf(p, 'report-att.pdf');
  await tab(p, 'student');
  await p.fill('#rpq', 'তানভীর'); await p.click('#rpf button'); await p.waitForSelector('#rpmain [data-id]');
  await p.click('#rpmain [data-id]'); await p.waitForSelector('#rpmain .rpstu');
  const s = await txt(p, '#rpmain .rpstu');
  ok('ইতিহাস: পরিচিতি, অভিভাবক, স্কুল', s.includes('SRS-' + yy + '-B01-003') && s.includes('অভিভাবক 3') && s.includes('ঠাকুরগাঁও সরকারি'));
  ok('ইতিহাস: বাতিল রসিদ কারণসহ চিহ্নিত', (await p.$$('#rpmain tr.void')).length === 1 && s.includes('ভুল শিক্ষার্থী'));
  ok('ইতিহাস: এখন বকেয়া ৪০০', /এখনবকেয়া৳৪০০/.test(s.replace(/\s+/g, '')));
  ok('ইতিহাস: হাজিরা মাসভিত্তিক (অনুপস্থিত ১, ০%)', s.includes('০%'));
  ok('ইতিহাস: পরীক্ষা ৬৩/১০০, মেধাক্রম ৫', /৬৩\s*\/\s*১০০/.test(s) && (await p.$$eval('#rpmain .rpstu .rptab', (x) => x.at(-1).querySelector('tr:last-child td:last-child').textContent)) === '৫');
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/report-student-1280-light.png`, fullPage: true });
  await p.click('#rpgo'); await pdf(p, 'report-student.pdf');
  await p.click('#rpback'); await p.waitForSelector('#rpmain [data-id]');
  ok('← অন্য শিক্ষার্থী: খোঁজের ফল আবার', (await p.$$('#rpmain [data-id]')).length === 1);
  await ctx.close(); }

{ const { ctx, p } = await open(off, 390, 'dark');
  await toReports(p, 390);
  ok('অফিস: আয়-খরচ নেই, তিনটি রিপোর্ট', (await p.$$('.rptabs [data-rt]')).length === 3 && !(await p.$('[data-rt=money]')));
  await p.waitForSelector('#rpmain .rptab');
  ok('৩৯০ ডার্ক: স্ক্রল নেই (টেবিল নিজের ভেতরে স্ক্রল)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/report-dues-390-dark.png`, fullPage: true });
  await ctx.close(); }

{ const { ctx, p } = await open(tea, 390, 'light');
  await toReports(p, 390);
  ok('শিক্ষক: শুধু হাজিরা রিপোর্ট', (await p.$$('.rptabs [data-rt]')).length === 1);
  await p.selectOption('#rpb', '1'); await p.waitForSelector('#rpmain .rpatt');
  ok('শিক্ষক: হাজিরা গ্রিডে ৬ জন', (await p.$$('#rpmain .rpatt tr')).length === 7);
  ok('৩৯০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/report-att-390-teacher.png`, fullPage: true });
  await ctx.close(); }

await browser.close(); clean();
ok('কনসোল/নেটওয়ার্ক ত্রুটি নেই', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
