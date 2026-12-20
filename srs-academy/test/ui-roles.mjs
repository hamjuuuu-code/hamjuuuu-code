// Step 7: role menus, staff accounts and audit log pages. Usage: node test/ui-roles.mjs <shots dir> (dev server running, DEV_MAIL=1)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2];
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { stdio: 'ignore' });
const seed = (email, role, name) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...process.env, DEV_EMAIL: email, DEV_PASSWORD: 'Synthetic-Pass-2026', DEV_ROLE: role, DEV_NAME: name } });
const session = (email) => { const tok = randomBytes(32).toString('base64url');
  sql(`INSERT INTO sessions (token_hash,staff_id,created_at,expires_at) SELECT '${createHash('sha256').update(tok).digest('hex')}',id,${Date.now()},${Date.now() + 3600e3} FROM staff WHERE email='${email}'`); return tok; };
const clean = () => sql("DELETE FROM audit; DELETE FROM invites WHERE email LIKE 'ui-ro-%'; DELETE FROM staff WHERE email LIKE 'ui-ro-%'; DELETE FROM login_fails WHERE key LIKE 'o:%'");
clean();
seed('ui-ro-owner@example.test', 'owner', 'হামজা'); seed('ui-ro-office@example.test', 'office', 'রুমানা <b>x</b>'); seed('ui-ro-teacher@example.test', 'teacher', 'করিম স্যার');
const h = createHash('sha256').update('ui-ro-teacher@example.test').digest('hex');
sql(`INSERT OR REPLACE INTO login_fails (key,count,first_at,locked_until) VALUES ('e:${h}',0,${Date.now()},${Date.now() + 900e3})`);
const own = session('ui-ro-owner@example.test'), off = session('ui-ro-office@example.test'), tea = session('ui-ro-teacher@example.test');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function open(tok, w, scheme, wait = '#stats .st') {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 860 }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1 });
  await ctx.addCookies([{ name: '__Host-srs_sid', value: tok, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errs.push(`${w}${scheme}: ${m.text()}`));
  p.on('response', (r) => r.status() >= 400 && !/\/(favicon\.ico|api\/session)$/.test(r.url()) && r.status() !== 409 && errs.push(`${w}${scheme}: ${r.status()} ${r.url()}`)); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(B); await p.waitForSelector(wait); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  return { ctx, p };
}
const labels = (p, sel) => p.$$eval(sel, (els) => els.map((e) => e.textContent.trim()));
const noScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0);

// Menus per role (desktop sidebar + phone)
{ const { ctx, p } = await open(off, 1280, 'light');
  const side = await labels(p, '.side button');
  ok('অফিস: বাম মেনু ঠিক', side.join('|') === 'হোম|নতুন ভর্তি|টাকা নিন|রসিদ|বিল জমা|শিক্ষার্থী|শিক্ষক|ব্যাচ ও রুটিন|পরীক্ষা ও ফল|রিপোর্ট|নোটিশ|মেসেজ / SMS');
  ok('অফিস: হিরোতে টাকা নিন + নতুন ভর্তি', (await labels(p, '.act')).join('|') === 'টাকা নিন|নতুন ভর্তি');
  ok('অফিস: স্টাফ/অডিট নেই', !side.some((s) => /স্টাফ|অডিট/.test(s)));
  await p.screenshot({ path: `${OUT}/roles-office-1280.png` }); await ctx.close(); }
{ const { ctx, p } = await open(tea, 375, 'light');
  ok('শিক্ষক: নিচের মেনু', (await labels(p, '.bnav button')).join('|') === 'হোম|হাজিরা|নম্বর|রুটিন|আরও');
  ok('শিক্ষক: হিরোতে হাজিরা নিন + নম্বর দিন', (await labels(p, '.act')).join('|') === 'হাজিরা নিন|নম্বর দিন');
  ok('শিক্ষক: টাকার তথ্য নেই', (await p.$$('#stats .st')).length === 2 && !(await p.isVisible('#duesBox')));
  ok('শিক্ষক: ৩৭৫px স্ক্রল নেই', await noScroll(p));
  await p.screenshot({ path: `${OUT}/roles-teacher-375.png` }); await ctx.close(); }
{ const { ctx, p } = await open(off, 375, 'light');
  const r = await p.evaluate(async () => (await fetch('/api/staff')).status);
  ok('অফিস সরাসরি /api/staff চাইলে 403', r === 403); errs.splice(errs.findIndex((e) => e.includes('/api/staff')), 1);
  await ctx.close(); }

