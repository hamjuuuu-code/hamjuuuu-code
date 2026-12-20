// One-time setup: create the first owner's activation link (24 h, single use). Refuses if any owner already exists.
// Usage: INVITE_EMAIL=owner@example.com INVITE_NAME='Name' [APP_URL=https://...] npm run invite:owner [-- --remote]
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';

const where = process.argv.includes('--remote') ? '--remote' : '--local';
const email = String(process.env.INVITE_EMAIL || '').trim().toLowerCase();
const name = String(process.env.INVITE_NAME || '').trim();
const base = String(process.env.APP_URL || 'http://localhost:8787').replace(/\/+$/, '');
if (!/^[^\s@'"]+@[^\s@'"]+\.[^\s@'"]+$/.test(email) || email.length > 120) throw new Error('Set INVITE_EMAIL to a valid email.');
if (!name || name.length > 80 || /[<>]/.test(name)) throw new Error('Set INVITE_NAME (1–80 characters, no < >).');

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const d1 = (sql) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', where, '--json', '--command', sql],
  { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;

const [{ owners, taken }] = d1(`SELECT (SELECT COUNT(*) FROM staff WHERE role = 'owner') AS owners, (SELECT COUNT(*) FROM staff WHERE email = ${q(email)}) AS taken`);
if (owners > 0) throw new Error('An owner account already exists. More accounts are invited from the owner panel.');
if (taken > 0) throw new Error('An account with this email already exists.');

const token = randomBytes(32).toString('base64url');
const hash = createHash('sha256').update(token).digest('hex');
const now = Date.now();
d1(`UPDATE invites SET used_at = ${now} WHERE used_at IS NULL AND email = ${q(email)};
INSERT INTO invites (token_hash, email, name, role, created_at, expires_at) VALUES (${q(hash)}, ${q(email)}, ${q(name)}, 'owner', ${now}, ${now + 24 * 3600 * 1000});`);
console.log(`\nActivation link for ${email} (valid 24 hours, single use). Send it only to the owner:\n\n  ${base}/activate#${token}\n`);
