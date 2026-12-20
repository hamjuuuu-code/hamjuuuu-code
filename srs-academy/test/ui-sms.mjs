// Step 13c: Messages / SMS UI (dry run only). Usage: node test/ui-report.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM sms_reminded; DELETE FROM sms_msgs; DELETE FROM sms_sends; DELETE FROM sms_templates; UPDATE sms_settings SET provider='', sender='', key_enc=NULL, key_tail='', remind=0; DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM expenses; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-sm-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), M = today.slice(0, 7), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-sm-owner@example.test', 'owner', 'হামজা'); seed('ui-sm-office@example.test', 'office', 'রুমানা'); seed('ui-sm-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0);
  INSERT INTO students (id,sid,batch_id,year,roll,adm_date,name_bn,guardian,gphone,school,created_at) VALUES ${names.map((n, i) => `(${i + 1},'SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n}','অভিভাবক ${i + 1}','0171100000${i + 1}','ঠাকুরগাঁও সরকারি বালক উচ্চ বিদ্যালয়',0)`).join(',')},
  (7,'SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','অভিভাবক','01711000009','',0)`);
const own = session('ui-sm-owner@example.test'), off = session('ui-sm-office@example.test'), tea = session('ui-sm-teacher@example.test');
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

await api('/api/notice/save', { kind: 'notice', date: today, title: 'জরুরি ছুটি', body: 'আগামীকাল ক্লাস বন্ধ।', sign: '', urgent: true, batches: [2] }, off);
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
const toSms = async (p, w) => { if (w < 900) await p.click('.tiles [data-go=sms]'); else await p.click('.side [data-go=sms]'); await p.waitForSelector('.smform'); await p.waitForTimeout(300); };
const tab = async (p, k) => { await p.click(`.smtabs [data-st=${k}]`); await p.waitForTimeout(500); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);
const pdf = async (p, name) => { await p.emulateMedia({ media: 'print' }); await p.pdf({ path: `${OUT}/${name}`, preferCSSPageSize: true, printBackground: true }); await p.emulateMedia({ media: 'screen' }); };

{ const { ctx, p } = await open(own, 1280, 'light');
  await toSms(p, 1280);
  ok('মালিক: তিনটি ট্যাব, ড্রাই রান সতর্কতা', (await p.$$('.smtabs [data-st]')).length === 3 && /আসল SMS পাঠানো এখন বন্ধ/.test(await txt(p, '.smdry')));
  ok('বকেয়া টেমপ্লেট আগে থেকে বসানো', /বকেয়া/.test(await p.inputValue('#smtext')));
  await p.click('#smprev'); await p.waitForTimeout(150);
  ok('ব্যাচ না বাছলে প্রিভিউ হয় না', /অন্তত একটি ব্যাচ/.test(await txt(p, '#smerr')));
  await p.check('#smbs .chip:nth-child(1) input'); await p.click('#smprev'); await p.waitForSelector('.smprev');
  const pv = await txt(p, '.smprev');
  ok('প্রিভিউ: ৩ জন (পরিশোধকারী বাদ), খরচের হিসাব', /৩ জন অভিভাবক/.test(pv) && /SMS খরচ/.test(pv));
  ok('প্রিভিউতে নিজের নাম ও বকেয়া বসেছে', /তানভীর আহমেদ-এর বকেয়া ৳৪০০ \(১ মাস\)/.test(pv) && pv.includes('রাকিব <b>ইসলাম</b>'));
  ok('নিশ্চিত না করলে পাঠান বন্ধ', await p.isDisabled('#smsend'));
  await p.screenshot({ path: `${OUT}/sms-preview-1280-light.png`, fullPage: true });
  await p.check('#smok'); await p.click('#smsend'); await p.waitForSelector('.phead #smhb');
  ok('পাঠানোর পর ইতিহাসে ড্রাই রান, ৩টি মেসেজ', /ড্রাই রান · পাঠানো হয়নি/.test(await txt(p, '#smmain')) && (await p.$$('#smmain .rptab tr')).length === 4);
  await p.click('#smhb'); await p.waitForSelector('.smhist');
  ok('তালিকায় একটি পাঠানো', (await p.$$('.smhist .srow')).length === 1);
  await tab(p, 'new');
  await p.check('input[name=smk][value=result]'); await p.waitForSelector('#smeb');
  await p.selectOption('#smeb', '1'); await p.waitForTimeout(400); await p.selectOption('#smex', { index: 1 }); await p.waitForTimeout(400);
  await p.click('#smprev'); await p.waitForSelector('.smprev');
  ok('ফল: সব অভিভাবক, মেধাক্রম বসে', /৬ জন অভিভাবক/.test(await txt(p, '.smprev')) && /মেধাক্রম ১/.test(await txt(p, '.smprev')));
  await p.check('input[name=smto][value=s]'); await p.waitForSelector('#smes'); await p.selectOption('#smes', { index: 3 });
  await p.click('#smprev'); await p.waitForSelector('.smprev');
  ok('ফল: একজনকে (তানভীর ৬৩/১০০, মেধাক্রম ৫)', /১ জন অভিভাবক/.test(await txt(p, '.smprev')) && /৬৩\/১০০, GPA ৩\.৫০, মেধাক্রম ৫/.test(await txt(p, '.smprev')));
  await p.screenshot({ path: `${OUT}/sms-result-1280-light.png`, fullPage: true });
  await tab(p, 'set');
  await p.fill('#smpv', 'Test provider'); await p.fill('#smsd', 'SRSAcademy'); await p.fill('#smkey', 'abc'); await p.click('#smsf button.p'); await p.waitForTimeout(150);
  ok('ছোট API কী বাতিল', /৮–৩০০/.test(await txt(p, '#smkey-e')));
  await p.fill('#smkey', 'TEST-KEY-xyz-98765'); await p.click('#smsf button.p'); await p.waitForSelector('#smkey-h:has-text("••••8765")');
  ok('কী সংরক্ষণে শুধু শেষ ৪ অক্ষর দেখায়', (await p.inputValue('#smkey')) === '' && !(await p.content()).includes('TEST-KEY-xyz'));
  await p.click('#smremnow'); await p.waitForTimeout(600);
  ok('রিমাইন্ডার ড্রাই রান বার্তা', /রিমাইন্ডার ড্রাই রান: ৪ জন/.test(await txt(p, '#toast')));
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/sms-settings-1280-light.png`, fullPage: true });
  await ctx.close(); }

