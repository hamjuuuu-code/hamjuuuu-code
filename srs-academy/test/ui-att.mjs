// Step 9: batch page + student attendance UI. Usage: node test/ui-att.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-at-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-at-owner@example.test', 'owner', 'হামজা'); seed('ui-at-office@example.test', 'office', 'রুমানা'); seed('ui-at-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0),(2,'বৃত্তি প্রস্তুতি','["5"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'3','বিকাল',0),(3,1,'8','সকাল',0),(4,2,'5','সন্ধ্যা',0);
  INSERT INTO students (sid,batch_id,year,roll,adm_date,name_bn,gphone,created_at) VALUES ${names.map((n, i) => `('SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','01711000000',0)`).join(',')},
  ('SRS-${yy}-B02-001',2,${Y},1,'${today}','ফাহিম','01711000000',0),('SRS-${yy}-B03-001',3,${Y},1,'${today}','লামিয়া','01711000000',0),('SRS-${yy}-B04-001',4,${Y},1,'${today}','সাকিব','01711000000',0)`);
const own = session('ui-at-owner@example.test'), off = session('ui-at-office@example.test'), tea = session('ui-at-teacher@example.test');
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

// Teacher, phone: take attendance → save → lock → read-only
{ const { ctx, p } = await open(tea, 375, 'light');
  await go(p, 'attend', 375); await p.waitForSelector('#atmain .srow');
  ok('শিক্ষক: সব ব্যাচ দেখা যায় (৪টা)', (await p.$$('#atmain .srow')).length === 4);
  await p.screenshot({ path: `${OUT}/att-list-375-light.png` });
  await p.click('#atmain .srow:first-child .btn'); await p.waitForSelector('.alist li');
  ok('রো ঠিক: ৬ জন, নাম HTML হিসেবে নয়', (await p.$$('.alist li')).length === 6 && (await txt(p, '.alist')).includes('<b>ইসলাম</b>'));
  await p.click('.alist li:nth-child(2) .ach.absent'); await p.click('.alist li:nth-child(4) .ach.late');
  await p.click('#aall');
  ok('বাকি সবাই উপস্থিত: ৬/৬', (await txt(p, '#acount')).includes('বাকি ০'));
  ok('উপরে উপস্থিত ৫ · অনুপস্থিত ১', /উপস্থিত ৫.*অনুপস্থিত ১/.test(await txt(p, '#atally')));
  ok('৩৭৫px স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/att-take-375-light.png`, fullPage: true });
  await p.click('#asave'); await p.waitForSelector('#areason');
  ok('সংরক্ষণ হয়েছে (টোস্ট)', (await txt(p, '#toast')).includes('সংরক্ষিত'));
  await p.click('.alist li:nth-child(2) .ach.present'); await p.click('#asave'); await p.waitForTimeout(300);
  ok('কারণ ছাড়া বদল আটকায়', (await txt(p, '#aerr')).includes('কারণ'));
  await p.fill('#areason', 'দেরিতে এসেছিল'); await p.click('#asave'); await p.waitForTimeout(500);
  ok('কারণসহ বদল → ইতিহাসে ১', (await txt(p, '.ahist summary')).includes('(১)'));
  await p.click('#alock'); ok('লক: প্রথম চাপে নিশ্চিত চায়', (await txt(p, '#alock')).includes('নিশ্চিত')); await p.click('#alock'); await p.waitForSelector('.note.warn');
  ok('লকের পর শিক্ষক শুধু দেখতে পারেন', !(await p.$('.ach')) && !(await p.$('#asave')));
  await p.click('.ahist summary'); await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}/att-locked-375-light.png`, fullPage: true });
  await p.click('#aback'); await p.waitForSelector('#atmain .srow');
  ok('তালিকায় "লক করা" + উপস্থিত ৬ · অনুপস্থিত ০', /লক করা.*উপস্থিত ৬.*অনুপস্থিত ০/.test(await txt(p, '#atmain .srow:first-child')));
  await p.screenshot({ path: `${OUT}/att-list-done-375-light.png` });
  await go(p, 'routine', 375); await p.waitForSelector('#bmain .srow');
  await p.click('#bmain .srow:first-of-type [data-ros]'); await p.waitForSelector('.rlist li');
  ok('শিক্ষক: তালিকায় SRS ID নেই', !(await txt(p, '.rlist')).includes('SRS-'));
  await go(p, 'home', 375); await p.waitForSelector('#stats .st');
  ok('ড্যাশবোর্ডে আজ উপস্থিত ১০০%', /১০০%/.test(await txt(p, '#stats')) && (await txt(p, '#stats')).includes('১/৪'));
  await p.screenshot({ path: `${OUT}/att-dash-375-light.png` });
  await ctx.close(); }

// Teacher dark phone + 320
for (const [w, s] of [[375, 'dark'], [320, 'light']]) { const { ctx, p } = await open(tea, w, s);
  await go(p, 'attend', w); await p.waitForSelector('#atmain .srow'); await p.click('#atmain .srow:nth-child(2) .btn'); await p.waitForSelector('.alist li');
  await p.click('.alist li:first-child .ach.present');
  ok(`${w}${s}: স্ক্রল নেই`, await noScroll(p));
  await p.screenshot({ path: `${OUT}/att-take-${w}-${s}.png`, fullPage: true }); await ctx.close(); }

// Owner desktop light/dark: correct a locked day with a reason
for (const s of ['light', 'dark']) { const { ctx, p } = await open(own, 1280, s);
  await go(p, 'attend', 1280); await p.waitForSelector('#atmain .srow'); await p.click('#atmain .srow:first-child .btn'); await p.waitForSelector('.alist li');
  ok(`মালিক ${s}: লক করা দিনেও বদলাতে পারেন`, !!(await p.$('.ach')) && (await txt(p, '.note')).includes('কারণ'));
  if (s === 'light') { await p.click('.alist li:nth-child(3) .ach.leave'); await p.fill('#areason', 'অভিভাবক ছুটি চেয়েছিলেন'); await p.click('#asave'); await p.waitForTimeout(500);
    ok('মালিকের সংশোধন ইতিহাসে (২)', (await txt(p, '.ahist summary')).includes('(২)')); }
  await p.click('.ahist summary'); await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}/att-owner-1280-${s}.png` });
  await go(p, 'routine', 1280); await p.waitForSelector('#bmain .srow'); await p.click('#bmain .srow:first-of-type [data-ros]'); await p.waitForSelector('.rlist li');
  await p.screenshot({ path: `${OUT}/batches-1280-${s}.png` }); await ctx.close(); }

