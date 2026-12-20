// Step 14: data & backup UI (export, import, backup / restore). Usage: node test/ui-data.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync, readFileSync } from 'node:fs';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM sms_reminded; DELETE FROM sms_msgs; DELETE FROM sms_sends; DELETE FROM exam_marks; DELETE FROM exams; DELETE FROM notices; DELETE FROM routines; DELETE FROM expenses; DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM att_changes; DELETE FROM att_marks; DELETE FROM att_days; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-dt-%'");
const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10), Y = +today.slice(0, 4), yy = String(Y % 100).padStart(2, '0');
clean();
seed('ui-dt-owner@example.test', 'owner', 'হামজা'); seed('ui-dt-office@example.test', 'office', 'রুমানা');
const names = ['আরিফ হাসান', 'সুমাইয়া আক্তার', 'তানভীর আহমেদ', 'নুসরাত জাহান', '=HYPERLINK("x")', 'মিম আক্তার'];
sql(`INSERT INTO programs (id,name,classes,created_at) VALUES (1,'নিয়মিত ক্লাস','["3","8"]',0);
  INSERT INTO batches (id,program_id,class,name,created_at) VALUES (1,1,'3','সকাল',0),(2,1,'8','বিকাল',0);
  INSERT INTO students (id,sid,batch_id,year,roll,adm_date,name_bn,guardian,gphone,school,created_at) VALUES ${names.map((n, i) => `(${i + 1},'SRS-${yy}-B01-00${i + 1}',1,${Y},${i + 1},'${today}','${n.replace(/'/g, "''")}','অভিভাবক ${i + 1}','0171100000${i + 1}','ঠাকুরগাঁও সরকারি বালক উচ্চ বিদ্যালয়',0)`).join(',')},
  (7,'SRS-${yy}-B02-001',2,${Y},1,'${today}','লামিয়া','অভিভাবক','01711000009','',0)`);
const own = session('ui-dt-owner@example.test'), off = session('ui-dt-office@example.test');

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  return { ctx, p };
}
const toData = async (p, w) => { if (w < 900) await p.click('.tiles [data-go=backup]'); else await p.click('.side [data-go=backup]'); await p.waitForSelector('.dttabs'); await p.waitForTimeout(300); };
const tab = async (p, k) => { await p.click(`.dttabs [data-dt=${k}]`); await p.waitForTimeout(500); };
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const txt = (p, s) => p.textContent(s);

{ const { ctx, p } = await open(own, 1280, 'light');
  await toData(p, 1280);
  ok('তিনটি কাজ: এক্সপোর্ট, ইমপোর্ট, ব্যাকআপ/রিস্টোর', (await p.$$('.dttabs [data-dt]')).length === 3);
  await p.click('#xpgo'); await p.waitForSelector('#xpout .rptab');
  ok('এক্সপোর্ট প্রিভিউ: ৭টি সারি ও কলাম', /৭টি সারি/.test(await txt(p, '#xpout')) && /অভিভাবকের ফোন/.test(await txt(p, '#xpout')));
  await p.check('input[name=xpr][value="1"]'); await p.fill('#xpf', today); await p.fill('#xpto', '2001-01-01'); await p.click('#xpgo'); await p.waitForTimeout(150);
  ok('ভুল তারিখ সীমা ধরা পড়ে', /পরে হতে পারে না/.test(await txt(p, '#xperr')));
  await p.fill('#xpto', today); await p.selectOption('#xpb', '2'); await p.click('#xpgo'); await p.waitForTimeout(600);
  ok('তারিখ + ব্যাচ ফিল্টারে ১টি সারি', /১টি সারি/.test(await txt(p, '#xpout')));
  await p.check('input[name=xpr][value="0"]'); await p.selectOption('#xpb', ''); await p.click('#xpgo'); await p.waitForTimeout(600); await p.waitForSelector('#xpx');
  await p.screenshot({ path: `${OUT}/data-export-1280-light.png`, fullPage: true });
  let [dl] = await Promise.all([p.waitForEvent('download'), p.click('#xpx')]); const xl = `${OUT}/export.xlsx`; await dl.saveAs(xl);
  [dl] = await Promise.all([p.waitForEvent('download'), p.click('#xpcsv')]); const csv = `${OUT}/export.csv`; await dl.saveAs(csv);
  const ct = readFileSync(csv, 'utf8');
  ok('CSV: UTF-8 BOM, বাংলা ঠিক, ফর্মুলা নিরাপদ', ct.charCodeAt(0) === 0xfeff && ct.includes('আরিফ হাসান') && ct.includes(`"'=HYPERLINK(""x"")"`));
  const rows = await p.evaluate(async (b64) => readXlsx(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer), readFileSync(xl).toString('base64'));
  ok('XLSX আবার পড়া যায়: বাংলা, ফোনের শুরুর ০, কলাম', rows.length === 8 && rows[1].includes('আরিফ হাসান') && rows[1].includes('01711000001') && rows[0][0] === 'SRS ID');
  // import an old list (CSV): two good rows, one without a name, one already in SRS
  writeFileSync(`${OUT}/old.csv`, '\ufeffনাম,অভিভাবকের ফোন,ভর্তির তারিখ,রোল,SRS ID\n"পুরোনো ছাত্র ১",01811000001,05/01/2018,3,SRS-18-B01-003\n"পুরোনো ছাত্র ২",01811000002,2018-02-01,,\n"",01811000003,01/02/2018,,\n"আরিফ হাসান",01711000001,01/02/2018,,\n');
  await tab(p, 'imp'); await p.selectOption('#ipb', '1'); await p.setInputFiles('#ipf', `${OUT}/old.csv`); await p.waitForSelector('#ipchk');
  ok('কলাম নিজে থেকে মেলানো (নাম, ফোন, তারিখ)', (await p.$eval('.ipmap select[data-k=name_bn]', (x) => x.value)) === '0' && (await p.$eval('.ipmap select[data-k=gphone]', (x) => x.value)) === '1' && (await p.$eval('.ipmap select[data-k=adm_date]', (x) => x.value)) === '2');
  await p.click('#ipchk'); await p.waitForSelector('.iptab');
  ok('যাচাই: ঠিক ২, দেখে নিন ১, বাদ ১', /ঠিক ২ · দেখে নিন ১ · বাদ ১/.test(await txt(p, '#ipout')));
  ok('ডুপ্লিকেট আর ভুল সারি চিহ্নিত, টিক ছাড়া', /একই নাম ও ফোন আগেই আছে/.test(await txt(p, '.iptab')) && await p.isDisabled('.iptab [data-i="2"]') && !(await p.isChecked('.iptab [data-i="3"]')));
  ok('অনুমোদন ছাড়া সংরক্ষণ বন্ধ', await p.isDisabled('#ipsave'));
  await p.screenshot({ path: `${OUT}/data-import-1280-light.png`, fullPage: true });
  await p.check('#ipok'); await p.click('#ipsave'); await p.waitForTimeout(900);
  ok('২ জন যোগ হলো', /২ জন শিক্ষার্থী যোগ/.test(await txt(p, '#toast')));
  const kept = await p.evaluate(async () => (await (await fetch('/api/export?type=admissions')).json()).rows.map((r) => r[0]));
  ok('পুরোনো SRS ID রাখা হলো', kept.includes('SRS-18-B01-003'));
  // backup + restore
  await tab(p, 'bk'); await p.waitForSelector('#bkdl');
  [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bkdl')]); const bf = `${OUT}/backup.json`; await dl.saveAs(bf);
  const bkTxt = readFileSync(bf, 'utf8'), bk = JSON.parse(bkTxt);
  ok('ব্যাকআপে ৯ জন শিক্ষার্থী, পাসওয়ার্ড/লগইন নেই', bk.tables.students.length === 9 && !bkTxt.includes('password') && !bkTxt.includes('token_hash'));
  await p.click('#bksnap'); await p.waitForSelector('#bklist [data-key]');
  ok('স্ন্যাপশট তালিকায়', /নিজে নেওয়া/.test(await txt(p, '#bklist')));
  sql("DELETE FROM students WHERE name_bn LIKE 'পুরোনো%'");
  await p.setInputFiles('#bkf', bf); await p.waitForSelector('#bkword');
  ok('রিস্টোর যাচাই: ফাইল ঠিক, ব্যাকআপে ৯ বনাম এখন ৭', /ফাইল ঠিক আছে/.test(await txt(p, '#bkchk')) && /শিক্ষার্থী\s*৯\s*৭/.test(await txt(p, '#bkchk')));
  ok('RESTORE না লিখলে বোতাম বন্ধ', await p.isDisabled('#bkgo'));
  await p.screenshot({ path: `${OUT}/data-restore-1280-light.png`, fullPage: true });
  await p.fill('#bkword', 'RESTORE'); await p.click('#bkgo'); await p.waitForTimeout(1500);
  ok('রিস্টোর হলো, আগের ডেটার স্ন্যাপশট রাখা', /রিস্টোর হয়েছে/.test(await txt(p, '#toast')) && /রিস্টোরের আগের/.test(await txt(p, '#bklist')));
  const n = await p.evaluate(async () => (await (await fetch('/api/export?type=admissions')).json()).rows.length);
  ok('রিস্টোরের পর ৯ জন ফিরে এসেছে', n === 9);
  ok('১২৮০: স্ক্রল নেই', await noScroll(p));
  await ctx.close(); }

{ const { ctx, p } = await open(own, 390, 'dark');
  await toData(p, 390); await p.click('#xpgo'); await p.waitForSelector('#xpout .rptab');
  ok('৩৯০ ডার্ক: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/data-export-390-dark.png`, fullPage: true });
  await tab(p, 'bk'); await p.waitForSelector('#bkdl'); ok('৩৯০ ব্যাকআপ: স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/data-backup-390-dark.png`, fullPage: true });
  await ctx.close(); }

{ const { ctx, p } = await open(off, 390, 'light');
  ok('অফিস: ডেটা ও ব্যাকআপ মেনু নেই', !(await p.$('[data-go=backup]')));
  await ctx.close(); }

await browser.close(); clean();
ok('কনসোল/নেটওয়ার্ক ত্রুটি নেই', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
