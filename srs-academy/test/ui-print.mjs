// Step 8খ: prints (form + slip, ID card, QR). Usage: node test/ui-print.mjs <shots dir> <photo.jpg> (dev server running). Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const B = 'http://localhost:8787', OUT = process.argv[2], PHOTO = process.argv[3];
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8' }))[0].results;
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-pr-%'");
clean(); seed('ui-pr-office@example.test', 'office', 'রুমানা'); seed('ui-pr-teacher@example.test', 'teacher', 'করিম');
const off = session('ui-pr-office@example.test'), tea = session('ui-pr-teacher@example.test');
const H = { 'Content-Type': 'application/json', Origin: B, Cookie: '__Host-srs_sid=' + off };
const post = async (p, b) => (await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(b) })).json();
const reg = await post('/api/program', { name: 'নিয়মিত ক্লাস', classes: ['7'] }), sch = await post('/api/program', { name: 'বৃত্তি পরীক্ষার প্রস্তুতি', classes: ['5', '8'] });
const b1 = await post('/api/batch', { program_id: reg.id, class: '7', name: 'সকাল' }), b2 = await post('/api/batch', { program_id: sch.id, class: '5', name: 'বিকাল' });
const s1 = await post('/api/admit', { batch_id: b1.id, name_bn: 'নমুনা শিক্ষার্থী', name_en: 'Sample Student', phone: '01700000002', guardian: 'Sample Guardian', gphone: '01700000001',
  dob: '2013-06-01', address: 'Sample address, Thakurgaon', school: 'Sample School', gender: 'Female', blood: 'B+', pay: '500', photo: readFileSync(PHOTO).toString('base64') });
