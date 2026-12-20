// Step 12: exams, marks grid, merit, prints, monthly card. Usage: node test/ui-exam.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-ex-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-ex-owner@example.test', 'owner', 'হামজা'); seed('ui-ex-office@example.test', 'office', 'রুমানা'); seed('ui-ex-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0),(2,'বৃত্তি প্রস্তুতি','["5"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'3','বিকাল',0),(3,1,'8','সকাল',0),(4,2,'5','সন্ধ্যা',0);
  INSERT INTO students (sid,batch_id,year,roll,adm_date,name_bn,gphone,created_at) VALUES ${names.map((n, i) => `('SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','01711000000',0)`).join(',')},
  ('SRS-${yy}-B02-001',2,${Y},1,'${today}','ফাহিম','01711000000',0),('SRS-${yy}-B03-001',3,${Y},1,'${today}','লামিয়া','01711000000',0),('SRS-${yy}-B04-001',4,${Y},1,'${today}','সাকিব','01711000000',0)`);
const own = session('ui-ex-owner@example.test'), off = session('ui-ex-office@example.test'), tea = session('ui-ex-teacher@example.test');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  return { ctx, p };
}
const go = async (p, k, w) => { await p.click(w < 900 ? `.bnav [data-go=${k}]` : `.side [data-go=${k}]`); await p.waitForTimeout(400); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);

const stubPrint = (p) => p.evaluate(() => { window.print = () => {}; });
const pdf = async (p, name) => { await p.emulateMedia({ media: 'print' }); await p.pdf({ path: `${OUT}/${name}`, preferCSSPageSize: true, printBackground: true }); await p.emulateMedia({ media: 'screen' }); };
const mark = (p, roll, paper, v) => p.fill(`.mtab tbody tr:nth-child(${roll}) .mk[data-p="${paper}"]`, v);
const rk = (p) => p.$$eval('.mtab tbody tr .rk', (l) => l.map((x) => x.textContent.trim()));

{ const { ctx, p } = await open(own, 1280, 'light');
  await go(p, 'exams', 1280); await p.waitForSelector('#exb');
  ok('মালিক: পরীক্ষা নেই বার্তা', /এখনো কোনো পরীক্ষা নেই/.test(await txt(p, '#exbody')));
  await p.click('#exnew'); await p.waitForSelector('#exf');
  await p.selectOption('#exf select[name=kind]', 'monthly'); await p.fill('#exf input[name=name]', 'মাসিক পরীক্ষা, ডিসেম্বর');
  await p.fill('.plist li:nth-child(1) [name=pn]', 'বাংলা ১ম পত্র'); await p.fill('.plist li:nth-child(1) [name=pm]', '৫০');
  await p.click('#exaddp'); await p.fill('.plist li:nth-child(2) [name=pn]', 'English 1st Paper'); await p.fill('.plist li:nth-child(2) [name=pm]', '0');
  await p.click('#exf .btn.p:last-child'); await p.waitForTimeout(200);
  ok('ভুল পূর্ণ নম্বরে বার্তা, লেখা থাকে', /পূর্ণ নম্বর/.test(await txt(p, '#exferr')) && (await p.inputValue('.plist li:nth-child(2) [name=pn]')) === 'English 1st Paper');
  await p.fill('.plist li:nth-child(2) [name=pm]', '50');
  await p.screenshot({ path: `${OUT}/exam-new-1280-light.png`, fullPage: true });
  await p.click('#exf .btn.p:last-child'); await p.waitForSelector('.mtab');
  ok('পরীক্ষা খুলল: ৬ জন শিক্ষার্থী', (await p.$$('.mtab tbody tr')).length === 6);
  // rolls 1..6: 85, 85 (tie), 60, absent, blank, 100
  for (const [r, a, b] of [[1, '45', '40'], [2, '৪০', '৪৫'], [3, '30', '30'], [4, 'A', '40'], [6, '50', '50']]) { await mark(p, r, 0, a); await mark(p, r, 1, b); }
  await mark(p, 5, 0, '20');
  const live = await rk(p);
  ok(`মেধাক্রম নিজে বসে, সমান নম্বরে একই স্থান (${live.join(',')})`, live[0] === '২' && live[1] === '২' && live[2] === '৪' && live[5] === '১');
  ok('অনুপস্থিত বা খালি হলে অসম্পূর্ণ', live[3] === 'অসম্পূর্ণ' && live[4] === 'অসম্পূর্ণ');
  await mark(p, 3, 1, '60'); await p.click('#exsave'); await p.waitForTimeout(200);
  ok('৫০-এর বেশি নম্বরে বার্তা, লেখা মোছে না', /রোল ০০৩/.test(await txt(p, '#exerr')) && (await p.inputValue('.mtab tbody tr:nth-child(3) .mk[data-p="1"]')) === '60');
  await mark(p, 3, 1, '30'); await p.click('#exsave'); await p.waitForFunction(() => !document.getElementById('exerr')?.textContent && document.querySelector('.mtab'));
  await p.waitForTimeout(400);
  await p.reload(); await p.waitForSelector('#stats .st'); await go(p, 'exams', 1280); await p.waitForSelector('#exbody .srow'); await p.click('#exbody [data-open]'); await p.waitForSelector('.mtab');
  ok('রিলোডের পরেও নম্বর থাকে', (await p.inputValue('.mtab tbody tr:nth-child(4) .mk[data-p="0"]')) === 'A' && (await rk(p))[5] === '১');
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/exam-marks-1280-light.png`, fullPage: true });
  await stubPrint(p);
  await p.click('#excards'); await p.waitForTimeout(150);
  ok('এক চাপে পুরো ব্যাচের কার্ড (৬টা পাতা)', (await p.$$('#exprint .rpad')).length === 6 && /অনুমোদিত স্বাক্ষর/.test(await txt(p, '#exprint')));
  ok('কার্ডে HTML নাম লেখা হিসেবে', (await p.$$('#exprint b b')).length === 0 && /<b>ইসলাম<\/b>/.test(await txt(p, '#exprint')));
  await pdf(p, 'exam-cards.pdf');
  await p.click('#exsheet'); await p.waitForTimeout(150);
  ok('রেজাল্ট শিটে সবাই আর দুই পরিচালক', (await p.$$('#exprint .rsheet tr')).length === 7 && (await p.$$('#exprint .dirs div')).length === 2);
  await pdf(p, 'exam-sheet.pdf');
  await p.click('#exlock'); await p.waitForSelector('.exhead .note');
  ok('মালিক লক করলে নোট দেখায়, মালিক এখনো বদলাতে পারে', !(await p.$eval('.mk', (x) => x.disabled)));
  await ctx.close(); }

