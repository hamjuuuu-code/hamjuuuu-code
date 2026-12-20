# SRS Academy · স্টাফ অ্যাপ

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

Routine (step 11): "ব্যাচ ও রুটিন" → a batch's "রুটিন" opens its seven-day notebook (Sat–Fri), one batch at a time. Only the owner edits; office and
teachers view and print. Days: every day or 3 days a week (Sat/Mon/Wed or Sun/Tue/Thu); Friday can be closed. Up to 12 periods, each with its own
start/end time (no overlaps). Each cell: subject (free text with suggestions; Bangla/English 1st and 2nd papers kept separate) and a teacher
(an owner/teacher account, or a typed name for a teacher without an account). Clash check: the same teacher at an overlapping time on the same day
in another batch turns the cell red and the server refuses the save. Two desks editing at once: one wins, the other reloads (routines.ver).
Saves go to the audit log. The dashboard's "আজকের ক্লাস" lists today's classes (teachers: only their own). Print: A4 landscape with the two
directors' names at the foot. New migration: 0010_routine.sql.

    node test/ui-routine.mjs <shots-dir>   # routine notebook, clash, print (routine-print.pdf), view-only roles

Exams & results (step 12): "পরীক্ষা ও ফল" (owner and office; teachers: "নম্বর দিন"). Owner, office or a teacher adds an exam to a batch (weekly / monthly / model test, name,
date, up to 15 papers with full marks; paper names are suggested from the batch routine). Owner, office and teachers type marks (A = absent; blank = pending;
0 to full marks, 2 decimals). Totals, grades (A+ 80, A 70, A- 60, B 50, C 40, D 33, F), GPA and merit order fill in as marks are typed: only students
with every paper marked get a place, equal totals share a place (1, 2, 2, 4). Any of them can lock and unlock results and change locked marks
(changes to locked marks go to the audit log). A paper that has marks cannot be removed and its full marks cannot drop below a given mark. Prints: batch result sheet (A4 landscape,
directors' names), one click for every student's card (approved result pad: blue band, papers, GPA, merit, signature, address), and a monthly card
("মাসিক কার্ড": that month's exams and attendance per student). New migration: 0011_exams.sql.

    node test/ui-exam.mjs <shots-dir>   # exam form, marks grid + merit, cards/sheet/monthly PDFs, locked view

Notices (step 13ক): "নোটিশ". Owner and office write on the A4 pad itself (title and text typed straight on the pad; notice or event announcement,
date, signer or the two directors by default). The server gives the reference SRS/নোটিশ/<year>/<nn>. An urgent notice gets a stamp and can name the
batches it is for (none = everyone). The pad grows with the text (bold); a short notice prints on half an A4 (A5 landscape), a long one on A4. Teachers read and print; only the owner deletes (confirm tap). Add/edit/delete go to the audit log.
New migration: 0012_notices.sql.

    node test/ui-notice.mjs <shots-dir>   # pad editing, urgent batches, reference number, print (notice.pdf), roles

## ধাপ ১৩খ: রিপোর্ট (Reports)
- মেনু "রিপোর্ট": মালিক চারটি, অফিস তিনটি (আয়-খরচ ছাড়া), শিক্ষক শুধু হাজিরা রিপোর্ট দেখেন। সব রিপোর্ট শুধু দেখা ও A4-এ প্রিন্ট; কিছু বদলায় না।
- মাসিক আয়-খরচ: `/api/accounts` (মালিক) থেকে; আয় খাত ও নগদ/ব্যাংক, অনুমোদিত খরচ খাতভিত্তিক, নিট, খাতা।
- বকেয়া তালিকা: `GET /api/report/dues?batch=` (মালিক + অফিস) — এই মাস পর্যন্ত যাদের বকেয়া, যে মাস থেকে, অভিভাবকের ফোন; ব্যাচ ধরে মোট।
- হাজিরা রিপোর্ট: `GET /api/report/att?batch=&month=` (তিনজনই) — মাসের প্রতিটি দিনের গ্রিড (A4 আড়াআড়ি), উপস্থিতি %। শিক্ষক SRS ID পান না।
- শিক্ষার্থীর ইতিহাস: `GET /api/report/student?id=` (মালিক + অফিস) + `/api/fees/student` — পরিচিতি, মাসভিত্তিক ফি, রসিদ (বাতিলসহ কারণ), মাসভিত্তিক হাজিরা, প্রতিটি পরীক্ষার প্রাপ্ত নম্বর/GPA/মেধাক্রম (ফলাফল শিটের একই হিসাব)।
- প্রিন্ট ঠিক করা: লগইন করা পাতার মোড়ক প্রিন্টে শিট ছোট করে মাঝে বসাত (ফলাফল শিটেও); এখন পুরো A4 চওড়া।
- টেস্ট: `test/report.test.js` (৪), `test/ui-report.mjs` (২৪)।

## ধাপ ১৩গ: মেসেজ / SMS (শুধু ড্রাই রান)
- মেনু "মেসেজ / SMS": মালিক + অফিস। শিক্ষক দেখেন না। ট্যাব: নতুন মেসেজ, ইতিহাস, সেটিং (সেটিং শুধু মালিক)।
- ধরন: বকেয়া (যাদের বকেয়া আছে), পরীক্ষার ফল (সব অভিভাবক বা একজন; মোট/GPA/মেধাক্রম), নোটিশ, নিজের লেখা। পাঠানোর আগে প্রাপক সংখ্যা ও SMS অংশ দেখায়; সংখ্যা মিলিয়ে নিশ্চিত করতে হয়।
- নোটিশে "মেসেজে পাঠান" ও পরীক্ষায় "SMS-এ ফল পাঠান" বোতাম লেখা ও প্রাপক আগে থেকে ভরে দেয়।
- **আসল SMS যায় না**: সব পাঠানো `dry_run` হিসেবে ইতিহাসে থাকে। প্রোভাইডার কী সার্ভারে MFA_KEY দিয়ে এনক্রিপ্ট, শুধু শেষ ৪ অক্ষর দেখায়, ব্যাকআপ/এক্সপোর্টে যায় না।
- বকেয়া রিমাইন্ডার (৫ ও ১০ তারিখ, ঢাকা সকাল ১০টা) ডিফল্ট বন্ধ; চালু করলেও এখন ড্রাই রান। একই মাসে একজনকে একবারই।
- মাইগ্রেশন 0013_sms.sql। টেস্ট: `test/sms.test.js` (৬), `test/ui-sms.mjs` (২০)।

## ধাপ ১৪: ডেটা ও ব্যাকআপ (শুধু মালিক)
- এক্সপোর্ট: ভর্তি, রসিদ (বাতিলসহ), হাজিরা, ফলাফল, খরচ → CSV বা Excel (.xlsx); তারিখ/প্রোগ্রাম/ক্লাস/ব্যাচ ফিল্টার।
- ইমপোর্ট: পুরোনো শিক্ষার্থীর তালিকা CSV/XLSX থেকে। কলাম নিজে মিলিয়ে নেয়, ভুল ও ডুপ্লিকেট দেখায়, টিক দিয়ে নিশ্চিত করলে তবেই সংরক্ষণ (একবারে ৫০০)। PDF সমর্থিত নয় (Excel/CSV করে নিন)। ফোন নম্বরের শুরুর ০ রাখতে XLSX ভালো।
- ব্যাকআপ: পুরো ডেটা একটি ফাইলে ডাউনলোড (স্টাফ/পাসওয়ার্ড/সেশন/SMS কী/অডিট বাদ; ছবি R2-তে থাকে)। R2-তে অটো স্ন্যাপশট: দৈনিক ৭টি, মাসিক ১২টি, হাতে বানানো ১০টি।
- রিস্টোর: আগে যাচাই (কোন টেবিলে কত সারি), তারপর "RESTORE" লিখে নিশ্চিত; রিস্টোরের আগে নিজে থেকে একটি স্ন্যাপশট রাখে; সব একসাথে হয় বা কিছুই না।
- টেস্ট: `test/data.test.js` (৫), `test/ui-data.mjs` (২৩)।

## ধাপ ১৫: ফোনে ইনস্টল (PWA)
- manifest + আইকন + service worker (`public/sw.js`): শুধু অ্যাপের খোলস ক্যাশ হয়, কোনো ডেটা (/api) ক্যাশ হয় না, অফলাইনে কিছু সংরক্ষণ হয় না।
- অ্যাকাউন্ট মেনুতে "ফোনে ইনস্টল করুন" (Android/Chrome সরাসরি; iPhone-এ Share → Add to Home Screen নির্দেশনা)। নেট না থাকলে উপরে লাল বার। অ্যাপে ফিরে এলে ড্যাশবোর্ড নতুন করে আনে।
- Android APK বানানো হয়নি; লাইভ ঠিকানা হলে চাইলে পরে করা যায়। টেস্ট: `test/ui-pwa.mjs` (১৫)।

## ধাপ ১৬: সম্পূর্ণ QA
- `test/ui-qa.mjs <shots> [axe.min.js]`: তিন রোলের প্রতিটি স্ক্রিন ৩২০/৩৯০/৭৬৮/১২৮০ চওড়া, লাইট/ডার্ক — পাশে স্ক্রল নেই, কনসোল/CSP ত্রুটি নেই, axe (WCAG 2 AA) গুরুতর সমস্যা নেই, কিবোর্ডে টাকা নেওয়া, ধীর নেটে লোডিং চিহ্ন। axe-core package.json-এ নেই (আলাদা ইনস্টল)।
- ঠিক করা: স্ক্রল হওয়া টেবিল কিবোর্ডে ফোকাস করা যায়।
- মোট: API ১১৯, স্ক্রিন টেস্ট ৪৮১ + QA ২০ — সব পাস।

## ধাপ ১৭–১৮: লাইভ প্রস্তুতি ও হস্তান্তর
- লাইভ করার ধাপ: `DEPLOY.md` (এখনো লাইভ করা হয়নি)। ব্যবহারকারীর সংক্ষিপ্ত গাইড: `HANDOFF.md`।

## শিক্ষার্থী ও শিক্ষক মেনু
- "শিক্ষার্থী" (মালিক + অফিস): সব শিক্ষার্থী, ব্যাচ ফিল্টার, নাম/রোল/ফোন/SRS ID দিয়ে খোঁজা (`GET /api/students`)। খুললে পুরো তথ্য, আর টাকা নিন / পুরো ইতিহাস / ফর্ম-আইডি প্রিন্ট বোতাম।
  "তথ্য সংশোধন" (`POST /api/student/edit`): নাম, ফোন, অভিভাবক, জন্ম তারিখ, স্কুল, লিঙ্গ, রক্তের গ্রুপ, ঠিকানা; কারণ বাধ্যতামূলক, কী বদলাল আর কারণ অডিট লগে। SRS ID, ব্যাচ, রোল, ভর্তির তারিখ বদলায় না।
- "শিক্ষক" (মালিক + অফিস যোগ/বদল, সরানো শুধু মালিক): শিক্ষকদের যোগাযোগ তালিকা — নাম, বিষয়, ফোন, ইমেইল, ঠিকানা (`/api/teachers`, `/api/teacher/save`, `/api/teacher/remove`)। লগইন অ্যাকাউন্ট থেকে আলাদা (অতিথি শিক্ষকও রাখা যায়); একই ইমেইলে শিক্ষক অ্যাকাউন্ট থাকলে "অ্যাপ অ্যাকাউন্ট আছে"। সরালে শুধু তালিকা থেকে লুকায়। ব্যাকআপে থাকে।
- মাইগ্রেশন 0014_teachers.sql। টেস্ট: `test/people.test.js` (৪), `test/ui-people.mjs` (৩০)।
