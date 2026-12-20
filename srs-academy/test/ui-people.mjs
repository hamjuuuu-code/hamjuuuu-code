// Students + teachers UI. Usage: node test/ui-people.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM teachers; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM fee_rates; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-pp-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-pp-owner@example.test', 'owner', 'হামজা'); seed('ui-pp-office@example.test', 'office', 'রুমানা'); seed('ui-pp-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0);
  INSERT INTO students (id,sid,batch_id,year,roll,adm_date,name_bn,guardian,gphone,school,created_at) VALUES ${names.map((n, i) => `(${i + 1},'SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','অভিভাবক ${i + 1}','0171100000${i + 1}','ঠাকুরগাঁও সরকারি বালক উচ্চ বিদ্যালয়',0)`).join(',')},
  (7,'SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','অভিভাবক','01711000009','',0)`);
const own = session('ui-pp-owner@example.test'), off = session('ui-pp-office@example.test'), tea = session('ui-pp-teacher@example.test');
const api = async (path, body, tok) => { const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Origin: B, Cookie: '__Host-srs_sid=' + tok }, body: body && JSON.stringify(body) }); return r.json(); };
await api('/api/fees/rate', { batch: 1, from: M, amount: 600 }, own); await api('/api/fees/rate', { batch: 2, from: M, amount: 800 }, own);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session|api\/student\/edit)$/.test(r.url()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  await p.evaluate(() => { window.print = () => {}; });
  return { ctx, p };
}
const toReports = async (p, w) => { if (w < 900) await p.click('.tiles [data-go=reports]'); else await p.click('.side [data-go=reports]'); await p.waitForSelector('.rptabs'); await p.waitForTimeout(300); };
const tab = async (p, k) => { await p.click(`.rptabs [data-rt=${k}]`); await p.waitForTimeout(400); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);

// office, phone, dark: find, open, correct details, jump to fees
{ const { ctx, p } = await open(off, 390, 'dark');
  await p.click('.tiles [data-go=students]'); await p.waitForSelector('#stmain .srow');
  ok('অফিস: শিক্ষার্থী পাতা খোলে, মোট ৭ জন', (await txt(p, '#h')) === 'শিক্ষার্থী' && (await txt(p, '.stn')).includes('মোট ৭ জন'));
  ok('নামের HTML লেখা হিসেবে দেখায়', (await txt(p, '#stmain')).includes('রাকিব <b>ইসলাম</b>') && !(await p.$('#stmain .sinfo b b')));
  await p.selectOption('#stb', '2'); await p.waitForFunction(() => document.querySelectorAll('#stmain .srow').length === 1);
  ok('ব্যাচ ফিল্টার: বিকাল ব্যাচে ১ জন', (await txt(p, '#stmain')).includes('লামিয়া'));
  await p.selectOption('#stb', '0'); await p.fill('#stq', '০১৭১১০০০০০২'); await p.click('#stf .btn.p'); await p.waitForFunction(() => document.querySelectorAll('#stmain .srow').length === 1);
  ok('বাংলা অঙ্কে ফোন দিয়ে খোঁজা যায়', (await txt(p, '#stmain')).includes('সুমাইয়া আক্তার'));
  ok('ফোনে পাশে স্ক্রল নেই (তালিকা)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/students-list-390-dark.png`, fullPage: true });
  await p.click('#stmain [data-id]'); await p.waitForSelector('.ststu');
  ok('বিবরণে SRS ID, ব্যাচ, অভিভাবক', (await txt(p, '.ststu')).includes(`SRS-${yy}-B01-002`) && (await txt(p, '.ststu')).includes('অভিভাবক 2'));
  ok('খোঁজার ঘর বিবরণে লুকানো', await p.isHidden('#stf'));
  await p.click('#stedit'); ok('সংশোধন ফর্ম খোলে', await p.isVisible('#stef'));
  await p.fill('#stef [name=guardian]', 'মো. রফিক'); await p.fill('#stef [name=gphone]', '০১৯১১০০০০০৮');
  await p.click('#stef .btn.p'); ok('কারণ ছাড়া সংরক্ষণ হয় না', (await txt(p, '#steerr')).includes('কারণ'));
  await p.fill('#stef [name=gphone]', '12345'); await p.fill('#stef [name=reason]', 'অভিভাবকের তথ্য বদল'); await p.evaluate(() => { document.getElementById('steerr').textContent = ''; }); await p.click('#stef .btn.p'); await p.waitForFunction(() => document.getElementById('steerr').textContent);
  ok('ভুল ফোনে সার্ভারের বার্তা', (await txt(p, '#steerr')).includes('অভিভাবকের ফোন'));
  await p.fill('#stef [name=gphone]', '০১৯১১০০০০০৮'); await p.click('#stef .btn.p'); await p.waitForFunction(() => document.querySelector('.ststu')?.textContent.includes('মো. রফিক'));
  ok('সংশোধন হলে নতুন তথ্য দেখায়', (await txt(p, '.ststu')).includes('01911000008') && (await txt(p, '#toast')).includes('সংশোধন'));
  ok('ফোনে পাশে স্ক্রল নেই (বিবরণ)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/students-detail-390-dark.png`, fullPage: true });
  await p.click('#stpay'); await p.waitForSelector('#fback');
  ok('"টাকা নিন" সেই শিক্ষার্থীর ফি খোলে', (await txt(p, '#fmain')).includes('সুমাইয়া আক্তার'));
  await ctx.close(); }