// Owner: staff page at phone + desktop, light + dark
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 1280]) {
  const { ctx, p } = await open(own, w, scheme);
  if (w < 900) { ok(`${w}${scheme}: ফোনে স্টাফ টাইল`, await p.isVisible('.tile[data-go=staff]')); await p.click('.tile[data-go=staff]'); }
  else { ok(`${w}${scheme}: ডেস্কটপে স্টাফ টাইল লুকানো`, !(await p.isVisible('.tile[data-go=staff]'))); await p.click('.side [data-go=staff]'); }
  await p.waitForSelector('#slist .srow'); await p.waitForTimeout(350);
  ok(`${w}${scheme}: স্টাফ তালিকা`, (await p.$$('#slist .srow')).length >= 3);
  ok(`${w}${scheme}: স্ক্রল নেই`, await noScroll(p));
  ok(`${w}${scheme}: বোতাম ≥44px`, await p.evaluate(() => [...document.querySelectorAll('.sact .btn,#newBtn')].every((e) => Math.round(e.getBoundingClientRect().height) >= 44)));
  if (w !== 320) await p.screenshot({ path: `${OUT}/staff-${w}-${scheme}.png`, fullPage: w < 900 });
  await ctx.close();
}

{ const { ctx, p } = await open(own, 375, 'light');
  await p.click('.tile[data-go=staff]'); await p.waitForSelector('#slist .srow'); await p.waitForTimeout(350);
  ok('নামে HTML চলে না (XSS নিরাপদ)', (await p.$$('#slist b.x, #slist b b')).length === 0 && (await p.textContent('#slist')).includes('<b>x</b>'));
  ok('মালিকের সারিতে কোনো বোতাম নেই', (await p.$$('#slist .srow:first-child .btn')).length === 0);
  ok('লক হওয়া অ্যাকাউন্টে "লক" ও আনলক বোতাম', await p.isVisible('.srow:has-text("করিম স্যার") .pill.warn') && await p.isVisible('.srow:has-text("করিম স্যার") [data-a=unlock]'));
  await p.click('.srow:has-text("করিম স্যার") [data-a=unlock]'); await p.waitForFunction(() => !document.querySelector('.srow [data-a=unlock]'));
  ok('আনলক কাজ করে', true);
  // invite: empty → error, then success
  await p.click('#newBtn'); await p.click('#igo');
  ok('ইনভাইট: খালি নামে ভুল বার্তা', (await p.textContent('#ierr')) === 'নাম লিখুন (৮০ অক্ষরের মধ্যে)।');
  await p.fill('#snm', 'নতুন শিক্ষক'); await p.fill('#sem', 'ui-ro-new@example.test'); await p.selectOption('#srole', 'teacher');
  await p.screenshot({ path: `${OUT}/staff-invite-375.png` });
  await p.click('#igo'); await p.waitForSelector('#ilist .srow');
  ok('ইনভাইট পাঠানো ও তালিকায়', (await p.textContent('#toast')) === 'ইমেইল পাঠানো হয়েছে ✓' && (await p.textContent('#ilist')).includes('ui-ro-new@example.test'));
  await p.click('#newBtn'); await p.fill('#snm', 'Dup'); await p.fill('#sem', 'ui-ro-office@example.test'); await p.click('#igo');
  await p.waitForFunction(() => document.getElementById('ierr').textContent);
  ok('একই ইমেইলে আবার অ্যাকাউন্ট হয় না', (await p.textContent('#ierr')) === 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে।');
  await p.click('#icancel');
  // turn off needs two taps
  const offBtn = '.srow:has-text("রুমানা") [data-a=off]';
  await p.click(offBtn); ok('বন্ধ করতে দ্বিতীয়বার চাপতে হয়', (await p.textContent(offBtn)) === 'নিশ্চিত? আবার চাপুন');
  await p.screenshot({ path: `${OUT}/staff-confirm-375.png` });
  await p.click(offBtn); await p.waitForSelector('.srow:has-text("রুমানা") [data-a=on]');
  ok('অ্যাকাউন্ট বন্ধ হলে "বন্ধ" দেখায়', await p.isVisible('.srow:has-text("রুমানা") .pill.bad'));
  // audit page
  await p.click('.bnav [data-go=home]'); await p.waitForSelector('#stats .st');
  await p.click('.tile[data-go=audit]'); await p.waitForSelector('#alist li time'); await p.waitForTimeout(350);
  const txt = await p.textContent('#alist');
  ok('অডিট লগে কাজগুলো, ইমেইল অপরিবর্তিত', txt.includes('<ui-ro-office@example.test>') && ['অ্যাকাউন্ট বন্ধ', 'ইনভাইট পাঠানো', 'আনলক'].every((s) => txt.includes(s)) && txt.includes('করেছেন: হামজা'));
  await p.screenshot({ path: `${OUT}/audit-375-light.png` });
  await ctx.close(); }
{ const { ctx, p } = await open(own, 1280, 'dark');
  await p.click('.side [data-go=audit]'); await p.waitForSelector('#alist li time'); await p.waitForTimeout(350);
  ok('ডেস্কটপে অডিট লগ', (await p.$$('#alist li')).length >= 3 && await noScroll(p));
  await p.screenshot({ path: `${OUT}/audit-1280-dark.png` }); await ctx.close(); }
{ const { ctx, p } = await open(off, 375, 'light', '#em');
  ok('বন্ধ অ্যাকাউন্টের সেশন শেষ → লগইন', true); await ctx.close(); }
await browser.close();
clean();
console.log(res.join('\n')); if (errs.length) console.log('CONSOLE ERRORS:\n' + errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) || errs.length ? 1 : 0);
