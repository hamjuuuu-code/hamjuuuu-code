# SRS Academy · Screen 1 (staff sign-in)

Local preview (no Cloudflare account needed):

    npm install
    printf "MFA_KEY=%s\nDEV_MAIL=1\n" "$(openssl rand -base64 32)" > .dev.vars   # local only; never commit (DEV_MAIL prints reset emails to the console)
    npm run db:migrate
    DEV_EMAIL=you@example.test DEV_PASSWORD='choose-10+chars' DEV_NAME='Test' DEV_ROLE=owner node scripts/dev-user.mjs
    npm run dev            # http://localhost:8787
    npm test               # API/security tests (needs dev server; uses the synthetic accounts from the test file)

    node test/ui-activate.mjs <shots-dir>   # activation page UI check (needs Playwright + Chrome)
    node test/ui-mfa.mjs <shots-dir>        # owner MFA UI check
    node test/ui-reset.mjs <shots-dir>      # forgot password / reset page UI check
    node test/ui-dash.mjs <shots-dir>       # dashboard UI check (phone/desktop, light/dark)
    node test/ui-roles.mjs <shots-dir>      # role menus, staff accounts, audit log UI check

First owner (one-time; refuses if an owner already exists). Prints a 24-hour, single-use link:

    INVITE_EMAIL=owner@example.com INVITE_NAME='Name' APP_URL=https://your-domain npm run invite:owner   # add `-- --remote` for the real D1

The owner opens the link, sets a password (10+ chars, no part of the email, not a common password) and then signs in.
Only the token's sha256 is stored.

Staff (step 7): the owner opens "স্টাফ অ্যাকাউন্ট" to email office/teacher invites (24 h, single use; resend/cancel), change office ↔ teacher,
turn accounts off/on (off ends their sessions at once), unlock a locked account and send a reset link. The owner account can't be changed there.
Every action and every sign-in goes to the owner-only "অডিট লগ" (no passwords/tokens/codes). Invites need the same Resend setup as reset emails.
The owner can send at most 30 invite/reset emails an hour. New migration: 0006_audit.sql.

`scripts/dev-user.mjs` is for local testing only and never ships.

Owner MFA (authenticator app). Before the first real deploy set the encryption key once (keep a private copy; losing it means every owner sets MFA up again):

    openssl rand -base64 32 | npx wrangler secret put MFA_KEY

First owner sign-in shows a QR code to scan, then 8 one-time recovery codes (shown once, stored only as hashes).
If the owner loses both the phone and the codes:

    RESET_EMAIL=owner@example.com npm run mfa:reset -- --remote   # MFA off + all sessions ended; setup shows at next sign-in

Password reset by email (Resend, free plan). Before the first real deploy, after verifying the academy domain in Resend:

    npx wrangler secret put RESEND_API_KEY          # paste the key at the prompt; never in chat, code or git
    # in wrangler.jsonc "vars": { "APP_URL": "https://your-domain", "MAIL_FROM": "SRS Academy <noreply@your-domain>" }

Without RESEND_API_KEY, MAIL_FROM and APP_URL no email is sent (and DEV_MAIL must never be set in production).
Links last 30 minutes, work once, and a new request voids the older one. Reset ends every session; owner MFA stays on.

Admission (step 8ক): owner and office open "নতুন ভর্তি". Programs (classes 1–12 and/or own class names like প্লে, নার্সারি; or no fixed class) and batches are added there
(nothing is pre-seeded) and can be renamed or archived, and a program can get more classes later (never fewer); issued rolls and SRS IDs never change. The server gives the roll (per batch and admission year,
from 001) and the SRS ID (`SRS-<yy>-B<batch id>-<roll>`) at save in one atomic statement. The browser shrinks the photo (≤640 px, ≤150 KB JPEG;
iPhone HEIC via the vendored libheif-js 1.23.7 in public/vendor, loaded only for HEIC) and only that copy goes to the private R2 bucket (binding PHOTOS);
photos are served only to signed-in owner/office. New migration: 0007_admission.sql. Before the first real deploy: `npx wrangler r2 bucket create srs-photos`.

    node test/ui-admit.mjs <shots-dir> <photos-dir>   # photos-dir: big.heic, noisy-rot.jpg (large, EXIF-rotated), bad.jpg (not an image)

Prints (step 8খ): "নতুন ভর্তি" → after saving, "প্রিন্ট"; or the "প্রিন্ট" button there and search by SRS ID (reprint). Two views:
admission form + tear-off slip (one A4 page) and the two-sided ID card at real size (54 × 86 mm). The card back QR holds only the academy's public
Facebook page link (no student data). Printed academy email: srsacademy2@gmail.com (owner confirmed). Print at 100% scale with background graphics on.

    node test/ui-print.mjs <shots-dir> <photo.jpg>   # writes print-form.pdf, print-card.pdf and card-qr.png; decode the QR with any reader to verify

Batches & attendance (step 9): "ব্যাচ ও রুটিন" lists live batches per program with student counts and a searchable roster (owner/office see SRS IDs; teachers see roll + name only).
"হাজিরা" (owner + any teacher; office cannot): once per batch per date (Bangladesh time, no future dates, up to one year back). P / A / L / ছুটি per roll, "rest all present",
unmarked = not taken (never counted absent). Changing a saved mark needs a reason; "সংরক্ষণ ও লক" needs every student marked. After lock only the owner can change marks (reason required).
Every change is kept (att_changes, shown as history) and lock/changes go to the audit log. Dashboard shows today's present % and how many batches are done. New migration: 0008_attendance.sql.
UI check: node test/ui-att.mjs <shots-dir>

Fees & accounts (step 10): "টাকা নিন" (owner + office) shows paid / partial / due counts per batch for a month, then the batch list (search, status filter)
and one student's months, receipts and a payment form. A payment covers the oldest due month first, then up to 12 months ahead; the server gives the
receipt number (`R<yy>-<00001>`). Two desks paying for the same student at once: one wins, the other is asked to reload (students.fee_ver).
Only the owner sets monthly fees (per batch, or a student's own fee, from a chosen month on; earlier months keep the old fee), waives a month or voids a
receipt (reason required, kept in history and the audit log). Admission payments become admission receipts. "রসিদ" finds receipts and prints 1, 2 or 4 per A4.
Office submits expense bills; they count only after the owner approves ("আয় ও খরচ": cash/bank balances, income, expenses by category, net, batch
paid/due, ledger). bKash/Nagad are recorded as "bank". Teachers have no fee access. New migration: 0009_fees.sql.

    node test/ui-fee.mjs <shots-dir>    # fees, receipts (PDF 1/2/4 per page), bills, accounts UI check
