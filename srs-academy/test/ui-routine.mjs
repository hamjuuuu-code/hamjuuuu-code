// Step 11: routine notebook UI. Usage: node test/ui-routine.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM routines; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-rt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-rt-owner@example.test', 'owner', 'হামজা'); seed('ui-rt-office@example.test', 'office', 'রুমানা'); seed('ui-rt-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0),(2,'বৃত্তি প্রস্তুতি','["5"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'3','বিকাল',0),(3,1,'8','সকাল',0),(4,2,'5','সন্ধ্যা',0);
  INSERT INTO students (sid,batch_id,year,roll,adm_date,name_bn,gphone,created_at) VALUES ${names.map((n, i) => `('SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','01711000000',0)`).join(',')},
  ('SRS-${yy}-B02-001',2,${Y},1,'${today}','ফাহিম','01711000000',0),('SRS-${yy}-B03-001',3,${Y},1,'${today}','লামিয়া','01711000000',0),('SRS-${yy}-B04-001',4,${Y},1,'${today}','সাকিব','01711000000',0)`);
const own = session('ui-rt-owner@example.test'), off = session('ui-rt-office@example.test'), tea = session('ui-rt-teacher@example.test');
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

const rtOpen = async (p, w, n) => { if (w < 900) { await p.click('.dcard .more[data-go=routine]'); await p.waitForTimeout(400); } else await go(p, 'routine', w); await p.waitForSelector('#bmain .srow'); await p.click(`#bmain .srow[data-b="${n}"] [data-rtn]`); await p.waitForSelector('#rtmain .rtcard'); };
const addP = async (p, s, e) => { await p.click('#rtadd'); await p.waitForSelector('#rtf input[name=s]'); await p.fill('#rtf input[name=s]', s); await p.fill('#rtf input[name=e]', e); await p.click('#rtf .btn.p'); await p.waitForTimeout(150); };
const cell = async (p, pi, d, sub, teacher, all) => { await p.click(`.nb [data-c="${pi}:${d}"]`); await p.waitForSelector('#rtf input[name=sub]');
  await p.fill('#rtf input[name=sub]', sub); if (teacher) await p.selectOption('#rtf select[name=t]', { label: teacher }); if (all) await p.check('#rtf input[name=all]'); await p.click('#rtf .btn.p'); await p.waitForTimeout(150); };

