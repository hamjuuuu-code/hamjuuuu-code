// UI check for step 3 (activation page) against the local dev server. Synthetic data only.
// Usage: node test/ui-activate.mjs <screenshot-dir>
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
const mk = (email) => {
  const tk = randomBytes(32).toString('base64url');
  sql(`INSERT INTO invites (token_hash,email,name,role,created_at,expires_at) VALUES ('${createHash('sha256').update(tk).digest('hex')}','${email}','রহিম <img src=x onerror=alert(1)>','owner',${Date.now()},${Date.now() + 3600e3})`);
  return tk;
};
sql("DELETE FROM invites; DELETE FROM staff WHERE email LIKE 'uiact%'; DELETE FROM login_fails WHERE key LIKE 'a:%'");
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function page(w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, colorScheme: scheme });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  return { ctx, p };
}
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 1280]) {
  const { ctx, p } = await page(w, scheme);
  await p.goto(`${B}/activate#${mk(`uiact-${scheme}${w}@example.test`)}`); await p.waitForSelector('#pw2');
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  ok(`${w}px ${scheme}: আড়াআড়ি স্ক্রল নেই`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  ok(`${w}px ${scheme}: ইনপুট/বোতাম ≥44px`, await p.evaluate(() => [...document.querySelectorAll('input:not([hidden]),button.primary')].every((e) => e.getBoundingClientRect().height >= 44)));
  await p.screenshot({ path: `${OUT}/activate-${w}-${scheme}.png`, fullPage: true });
  await ctx.close();
}
const { ctx, p } = await page(375, 'light');
const tk = mk('uiact1@example.test');
await p.goto(`${B}/activate#${tk}`); await p.waitForSelector('#pw2');
ok('টোকেন অ্যাড্রেস বার থেকে মুছে যায়', p.url() === `${B}/activate`);
ok('নাম HTML হিসেবে চলে না (XSS নিরাপদ)', (await p.$$('#view img')).length === 0 && (await p.textContent('#iname')).includes('<img'));
ok('ইমেইল ও ভূমিকা দেখায়', (await p.textContent('#iemail')) === 'uiact1@example.test' && (await p.textContent('#irole')) === 'মালিক');
await p.click('#go');
ok('খালি পাসওয়ার্ডে বার্তা', (await p.textContent('#pw-err')).includes('১০ অক্ষর'));
await p.fill('#pw', 'uiact1-long-pass'); await p.click('#go');
ok('ইমেইলের অংশ থাকলে বার্তা', (await p.textContent('#pw-err')).includes('ইমেইলের অংশ'));
await p.fill('#pw', '1234567890'); await p.click('#go');
ok('সহজ পাসওয়ার্ডে বার্তা', (await p.textContent('#pw-err')).includes('খুব সহজ'));
await p.fill('#pw', 'Strong-UI-Pass-26'); await p.fill('#pw2', 'Strong-UI-Pass-27'); await p.click('#go');
ok('দুটো না মিললে বার্তা', (await p.textContent('#pw2-err')).includes('মেলেনি') && (await p.textContent('#pw-err')) === '');
await p.screenshot({ path: `${OUT}/activate-errors-375.png`, fullPage: true });
await p.click('[data-lang=en]');
ok('ভাষা বদলালে টাইপ করা পাসওয়ার্ড থাকে', (await p.inputValue('#pw')) === 'Strong-UI-Pass-26' && (await p.textContent('#go')) === 'Activate account');
await p.click('[data-lang=bn]');
await p.fill('#pw2', 'Strong-UI-Pass-26'); await p.click('#go');
await p.waitForSelector('#tologin');
ok('সফল হলে "অ্যাকাউন্ট চালু হয়েছে"', (await p.textContent('h1')) === 'অ্যাকাউন্ট চালু হয়েছে');
ok('স্বয়ংক্রিয় সাইন-ইন হয় না', !(await p.context().cookies()).some((c) => c.name === '__Host-srs_sid'));
await p.screenshot({ path: `${OUT}/activate-done-375.png`, fullPage: true });
await p.click('#tologin'); await p.waitForSelector('#em');
ok('সাইন-ইনে ইমেইল আগে থেকে লেখা, ফোকাস পাসওয়ার্ডে', p.url() === `${B}/` && (await p.inputValue('#em')) === 'uiact1@example.test' && (await p.evaluate(() => document.activeElement.id)) === 'pw');
await p.fill('#pw', 'Strong-UI-Pass-26'); await p.click('#go'); await p.waitForSelector('#qr');
ok('নতুন পাসওয়ার্ডে সাইন-ইন হয় → মালিকের MFA সেটআপ', true);
await p.goto(`${B}/activate#${tk}`); await p.waitForSelector('#tologin');
ok('একই লিংক আবার খুললে "লিংকটি আর কাজ করছে না"', (await p.textContent('h1')) === 'লিংকটি আর কাজ করছে না');
await p.screenshot({ path: `${OUT}/activate-bad-375.png`, fullPage: true });
await p.goto(`${B}/activate`); await p.waitForSelector('#tologin');
ok('টোকেন ছাড়া লিংকেও একই বার্তা', (await p.textContent('h1')) === 'লিংকটি আর কাজ করছে না');
await ctx.close(); await browser.close();
sql("DELETE FROM invites; DELETE FROM staff WHERE email LIKE 'uiact%'; DELETE FROM login_fails WHERE key LIKE 'a:%'");
const real = errs.filter((e) => !/40[01]|410|Failed to load resource/.test(e));
ok('কনসোলে JS/CSP ত্রুটি নেই', real.length === 0);
console.log(res.join('\n')); if (real.length) console.log(real.join('\n'));
