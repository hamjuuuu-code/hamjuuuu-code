// Step 6: dashboard UI at phone/desktop widths, light/dark. Usage: node test/ui-dash.mjs <shots dir> (dev server running)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
seed('ui-dash-owner@example.test', 'owner', 'হামজা'); seed('ui-dash-office@example.test', 'office', 'অফিস <b>x</b>');
const own = session('ui-dash-owner@example.test'), off = session('ui-dash-office@example.test');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme, h = 812) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  return { ctx, p };
}
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 768, 1280]) {
  const { ctx, p } = await open(own, w, scheme, w < 500 ? 812 : 860);
  ok(`${w}px ${scheme}: কোনো আড়াআড়ি স্ক্রল নেই`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  ok(`${w}px ${scheme}: মালিক ৪টা কার্ড`, (await p.$$('#stats .st')).length === 4);
  const phone = w < 900;
  ok(`${w}px ${scheme}: ${phone ? 'নিচের মেনু' : 'বাম মেনু'}`, await p.isVisible(phone ? '.bnav' : '.side') && !(await p.isVisible(phone ? '.side' : '.bnav')));
  ok(`${w}px ${scheme}: বোতাম ≥44px`, await p.evaluate(() => [...document.querySelectorAll('.act,.bnav button,.tile,#acct')].filter((e) => e.offsetParent).every((e) => e.getBoundingClientRect().height >= 44)));
  if ([375, 1280].includes(w)) {
    await p.screenshot({ path: `${OUT}/dash-${w}-${scheme}.png` });
    if (phone) { await p.evaluate(() => scrollTo(0, 1e5)); await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/dash-${w}-${scheme}-2.png` }); }
  }
  await ctx.close();
}
{ const { ctx, p } = await open(own, 375, 'light');
  ok('শুভেচ্ছায় নাম ও ভূমিকা', (await p.textContent('#h')).endsWith(', হামজা') && (await p.textContent('#today')).endsWith('মালিক'));
  ok('ক্লাস নেই বার্তা, ভুয়া সংখ্যা নেই', (await p.textContent('#cls')).includes('আজ কোনো ক্লাস নেই') && (await p.textContent('#stats')).includes('৳০'));
  await p.click('.tiles [data-go=teachers]'); await p.waitForSelector('#tcmain .dcard'); ok('শিক্ষক টাইল শিক্ষক পাতা খোলে ("পরের ধাপে" আর নেই)', (await p.textContent('#h')) === 'শিক্ষক' && !(await p.isVisible('#toast.show')));
  await p.evaluate(() => show('dash')); await p.waitForSelector('#stats .st');
  await p.click('#acct'); await p.click('#lang2 [data-lang=en]'); ok('English টগল (ফোনে মেনুর ভেতরে)', (await p.textContent('.act.p')).includes('Take payment') && (await p.textContent('#h')).includes('হামজা'));
  await p.click('#lang2 [data-lang=bn]'); await p.keyboard.press('Escape');
  await p.click('#acct'); ok('অ্যাকাউন্ট মেনু খোলে', await p.isVisible('#out') && (await p.textContent('#mname')) === 'হামজা');
  await p.keyboard.press('Escape'); ok('Esc চাপলে মেনু বন্ধ', !(await p.isVisible('#out')));
  await p.click('#acct'); await p.click('#out'); await p.waitForSelector('#em');
  ok('সাইন-আউট → লগইন, উপরের অ্যাকাউন্ট বোতাম লুকানো', !(await p.isVisible('#acct')) && !(await p.isVisible('.bnav')));
  await p.reload(); await p.waitForSelector('#em'); ok('সাইন-আউটের পর রিলোডে লগইন', true);
  await ctx.close(); }
{ const { ctx, p } = await open(off, 375, 'light');
  ok('অফিস: টাকার কার্ড ও বকেয়া দেখায় না', (await p.$$('#stats .st')).length === 2 && !(await p.isVisible('#duesBox')));
  ok('নামে HTML চলে না (XSS নিরাপদ)', (await p.$$('#view b.x, .hero b')).length === 0 && (await p.textContent('#h')).includes('<b>'));
  sql("DELETE FROM sessions WHERE staff_id=(SELECT id FROM staff WHERE email='ui-dash-office@example.test')");
  await p.reload(); await p.waitForSelector('#em'); ok('সেশন বাতিল হলে লগইনে ফেরে', true);
  await ctx.close(); }
await browser.close();
sql("DELETE FROM staff WHERE email LIKE 'ui-dash-%'");
console.log(res.join('\n')); if (errs.length) console.log('CONSOLE ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