// Office: batches only (no attendance), roster search with SRS ID
{ const { ctx, p } = await open(off, 375, 'light');
  ok('অফিস: হাজিরা মেনু নেই', !(await p.$('.bnav [data-go=attend]')));
  await p.click('.tile[data-go=routine]'); await p.waitForSelector('#bmain .srow');
  ok('অফিস: হাজিরা বোতাম নেই', !(await p.$('#bmain [data-att]')));
  await p.click('#bmain .srow:first-of-type [data-ros]'); await p.waitForSelector('.rlist li');
  await p.fill('.ros input', 'B01-003'); await p.waitForTimeout(100);
  ok('অফিস: SRS ID দিয়ে খোঁজা', (await p.$$eval('.rlist li', (l) => l.filter((x) => !x.hidden).length)) === 1);
  await p.fill('.ros input', 'আক্তার'); await p.waitForTimeout(100);
  ok('অফিস: নাম দিয়ে খোঁজা (২)', (await p.$$eval('.rlist li', (l) => l.filter((x) => !x.hidden).length)) === 2);
  ok('অফিস ৩৭৫: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/batches-375-light.png`, fullPage: true });
  await p.fill('.ros input', ''); await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}/batches-375-dark.png`, fullPage: true });
  const r = await p.evaluate(async () => (await fetch('/api/att?batch=1&date=' + new Date().toISOString().slice(0, 10))).status);
  ok('অফিস সরাসরি /api/att চাইলে 403', r === 403); errs.splice(errs.findIndex((e) => e.includes('/api/att')), 1);
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