// Owner, desktop: build batch 1 (every day, Friday open so today always has classes)
{ const { ctx, p } = await open(own, 1280, 'light');
  await rtOpen(p, 1280, 1);
  ok('মালিক: নতুন ব্যাচে "রুটিন নেই" বার্তা', /এখনো বানানো হয়নি/.test(await txt(p, '#rtmain')));
  await p.click('#rtadd'); await p.fill('#rtf input[name=s]', '10:00'); await p.fill('#rtf input[name=e]', '09:00'); await p.click('#rtf .btn.p');
  ok('ভুল সময়ে ঘরের নিচে বার্তা, লেখা থাকে', /শুরুর পরে/.test(await txt(p, '#rte-t')) && (await p.inputValue('#rtf input[name=s]')) === '10:00');
  await p.fill('#rtf input[name=s]', '08:00'); await p.fill('#rtf input[name=e]', '09:00'); await p.click('#rtf .btn.p'); await p.waitForTimeout(150);
  await addP(p, '09:00', '10:00');
  await p.uncheck('#rtfri'); await p.waitForTimeout(100);
  ok('শুক্রবার খোলা হলে শুক্রবারের ঘর চালু', (await p.$$('.nb [data-c$=":6"]')).length === 2);
  await cell(p, 0, 0, 'বাংলা ১ম পত্র', 'করিম স্যার', true);
  await cell(p, 1, 0, 'English 1st Paper', null, true);
  await cell(p, 1, 1, 'English 2nd Paper', null, false);
  ok('সব দিনে একই বিষয় বসে (৭ দিন)', (await p.$$eval('.nb .cl b', (l) => l.filter((b) => b.textContent === 'বাংলা ১ম পত্র').length)) === 7);
  ok('১ম আর ২য় পত্র আলাদা থাকে', /English 2nd Paper/.test(await txt(p, '.nb')) && /English 1st Paper/.test(await txt(p, '.nb')));
  ok('সংরক্ষণের আগে "সংরক্ষণ হয়নি" লেখা', /সংরক্ষণ হয়নি/.test(await txt(p, '#rtmsg')));
  await p.click('#rtsave'); await p.waitForFunction(() => document.getElementById('rtsave').disabled && !document.getElementById('rtmsg').textContent);
  await p.reload(); await p.waitForSelector('#stats .st'); await rtOpen(p, 1280, 1);
  ok('রিলোডের পরেও রুটিন থাকে', (await p.$$('.nb .cl')).length === 14 && /করিম স্যার/.test(await txt(p, '.nb')));
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/routine-1280-light.png`, fullPage: true });
  await p.click('.nb [data-p="0"]'); await p.waitForSelector('#rtdel');
  await p.screenshot({ path: `${OUT}/routine-edit-1280-light.png` }); await p.click('#rtno');
  // print
  await p.evaluate(() => { window.print = () => {}; }); await p.click('#rtpr'); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(150);
  ok('প্রিন্টে দুই পরিচালকের নাম', (await p.$$eval('.rtsheet .rtdirs div', (l) => l.filter((x) => x.offsetHeight > 0).length)) === 2 && /সারওয়ারে খোদা/.test(await txt(p, '.rtsheet')));
  ok('প্রিন্টে শুধু রুটিন দেখায়', await p.evaluate(() => getComputedStyle(document.querySelector('.side')).display === 'none' && getComputedStyle(document.getElementById('rtprint')).display === 'block'));
  await p.pdf({ path: `${OUT}/routine-print.pdf`, preferCSSPageSize: true, printBackground: true });
  await p.screenshot({ path: `${OUT}/routine-print.png`, fullPage: true }); await p.emulateMedia({ media: 'screen' });
  // batch 2: same teacher at an overlapping time → red cell, save refused
  await p.click('#rtback'); await p.waitForSelector('#bmain .srow'); await p.click('#bmain .srow[data-b="2"] [data-rtn]'); await p.waitForSelector('#rtmain .rtcard');
  await addP(p, '08:30', '09:30'); await cell(p, 0, 0, 'গণিত', 'করিম স্যার', false);
  ok('একই শিক্ষক একই সময়ে: ঘর লাল + বার্তা', (await p.$$('.nb .clash')).length === 1 && /সকাল/.test(await txt(p, '#rtclash')));
  await p.click('#rtsave'); await p.waitForTimeout(300);
  ok('সংঘাত থাকলে সংরক্ষণ হয় না', /লাল ঘর/.test(await txt(p, '#rterr')));
  await p.screenshot({ path: `${OUT}/routine-clash-1280-light.png`, fullPage: true });
  await p.selectOption('#rtpat', 'stt'); await p.waitForTimeout(150);
  ok('সপ্তাহে ৩ দিন (রবি, মঙ্গল, বৃহস্পতি): শনিবার বন্ধ, সংঘাত চলে যায়', (await p.$$('.nb .clash')).length === 0 && (await p.$$('.nb .off')).length === 4);
  await p.click('#rtback'); ok('না-সংরক্ষিত বদলে প্রথমবার ফেরা থামে', !!(await p.$('#rtmain .rtcard')) && /সংরক্ষণ হয়নি/.test(await txt(p, '#rtmsg')));
  await ctx.close(); }

// Teacher, phone (dark): view only, today's classes on the dashboard
{ const { ctx, p } = await open(tea, 375, 'dark');
  ok('ড্যাশবোর্ডে আজকের ক্লাস (শিক্ষকের নিজের)', /বাংলা ১ম পত্র/.test(await txt(p, '#cls')) && !/English/.test(await txt(p, '#cls')));
  await p.screenshot({ path: `${OUT}/routine-dash-375-dark.png` });
  await rtOpen(p, 375, 1);
  ok('শিক্ষক: বদলানোর বোতাম নেই', (await p.$$('.nb button, #rtsave, #rtadd')).length === 0 && !!(await p.$('#rtpr')));
  ok('৩৭৫: পাতায় আড়াআড়ি স্ক্রল নেই (খাতা নিজে স্ক্রল করে)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/routine-375-dark.png`, fullPage: true });
  await ctx.close(); }

// Office, phone: view only
{ const { ctx, p } = await open(off, 375, 'light');
  await rtOpen(p, 375, 1);
  ok('অফিস: দেখা যায়, বদলানো যায় না', (await p.$$('.nb .cl')).length === 14 && (await p.$$('.nb button')).length === 0);
  await p.screenshot({ path: `${OUT}/routine-375-light.png`, fullPage: true });
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