{ const { ctx, p } = await open(off, 390, 'dark');
  await p.click('.bnav [data-go=more]').catch(() => {}); await p.waitForTimeout(200);
  await p.goto(B); await p.waitForSelector('#stats .st');
  await toSms(p, 390);
  ok('অফিস: সেটিংস ট্যাব নেই', (await p.$$('.smtabs [data-st]')).length === 2);
  ok('৩৯০ ডার্ক: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/sms-new-390-dark.png`, fullPage: true });
  await p.click('.bnav [data-go=home]'); await p.waitForSelector('#stats .st'); await p.click('.tiles [data-go=notice]'); await p.waitForSelector('.ntlist [data-i]');
  await p.click('.ntlist [data-i]'); await p.waitForSelector('#ntsms'); await p.click('#ntsms'); await p.waitForSelector('.smform'); await p.waitForTimeout(400);
  ok('নোটিশ → মেসেজ: ধরন, নোটিশ আর তার ব্যাচ বাছা', (await p.isChecked('input[name=smk][value=notice]')) && (await p.$eval('#smnt', (x) => x.value)) !== '0' && (await p.isChecked('#smbs input[value="2"]')));
  await p.click('#smprev'); await p.waitForSelector('.smprev');
  ok('নোটিশের লেখা মেসেজে বসে, শুধু সেই ব্যাচ (১ জন)', /জরুরি ছুটি/.test(await txt(p, '.smprev')) && /১ জন অভিভাবক/.test(await txt(p, '.smprev')));
  await ctx.close(); }

{ const { ctx, p } = await open(tea, 390, 'light');
  ok('শিক্ষক: মেসেজ মেনু নেই', !(await p.$('[data-go=sms]')));
  await ctx.close(); }

await browser.close(); clean();
ok('কনসোল/নেটওয়ার্ক ত্রুটি নেই', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
