// UI check for step 4 (owner MFA) against the local dev server. Synthetic data only.
// Usage: node test/ui-mfa.mjs <screenshot-dir>
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
const B = 'http://localhost:8787', OUT = process.argv[2], PW = 'Synthetic-Mfa-2026';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const sql = (q) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', q], { encoding: 'utf8', env });
const seed = (email) => execFileSync('node', ['scripts/dev-user.mjs'], { stdio: 'ignore', env: { ...env, DEV_EMAIL: email, DEV_PASSWORD: PW, DEV_NAME: 'রহিম <img src=x onerror=alert(1)>', DEV_ROLE: 'owner' } });
const unb32 = (s) => { let b = 0, v = 0; const o = []; for (const c of s) { v = (v << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c); b += 5; if (b >= 8) { o.push((v >>> (b - 8)) & 255); b -= 8; } } return Buffer.from(o); };
const totp = (sec, d = 0) => { const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + d)); const h = createHmac('sha1', unb32(sec)).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); };

sql("DELETE FROM login_fails; DELETE FROM mfa_pending; DELETE FROM staff WHERE email LIKE 'uimfa%'");
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const res = [], errs = []; const ok = (n, c) => res.push(`${c ? 'PASS' : 'FAIL'} ${n}`);
async function page(w, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, colorScheme: scheme });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: B });
  const p = await ctx.newPage();
  // HTTP errors are expected here (401 wrong code, 429 lock, 404 favicon); only JS/CSP errors count.
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
  p.on('response', (r) => r.status() === 404 && !r.url().endsWith('/favicon.ico') && errs.push('404 ' + r.url()));
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  return { ctx, p };
}
async function signIn(p, email) { await p.goto(B); await p.waitForSelector('#em'); await p.fill('#em', email); await p.fill('#pw', PW); await p.click('#go'); }
const layout = async (p, name) => {
  ok(`${name}: আড়াআড়ি স্ক্রল নেই`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  ok(`${name}: ইনপুট/বোতাম ≥44px`, await p.evaluate(() => [...document.querySelectorAll('#view input:not([type=checkbox]),#view button')].every((e) => e.getBoundingClientRect().height >= 44)));
};

// Setup screen at all sizes.
for (const scheme of ['light', 'dark']) for (const w of [320, 375, 1280]) {
  const email = `uimfa-${scheme}${w}@example.test`; seed(email);
  const { ctx, p } = await page(w, scheme);
  await signIn(p, email); await p.waitForFunction(() => document.getElementById('key')?.textContent);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await layout(p, `সেটআপ ${w}px ${scheme}`);
  await p.screenshot({ path: `${OUT}/mfa-setup-${w}-${scheme}.png`, fullPage: true });
  await ctx.close();
}

seed('uimfa1@example.test');
const { ctx, p } = await page(375, 'light');
await signIn(p, 'uimfa1@example.test'); await p.waitForFunction(() => document.getElementById('key')?.textContent);
const key = (await p.textContent('#key')).replace(/\s/g, '');
ok('QR আঁকা হয়েছে', await p.evaluate(() => { const c = document.getElementById('qr'); return c.width > 150 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 0 && v === 0); }));
ok('কী ৩২ অক্ষরের, ৪ অক্ষর করে ভাগ', /^[A-Z2-7]{32}$/.test(key) && (await p.textContent('#key')).split(' ').length === 8);
await p.click('#go');
ok('খালি কোডে বার্তা', (await p.textContent('#code-err')).includes('কোড লিখুন'));
await p.fill('#code', '12ab'); await p.click('#go');
ok('৬ অঙ্ক না হলে বার্তা', (await p.textContent('#code-err')).includes('৬ অঙ্কের'));
let bad = '000000'; while ([-1, 0, 1].some((d) => totp(key, d) === bad)) bad = String(+bad + 1).padStart(6, '0');
await p.fill('#code', bad); await p.click('#go'); await p.waitForFunction(() => document.getElementById('code-err').textContent);
ok('ভুল কোডে বার্তা, ঘর খালি', (await p.textContent('#code-err')).includes('ঠিক হয়নি') && (await p.inputValue('#code')) === '');
await p.click('[data-lang=en]');
ok('ভাষা বদলালে QR আর কী থাকে', (await p.textContent('#key')).replace(/\s/g, '') === key && (await p.textContent('#go')) === 'Turn on');
await p.click('[data-lang=bn]');
await p.fill('#code', totp(key)); await p.click('#go'); await p.waitForSelector('#codes li');
const codes = await p.$$eval('#codes li', (l) => l.map((x) => x.textContent));
ok('৮টি রিকভারি কোড দেখায় (ABCDE-12345 ধাঁচে)', codes.length === 8 && codes.every((c) => /^[A-Z2-7]{5}-[A-Z2-7]{5}$/.test(c)));
ok('বক্সে টিক না দিলে এগোনো যায় না', await p.isDisabled('#todash'));
await p.click('#copy');
ok('কপি বোতাম কাজ করে', (await p.evaluate(() => navigator.clipboard.readText())).includes(codes[0]) && (await p.textContent('#copy')).includes('✓'));
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]);
ok('ডাউনলোড ফাইল', dl.suggestedFilename() === 'srs-recovery-codes.txt');
await layout(p, 'রিকভারি কোড 375px');
await p.screenshot({ path: `${OUT}/mfa-codes-375.png`, fullPage: true });
await p.check('#saved'); await p.click('#todash'); await p.waitForSelector('.hero h1:not(:empty)');
ok('ড্যাশবোর্ড খোলে, নাম HTML হিসেবে চলে না', (await p.$$('#view img')).length === 0 && (await p.textContent('#h')).includes('<img'));
await p.click('#acct'); await p.click('#out'); await p.waitForSelector('#em');

