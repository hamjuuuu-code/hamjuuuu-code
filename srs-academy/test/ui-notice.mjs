// Step 13a: notice pad UI. Usage: node test/ui-notice.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM notices; DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-nt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-nt-owner@example.test', 'owner', 'হামজা'); seed('ui-nt-office@example.test', 'office', 'রুমানা'); seed('ui-nt-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0),(2,'বৃত্তি প্রস্তুতি','["5"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'3','বিকাল',0),(3,1,'8','সকাল',0),(4,2,'5','সন্ধ্যা',0);
  INSERT INTO students (sid,batch_id,year,roll,adm_date,name_bn,gphone,created_at) VALUES ${names.map((n, i) => `('SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','01711000000',0)`).join(',')},
  ('SRS-${yy}-B02-001',2,${Y},1,'${today}','ফাহিম','01711000000',0),('SRS-${yy}-B03-001',3,${Y},1,'${today}','লামিয়া','01711000000',0),('SRS-${yy}-B04-001',4,${Y},1,'${today}','সাকিব','01711000000',0)`);
const own = session('ui-nt-owner@example.test'), off = session('ui-nt-office@example.test'), tea = session('ui-nt-teacher@example.test');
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

const pdf = async (p, name) => { await p.emulateMedia({ media: 'print' }); await p.pdf({ path: `${OUT}/${name}`, preferCSSPageSize: true, printBackground: true }); await p.emulateMedia({ media: 'screen' }); };

{ const { ctx, p } = await open(off, 1280, 'light');
  await go(p, 'notice', 1280); await p.waitForSelector('#ntmain .ntlist');
  ok('অফিস: নোটিশ নেই বার্তা', /এখনো কোনো নোটিশ নেই/.test(await txt(p, '.ntlist')));
  await p.click('#ntnew'); await p.waitForSelector('#ntt');
  await p.click('#ntsave'); await p.waitForTimeout(150);
  ok('খালি শিরোনামে প্যাডের নিচে বার্তা', /শিরোনাম লিখুন/.test(await txt(p, '#ntt-e')));
  await p.click('#ntt'); await p.keyboard.type('শীতকালীন ছুটির নোটিশ');
  await p.click('#ntb'); await p.keyboard.type('আগামী সপ্তাহে ক্লাস বন্ধ থাকবে।'); await p.keyboard.press('Enter'); await p.keyboard.type('বিস্তারিত অফিস থেকে জেনে নিন। <b>x</b>');
  await p.check('#nturg'); await p.check('#ntbs .chip:nth-child(1) input'); await p.waitForTimeout(100);
  ok('জরুরি হলে প্যাডে সিল আর ব্যাচের নাম', !!(await p.$('.npad .urg')) && /সকাল/.test(await txt(p, '.npad .to')) && /শীতকালীন/.test(await txt(p, '#ntt')));
  await p.click('#ntsave'); await p.waitForFunction(() => /SRS\/নোটিশ\//.test(document.querySelector('.npad .meta').textContent));
  ok('সংরক্ষণে সূত্র নম্বর বসে (…/০১)', /\/০১/.test(await txt(p, '.npad .meta')));
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/notice-edit-1280-light.png`, fullPage: true });
  await p.evaluate(() => { window.print = () => {}; }); await p.click('#ntpr'); await p.waitForTimeout(100);
  ok('প্রিন্টে লাইন ভাঙা থাকে, HTML লেখা হিসেবে', (await p.$eval('#ntprint .nt-b', (x) => x.textContent)).includes('\n') && (await p.$$('#ntprint .nt-b b')).length === 0);
  ok('ছোট নোটিশ অর্ধেক A4-এ প্রিন্ট হয়', await p.$eval('#ntprint .npad', (x) => x.classList.contains('half')));
  await pdf(p, 'notice.pdf');
  await p.click('#ntb'); await p.keyboard.press('End'); for (let i = 0; i < 25; i++) { await p.keyboard.press('Enter'); await p.keyboard.type('আরও একটি লাইন।'); }
  await p.click('#ntpr'); await p.waitForTimeout(100);
  ok('লম্বা নোটিশ পুরো A4-এ', !(await p.$eval('#ntprint .npad', (x) => x.classList.contains('half'))));
  await pdf(p, 'notice-long.pdf');
  await p.click('#ntback'); await p.waitForSelector('.ntlist .srow');
  ok('তালিকায় জরুরি চিহ্ন', /জরুরি/.test(await txt(p, '.ntlist')));
  ok('অফিস: মুছুন বোতাম নেই', !(await p.$('#ntdel')));
  await ctx.close(); }

{ const { ctx, p } = await open(tea, 375, 'dark');
  await p.click('.tile[data-go=notice]'); await p.waitForSelector('.ntlist .srow'); await p.click('.ntlist .srow .btn'); await p.waitForSelector('.npad');
  ok('শিক্ষক: পড়া যায়, বদলানো যায় না', (await p.$$('.npad [contenteditable]')).length === 0 && !(await p.$('#ntsave')) && !!(await p.$('#ntpr')));
  ok('৩৭৫: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/notice-375-dark.png`, fullPage: true });
  await ctx.close(); }

{ const { ctx, p } = await open(own, 1280, 'light');
  await go(p, 'notice', 1280); await p.waitForSelector('.ntlist .srow'); await p.click('.ntlist .srow .btn'); await p.waitForSelector('#ntdel');
  await p.click('#ntdel'); ok('মুছতে দ্বিতীয়বার চাপ লাগে', /নিশ্চিত/.test(await txt(p, '#ntdel')));
  await p.click('#ntdel'); await p.waitForSelector('.ntlist'); await p.waitForTimeout(200);
  ok('মালিক মুছলে তালিকা খালি', /এখনো কোনো নোটিশ নেই/.test(await txt(p, '.ntlist')));
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
