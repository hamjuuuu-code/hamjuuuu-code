// Owner lost both the authenticator phone and the recovery codes: turn MFA off for one account and sign it out everywhere.
// At the next sign-in the owner sets MFA up again. Usage: RESET_EMAIL=owner@example.com npm run mfa:reset [-- --remote]
import { execFileSync } from 'node:child_process';

const where = process.argv.includes('--remote') ? '--remote' : '--local';
const email = String(process.env.RESET_EMAIL || '').trim().toLowerCase();
if (!/^[^\s@'"]+@[^\s@'"]+\.[^\s@'"]+$/.test(email) || email.length > 120) throw new Error('Set RESET_EMAIL to a valid email.');
const q = `'${email.replace(/'/g, "''")}'`;
const d1 = (sql) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', where, '--json', '--command', sql],
  { encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }))[0].results;
if (!d1(`SELECT COUNT(*) AS n FROM staff WHERE email = ${q}`)[0].n) throw new Error('No account with that email.');
d1(`UPDATE staff SET mfa_secret = NULL, mfa_last_step = 0, mfa_recovery = NULL WHERE email = ${q};
DELETE FROM sessions WHERE staff_id IN (SELECT id FROM staff WHERE email = ${q});
DELETE FROM mfa_pending WHERE staff_id IN (SELECT id FROM staff WHERE email = ${q});`);
console.log(`MFA reset for ${email}. Sessions ended; MFA setup shows at next sign-in.`);