// Next sign-in: code screen.
await signIn(p, 'uimfa1@example.test'); await p.waitForSelector('#rec');
ok('পরের বার কোড স্ক্রিন, QR নেই', (await p.$('#qr')) === null && (await p.getAttribute('#code', 'autocomplete')) === 'one-time-code');
await p.waitForTimeout(350); await layout(p, 'কোড স্ক্রিন 375px');
await p.screenshot({ path: `${OUT}/mfa-code-375.png`, fullPage: true });
await p.click('#rec');
ok('রিকভারি মোডে ঘর বদলায়', (await p.getAttribute('#code', 'maxlength')) === '11' && (await p.textContent('#rec')).includes('অ্যাপের'));
await p.fill('#code', 'abc'); await p.click('#go');
ok('ভুল ধাঁচের রিকভারি কোডে বার্তা', (await p.textContent('#code-err')).includes('১০ অক্ষরের'));
await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/mfa-recovery-375.png`, fullPage: true });
await p.fill('#code', codes[0].toLowerCase()); await p.click('#go'); await p.waitForSelector('.hero h1:not(:empty)');
ok('রিকভারি কোড দিয়ে ঢোকা যায়', true);
await p.click('#acct'); await p.click('#out'); await p.waitForSelector('#em');

// Expired pending step → back to sign-in with message, email kept.
await signIn(p, 'uimfa1@example.test'); await p.waitForSelector('#rec');
sql('UPDATE mfa_pending SET expires_at = 1');
await p.fill('#code', totp(key, 1)); await p.click('#go'); await p.waitForSelector('#em');
ok('সময় শেষ হলে সাইন-ইনে ফেরে, বার্তা ও ইমেইল থাকে', (await p.textContent('#err')).includes('সময় শেষ') && (await p.inputValue('#em')) === 'uimfa1@example.test');
await p.screenshot({ path: `${OUT}/mfa-expired-375.png`, fullPage: true });

// 4 wrong codes → lock shown on sign-in.
await p.fill('#pw', PW); await p.click('#go'); await p.waitForSelector('#rec');
for (let i = 0; i < 4; i++) { await p.fill('#code', bad); await p.click('#go'); await p.waitForTimeout(400); }
await p.waitForSelector('#em');
ok('৪ বার ভুল কোডে লক, বোতামে সময় দেখায়', (await p.textContent('#err')).includes('১৫ মিনিট') && await p.isDisabled('#go'));
await p.screenshot({ path: `${OUT}/mfa-locked-375.png`, fullPage: true });
await ctx.close(); await browser.close();
sql("DELETE FROM login_fails; DELETE FROM mfa_pending; DELETE FROM staff WHERE email LIKE 'uimfa%'");
ok('কনসোলে JS/CSP ত্রুটি বা ডায়ালগ নেই', errs.length === 0);
console.log(res.join('\n')); if (errs.length) console.log(errs.join('\n'));
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