// owner, desktop, light: history + print links, then the teacher directory
{ const { ctx, p } = await open(own, 1280, 'light');
  await p.click('.side [data-go=students]'); await p.waitForSelector('#stmain .srow');
  await p.fill('#stq', 'আরিফ'); await p.click('#stf .btn.p'); await p.waitForFunction(() => document.querySelectorAll('#stmain .srow').length === 1);
  await p.click('#stmain [data-id]'); await p.waitForSelector('.ststu');
  await p.screenshot({ path: `${OUT}/students-detail-1280-light.png`, fullPage: true });
  await p.click('#sthist'); await p.waitForSelector('.rpstu');
  ok('"পুরো ইতিহাস" রিপোর্টে সেই শিক্ষার্থী খোলে', (await txt(p, '.rpstu h2')) === 'আরিফ হাসান');
  await p.click('.side [data-go=students]'); await p.waitForSelector('.ststu');
  ok('ফিরে এলে আগের শিক্ষার্থী খোলা থাকে', (await txt(p, '.ststu h2')) === 'আরিফ হাসান');
  await p.click('#stprint'); await p.waitForSelector('#pmain .sheet');
  ok('"প্রিন্ট" ভর্তি ফর্ম খোলে', (await txt(p, '#pmain')).includes('Admission Form'));
  await p.click('.side [data-go=teachers]'); await p.waitForSelector('#tcmain .dcard');
  ok('শিক্ষক পাতা: খালি বার্তা', (await txt(p, '#tcmain')).includes('এখনো কোনো শিক্ষক'));
  await p.click('#tcnew'); await p.click('#tcf .btn.p'); ok('নাম ছাড়া যোগ হয় না', (await txt(p, '#tcerr')).includes('নাম'));
  await p.fill('#tcf [name=name]', 'রাশেদ হাসান'); await p.fill('#tcf [name=subject]', 'গণিত'); await p.fill('#tcf [name=phone]', '01712345678');
  await p.fill('#tcf [name=email]', 'ui-pp-teacher@example.test'); await p.fill('#tcf [name=address]', 'ঠাকুরগাঁও সদর');
  await p.click('#tcf .btn.p'); await p.waitForSelector('#tcmain .tcard');
  { const m = await txt(p, '#tcmain'); ok('শিক্ষক যোগ হলে কার্ডে নাম, বিষয়, ফোন, ঠিকানা', ['রাশেদ হাসান', 'গণিত', '01712345678', 'ঠাকুরগাঁও সদর'].every((x) => m.includes(x))); }
  ok('একই ইমেইলের শিক্ষক অ্যাকাউন্ট থাকলে চিহ্ন', (await txt(p, '#tcmain')).includes('অ্যাপ অ্যাকাউন্ট আছে'));
  ok('ফোন নম্বরে কল লিংক', (await p.getAttribute('#tcmain a[href^="tel:"]', 'href')) === 'tel:01712345678');
  await p.click('#tcnew'); await p.fill('#tcf [name=name]', 'অতিথি শিক্ষক'); await p.click('#tcf .btn.p'); await p.waitForFunction(() => document.querySelectorAll('#tcmain .tcard').length === 2);
  await p.click('#tcmain [data-e]'); await p.fill('#tcf [name=subject]', 'ইংরেজি'); await p.click('#tcf .btn.p'); await p.waitForFunction(() => document.getElementById('tcmain').textContent.includes('ইংরেজি'));
  ok('শিক্ষকের তথ্য বদলানো যায়', true);
  await p.screenshot({ path: `${OUT}/teachers-1280-light.png`, fullPage: true });
  const del = '#tcmain .tcard:first-child [data-d]'; await p.click(del); ok('সরাতে দ্বিতীয় চাপ লাগে', (await txt(p, del)) !== 'তালিকা থেকে সরান');
  await p.click(del); await p.waitForFunction(() => document.querySelectorAll('#tcmain .tcard').length === 1);
  ok('তালিকা থেকে সরানো হয়', true);
  await ctx.close(); }

// owner phone dark: teachers + office cannot open teachers; teacher has no students menu
{ const { ctx, p } = await open(own, 390, 'dark');
  await p.click('.tiles [data-go=teachers]'); await p.waitForSelector('#tcmain .tcard');
  ok('ফোনে শিক্ষক পাতায় পাশে স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/teachers-390-dark.png`, fullPage: true });
  await ctx.close(); }
{ const { ctx, p } = await open(off, 1280, 'light');
  await p.click('.side [data-go=teachers]'); await p.waitForSelector('#tcmain .tcard');
  ok('অফিস শিক্ষক তালিকা দেখে (নাম, ফোন)', (await txt(p, '#tcmain')).includes('রাশেদ হাসান') && (await txt(p, '#tcmain')).includes('01712345678'));
  ok('অফিস যোগ/বদল করতে পারে, সরানোর বোতাম নেই', !!(await p.$('#tcnew')) && !!(await p.$('#tcmain [data-e]')) && !(await p.$('#tcmain [data-d]')));
  await p.click('#tcnew'); await p.fill('#tcf [name=name]', 'নতুন শিক্ষক (অফিস)'); await p.click('#tcf .btn.p'); await p.waitForFunction(() => document.getElementById('tcmain').textContent.includes('নতুন শিক্ষক (অফিস)'));
  ok('অফিস শিক্ষক যোগ করেছে', true);
  await p.screenshot({ path: `${OUT}/teachers-office-1280-light.png`, fullPage: true });
  await ctx.close(); }
{ const { ctx, p } = await open(tea, 1280, 'light');
  ok('শিক্ষকের মেনুতে শিক্ষার্থী/শিক্ষক নেই', !(await p.$('.side [data-go=students]')) && !(await p.$('.side [data-go=teachers]')));
  await ctx.close(); }

await browser.close(); clean();
ok('কনসোল/নেটওয়ার্ক ত্রুটি নেই', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