const s2 = await post('/api/admit', { batch_id: b2.id, name_bn: 'দ্বিতীয় নমুনা', gphone: '01800000001', pay: '' });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme = 'light') {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}: ${m.text()}`)); p.on('pageerror', (e) => errs.push(e.message));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && ![404].includes(r.status()) && errs.push(`${w}: ${r.status()} ${r.url()}`));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); return { ctx, p };
}
{ const { ctx, p } = await open(off, 1280);
  await p.click('.side [data-go=admit]'); await p.waitForSelector('#af'); await p.click('.phead [data-go=print]');
  await p.waitForSelector('#pfind');
  ok('খালি অবস্থায় প্রিন্ট বোতাম বন্ধ', await p.isDisabled('#pgo'));
  await p.fill('#psid', 'SRS-99-B99-999'); await p.click('#pfind .btn'); await p.waitForFunction(() => document.getElementById('perr').textContent);
  ok('ভুল SRS ID: সৎ বার্তা', (await p.textContent('#perr')).includes('কোনো শিক্ষার্থী নেই'));
  await p.fill('#psid', s1.sid.toLowerCase()); await p.click('#pfind .btn'); await p.waitForSelector('.sheet');
  await p.waitForFunction(() => document.querySelector('.fphoto').complete && document.querySelector('.fphoto').naturalWidth > 0);
  const t = await p.textContent('.sheet');
  for (const [n, v] of [['নাম', 'Sample Student'], ['তারিখ dd/mm/yyyy', '01/06/2013'], ['শ্রেণি শুধু ৭', 'Class:7'], ['রোল', '001'], ['পেমেন্ট', '৳500'], ['ইমেইল', 'srsacademy2@gmail.com'], ['লিঙ্গ টিক', '☑ Female']])
    ok(`ফর্মে ${n}`, t.replace(/\s+/g, '').includes(v.replace(/\s+/g, '')) || t.includes(v));
  ok('স্লিপে নাম/রোল/পেমেন্ট আবার আছে', (t.match(/Sample Student/g) || []).length === 2 && (t.match(/৳500/g) || []).length === 2);
  ok('আলাদা প্রোগ্রাম/ব্যাচ সারি নেই', !/Program|Batch|প্রোগ্রাম/.test(t));
  await p.screenshot({ path: `${OUT}/print-form-1280.png`, fullPage: true });
  await p.emulateMedia({ media: 'print' });
  ok('প্রিন্টে শুধু ফর্ম (মেনু/হেডার লুকানো)', !(await p.isVisible('.side')) && !(await p.isVisible('body > header')) && !(await p.isVisible('#pfind')));
  const pdf = await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true }); writeFileSync(`${OUT}/print-form.pdf`, pdf);
  ok(`ফর্ম + স্লিপ এক পাতায় (A4 পাতা: ${(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length})`, (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1);
  await p.emulateMedia({ media: 'screen' });
  await p.click('[data-tab=card]'); await p.waitForSelector('#cqr svg');
  const card = await p.$eval('.idc.front', (e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height]);
  ok(`কার্ড আসল মাপে 54×86 mm (${card.map((x) => (x / 96 * 25.4).toFixed(1)).join('×')})`, Math.abs(card[0] / 96 * 25.4 - 54) < 0.3 && Math.abs(card[1] / 96 * 25.4 - 86) < 0.3);
  const ct = await p.textContent('.cards');
  ok('কার্ডে বাংলা ও ইংরেজি নাম, SRS ID, ফোন', ['নমুনা শিক্ষার্থী', 'Sample Student', s1.sid, '01700000002', '01314-607780', 'srsacademy2@gmail.com'].every((v) => ct.includes(v)));
  // decode the rendered QR from a screenshot
  const png = await p.locator('#cqr').screenshot();
  const payload = await p.evaluate(async (b64) => {
    if (!('BarcodeDetector' in window)) return null;
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    return (await new BarcodeDetector({ formats: ['qr_code'] }).detect(img))[0]?.rawValue ?? '';
  }, png.toString('base64'));
  writeFileSync(`${OUT}/card-qr.png`, png);
  res.push(payload === null ? 'SKIP QR ব্রাউজারে ডিকোড করা যায়নি (BarcodeDetector নেই); card-qr.png ও print-card.pdf আলাদা ডিকোডারে যাচাই করুন' : `${payload === 'https://www.facebook.com/people/SRS-Academy/61584823626761/' ? 'PASS' : 'FAIL'} QR = ${payload}`);
  await p.screenshot({ path: `${OUT}/print-card-1280.png` });
  await p.emulateMedia({ media: 'print' }); writeFileSync(`${OUT}/print-card.pdf`, await p.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })); await p.emulateMedia({ media: 'screen' });
  // special program: name inside the Class field, no photo → placeholder
  await p.click('[data-tab=form]'); await p.fill('#psid', s2.sid); await p.click('#pfind .btn'); await p.waitForFunction((s) => document.querySelector('.sheet')?.textContent.includes('দ্বিতীয়'), s2.sid);
  const t2 = (await p.textContent('.sheet')).replace(/\s+/g, ' ');
  ok('বিশেষ প্রোগ্রামের নাম Class ঘরেই, খালি পেমেন্ট ৳0', t2.includes('5 · বৃত্তি পরীক্ষার প্রস্তুতি') && t2.includes('৳0'));
  await ctx.close(); }
{ const { ctx, p } = await open(off, 375);
  await p.click('.bnav [data-go=admit]'); await p.waitForSelector('#af'); await p.click('.phead [data-go=print]'); await p.waitForSelector('#pfind');
  await p.fill('#psid', s1.sid); await p.click('#pfind .btn'); await p.waitForSelector('.sheet'); await p.waitForTimeout(300);
  ok('ফোনে ফর্ম পুরোটা দেখা যায় (পাশে স্ক্রল নেই)', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: `${OUT}/print-form-375.png`, fullPage: true });
  await p.click('[data-tab=card]'); await p.waitForSelector('#cqr svg');
  ok('ফোনে কার্ড স্ক্রল ছাড়া', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: `${OUT}/print-card-375.png`, fullPage: true });
  await ctx.close(); }
{ const r = await fetch(B + '/api/student?id=' + s1.id, { headers: { Cookie: '__Host-srs_sid=' + tea } });
  ok('শিক্ষক শিক্ষার্থীর রেকর্ড পায় না (403)', r.status === 403);
  ok('লগইন ছাড়া 401', (await fetch(B + '/api/student?id=' + s1.id)).status === 401); }
await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
