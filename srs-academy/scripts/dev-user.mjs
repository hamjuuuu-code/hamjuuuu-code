// LOCAL TESTING ONLY: create a synthetic staff account in the local D1 database.
// Usage: DEV_EMAIL=a@example.com DEV_PASSWORD=... DEV_NAME=... DEV_ROLE=owner node scripts/dev-user.mjs
import { execFileSync } from 'node:child_process';
import { hashPassword } from '../src/worker.js';

const { DEV_EMAIL: email, DEV_PASSWORD: pw, DEV_NAME: name = 'Test Staff', DEV_ROLE: role = 'owner' } = process.env;
if (!email || !pw || pw.length < 10) throw new Error('Set DEV_EMAIL and DEV_PASSWORD (10+ chars).');
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const sql = `INSERT OR REPLACE INTO staff (email,name,role,pass_hash,active,created_at) VALUES (${q(email.toLowerCase())},${q(name)},${q(role)},${q(await hashPassword(pw))},1,${Date.now()});`;
execFileSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql], { stdio: 'inherit' });
