// Step 15: phone install + offline behaviour. Usage: node test/ui-pwa.mjs <shots dir> (dev server running). Synthetic data only.
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM notices; DELETE FROM audit; DELETE FROM staff WHERE email LIKE 'ui-pw-%'");
clean();
seed('ui-pw-office@example.test', 'office', 'রুমানা');
const off = session('ui-pw-office@example.test');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
const watch = (p, tag) => { p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text()) && errs.push(`${tag}: ${m.text()}`)); p.on('pageerror', (e) => errs.push(`${tag}: ${e.message}`)); };

{ const ctx = await browser.newContext({ ...devices['Pixel 7'], colorScheme: 'light' });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: off, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(); watch(p, 'android');
  const man = await (await p.request.get(B + '/manifest.webmanifest')).json();
  ok('manifest: নাম, standalone, আইকন ১৯২/৫১২/maskable', man.short_name === 'SRS Academy' && man.display === 'standalone' && man.icons.length === 3 && man.icons.some((i) => i.purpose === 'maskable'));
  const icons = await Promise.all([...man.icons.map((i) => i.src), '/icons/apple-180.png'].map(async (u) => (await p.request.get(B + u)).headers()['content-type']));
  ok('আইকন ফাইলগুলো PNG হিসেবে আসে', icons.every((c) => c === 'image/png'));
  await p.goto(B); await p.waitForSelector('#stats .st');
  await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 10000 });
  await p.reload(); await p.waitForSelector('#stats .st'); await p.waitForTimeout(500);
  ok('service worker চালু, পেজ নিয়ন্ত্রণে', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const cached = await p.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname); return out; });
  ok('ক্যাশে শুধু অ্যাপের খোলস, কোনো /api ডেটা নয়', cached.includes('/app.js') && !cached.some((u) => u.startsWith('/api')));
  await p.click('#acct'); await p.waitForTimeout(150);
  ok('ফোনে মেনুতে "ফোনে অ্যাপ হিসেবে রাখুন"', await p.isVisible('#inst'));
  await p.click('#inst'); await p.waitForTimeout(150);
  ok('চাপলে নির্দেশনা (নিজে থেকে কিছু ইনস্টল হয় না)', /Install app|Add to Home screen/.test(await p.textContent('#insthelp')));
  await p.screenshot({ path: `${OUT}/pwa-menu-android.png` });
  await p.click('#acct');
  // offline: the shell still opens, a clear notice shows, a save is refused with a message (nothing queued for later)
  await ctx.setOffline(true); await p.waitForTimeout(300);
  ok('অফলাইন হলে উপরে নোটিশ', await p.isVisible('#offbar') && /ইন্টারনেট নেই/.test(await p.textContent('#offbar')));
  await p.click('.tiles [data-go=notice]').catch(() => {}); await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/pwa-offline-android.png` });
  await p.reload().catch(() => {}); await p.waitForTimeout(1500);
  ok('অফলাইনে রিলোডেও অ্যাপ খোলে (লগইন পাতা + নোটিশ)', await p.isVisible('#offbar') && !!(await p.$('header.top')));
  await ctx.setOffline(false); await p.reload(); await p.waitForSelector('#stats .st'); await p.waitForTimeout(300);
  ok('ইন্টারনেট ফিরলে নোটিশ চলে যায়, ড্যাশবোর্ড ফেরে', !(await p.isVisible('#offbar')));
  await p.click('.tiles [data-go=notice]'); await p.waitForSelector('#ntnew'); await p.click('#ntnew'); await p.waitForSelector('#ntt');
  await p.click('#ntt'); await p.keyboard.type('পরীক্ষা'); await p.click('#ntb'); await p.keyboard.type('লেখা');
  await ctx.setOffline(true); await p.waitForTimeout(200); await p.click('#ntsave'); await p.waitForTimeout(600);
  ok('অফলাইনে সংরক্ষণ চাপলে স্পষ্ট বার্তা, লেখা হারায় না', /ইন্টারনেট নেই/.test(await p.textContent('#toast')) && (await p.textContent('#ntt')).includes('পরীক্ষা'));
  await ctx.setOffline(false); await p.waitForTimeout(300); await p.click('#ntsave'); await p.waitForTimeout(800);
  ok('অনলাইনে আবার চাপলে একবারই সংরক্ষণ', await p.evaluate(async () => (await (await fetch('/api/notices')).json()).notices.length) === 1);
  await ctx.close(); }

{ const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: 'dark' });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: off, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(); watch(p, 'iphone');
  await p.goto(B); await p.waitForSelector('#stats .st');
  ok('iPhone: apple-touch-icon ও শিরোনাম আছে', !!(await p.$('link[rel=apple-touch-icon]')) && (await p.$eval('meta[name=apple-mobile-web-app-title]', (m) => m.content)) === 'SRS Academy');
  await p.click('#acct'); await p.click('#inst'); await p.waitForTimeout(150);
  ok('iPhone: Share → Add to Home Screen নির্দেশনা', /Add to Home Screen/.test(await p.textContent('#insthelp')));
  await p.screenshot({ path: `${OUT}/pwa-menu-iphone-dark.png` });
  await ctx.close(); }

{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: off, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage(); watch(p, 'laptop');
  await p.goto(B); await p.waitForSelector('#stats .st'); await p.click('#acct'); await p.waitForTimeout(150);
  ok('ল্যাপটপে (টাচ নয়) ইনস্টল বোতাম লুকানো যতক্ষণ ব্রাউজার না বলে', !(await p.isVisible('#inst')));
  await ctx.close(); }

await browser.close(); clean();
ok('কনসোল ত্রুটি নেই (CSP সহ)', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
console.log(`${res.filter((r) => r.startsWith('PASS')).length}/${res.length} passed`);
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
