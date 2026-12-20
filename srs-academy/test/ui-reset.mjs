// UI check for step 5 (forgot password + /reset page) against the local dev server (DEV_MAIL=1). Synthetic data only.
// Usage: node test/ui-reset.mjs <screenshot-dir>
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--json', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
const EMAIL = 'uirs@example.test';
execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: EMAIL, DEV_PASSWORD: 'Old-UI-Pass-2026', DEV_ROLE: 'office', DEV_NAME: 'রহিম <img src=x onerror=alert(1)>' } });
sql("DELETE FROM pw_resets; DELETE FROM login_fails WHERE key LIKE 'a:%' OR key LIKE 'q:%' OR key LIKE 'r:%'");
const mk = () => {
  const tk = randomBytes(32).toString('base64url');
  sql(`INSERT INTO pw_resets (token_hash,staff_id,expires_at) SELECT '${createHash('sha256').update(tk).digest('hex')}', id, ${Date.now() + 1800e3} FROM staff WHERE email='${EMAIL}'`);
  return tk;
};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function page(w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, colorScheme: scheme });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  p.on('response', (r) => r.status() === 404 && !r.url().endsWith('/favicon.ico') && errs.push('404 ' + r.url())); p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  return { ctx, p };
}
const fit = async (p, name) => {
  ok(`${name}: আড়াআড়ি স্ক্রল নেই`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  ok(`${name}: ইনপুট/বোতাম ≥44px`, await p.evaluate(() => [...document.querySelectorAll('input:not([hidden]),button.primary,button.link')].every((e) => e.getBoundingClientRect().height >= 44)));
};
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 1280]) {
  const { ctx, p } = await page(w, scheme);
  await p.goto(B); await p.click('#forgot'); await p.waitForSelector('#em');
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await fit(p, `${w}px ${scheme} forgot`); await p.screenshot({ path: `${OUT}/forgot-${w}-${scheme}.png`, fullPage: true });
  await p.goto(`${B}/reset#${mk()}`); await p.waitForSelector('#pw2'); await p.waitForTimeout(300);
  await fit(p, `${w}px ${scheme} reset`); await p.screenshot({ path: `${OUT}/reset-${w}-${scheme}.png`, fullPage: true });
  await ctx.close();
}
const { ctx, p } = await page(375, 'light');
await p.goto(B); await p.waitForSelector('#em');
await p.fill('#em', 'uirs@example.test'); await p.click('#forgot');
ok('লগইনের ইমেইল ফর্মে চলে আসে', (await p.inputValue('#em')) === EMAIL);
await p.fill('#em', ''); await p.click('#go');
ok('খালি ইমেইলে বার্তা', (await p.textContent('#em-err')).includes('ইমেইল লিখুন'));
await p.fill('#em', 'bad'); await p.click('#go');
ok('ভুল ফরম্যাটে বার্তা', (await p.textContent('#em-err')).includes('সঠিক ইমেইল'));
await p.fill('#em', 'nobody@example.test'); await p.click('#go'); await p.waitForSelector('text=ইমেইল দেখুন');
ok('অচেনা ইমেইলেও একই বার্তা', (await p.textContent('#view')).includes('অ্যাকাউন্ট থাকলে লিংক পাঠানো হয়েছে'));
await p.screenshot({ path: `${OUT}/forgot-sent-375.png`, fullPage: true });
await p.click('#tologin'); await p.click('#forgot'); await p.fill('#em', EMAIL); await p.click('#go'); await p.waitForSelector('text=ইমেইল দেখুন');
ok('আসল ইমেইলে লিংক তৈরি', /"c": 1/.test(sql('SELECT COUNT(*) c FROM pw_resets')));
await p.click('#tologin'); await p.click('#forgot'); await p.click('#back');
ok('ফিরলে সাইন-ইন পেজ', !!(await p.$('#pw')));
const tk = mk();
await p.goto(`${B}/reset#${tk}`); await p.waitForSelector('#pw2');
ok('টোকেন অ্যাড্রেস বার থেকে মুছে যায়', p.url() === `${B}/reset`);
ok('নাম HTML হিসেবে চলে না (XSS নিরাপদ)', (await p.$$('#view img')).length === 0 && (await p.textContent('#iname')).includes('<img'));
ok('শিরোনাম "নতুন পাসওয়ার্ড দিন"', (await p.textContent('h1')).includes('নতুন পাসওয়ার্ড দিন'));
await p.fill('#pw', '1234567890'); await p.click('#go');
ok('সহজ পাসওয়ার্ডে বার্তা', (await p.textContent('#pw-err')).includes('খুব সহজ'));
await p.fill('#pw', 'New-UI-Pass-2026'); await p.fill('#pw2', 'New-UI-Pass-2026'); await p.click('#go');
await p.waitForSelector('text=পাসওয়ার্ড বদলানো হয়েছে');
await p.screenshot({ path: `${OUT}/reset-done-375.png`, fullPage: true });
await p.click('#tologin');
ok('সাইন-ইনে ইমেইল আগে থেকে বসানো', (await p.inputValue('#em')) === EMAIL);
await p.fill('#pw', 'New-UI-Pass-2026'); await p.click('#go'); await p.waitForSelector('.hero h1:not(:empty)');
ok('নতুন পাসওয়ার্ডে সাইন-ইন হয়', true);
await p.goto(`${B}/reset#${tk}`); await p.waitForSelector('text=লিংকটি আর কাজ করছে না');
ok('ব্যবহৃত লিংকে বাতিল বার্তা ও নতুন লিংকের উপায়', (await p.textContent('#view')).includes('পাসওয়ার্ড ভুলে গেছেন?'));
await p.screenshot({ path: `${OUT}/reset-bad-375.png`, fullPage: true });
await ctx.close(); await browser.close();
sql(`DELETE FROM staff WHERE email='${EMAIL}'; DELETE FROM pw_resets`);
console.log(res.join('\n')); console.log('console errors:', errs.length ? errs : 'none');
process.exitCode = res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0;
