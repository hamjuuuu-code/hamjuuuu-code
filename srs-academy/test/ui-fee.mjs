// Step 10: fees, receipts, bills, accounts UI. Usage: node test/ui-fee.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql(`DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM expenses;
  DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-fe-%'`);
const addM = (m, n) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0'), cur = today.slice(0, 7), m2 = addM(cur, -2);
clean();
seed('ui-fe-owner@example.test', 'owner', 'হামজা'); seed('ui-fe-office@example.test', 'office', 'রুমানা'); seed('ui-fe-teacher@example.test', 'teacher', 'করিম স্যার');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'রাকিব <b>ইসলাম</b>'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0);
  INSERT INTO students (sid,batch_id,year,roll,adm_date,name_bn,gphone,created_at) VALUES ${names.map((n, i) => `('SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${m2}-0${i + 1}','${n}','01711000000',0)`).join(',')},
  ('SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','01711000000',0)`);
const own = session('ui-fe-owner@example.test'), off = session('ui-fe-office@example.test'), tea = session('ui-fe-teacher@example.test');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && !r.url().includes('/api/fees/pay') && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  return { ctx, p };
}
const go = async (p, k, w) => { const s = w < 900 ? `.bnav [data-go=${k}]` : `.side [data-go=${k}]`; if (await p.$(s)) await p.click(s); else { await p.click(w < 900 ? '.bnav [data-go=home]' : '.side [data-go=home]'); await p.waitForSelector(`.tiles [data-go=${k}]`); await p.click(`.tiles [data-go=${k}]`); } await p.waitForTimeout(400); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);

// Owner, desktop: set batch fee → batch list → student → pay partial → receipt → waive → void
{ const { ctx, p } = await open(own, 1280, 'light');
  await go(p, 'collect', 1280); await p.waitForSelector('#fmain .srow');
  ok('মালিক: ২টা ব্যাচ, ফি ঠিক হয়নি', (await p.$$('#fmain .srow')).length === 2 && (await txt(p, '#fmain')).includes('ফি ঠিক করা হয়নি'));
  await p.click('#fmain .srow:first-child .btn'); await p.waitForSelector('.flist li');
  await p.click('#fset'); await p.fill('#bfee [name=amount]', '৫০০'); await p.fill('#bfee [name=from]', m2); await p.click('#bfee .btn.p'); await p.waitForTimeout(600);
  ok('ব্যাচ ফি ৫০০ (বাংলা সংখ্যাও চলে)', (await txt(p, '#fmain')).includes('মাসিক ফি ৳৫০০'));
  ok('৫ জন, সবাই বকেয়া ৳১,৫০০', (await p.$$('.flist li')).length === 5 && (await txt(p, '.flist')).includes('মোট বকেয়া ৳১,৫০০'));
  ok('নাম HTML হিসেবে নয়', (await txt(p, '.flist')).includes('<b>ইসলাম</b>'));
  await p.fill('#fq', 'সুমা'); ok('খোঁজা: ১ জন', (await p.$$('.flist li:not([hidden])')).length === 1); await p.fill('#fq', '');
  await p.click('.flist li:first-child button'); await p.waitForSelector('#fpay');
  await p.fill('#fpay [name=amount]', '700');
  ok('প্রিভিউ: পুরোনো মাস আগে, তারপর আংশিক', /শোধ হবে:.*৳৫০০.*৳২০০ \(আংশিক\)/.test(await txt(p, '#fcov')));
  await p.screenshot({ path: `${OUT}/fee-student-1280-light.png`, fullPage: true });
  await p.click('#fpay .btn.p'); await p.waitForSelector('#fdone:not([hidden])');
  ok('রসিদ তৈরি: R' + yy + '-০০০০১', (await txt(p, '#fdone')).includes(`R${yy}-00001`));
  ok('বকেয়া কমে ৳৮০০', (await txt(p, '.fbig')).includes('৳৮০০'));
  // waive this month
  await p.click(`.mlist li[data-m="${cur}"] [data-w]`); await p.click('#wgo'); ok('মওকুফে কারণ লাগে', (await txt(p, '#wform .err')).includes('কারণ'));
  await p.fill('#wreason', 'বৃত্তি'); await p.click('#wgo'); await p.waitForTimeout(600);
  ok('মওকুফের পর বকেয়া ৳৩০০', (await txt(p, '.fbig')).includes('৳৩০০'));
  // print the receipt
  await p.click('#fdone .btn, .rclist li:first-child [data-p]'); await p.waitForSelector('.rcpt'); await p.waitForTimeout(600);
  ok('রসিদ প্রিন্ট প্রিভিউ: মাসের লাইন ২টা, মোট ৳৭০০', (await p.$$('.rcpt tbody tr')).length === 2 && (await txt(p, '.rcpt tfoot')).includes('৳700'));
  await p.screenshot({ path: `${OUT}/receipt-1280.png`, fullPage: true });
  await p.emulateMedia({ media: 'print' }); await p.evaluate(() => { document.body.dataset.print = 'rc'; });
  await p.pdf({ path: `${OUT}/receipt-1.pdf`, format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
  await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => { delete document.body.dataset.print; });
  await ctx.close(); }

// Office, phone: search student, pay advance by bank, can't waive/void/set fee; receipts list → 4 per page; submit bill
{ const { ctx, p } = await open(off, 375, 'light');
  await go(p, 'collect', 375); await p.waitForSelector('#fmain .srow');
  await p.screenshot({ path: `${OUT}/fee-home-375-light.png`, fullPage: true });
  await p.fill('#ffind', 'SRS-' + yy + '-B01-002'); await p.waitForSelector('#fhits button');
  await p.click('#fhits button'); await p.waitForSelector('#fpay');
  ok('অফিস: ফি বদল / মওকুফ / বাতিল বোতাম নেই', !(await p.$('#oset')) && !(await p.$('[data-w]')) && !(await p.$('[data-v]')));
  await p.fill('#fpay [name=amount]', '2500'); await p.check('#fpay [value=bank]');
  ok('অগ্রিম দেখায়', (await txt(p, '#fcov')).includes('অগ্রিম'));
  ok('৩৭৫px স্ক্রল নেই (শিক্ষার্থী)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/fee-student-375-light.png`, fullPage: true });
  await p.click('#fpay .btn.p'); await p.waitForSelector('#fdone:not([hidden])');
  ok('অগ্রিমসহ রসিদ, বকেয়া নেই', (await txt(p, '.fbig')).includes('বকেয়া নেই'));
  await p.fill('#fpay [name=amount]', '99999'); await p.click('#fpay .btn.p'); await p.waitForTimeout(500);
  ok('বেশি টাকা আটকায়', (await txt(p, '#perr')).includes('সর্বোচ্চ'));
  await p.click('#fback'); await p.waitForSelector('#fmain .srow');
  await p.click('#fmain .srow:first-child .btn'); await p.waitForSelector('.flist li');
  await p.click('[data-f=paid]'); ok('ফিল্টার পরিশোধ: ১ জন', (await p.$$('.flist li:not([hidden])')).length === 1);
  await p.click('[data-f=due]');
  await p.screenshot({ path: `${OUT}/fee-batch-375-light.png`, fullPage: true });
  await go(p, 'receipts', 375); await p.waitForSelector('.rclist.pick');
  for (const c of await p.$$('.rclist.pick input')) await c.check();
  await p.selectOption('#rper', '4'); await p.waitForTimeout(300);
  ok('৪টি প্রতি পাতা: ১ পাতায় ২টা রসিদ', (await p.$$('.rpage.p4')).length === 1 && (await p.$$('.rpage .rcpt')).length === 2);
  ok('৩৭৫px স্ক্রল নেই (রসিদ)', await noScroll(p));
  await p.screenshot({ path: `${OUT}/receipts-375-light.png`, fullPage: true });
  await p.emulateMedia({ media: 'print' }); await p.evaluate(() => { document.body.dataset.print = 'rc'; });
  await p.pdf({ path: `${OUT}/receipt-4.pdf`, format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
  await p.evaluate(() => { const s = document.getElementById('rper'); s.value = '2'; s.dispatchEvent(new Event('change')); document.body.dataset.print = 'rc'; }); await p.waitForTimeout(200);
  await p.pdf({ path: `${OUT}/receipt-2.pdf`, format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
  await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => { delete document.body.dataset.print; });
  await go(p, 'bills', 375); await p.waitForSelector('#xform');
  await p.click('#xform .btn.p'); ok('খালি বিল আটকায়', (await txt(p, '#xerr')).length > 0);
  await p.selectOption('#xform [name=category]', 'rent'); await p.fill('#xform [name=title]', 'ঘর ভাড়া (ডিসেম্বর)'); await p.fill('#xform [name=amount]', '8000');
  await p.click('#xform .btn.p'); await p.waitForSelector('#xlist .srow');
  ok('বিল জমা: অপেক্ষায়', (await txt(p, '#xlist')).includes('অপেক্ষায়'));
  await p.selectOption('#xform [name=category]', 'print'); await p.fill('#xform [name=title]', 'প্রশ্নপত্র প্রিন্ট'); await p.fill('#xform [name=amount]', '450');
  await p.click('#xform .btn.p'); await p.waitForTimeout(600);
  await p.screenshot({ path: `${OUT}/bills-375-light.png`, fullPage: true });
  await ctx.close(); }

// Owner: approve bill → accounts; dashboard dues; dark + phone views; void receipt
{ for (const [w, scheme] of [[1280, 'light'], [1280, 'dark'], [375, 'light'], [375, 'dark']]) {
    const { ctx, p } = await open(own, w, scheme);
    if (w === 1280 && scheme === 'light') {
      await p.waitForSelector('#dues .dlist'); ok('ড্যাশবোর্ড: বকেয়া বেশি তালিকা', (await p.$$('#dues .dlist li')).length >= 3);
      await p.screenshot({ path: `${OUT}/fee-dash-1280-light.png` });
      await go(p, 'finance', w); await p.waitForSelector('#acmain .stats');
      ok('আয়-খরচ: অপেক্ষায় ২টি বিল', (await txt(p, '#acmain')).includes('২টি বিল'));
      await p.click('#acmain .note .more'); await p.waitForSelector('#xlist [data-ok]');
      await p.click('#xlist .srow:has-text("ঘর ভাড়া") [data-ok]'); await p.waitForTimeout(500);
      await p.click('#xlist .srow:has-text("প্রশ্নপত্র") [data-no]'); await p.click('#xlist .srow:has-text("প্রশ্নপত্র") [data-nogo]');
      ok('বাতিলে কারণ লাগে', (await txt(p, '#xlist .srow:has-text("প্রশ্নপত্র") .err')).includes('কারণ'));
      await p.fill('#xlist .srow:has-text("প্রশ্নপত্র") .ren input', 'রসিদ নেই'); await p.click('#xlist .srow:has-text("প্রশ্নপত্র") [data-nogo]'); await p.waitForTimeout(500);
      ok('অনুমোদিত ১ + বাতিল ১', (await txt(p, '#xlist')).includes('অনুমোদিত') && (await txt(p, '#xlist')).includes('বাতিল'));
      await go(p, 'finance', w); await p.waitForSelector('#acmain .stats');
      ok('খরচ ৳৮,০০০, খাতায় ভাড়া', (await txt(p, '#acmain .stats')).includes('৳৮,০০০') && (await txt(p, '.ledger')).includes('ঘর ভাড়া'));
      // void the first receipt from the student page
      await go(p, 'collect', w); await p.waitForSelector('#fmain .srow'); await p.fill('#ffind', 'আরিফ'); await p.waitForSelector('#fhits button'); await p.click('#fhits button'); await p.waitForSelector('.rclist');
      await p.click('.rclist [data-v]'); await p.fill('#vreason', 'ভুল এন্ট্রি'); await p.click('#vgo');
      ok('বাতিল: প্রথম চাপে নিশ্চিত চায়', (await txt(p, '#vgo')).includes('নিশ্চিত')); await p.click('#vgo'); await p.waitForTimeout(600);
      ok('বাতিল রসিদ চিহ্নিত, বকেয়া আবার ৳১,০০০', (await txt(p, '.rclist')).includes('বাতিল') && (await txt(p, '.fbig')).includes('৳১,০০০'));
    }
    await go(p, 'finance', w); await p.waitForSelector('#acmain .stats');
    ok(`আয়-খরচ ${w} ${scheme}: স্ক্রল নেই`, await noScroll(p));
    await p.screenshot({ path: `${OUT}/accounts-${w}-${scheme}.png`, fullPage: true });
    await go(p, 'collect', w); await p.waitForSelector('#fmain .srow');
    await p.screenshot({ path: `${OUT}/fee-home-${w}-${scheme}.png`, fullPage: w < 500 });
    await ctx.close();
  } }

// Teacher: no fee menus; direct API blocked
{ const { ctx, p } = await open(tea, 375, 'light');
  ok('শিক্ষক: টাকা/রসিদ/হিসাব মেনু নেই', !(await p.isVisible('[data-go=collect]')) && !(await p.isVisible('[data-go=receipts]')) && !(await p.isVisible('[data-go=finance]')));
  const st = (await ctx.request.get(B + '/api/fees')).status();
  ok('শিক্ষক: ফি API 403', st === 403);
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