// Teacher, phone, dark: locked marks are read-only; monthly cards
{ const { ctx, p } = await open(tea, 375, 'dark');
  await p.click('.bnav [data-go=marks]'); await p.waitForSelector('#exbody .srow'); await p.click('#exbody [data-open]'); await p.waitForSelector('.mtab');
  ok('শিক্ষক: লক করা ফলেও বদলাতে ও লক খুলতে পারে', !(await p.$eval('.mk', (x) => x.disabled)) && !!(await p.$('#exsave')) && /লক খুলুন/.test(await txt(p, '#exlock')));
  ok('৩৭৫: পাতায় আড়াআড়ি স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/exam-375-dark.png`, fullPage: true });
  await p.click('#exback'); await p.click('.bnav [data-go=home]'); await p.waitForSelector('#stats .st'); await p.click('.tile[data-go=monthly]'); await p.waitForSelector('.mclist li');
  ok('মাসিক কার্ড: ৬ জন, মেধাক্রম দেখায়', (await p.$$('.mclist li')).length === 6 && /মেধাক্রম/.test(await txt(p, '.mclist')));
  await stubPrint(p); await p.click('#mcall'); await p.waitForTimeout(150);
  ok('সবার মাসিক কার্ড প্রিন্ট (৬ পাতা)', (await p.$$('#exprint .rpad')).length === 6);
  await pdf(p, 'monthly-cards.pdf');
  ok('৩৭৫: মাসিক পাতায় স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/monthly-375-dark.png`, fullPage: true });
  await ctx.close(); }

// Office, phone: exams tile; can add an exam and enter marks, cannot lock
{ const { ctx, p } = await open(off, 375, 'light');
  await p.click('.tile[data-go=exams]'); await p.waitForSelector('#exbody .srow');
  ok('অফিস: পরীক্ষা দেখা যায়, নতুন পরীক্ষা বোতাম আছে', !!(await p.$('#exnew')));
  await p.click('#exnew'); await p.waitForSelector('#exf'); await p.fill('.plist li:nth-child(1) [name=pn]', 'গণিত'); await p.click('#exf .btn.p:last-child'); await p.waitForSelector('.mtab');
  await mark(p, 1, 0, '35'); await p.click('#exsave'); await p.waitForTimeout(600);
  ok('অফিস: নম্বর দিতে পারে', (await p.inputValue('.mtab tbody tr:nth-child(1) .mk')) === '৩৫');
  await p.click('#exlock'); await p.waitForSelector('.exhead .note');
  ok('অফিস লক করতে ও খুলতে পারে', /লক খুলুন/.test(await txt(p, '#exlock'))); await p.click('#exlock'); await p.waitForFunction(() => /লক করুন/.test(document.getElementById('exlock')?.textContent || ''));
  ok('অফিস ৩৭৫: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/exam-office-375-light.png`, fullPage: true });
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
