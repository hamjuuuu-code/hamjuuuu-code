// Step 8: admission screen (programs/batches, photo resize incl. HEIC, roll/SRS ID, roles). Usage: node test/ui-admit.mjs <shots dir> <photos dir>
// Photos dir needs big.heic, noisy-rot.jpg (EXIF orientation 6, ~12 MB), bad.jpg (not an image). Dev server running. Synthetic data only.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2], PH = process.argv[3];
const sql = (q) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8' }))[0].results;
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM receipt_lines; DELETE FROM receipts; DELETE FROM waiver_log; DELETE FROM waivers; DELETE FROM fee_rates; DELETE FROM students; DELETE FROM batches; DELETE FROM programs; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-ad-%'");
clean();
seed('ui-ad-owner@example.test', 'owner', 'হামজা'); seed('ui-ad-office@example.test', 'office', 'রুমানা'); seed('ui-ad-teacher@example.test', 'teacher', 'করিম স্যার');
const own = session('ui-ad-owner@example.test'), off = session('ui-ad-office@example.test'), tea = session('ui-ad-teacher@example.test');
const yy = new Date(Date.now() + 6 * 3600e3).toISOString().slice(2, 4);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 900 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && ![400, 409].includes(r.status()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`));
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready);
  return { ctx, p };
}
const txt = (p, s) => p.textContent(s).then((x) => x.trim());
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);
const imgSize = (p) => p.evaluate(() => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = document.getElementById('pimg').src; }));

// Office on a phone: set up program/class/batch, photos, admit twice
{ const { ctx, p } = await open(off, 375, 'light');
  await p.click('.bnav [data-go=admit]'); await p.waitForSelector('#af');
  ok('অফিস: ভর্তি পেজ খোলে, প্রোগ্রাম নেই বার্তা', (await txt(p, '#aprog')).includes('এখনো কোনো প্রোগ্রাম নেই'));
  await p.click('#npBtn'); await p.click('[data-idea="0"]');
  ok('প্রস্তাব চাপলে নাম + ১–১০ শ্রেণি বসে', await p.inputValue('#npn') === 'নিয়মিত ক্লাস' && (await p.$$('#npc input:checked')).length === 10);
  await p.click('#npGo'); await p.waitForFunction(() => document.querySelector('#aprog option:checked')?.textContent === 'নিয়মিত ক্লাস');
  ok('শ্রেণি বাছার আগে ব্যাচ বন্ধ', await p.isDisabled('#abatch') && await p.isDisabled('#nbBtn'));
  await p.selectOption('#acls', '3');
  ok('ব্যাচ নেই বার্তা', (await txt(p, '#abatch')).includes('ব্যাচ নেই'));
  await p.click('#nbBtn'); await p.click('[data-bidea="সকাল"]'); await p.click('#nbGo');
  await p.waitForFunction(() => /SRS-\d\d-B\d+-001/.test(document.getElementById('idbox').textContent));
  ok('নতুন ব্যাচ বাছাই হয়ে রোল ০০১ দেখায়', (await txt(p, '#idbox')).includes('সম্ভাব্য রোল 001'));
  await p.click('#nbBtn'); await p.fill('#nbn', 'বিকাল'); await p.click('#nbGo'); await p.waitForFunction(() => document.querySelector('#abatch option:checked')?.textContent === 'বিকাল');
  await p.screenshot({ path: `${OUT}/admit-375-light.png`, fullPage: true });
  ok('৩৭৫px স্ক্রল নেই', await noScroll(p));
  // photos
  await p.setInputFiles('#pfile', `${PH}/big.heic`); await p.waitForFunction(() => /ছবি বসেছে/.test(document.getElementById('pst').textContent), null, { timeout: 60000 });
  const heic = await imgSize(p);
  ok(`HEIC খোলে ও ছোট হয় (${heic.join('×')})`, heic[0] === 640 && heic[1] === 480);
  await p.setInputFiles('#pfile', `${PH}/noisy-rot.jpg`); await p.waitForFunction(() => /480×640|৪৮০×৬৪০/.test(document.getElementById('pst').textContent), null, { timeout: 60000 });
  ok('১২ MB JPEG: দিক ঠিক থাকে (খাড়া 480×640), ১৫০KB-এর মধ্যে', /KB/.test(await txt(p, '#pst')) && (await imgSize(p))[1] === 640);
  const kb = Number((await txt(p, '#pst')).match(/([০-৯\d]+) KB/)[1].replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)));
  ok(`ছবির সাইজ ${kb} KB ≤ 150`, kb <= 150);
  await p.setInputFiles('#pfile', `${PH}/bad.jpg`); await p.waitForFunction(() => /খোলা যায়নি/.test(document.getElementById('pst').textContent));
  ok('ভুল ফাইল: সৎ বার্তা, আগের ছবি থাকে', (await imgSize(p))[1] === 640);
  // validation
  await p.click('#ago');
  ok('খালি জমা: ব্যাচ আছে, নামের ভুল দেখায়', (await txt(p, '#aerr')).includes('নাম দিন'));
  await p.fill('#a_name_bn', 'নমুনা শিক্ষার্থী'); await p.fill('#a_name_en', 'Sample Student'); await p.fill('#a_gphone', '12345'); await p.click('#ago');
  ok('ভুল ফোন ধরে', (await txt(p, '#e_gphone')).includes('01XXXXXXXXX'));
  await p.fill('#a_gphone', '০১৭০০-০০০০০১'); await p.fill('#a_guardian', 'নমুনা অভিভাবক'); await p.selectOption('#a_gender', 'Female'); await p.selectOption('#a_blood', 'B+');
  // language switch keeps typed data
  await p.click('#menu button[data-lang=en]', { force: true }).catch(() => {});
  await p.evaluate(() => document.querySelector('#lang2 [data-lang=en]').click()); await p.waitForSelector('#af');
  ok('ভাষা বদলালে লেখা থাকে', await p.inputValue('#a_name_bn') === 'নমুনা শিক্ষার্থী' && (await txt(p, '#idbox')).includes('Expected roll'));
  await p.evaluate(() => document.querySelector('#lang2 [data-lang=bn]').click()); await p.waitForSelector('#af');
  await p.click('#ago'); await p.waitForSelector('#okh');
  const sid1 = await txt(p, '.kv dd:nth-of-type(2)');
  ok(`ভর্তি হয়: ${sid1}, রোল 001`, new RegExp(`^SRS-${yy}-B\\d+-001$`).test(sid1) && (await txt(p, '.kv dd:nth-of-type(3)')) === '001');
  await p.screenshot({ path: `${OUT}/admit-done-375.png` });
  const st = sql("SELECT id, gphone, pay, photo_key FROM students")[0];
  ok('ফোন বাংলা অঙ্ক থেকে ঠিক হয়, পেমেন্ট খালি = ০', st.gphone === '01700000001' && st.pay === 0 && st.photo_key);
  const ph = await p.evaluate(async (id) => { const r = await fetch('/api/photo?id=' + id); const b = await r.blob(); const i = await createImageBitmap(b); return [r.status, b.size, i.width, i.height]; }, st.id);
  ok(`সার্ভারে শুধু ছোট ছবি (${ph[1]} B, ${ph[2]}×${ph[3]})`, ph[0] === 200 && ph[1] <= 150 * 1024 && ph[3] === 640);
  await p.click('#anext'); await p.waitForFunction(() => /-002/.test(document.getElementById('idbox').textContent));
  ok('পরের ভর্তি: একই ব্যাচ থাকে, রোল ০০২, ফর্ম খালি', await p.inputValue('#a_name_bn') === '' && (await txt(p, '#abatch')).includes('বিকাল') === true);
  // the other batch of the same class also starts at 001
  await p.selectOption('#abatch', { label: 'সকাল' }); await p.waitForFunction(() => /-001/.test(document.getElementById('idbox').textContent));
  ok('একই শ্রেণির অন্য ব্যাচে আবার ০০১, SRS ID আলাদা', !(await txt(p, '#idbox')).includes(sid1));
  // programs & batches list: rename + archive
  await p.click('#setBtn'); await p.click('.srow.sb:has-text("সকাল") [data-r]'); await p.fill('.srow.sb:has-text("সকাল") .ren input', 'সকাল ৮টা');
  await p.click('.srow.sb:has-text("সকাল") .ren .btn'); await p.waitForSelector('.srow.sb:has-text("সকাল ৮টা")');
  await p.click('.srow.sb:has-text("বিকাল") [data-ar="1"]'); ok('আর্কাইভে দুবার চাপতে হয়', (await txt(p, '.srow.sb:has-text("বিকাল") [data-ar="1"]')).includes('নিশ্চিত'));
  await p.click('.srow.sb:has-text("বিকাল") [data-ar="1"]'); await p.waitForSelector('.srow.sb:has-text("বিকাল") [data-ar="0"]');
  ok('আর্কাইভ ব্যাচ ভর্তির তালিকায় নেই, পুরোনো SRS ID অপরিবর্তিত', !(await txt(p, '#abatch')).includes('বিকাল') && sql(`SELECT sid FROM students WHERE id=${st.id}`)[0].sid === sid1);
  await p.screenshot({ path: `${OUT}/admit-setup-375.png`, fullPage: true });
  await ctx.close(); }

for (const [w, scheme] of [[1280, 'dark'], [1280, 'light'], [320, 'light'], [375, 'dark']]) {
  const { ctx, p } = await open(own, w, scheme);
  await p.click(w > 900 ? '.side [data-go=admit]' : '.bnav [data-go=admit]'); await p.waitForSelector('#af');
  await p.selectOption('#aprog', { label: 'নিয়মিত ক্লাস' }); await p.selectOption('#acls', '3'); await p.waitForFunction(() => /SRS-/.test(document.getElementById('idbox').textContent));
  ok(`মালিক ${w}${scheme}: স্ক্রল নেই`, await noScroll(p));
  // unreadable text check: every label/input text colour vs its background
  const low = await p.evaluate(() => {
    const L = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bg = (el) => { for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (!/rgba\(.*, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
    return [...document.querySelectorAll('#amain label, #amain input, #amain select, #amain small, #amain h2, #amain .idbox b, #amain .btn')].filter((e) => e.offsetParent && e.textContent.trim() || e.value)
      .map((e) => { const a = L(getComputedStyle(e).color), b = L(bg(e)); return [(Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), e.id || e.textContent.trim().slice(0, 20)]; }).filter(([r]) => r < 4.5);
  });
  ok(`মালিক ${w}${scheme}: সব লেখা পড়া যায় (কনট্রাস্ট ≥ 4.5)`, low.length === 0 || console.log(low));
  await p.screenshot({ path: `${OUT}/admit-${w}-${scheme}.png`, fullPage: w < 500 });
  await ctx.close();
}

// Own class names + adding a class later
{ const { ctx, p } = await open(own, 375, 'light');
  await p.click('.bnav [data-go=admit]'); await p.waitForSelector('#af');
  await p.click('#npBtn'); await p.fill('#npn', 'প্রি-স্কুল'); await p.fill('#npx', 'প্লে'); await p.click('#npxGo'); await p.fill('#npx', 'নার্সারি'); await p.press('#npx', 'Enter');
  await p.fill('#npx', 'প্লে'); await p.click('#npxGo');
  ok('একই শ্রেণি দুবার যোগ হয় না', (await p.textContent('#nperr')).includes('আগেই আছে'));
  await p.click('#npGo'); await p.waitForFunction(() => document.querySelector('#aprog option:checked')?.textContent === 'প্রি-স্কুল');
  ok('নিজের শ্রেণির নাম তালিকায় যেমন লেখা তেমন', (await p.$$eval('#acls option', (o) => o.map((x) => x.textContent))).join('|') === 'বেছে নিন|নার্সারি|প্লে');
  await p.click('#setBtn'); const row = '.srow:not(.sb):has-text("প্রি-স্কুল")';
  await p.click(`${row} [data-c]`); await p.fill(`${row} .addc input`, 'কেজি'); await p.click(`${row} .addc .btn`);
  await p.waitForFunction(() => [...document.querySelectorAll('#acls option')].some((o) => o.textContent === 'কেজি'));
  ok('পরে প্রোগ্রামে নতুন শ্রেণি যোগ হয়', true);
  ok('নাম বদলের ঘর লুকানো থাকে', !(await p.isVisible(`${row} .ren:not(.addc)`)));
  await p.screenshot({ path: `${OUT}/admit-ownclass-375.png`, fullPage: true });
  await ctx.close(); }

// Teacher: no admission page
{ const { ctx, p } = await open(tea, 375, 'light');
  ok('শিক্ষকের মেনুতে ভর্তি নেই', !(await p.$('[data-go=admit]')));
  ok('শিক্ষক /api/setup চাইলে 403', await p.evaluate(async () => (await fetch('/api/setup')).status) === 403); errs.splice(errs.findIndex((e) => e.includes('/api/setup')), 1);
  await ctx.close(); }

await browser.close(); clean();
console.log(res.join('\n')); if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
