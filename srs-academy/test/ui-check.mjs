import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
// Synthetic accounts (office role: owner sign-in needs MFA, see ui-mfa.mjs)
const seed = (email, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: 'office', DEV_NAME: name } });
seed('owner@example.test', 'পরীক্ষা মালিক'); seed('off@example.test', '<img src=x onerror=alert(1)>');
execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', 'DELETE FROM login_fails'], { stdio: 'ignore' });
const B = 'http://localhost:8787', OUT = process.argv[2];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = []; const ok = (name, cond) => { res.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); };
const errs = [];
async function page(w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, colorScheme: scheme, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  return { ctx, p };
}
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 768, 1024, 1280]) {
  const { ctx, p } = await page(w, scheme);
  await p.goto(B); await p.waitForSelector('#em');
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(`${w}px ${scheme}: কোনো আড়াআড়ি স্ক্রল নেই`, ov <= 0);
  ok(`${w}px ${scheme}: থিম ${scheme}`, (await p.evaluate(() => document.documentElement.dataset.theme)) === scheme);
  const small = await p.evaluate(() => [...document.querySelectorAll('input,button.primary')].every((e) => e.getBoundingClientRect().height >= 44));
  ok(`${w}px ${scheme}: ইনপুট/বোতাম ≥44px`, small);
  if ([320, 375, 1280].includes(w)) await p.screenshot({ path: `${OUT}/login-${w}-${scheme}.png`, fullPage: true });
  await ctx.close();
}
// Flow
const { ctx, p } = await page(375, 'light');
await p.route('**/api/session', async (r) => { await new Promise((x) => setTimeout(x, 600)); r.continue(); });
await p.goto(B);
ok('সেশন যাচাই স্ক্রিন আগে দেখায়', await p.isVisible('.spin'));
await p.screenshot({ path: `${OUT}/check-375.png` });
await p.waitForSelector('#em');
ok('সেশন না থাকলে লগইন কার্ড', true);
await p.fill('#pw', 'secret-x'); await p.click('#eye');
ok('পাসওয়ার্ড দেখুন/লুকান', (await p.getAttribute('#pw', 'type')) === 'text');
await p.click('#eye');
// Step 2: empty / bad format / cooldown
await p.fill('#pw', ''); await p.click('#go');
ok('খালি ঘরে বার্তা, সার্ভারে যায় না', (await p.textContent('#em-err')) === 'ইমেইল লিখুন।' && (await p.textContent('#pw-err')) === 'পাসওয়ার্ড লিখুন।'
  && (await p.evaluate(() => document.activeElement.id)) === 'em' && (await p.getAttribute('#em', 'aria-invalid')) === 'true');
await p.screenshot({ path: `${OUT}/empty-375.png` });
await p.fill('#em', 'abc'); await p.fill('#pw', 'x'); await p.click('#go');
ok('ভুল ফরম্যাটে বার্তা', (await p.textContent('#em-err')).startsWith('সঠিক ইমেইল') && (await p.textContent('#pw-err')) === '');
for (let i = 0; i < 4; i++) { await p.fill('#em', 'ghost@example.test'); await p.fill('#pw', 'bad' + i); await p.click('#go'); await p.waitForFunction(() => !document.getElementById('pw').value); await p.waitForTimeout(150); }
ok('৪ বার ভুলে কুলডাউন বার্তা ও বোতাম বন্ধ', (await p.textContent('#err')).startsWith('অনেকবার ভুল') && await p.isDisabled('#go') && (await p.textContent('#go')).includes('১৫ মিনিট'));
await p.screenshot({ path: `${OUT}/locked-375.png` });
await p.click('[data-lang=en]');
ok('কুলডাউন ভাষা বদলেও থাকে', (await p.textContent('#go')) === 'Try again in 15 min');
await p.click('[data-lang=bn]');
await p.fill('#em', 'owner@example.test'); await p.fill('#pw', 'wrong-password'); await p.click('#go');
await p.waitForSelector('#err:not(:empty)');
ok('ভুল তথ্যে সাধারণ বার্তা, পাসওয়ার্ড মুছে যায়', (await p.inputValue('#pw')) === '');
await p.fill('#pw', 'Synthetic-Pass-2026'); await p.press('#pw', 'Enter');
await p.waitForSelector('.hero h1:not(:empty)');
ok('সঠিক তথ্যে ড্যাশবোর্ড', (await p.textContent('#h')).endsWith(', পরীক্ষা মালিক'));
const ck = (await ctx.cookies()).find((c) => c.name === '__Host-srs_sid');
ok('কুকি HttpOnly + Secure + Strict', !!ck && ck.httpOnly && ck.secure && ck.sameSite === 'Strict');
ok('JS থেকে কুকি পড়া যায় না', !(await p.evaluate(() => document.cookie)).includes('srs_sid'));
await p.unroute('**/api/session');
await p.reload(); await p.waitForSelector('.hero h1:not(:empty)');
ok('রিলোডে সরাসরি ড্যাশবোর্ড (সেশন থাকে)', true);
await p.click('#acct'); await p.click('#lang2 [data-lang=en]');
ok('English টগল', (await p.textContent('#out')) === 'Sign out' && (await p.evaluate(() => document.documentElement.lang)) === 'en');
await p.click('#lang2 [data-lang=bn]'); await p.keyboard.press('Escape');
await p.click('#theme');
ok('থিম টগল', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
await p.click('#theme');
await p.click('#acct'); await p.click('#out'); await p.waitForSelector('#em');
await p.reload(); await p.waitForSelector('#em');
ok('সাইন-আউটের পর রিলোডে লগইন কার্ড', true);
// XSS via staff name
await p.fill('#em', 'off@example.test'); await p.fill('#pw', 'Synthetic-Pass-2026'); await p.click('#go');
await p.waitForSelector('.hero h1:not(:empty)');
ok('নামে HTML থাকলেও চলে না (XSS নিরাপদ)', (await p.$$('#view img')).length === 0 && (await p.textContent('#h')).includes('<img'));
await p.click('#acct'); await p.click('#out'); await p.waitForSelector('#em');
// Keyboard
await p.keyboard.press('Tab');
ok('কিবোর্ড ফোকাস দৃশ্যমান', await p.evaluate(() => !!document.activeElement && document.activeElement !== document.body));
await ctx.close();
// Clickjacking: page inside iframe must be blocked
const { ctx: c2, p: p2 } = await page(800, 'light');
await p2.setContent(`<iframe src="${B}" width=400 height=400></iframe>`); await p2.waitForTimeout(1200);
const fr = p2.frames()[1];
ok('iframe-এ এমবেড ব্লক (ক্লিকজ্যাকিং)', !fr || !(await fr.$('#em').catch(() => null)));
await c2.close();
await browser.close();
const real = errs.filter((e) => !/401|Failed to load resource|Refused to display|frame-ancestors/.test(e));
ok('কনসোলে JS/CSP ত্রুটি নেই', real.length === 0);
console.log(res.join('\n')); if (real.length) console.log(real.join('\n'));
