'use strict';
// Screen 1: session check → dashboard (signed in) or staff sign-in card. Step 3: /activate#token → set password. Step 4: owner MFA. Step 5: forgot password → email link → /reset#token.
// Step 7: menus per role (owner/office/teacher); owner-only staff accounts and audit log pages. The server checks every role again.
const T = {
  bn: {
    panel: 'স্টাফ প্যানেল', terms: 'শর্তাবলি', privacy: 'গোপনীয়তা', support: 'সহায়তা', title: 'SRS Academy · স্টাফ সাইন-ইন',
    checking: 'সেশন যাচাই হচ্ছে…', checkHint: 'আগে সাইন-ইন করা থাকলে সরাসরি ড্যাশবোর্ড খুলবে।',
    place: 'SRS Academy · ঠাকুরগাঁও', signin: 'স্টাফ সাইন-ইন', only: 'শুধু অনুমোদিত স্টাফ। অ্যাকাউন্ট খোলেন মালিক বা অ্যাডমিন।',
    email: 'ইমেইল', password: 'পাসওয়ার্ড', show: 'দেখুন', hide: 'লুকান', submit: 'সাইন-ইন', wait: 'যাচাই হচ্ছে…',
    forgot: 'পাসওয়ার্ড ভুলে গেছেন?', secure: '🔒 নিরাপদ সংযোগ · শিক্ষার্থী ও টাকার তথ্য শুধু অনুমোদিত স্টাফ দেখতে পারেন।',
    failed: 'সাইন-ইন হয়নি। তথ্য দেখে আবার চেষ্টা করুন।', offline: 'সংযোগ পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।',
    emEmpty: 'ইমেইল লিখুন।', emBad: 'সঠিক ইমেইল লিখুন (যেমন name@example.com)।', pwEmpty: 'পাসওয়ার্ড লিখুন।',
    locked: 'অনেকবার ভুল হয়েছে। নিরাপত্তার জন্য ১৫ মিনিট পর আবার চেষ্টা করুন।', retryIn: (m) => `আবার চেষ্টা: ${m.toLocaleString('bn-BD')} মিনিট পর`,
    dash: 'ড্যাশবোর্ড', signout: 'সাইন-আউট', locale: 'bn-BD',
    greet: ['শুভ সকাল', 'শুভ দুপুর', 'শুভ বিকেল', 'শুভ সন্ধ্যা', 'শুভ রাত্রি'], collect: 'টাকা নিন', admit: 'নতুন ভর্তি', attend: 'হাজিরা নিন',
    sStudents: 'মোট শিক্ষার্থী', sAdmMonth: (n) => `এই মাসে +${n} ভর্তি`, sAttend: 'আজ উপস্থিত', sNoAttend: 'আজ এখনো হাজিরা হয়নি',
    sCollect: 'এই মাসে জমা', sToday: (m) => `আজ ${m}`, sDues: 'মোট বকেয়া', sDueSt: (n) => `${n} জন শিক্ষার্থী`,
    classes: 'আজকের ক্লাস', allRoutine: 'পুরো রুটিন →', noClass: 'আজ কোনো ক্লাস নেই। রুটিন যোগ হলে এখানে দেখাবে।',
    topDues: 'বকেয়া বেশি', seeAll: 'সব দেখুন →', noDues: 'কোনো বকেয়া নেই।', allTasks: 'সব কাজ', office: 'অফিস', soon: 'এই অংশ পরের ধাপে আসবে।',
    loadFail: 'তথ্য আনা যায়নি। পেজ রিফ্রেশ করুন।', notices: 'নোটিফিকেশন', account: 'অ্যাকাউন্ট', more: 'আরও',
    nav: { home: 'হোম', admit: 'নতুন ভর্তি', students: 'শিক্ষার্থী', collect: 'টাকা নিন', attend: 'হাজিরা', routine: 'ব্যাচ ও রুটিন', exams: 'পরীক্ষা ও ফল',
      teachers: 'শিক্ষক', finance: 'আয় ও খরচ', notice: 'নোটিশ', sms: 'মেসেজ / SMS', backup: 'ডেটা ও ব্যাকআপ', receipts: 'রসিদ',
      staff: 'স্টাফ অ্যাকাউন্ট', audit: 'অডিট লগ', marks: 'নম্বর দিন', monthly: 'মাসিক কার্ড', bills: 'বিল জমা', setup: 'স্টাফ ও সেটিংস' },
    nshort: { admit: 'ভর্তি', collect: 'টাকা', attend: 'হাজিরা', routine: 'রুটিন', exams: 'পরীক্ষা', finance: 'আয়-খরচ', sms: 'মেসেজ', backup: 'ব্যাকআপ', staff: 'স্টাফ', marks: 'নম্বর' },
    stHint: 'অফিস ও শিক্ষকদের ইমেইলে ইনভাইট পাঠান, রোল বদলান, অ্যাকাউন্ট বন্ধ বা আনলক করুন।', newStaff: '+ নতুন স্টাফ', invGo: 'ইনভাইট পাঠান', cancel: 'বাতিল',
    invHint: 'ইমেইলে ২৪ ঘণ্টার এককালীন লিংক যাবে। লিংকে গিয়ে তিনি নিজের পাসওয়ার্ড দেবেন।', staffH: 'স্টাফ', invH: 'ইনভাইট বাকি', noInv: 'কোনো ইনভাইট বাকি নেই।',
    active: 'সক্রিয়', off: 'বন্ধ', lockedP: 'লক', mfaOnP: 'MFA চালু', mfaOffP: 'MFA বাকি', ownerNote: 'মালিকের অ্যাকাউন্ট এখান থেকে বদলানো যায় না।',
    toRole: (r) => `${r} করুন`, turnOff: 'বন্ধ করুন', turnOn: 'চালু করুন', unlock: 'আনলক', resetLink: 'রিসেট লিংক', resend: 'আবার পাঠান',
    sure: 'নিশ্চিত? আবার চাপুন', until: (d) => `মেয়াদ: ${d}`, done: 'হয়ে গেছে ✓', sentOk: 'ইমেইল পাঠানো হয়েছে ✓',
    eExists: 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে।', eName: 'নাম লিখুন (৮০ অক্ষরের মধ্যে)।', eMailOff: 'ইমেইল পাঠানো এখনো চালু হয়নি (Resend সেটআপ বাকি)।',
    eMailFail: 'ইমেইল যায়নি। একটু পরে "আবার পাঠান" চাপুন।', eForbid: 'এই কাজের অনুমতি আপনার নেই।', eInactive: 'বন্ধ অ্যাকাউন্টে রিসেট লিংক যায় না।',
    auditHint: 'সর্বশেষ ৩০০টি কাজ, বাংলাদেশ সময়ে। শুধু মালিক দেখতে পারেন।', noAudit: 'এখনো কোনো রেকর্ড নেই।', by: (n) => `করেছেন: ${n}`, system: 'সিস্টেম',
    acts: { login: 'সাইন-ইন', mfa_on: 'MFA চালু', activate: 'অ্যাকাউন্ট চালু', pw_reset: 'পাসওয়ার্ড বদল', invite: 'ইনভাইট পাঠানো', invite_resend: 'ইনভাইট আবার পাঠানো',
      invite_cancel: 'ইনভাইট বাতিল', role: 'রোল বদল', off: 'অ্যাকাউন্ট বন্ধ', on: 'অ্যাকাউন্ট চালু', unlock: 'আনলক', reset_link: 'রিসেট লিংক পাঠানো',
      admit: 'নতুন ভর্তি', program_add: 'প্রোগ্রাম যোগ', batch_add: 'ব্যাচ যোগ', rename: 'নাম বদল', archive: 'আর্কাইভ', restore: 'আর্কাইভ থেকে ফেরত', class_add: 'শ্রেণি যোগ' },
    roles: { owner: 'মালিক', office: 'অফিস', teacher: 'শিক্ষক' }, lang: 'ভাষা', dark: 'ডার্ক মোড', light: 'লাইট মোড',
    actTitle: 'অ্যাকাউন্ট চালু করুন', actHint: 'নিজের জন্য একটি নতুন পাসওয়ার্ড দিন। এই লিংক একবারই কাজ করবে।', role: 'ভূমিকা', nameL: 'নাম',
    newPw: 'নতুন পাসওয়ার্ড', newPw2: 'আবার একই পাসওয়ার্ড', rules: 'কমপক্ষে ১০ অক্ষর। ইমেইলের অংশ বা সহজ পাসওয়ার্ড (যেমন 1234567890) চলবে না।',
    actGo: 'অ্যাকাউন্ট চালু করুন', short: 'পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের দিন।', long: 'পাসওয়ার্ড ২০০ অক্ষরের কম দিন।',
    pwEmail: 'পাসওয়ার্ডে ইমেইলের অংশ রাখবেন না।', common: 'এই পাসওয়ার্ডটি খুব সহজ। অন্য পাসওয়ার্ড দিন।', mismatch: 'দুটি পাসওয়ার্ড মেলেনি।',
    doneTitle: 'অ্যাকাউন্ট চালু হয়েছে', doneHint: 'এখন নতুন পাসওয়ার্ড দিয়ে সাইন-ইন করুন।', toLogin: 'সাইন-ইন পেজে যান',
    badTitle: 'লিংকটি আর কাজ করছে না', badHint: 'লিংকের মেয়াদ শেষ, আগে ব্যবহার হয়েছে, বা লিংকটি ভুল। নতুন লিংকের জন্য সহায়তায় যোগাযোগ করুন।',
    busy: 'অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
    mfaTitle: 'দুই-ধাপ যাচাই চালু করুন', mfaHint: 'মালিকের অ্যাকাউন্টে পাসওয়ার্ডের সাথে ফোনের কোডও লাগবে। একবারই সেটআপ করতে হবে।',
    mfa1: 'ফোনে Google Authenticator বা Microsoft Authenticator খুলুন।', mfa2: 'নিচের QR কোড স্ক্যান করুন। না পারলে কী-টি হাতে লিখে দিন।',
    mfa3: 'অ্যাপে দেখানো ৬ অঙ্কের কোড নিচে দিন।', keyL: 'কী', code: '৬ অঙ্কের কোড', mfaOn: 'চালু করুন', verify: 'যাচাই করুন',
    codeTitle: 'যাচাই কোড দিন', codeHint: 'অথেন্টিকেটর অ্যাপে SRS Academy-এর ৬ অঙ্কের কোড দিন।', recL: 'রিকভারি কোড',
    useRec: 'ফোন নেই? রিকভারি কোড দিন', useApp: 'অ্যাপের কোড দিন', back: 'সাইন-ইনে ফিরুন',
    codeEmpty: 'কোড লিখুন।', codeBad: '৬ অঙ্কের কোড দিন।', recBad: '১০ অক্ষরের রিকভারি কোড দিন (যেমন ABCDE-23456)।',
    wrong: 'কোড ঠিক হয়নি। অ্যাপে নতুন কোড দেখে আবার দিন।', expiredMsg: 'সময় শেষ হয়ে গেছে। আবার সাইন-ইন করুন।',
    recTitle: 'রিকভারি কোড রেখে দিন', recHint: 'ফোন হারালে এর যেকোনো একটা কোড দিয়ে সাইন-ইন করা যাবে। প্রতিটি একবারই চলে। কোডগুলো আর দেখানো হবে না, তাই এখনই নিরাপদ জায়গায় রাখুন।',
    fgTitle: 'পাসওয়ার্ড রিসেট', fgHint: 'আপনার স্টাফ ইমেইল দিন। অ্যাকাউন্ট থাকলে নতুন পাসওয়ার্ড দেওয়ার লিংক ইমেইলে যাবে।', fgGo: 'লিংক পাঠান',
    sentTitle: 'ইমেইল দেখুন', sentHint: 'এই ইমেইলে অ্যাকাউন্ট থাকলে লিংক পাঠানো হয়েছে। লিংক ৩০ মিনিট চলবে, একবারই কাজ করবে। না পেলে স্প্যাম ফোল্ডার দেখুন।',
    rsTitle: 'নতুন পাসওয়ার্ড দিন', rsHint: 'পাসওয়ার্ড বদলালে সব ডিভাইস থেকে সাইন-আউট হবে। এই লিংক একবারই কাজ করবে।', rsGo: 'পাসওয়ার্ড বদলান',
    rsDoneTitle: 'পাসওয়ার্ড বদলানো হয়েছে', rsBadHint: 'লিংকের মেয়াদ শেষ, আগে ব্যবহার হয়েছে, বা লিংকটি ভুল। সাইন-ইন পেজে "পাসওয়ার্ড ভুলে গেছেন?" চেপে নতুন লিংক নিন।',
    copy: 'কপি করুন', copied: 'কপি হয়েছে ✓', download: 'ডাউনলোড (.txt)', saved: 'আমি কোডগুলো রেখে দিয়েছি', toDash: 'ড্যাশবোর্ডে যান',
  },
  en: {
    panel: 'Staff panel', terms: 'Terms', privacy: 'Privacy', support: 'Support', title: 'SRS Academy · Staff sign-in',
    checking: 'Checking session…', checkHint: 'If you are already signed in, the dashboard opens directly.',
    place: 'SRS Academy · Thakurgaon', signin: 'Staff sign-in', only: 'Authorised staff only. Accounts are created by the owner or admin.',
    email: 'Email', password: 'Password', show: 'Show', hide: 'Hide', submit: 'Sign in', wait: 'Checking…',
    forgot: 'Forgot password?', secure: '🔒 Secure connection · Student and money records are visible to authorised staff only.',
    failed: 'Sign-in failed. Check your details and try again.', offline: 'No connection. Please try again shortly.',
    emEmpty: 'Enter your email.', emBad: 'Enter a valid email (e.g. name@example.com).', pwEmpty: 'Enter your password.',
    locked: 'Too many wrong attempts. For security, try again in 15 minutes.', retryIn: (m) => `Try again in ${m} min`,
    dash: 'Dashboard', signout: 'Sign out', locale: 'en-GB',
    greet: ['Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good night'], collect: 'Take payment', admit: 'New admission', attend: 'Take attendance',
    sStudents: 'Total students', sAdmMonth: (n) => `+${n} admitted this month`, sAttend: 'Present today', sNoAttend: 'No attendance taken yet today',
    sCollect: 'Collected this month', sToday: (m) => `Today ${m}`, sDues: 'Total dues', sDueSt: (n) => `${n} students`,
    classes: "Today's classes", allRoutine: 'Full routine →', noClass: 'No classes today. They appear here once the routine is added.',
    topDues: 'Highest dues', seeAll: 'See all →', noDues: 'No dues.', allTasks: 'All tasks', office: 'Office', soon: 'This part comes in a later step.',
    loadFail: 'Could not load data. Refresh the page.', notices: 'Notifications', account: 'Account', more: 'More',
    nav: { home: 'Home', admit: 'New admission', students: 'Students', collect: 'Take payment', attend: 'Attendance', routine: 'Batches & routine', exams: 'Exams & results',
      teachers: 'Teachers', finance: 'Income & expenses', notice: 'Notices', sms: 'Messages / SMS', backup: 'Data & backup', receipts: 'Receipts',
      staff: 'Staff accounts', audit: 'Audit log', marks: 'Enter marks', monthly: 'Monthly card', bills: 'Submit bill', setup: 'Staff & settings' },
    nshort: { admit: 'Admit', collect: 'Pay', attend: 'Attend', routine: 'Routine', exams: 'Exams', finance: 'Accounts', sms: 'Messages', backup: 'Backup', staff: 'Staff', marks: 'Marks' },
    stHint: 'Invite office and teacher staff by email, change roles, turn accounts off or unlock them.', newStaff: '+ New staff', invGo: 'Send invite', cancel: 'Cancel',
    invHint: 'A 24-hour, single-use link is emailed. They open it and set their own password.', staffH: 'Staff', invH: 'Pending invites', noInv: 'No pending invites.',
    active: 'Active', off: 'Off', lockedP: 'Locked', mfaOnP: 'MFA on', mfaOffP: 'MFA pending', ownerNote: "The owner account can't be changed here.",
    toRole: (r) => `Make ${r}`, turnOff: 'Turn off', turnOn: 'Turn on', unlock: 'Unlock', resetLink: 'Send reset link', resend: 'Resend',
    sure: 'Sure? Tap again', until: (d) => `Expires: ${d}`, done: 'Done ✓', sentOk: 'Email sent ✓',
    eExists: 'An account with this email already exists.', eName: 'Enter a name (up to 80 characters).', eMailOff: 'Email sending is not set up yet (Resend pending).',
    eMailFail: 'The email did not go out. Tap "Resend" a little later.', eForbid: "You don't have permission for this.", eInactive: 'Reset links are not sent to accounts that are off.',
    auditHint: 'Latest 300 actions, Bangladesh time. Visible to the owner only.', noAudit: 'No records yet.', by: (n) => `By: ${n}`, system: 'System',
    acts: { login: 'Sign-in', mfa_on: 'MFA turned on', activate: 'Account activated', pw_reset: 'Password changed', invite: 'Invite sent', invite_resend: 'Invite resent',
      invite_cancel: 'Invite cancelled', role: 'Role changed', off: 'Account turned off', on: 'Account turned on', unlock: 'Unlocked', reset_link: 'Reset link sent',
      admit: 'New admission', program_add: 'Program added', batch_add: 'Batch added', rename: 'Renamed', archive: 'Archived', restore: 'Restored', class_add: 'Class added' },
    roles: { owner: 'Owner', office: 'Office', teacher: 'Teacher' }, lang: 'Language', dark: 'Dark mode', light: 'Light mode',
    actTitle: 'Activate your account', actHint: 'Choose a new password for yourself. This link works only once.', role: 'Role', nameL: 'Name',
    newPw: 'New password', newPw2: 'Repeat the password', rules: 'At least 10 characters. No part of your email or easy passwords (like 1234567890).',
    actGo: 'Activate account', short: 'Use at least 10 characters.', long: 'Use fewer than 200 characters.',
    pwEmail: 'Do not use part of your email in the password.', common: 'This password is too easy. Choose another.', mismatch: 'The two passwords do not match.',
    doneTitle: 'Account activated', doneHint: 'Now sign in with your new password.', toLogin: 'Go to sign-in',
    badTitle: 'This link no longer works', badHint: 'The link has expired, was already used, or is wrong. Contact support for a new link.',
    busy: 'Too many attempts. Try again in 15 minutes.',
    mfaTitle: 'Turn on two-step verification', mfaHint: 'The owner account needs a code from your phone as well as the password. You set this up once.',
    mfa1: 'Open Google Authenticator or Microsoft Authenticator on your phone.', mfa2: 'Scan the QR code below. If you can\'t, type the key in by hand.',
    mfa3: 'Enter the 6-digit code shown in the app.', keyL: 'Key', code: '6-digit code', mfaOn: 'Turn on', verify: 'Verify',
    codeTitle: 'Enter verification code', codeHint: 'Enter the 6-digit SRS Academy code from your authenticator app.', recL: 'Recovery code',
    useRec: 'No phone? Use a recovery code', useApp: 'Use the app code', back: 'Back to sign-in',
    codeEmpty: 'Enter the code.', codeBad: 'Enter the 6-digit code.', recBad: 'Enter a 10-character recovery code (e.g. ABCDE-23456).',
    wrong: 'Wrong code. Check the new code in the app and try again.', expiredMsg: 'Time ran out. Please sign in again.',
    recTitle: 'Keep your recovery codes', recHint: 'If you lose your phone, any one of these codes lets you sign in. Each works once. They won\'t be shown again, so store them safely now.',
    fgTitle: 'Reset password', fgHint: 'Enter your staff email. If it has an account, a link to set a new password is emailed to you.', fgGo: 'Send link',
    sentTitle: 'Check your email', sentHint: 'If this email has an account, a link has been sent. It lasts 30 minutes and works once. Not there? Check the spam folder.',
    rsTitle: 'Set a new password', rsHint: 'Changing the password signs you out on every device. This link works only once.', rsGo: 'Change password',
    rsDoneTitle: 'Password changed', rsBadHint: 'The link has expired, was already used, or is wrong. Tap "Forgot password?" on the sign-in page for a new link.',
    copy: 'Copy', copied: 'Copied ✓', download: 'Download (.txt)', saved: 'I have stored the codes', toDash: 'Go to dashboard',
  },
};
// Step 8 strings (admission).
Object.assign(T.bn, {
  admHint: 'প্রথমে প্রোগ্রাম, শ্রেণি ও ব্যাচ বাছুন। রোল ও SRS ID সেভ করার সময় সার্ভার দেবে।', setupBtn: 'প্রোগ্রাম ও ব্যাচ',
  s1: '১. প্রোগ্রাম → শ্রেণি → ব্যাচ', s2: '২. শিক্ষার্থীর তথ্য', prog: 'প্রোগ্রাম', cls: 'শ্রেণি', batch: 'ব্যাচ', pick: 'বেছে নিন',
  noProg: 'এখনো কোনো প্রোগ্রাম নেই। "+ প্রোগ্রাম" চেপে যোগ করুন।', pickCls: 'আগে শ্রেণি বাছুন', noBatch: 'এই শ্রেণিতে ব্যাচ নেই। "+ ব্যাচ" চাপুন।',
  clsN: (c) => `শ্রেণি ${Number(c).toLocaleString('bn-BD')}`, noCls: 'নির্দিষ্ট শ্রেণি নেই', addProg: '+ প্রোগ্রাম', addBatch: '+ ব্যাচ', save: 'সেভ করুন',
  progName: 'প্রোগ্রামের নাম', progCls: 'কোন শ্রেণির জন্য? (কিছু না বাছলে: নির্দিষ্ট শ্রেণি নেই)', batchName: 'ব্যাচের নাম', ideas: 'ব্যানার থেকে প্রস্তাব:',
  nextId: (r, s) => `সম্ভাব্য রোল ${r} · SRS ID ${s}`, idLater: 'ব্যাচ বাছলে রোল ও SRS ID দেখাবে', idNote: 'চূড়ান্ত নম্বর সেভ করার সময় দেওয়া হবে।',
  f: { adm_date: 'ভর্তির তারিখ', name_bn: 'শিক্ষার্থীর নাম (বাংলা)', name_en: 'শিক্ষার্থীর নাম (ইংরেজি)', phone: 'শিক্ষার্থীর ফোন', guardian: 'অভিভাবকের নাম',
    gphone: 'অভিভাবকের ফোন', dob: 'জন্মতারিখ', address: 'ঠিকানা', school: 'স্কুল / কলেজের নাম', gender: 'লিঙ্গ', blood: 'রক্তের গ্রুপ', pay: 'পেমেন্ট (৳)' },
  male: 'ছেলে', female: 'মেয়ে', photo: 'ছবি', pickPhoto: 'ছবি বাছুন', photoHint: 'JPG, PNG, WebP বা iPhone HEIC। নিজে থেকে ছোট হবে।',
  phBusy: 'ছবি ছোট করা হচ্ছে…', phOk: (w, h, k) => `ছবি বসেছে · ${w}×${h} px · ${k} KB`, phBig: 'ছবিটি ৪০ MB-এর বেশি। ছোট ফাইল দিন। আগের ছবি বদলায়নি।',
  phBad: 'এই ছবিটা খোলা যায়নি। JPG, PNG বা WebP দিয়ে চেষ্টা করুন। আগের ছবি বদলায়নি।', phDel: 'ছবি সরান',
  admGo: 'ভর্তি সম্পন্ন করুন', clear: 'খালি করুন', okTitle: 'ভর্তি হয়েছে ✓', nextAdm: 'পরের ভর্তি', print: 'প্রিন্ট (ফর্ম, স্লিপ, কার্ড)',
  roll: 'রোল', sidL: 'SRS ID', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', rename: 'নাম বদল', archived: 'আর্কাইভ করা',
  setupHint: 'নাম বদলালে বা আর্কাইভ করলে আগের শিক্ষার্থীর রোল ও SRS ID বদলায় না। আর্কাইভ করা প্রোগ্রাম/ব্যাচে নতুন ভর্তি হয় না।', noSetup: 'কিছু যোগ করা হয়নি।',
  e: { name: 'বাংলা বা ইংরেজি নাম দিন।', gphone: 'শিক্ষার্থী বা অভিভাবকের অন্তত একটি সঠিক ফোন নম্বর দিন (01XXXXXXXXX)।', phone: 'ফোন নম্বর 01XXXXXXXXX আকারে দিন।',
    batch: 'প্রোগ্রাম, শ্রেণি ও ব্যাচ বাছুন।', dob: 'জন্মতারিখ ঠিক নেই।', adm_date: 'ভর্তির তারিখ আজ বা গত এক বছরের মধ্যে দিন।', pay: 'পেমেন্ট ০ বা তার বেশি সংখ্যায় দিন।',
    photo: 'ছবিটি আবার বাছুন।', long: 'লেখা বেশি লম্বা হয়েছে।', exists: 'এই নামে আগেই আছে।', pname: 'নাম দিন (৬০ অক্ষরের মধ্যে)।',
    cls: 'শ্রেণির নাম দিন (২০ অক্ষরের মধ্যে, < > " ছাড়া), বা ১–১২ নম্বর।' },
  ownCls: 'নিজের নামে শ্রেণি', ownClsPh: 'নিজের শ্রেণি, যেমন প্লে, নার্সারি', ownClsPh2: '১–১২ বা নাম, যেমন নার্সারি', addCls: 'যোগ', addClsL: '+ শ্রেণি',
});
Object.assign(T.en, {
  admHint: 'Choose program, class and batch first. The server gives the roll and SRS ID on save.', setupBtn: 'Programs & batches',
  s1: '1. Program → Class → Batch', s2: '2. Student details', prog: 'Program', cls: 'Class', batch: 'Batch', pick: 'Choose',
  noProg: 'No programs yet. Tap "+ Program" to add one.', pickCls: 'Choose a class first', noBatch: 'No batch in this class. Tap "+ Batch".',
  clsN: (c) => `Class ${c}`, noCls: 'No fixed class', addProg: '+ Program', addBatch: '+ Batch', save: 'Save',
  progName: 'Program name', progCls: 'For which classes? (none selected = no fixed class)', batchName: 'Batch name', ideas: 'Suggestions from the banner:',
  nextId: (r, s) => `Expected roll ${r} · SRS ID ${s}`, idLater: 'Roll and SRS ID show after choosing a batch', idNote: 'Final numbers are given on save.',
  f: { adm_date: 'Admission date', name_bn: 'Student name (Bangla)', name_en: 'Student name (English)', phone: 'Student phone', guardian: 'Guardian name',
    gphone: 'Guardian phone', dob: 'Date of birth', address: 'Address', school: 'School / College', gender: 'Gender', blood: 'Blood group', pay: 'Payment (৳)' },
  male: 'Male', female: 'Female', photo: 'Photo', pickPhoto: 'Choose photo', photoHint: 'JPG, PNG, WebP or iPhone HEIC. Resized automatically.',
  phBusy: 'Resizing photo…', phOk: (w, h, k) => `Photo set · ${w}×${h} px · ${k} KB`, phBig: 'Photo is over 40 MB. Choose a smaller file. Previous photo kept.',
  phBad: 'This photo could not be opened. Try JPG, PNG or WebP. Previous photo kept.', phDel: 'Remove photo',
  admGo: 'Complete admission', clear: 'Clear', okTitle: 'Admitted ✓', nextAdm: 'Next admission', print: 'Print (form, slip, card)',
  roll: 'Roll', sidL: 'SRS ID', archive: 'Archive', restore: 'Restore', rename: 'Rename', archived: 'Archived',
  setupHint: 'Renaming or archiving never changes existing rolls or SRS IDs. Archived programs/batches take no new admissions.', noSetup: 'Nothing added yet.',
  e: { name: 'Enter a Bangla or English name.', gphone: 'Enter at least one valid student or guardian phone (01XXXXXXXXX).', phone: 'Use the 01XXXXXXXXX format.',
    batch: 'Choose program, class and batch.', dob: 'Date of birth is not valid.', adm_date: 'Admission date must be today or within the last year.', pay: 'Enter a payment of 0 or more.',
    photo: 'Please choose the photo again.', long: 'Text is too long.', exists: 'That name already exists.', pname: 'Enter a name (up to 60 characters).',
    cls: 'Enter a class name (up to 20 characters, no < > "), or a number 1–12.' },
  ownCls: 'Own class name', ownClsPh: 'Own class, e.g. Play, Nursery', ownClsPh2: '1–12 or a name, e.g. Nursery', addCls: 'Add', addClsL: '+ Class',
});

Object.assign(T.bn, { prTitle: 'প্রিন্ট', prHint: 'ভর্তির তথ্য থেকে ফর্ম, স্লিপ ও আইডি কার্ড। প্রিন্টে A4 কাগজ ও ১০০% স্কেল রাখুন।', prFind: 'SRS ID দিয়ে খুঁজুন',
  prGo: 'খুঁজুন', prNone: 'এই SRS ID-তে কোনো শিক্ষার্থী নেই।', prForm: 'ভর্তি ফর্ম ও স্লিপ', prCard: 'আইডি কার্ড (সামনে ও পেছনে)', prPrint: 'প্রিন্ট / PDF', prEmpty: 'নতুন ভর্তি সেভ করলে বা SRS ID দিলে এখানে প্রিন্ট দেখাবে।' });
Object.assign(T.en, { prTitle: 'Print', prHint: 'Form, slip and ID card from the admission record. Print on A4 at 100% scale.', prFind: 'Find by SRS ID',
  prGo: 'Find', prNone: 'No student with this SRS ID.', prForm: 'Admission form & slip', prCard: 'ID card (front & back)', prPrint: 'Print / PDF', prEmpty: 'Save an admission or enter an SRS ID to see the prints here.' });

const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const V = document.getElementById('view');
const root = document.documentElement;
let lang = store.get('srs-lang') === 'en' ? 'en' : 'bn';
let screen = 'check';
let user = null;
let lockUntil = 0, lockEmail = '', lockTimer = null; // cooldown shown on the button (server enforces it)
let actToken = '', invite = null, prefill = '', reset = false; // activation / reset link: token kept in memory only
let mfa = null, recMode = false, recCodes = null, flash = ''; // MFA: setup data and recovery codes live in memory only
const t = (k) => T[lang][k];

function setTheme(mode) {
  root.dataset.theme = mode;
  const btn = document.getElementById('theme');
  btn.textContent = mode === 'dark' ? '☀️' : '🌙';
  btn.setAttribute('aria-label', t(mode === 'dark' ? 'light' : 'dark'));
}

function applyLang() {
  root.lang = lang;
  document.title = t('title');
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('.seg [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.getElementById('lang').setAttribute('aria-label', t('lang'));
  setTheme(root.dataset.theme || 'light');
}

const views = {
  check: () => `<section class="card check" aria-live="polite"><div class="spin" aria-hidden="true"></div>
    <h1>${t('checking')}</h1><p class="muted">${t('checkHint')}</p></section>`,
  login: () => `<section class="card fade" aria-labelledby="h">
    <p class="label">${t('place')}</p><h1 id="h">${t('signin')}</h1><p class="muted">${t('only')}</p>
    <form id="f" novalidate>
      <p class="err" id="err" role="alert"></p>
      <label>${t('email')}<input id="em" name="email" type="email" autocomplete="username" inputmode="email" maxlength="120" placeholder="name@example.com" spellcheck="false" autocapitalize="off" aria-describedby="em-err"><small class="ferr" id="em-err"></small></label>
      <label>${t('password')}<span class="pw"><input id="pw" name="password" type="password" autocomplete="current-password" maxlength="200" aria-describedby="pw-err"><button type="button" id="eye" aria-controls="pw" aria-pressed="false">${t('show')}</button></span><small class="ferr" id="pw-err"></small></label>
      <button class="primary" id="go" type="submit">${t('submit')}</button>
    </form>
    <button class="link" id="forgot" type="button">${t('forgot')}</button>
    <p class="secure">${t('secure')}</p></section>`,
  act: () => `<section class="card fade" aria-labelledby="h">
    <p class="label">SRS Academy</p><h1 id="h">${t(reset ? 'rsTitle' : 'actTitle')}</h1><p class="muted">${t(reset ? 'rsHint' : 'actHint')}</p>
    <dl class="who"><dt>${t('nameL')}</dt><dd id="iname"></dd><dt>${t('email')}</dt><dd id="iemail"></dd><dt>${t('role')}</dt><dd id="irole"></dd></dl>
    <form id="f" novalidate>
      <p class="err" id="err" role="alert"></p>
      <input type="email" autocomplete="username" id="uname" hidden>
      <label>${t('newPw')}<span class="pw"><input id="pw" type="password" autocomplete="new-password" maxlength="200" aria-describedby="rules pw-err"><button type="button" id="eye" aria-controls="pw" aria-pressed="false">${t('show')}</button></span><small class="hint" id="rules">${t('rules')}</small><small class="ferr" id="pw-err"></small></label>
      <label>${t('newPw2')}<input id="pw2" type="password" autocomplete="new-password" maxlength="200" aria-describedby="pw2-err"><small class="ferr" id="pw2-err"></small></label>
      <button class="primary" id="go" type="submit">${t(reset ? 'rsGo' : 'actGo')}</button>
    </form>
    <p class="secure">${t('secure')}</p></section>`,
  actDone: () => `<section class="card fade" aria-labelledby="h"><p class="ok-mark" aria-hidden="true">✓</p>
    <h1 id="h">${t(reset ? 'rsDoneTitle' : 'doneTitle')}</h1><p class="muted">${t('doneHint')}</p><button class="primary" id="tologin" type="button">${t('toLogin')}</button></section>`,
  actBad: () => `<section class="card fade" aria-labelledby="h"><p class="label">SRS Academy</p>
    <h1 id="h">${t('badTitle')}</h1><p class="muted">${t(reset ? 'rsBadHint' : 'badHint')}</p><button class="primary" id="tologin" type="button">${t('toLogin')}</button></section>`,
  actBusy: () => `<section class="card fade" aria-labelledby="h"><p class="label">SRS Academy</p>
    <h1 id="h">${t('busy')}</h1><button class="primary" id="tologin" type="button">${t('toLogin')}</button></section>`,
  forgot: () => `<section class="card fade" aria-labelledby="h">
    <p class="label">${t('place')}</p><h1 id="h">${t('fgTitle')}</h1><p class="muted">${t('fgHint')}</p>
    <form id="f" novalidate>
      <p class="err" id="err" role="alert"></p>
      <label>${t('email')}<input id="em" type="email" autocomplete="username" inputmode="email" maxlength="120" placeholder="name@example.com" spellcheck="false" autocapitalize="off" aria-describedby="em-err"><small class="ferr" id="em-err"></small></label>
      <button class="primary" id="go" type="submit">${t('fgGo')}</button>
    </form>
    <button class="link" id="back" type="button">${t('back')}</button></section>`,
  sent: () => `<section class="card fade" aria-labelledby="h"><p class="ok-mark" aria-hidden="true">✉</p>
    <h1 id="h">${t('sentTitle')}</h1><p class="muted">${t('sentHint')}</p><button class="primary" id="tologin" type="button">${t('toLogin')}</button></section>`,
  mfaSetup: () => `<section class="card fade" aria-labelledby="h">
    <p class="label">SRS Academy</p><h1 id="h">${t('mfaTitle')}</h1><p class="muted">${t('mfaHint')}</p>
    <ol class="steps"><li>${t('mfa1')}</li><li>${t('mfa2')}</li></ol>
    <div class="qr"><canvas id="qr" role="img" aria-label="QR"></canvas></div>
    <p class="key"><small>${t('keyL')}</small><code id="key"></code></p>
    <ol class="steps" start="3"><li>${t('mfa3')}</li></ol>
    ${codeForm(t('mfaOn'))}</section>`,
  mfaCode: () => `<section class="card fade" aria-labelledby="h">
    <p class="label">${t('place')}</p><h1 id="h">${t('codeTitle')}</h1><p class="muted">${t('codeHint')}</p>
    ${codeForm(t('verify'))}
    <button class="link" id="rec" type="button">${t(recMode ? 'useApp' : 'useRec')}</button></section>`,
  mfaCodes: () => `<section class="card fade" aria-labelledby="h"><p class="ok-mark" aria-hidden="true">✓</p>
    <h1 id="h">${t('recTitle')}</h1><p class="muted">${t('recHint')}</p>
    <ul class="codes" id="codes"></ul>
    <p class="row"><button type="button" id="copy">${t('copy')}</button><button type="button" id="dl">${t('download')}</button></p>
    <label class="confirm"><input type="checkbox" id="saved"> ${t('saved')}</label>
    <button class="primary" id="todash" type="button" disabled>${t('toDash')}</button></section>`,
  dash: () => shell('home', `<section class="hero"><div><small id="today"></small><h1 id="h"></h1></div>
      <div class="acts n${RUI().acts.length}">${RUI().acts.map((k, x) => `<button type="button" class="act${x ? '' : ' p'}" data-go="${k}">${ic(ICONS[k])}${typeof T[lang][k] === 'string' ? T[lang][k] : T[lang].nav[k]}</button>`).join('')}</div></section>
    <p class="err" id="derr" role="alert"></p>
    <div class="stats" id="stats"></div>
    <div class="grid2"><section class="dcard"><h2>${t('classes')}<button type="button" class="more" data-go="routine">${t('allRoutine')}</button></h2><div id="cls"></div></section>
      <section class="dcard" id="duesBox" hidden><h2>${t('topDues')}<button type="button" class="more" data-go="finance">${t('seeAll')}</button></h2><div id="dues"></div></section></div>
    <h2 class="sec">${t('allTasks')}</h2><div class="tiles">${RUI().tiles.map((k) => `<button type="button" class="tile${RUI().side.includes(k) && PH_ONLY.has(k) ? ' ph' : ''}" data-go="${k}"><i>${ic(ICONS[k])}</i>${lbl(k)}</button>`).join('')}</div>`),
  staff: () => shell('staff', `<div class="phead"><h1 id="h">${t('nav').staff}</h1><button type="button" class="btn p" id="newBtn" aria-expanded="false" aria-controls="inv">${t('newStaff')}</button></div>
    <p class="muted">${t('stHint')}</p><p class="err" id="derr" role="alert"></p>
    <form class="dcard" id="inv" novalidate hidden><p class="muted">${t('invHint')}</p><p class="err" id="ierr" role="alert"></p>
      <div class="frow"><label>${t('nameL')}<input id="snm" maxlength="80" autocomplete="off"></label>
      <label>${t('email')}<input id="sem" type="email" maxlength="120" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="name@example.com"></label>
      <label>${t('role')}<select id="srole">${['office', 'teacher'].map((r) => `<option value="${r}">${T[lang].roles[r]}</option>`).join('')}</select></label></div>
      <div class="row"><button type="submit" class="btn p" id="igo">${t('invGo')}</button><button type="button" class="btn" id="icancel">${t('cancel')}</button></div></form>
    <section class="dcard"><h2>${t('staffH')}</h2><div id="slist"><div class="spin" aria-hidden="true"></div></div></section>
    <section class="dcard"><h2>${t('invH')}</h2><div id="ilist"></div></section>`),
  admit: () => shell('admit', `<div class="phead"><h1 id="h">${t('nav').admit}</h1><span class="row"><button type="button" class="btn" data-go="print">${t('prTitle')}</button><button type="button" class="btn" id="setBtn" aria-expanded="false" aria-controls="setup">${t('setupBtn')}</button></span></div>
    <p class="muted">${t('admHint')}</p><p class="err" id="derr" role="alert"></p>
    <section class="dcard" id="setup" hidden><h2>${t('setupBtn')}</h2><p class="muted">${t('setupHint')}</p><div id="plist"></div></section>
    <div id="amain"><div class="spin" aria-hidden="true"></div></div>`),
  print: () => shell('admit', `<div class="phead no-print"><h1 id="h">${t('prTitle')}</h1><button type="button" class="btn" data-go="admit">← ${t('nav').admit}</button></div>
    <p class="muted no-print">${t('prHint')}</p>
    <form class="row no-print pfind" id="pfind"><input id="psid" maxlength="20" placeholder="SRS-26-B01-001" aria-label="${t('prFind')}" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn">${t('prGo')}</button></form>
    <p class="err no-print" id="perr" role="alert"></p>
    <div class="row no-print ptabs"><button type="button" class="btn" data-tab="form">${t('prForm')}</button><button type="button" class="btn" data-tab="card">${t('prCard')}</button><button type="button" class="btn p" id="pgo">${t('prPrint')}</button></div>
    <div id="pmain"></div>`),
  audit: () => shell('audit', `<h1 id="h">${t('nav').audit}</h1><p class="muted">${t('auditHint')}</p><p class="err" id="derr" role="alert"></p>
    <section class="dcard"><ol class="alog" id="alist"><li><div class="spin" aria-hidden="true"></div></li></ol></section>`),
};

// Menus per role (from the full-panel reference). Hiding a button is only for clarity: the server checks every request.
const ROLE_UI = {
  owner: { side: ['home', 'admit', 'students', 'collect', 'attend', 'routine', 'exams', '#office', 'teachers', 'finance', 'notice', 'sms', 'backup', '#setup', 'staff', 'audit'],
    acts: ['collect', 'admit', 'attend'], bnav: ['admit', 'collect', 'attend'], tiles: ['students', 'routine', 'teachers', 'receipts', 'exams', 'finance', 'sms', 'backup', 'staff', 'audit'] },
  office: { side: ['home', 'admit', 'collect', 'receipts', 'bills', 'students', 'routine', 'exams', 'notice'],
    acts: ['collect', 'admit'], bnav: ['admit', 'collect', 'receipts'], tiles: ['students', 'receipts', 'bills', 'routine', 'exams', 'notice'] },
  teacher: { side: ['home', 'attend', 'marks', 'routine', 'monthly', 'notice'],
    acts: ['attend', 'marks'], bnav: ['attend', 'marks', 'routine'], tiles: ['marks', 'routine', 'monthly', 'notice'] },
};
const ICONS = { home: 'home', admit: 'person', students: 'users', collect: 'money', attend: 'check', routine: 'cal', exams: 'doc', teachers: 'teach', finance: 'chart',
  notice: 'bell', sms: 'msg', backup: 'db', receipts: 'doc', staff: 'users', audit: 'doc', marks: 'doc', monthly: 'cal', bills: 'doc', more: 'more' };
const PAGES = { home: 'dash', staff: 'staff', audit: 'audit', admit: 'admit', print: 'print' };
const ALLOW = { staff: ['owner'], audit: ['owner'], admit: ['owner', 'office'], print: ['owner', 'office'] }; // pages per role (the server checks too) // built pages; the rest show "later step"
const PH_ONLY = new Set(['staff', 'audit']); // these tiles are in the desktop sidebar already
const RUI = () => ROLE_UI[user?.role] || ROLE_UI.teacher;
const lbl = (k) => T[lang].nshort[k] || T[lang].nav[k];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function shell(active, inner) {
  const n = T[lang].nav, cur = (k) => k === active ? ' class="on" aria-current="page"' : '';
  const side = RUI().side.map((k) => k[0] === '#' ? `<p>${k === '#office' ? t('office') : n.setup}</p>`
    : `<button type="button" data-go="${k}"${cur(k)}>${ic(ICONS[k])}${n[k]}</button>`).join('');
  const bnav = ['home', ...RUI().bnav, 'more'].map((k) => `<button type="button" data-go="${k}"${cur(k)}>${ic(ICONS[k])}${k === 'more' ? t('more') : lbl(k)}</button>`).join('');
  return `<div class="dash fade"><nav class="side" aria-label="${t('dash')}">${side}</nav><div class="dmain">${inner}</div></div>
    <nav class="bnav" aria-label="${t('dash')}">${bnav}</nav><p class="toast" id="toast" role="status"></p>`;
}

function codeForm(btn) {
  const rec = recMode && screen === 'mfaCode';
  return `<form id="f" novalidate><p class="err" id="err" role="alert"></p>
    <label>${t(rec ? 'recL' : 'code')}<input id="code" ${rec ? 'type="text" autocapitalize="characters" maxlength="11" placeholder="ABCDE-23456"'
      : 'type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="123456"'} autocomplete="one-time-code" spellcheck="false" aria-describedby="code-err"><small class="ferr" id="code-err"></small></label>
    <button class="primary" id="go" type="submit">${btn}</button></form>
    <button class="link" id="back" type="button">${t('back')}</button>`;
}

function render() {
  const keep = screen === 'login' && document.getElementById('em') && document.getElementById('pw')
    ? { em: document.getElementById('em').value, pw: document.getElementById('pw').value } : null;
  const keepAct = screen === 'act' && document.getElementById('pw2')
    ? [document.getElementById('pw').value, document.getElementById('pw2').value] : null;
  const keepCode = document.getElementById('code')?.value;
  V.innerHTML = views[screen]();
  if (screen === 'login') bindLogin(keep || (prefill && { em: prefill, pw: '' }));
  if (screen === 'mfaSetup' || screen === 'mfaCode') bindMfa(keepCode);
  if (screen === 'mfaCodes') bindCodes();
  if (screen === 'act') bindAct(keepAct);
  if (screen === 'forgot') bindForgot();
  const tl = document.getElementById('tologin');
  if (tl) tl.onclick = () => { history.replaceState(null, '', '/'); show('login'); document.getElementById(prefill ? 'pw' : 'em').focus(); };
  const inside = screen in BINDS;
  document.body.classList.toggle('in', inside);
  if (inside) { bindNav(); BINDS[screen](); }
}

// Icons: one inline SVG sprite (index.html), referenced by id.
const ic = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const num = (v) => Number(v).toLocaleString(t('locale'));
const tk = (v) => '৳' + num(v);
let dashData = null, toastTimer = null;

function soon(msg) {
  const el = document.getElementById('toast');
  el.textContent = typeof msg === 'string' ? msg : t('soon'); el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function fillDash() {
  const now = new Date(), opt = { timeZone: 'Asia/Dhaka' };
  const hr = Number(new Intl.DateTimeFormat('en-GB', { ...opt, hour: '2-digit', hourCycle: 'h23' }).format(now));
  const g = t('greet')[hr >= 5 && hr < 12 ? 0 : hr < 15 ? 1 : hr < 18 ? 2 : hr < 20 ? 3 : 4];
  document.getElementById('today').textContent = new Intl.DateTimeFormat(t('locale'), { ...opt, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)
    + ' · ' + (T[lang].roles[user.role] || '');
  document.getElementById('h').textContent = `${g}, ${user.name}`; // textContent: never parse names as HTML
  document.getElementById('acct').textContent = [...user.name.trim()][0] || '?';
  const d = dashData; if (!d) return;
  const card = (tone, icon, label, value, sub, bad) => `<div class="st ${tone}"><i>${ic(icon)}</i><small>${label}</small><b>${value}</b><em${bad ? ' class="bad"' : ''}>${sub}</em></div>`;
  const money = 'collectedMonth' in d; // server sends money figures to the owner only
  document.getElementById('stats').innerHTML = card('t1', 'users', t('sStudents'), num(d.students), t('sAdmMonth')(num(d.admittedMonth)))
    + card('t2', 'check', t('sAttend'), d.attendance == null ? '—' : num(d.attendance) + '%', d.attDays ? t('sAttB')(num(d.attDays), num(d.attBatches)) : t('sNoAttend'))
    + (money ? card('t3', 'money', t('sCollect'), tk(d.collectedMonth), t('sToday')(tk(d.collectedToday)))
      + card('t4', 'due', t('sDues'), tk(d.dues), t('sDueSt')(num(d.dueStudents)), true) : '');
  document.getElementById('cls').innerHTML = d.classes && d.classes.length ? `<ol class="tcls">${d.classes.map((c) => `<li><time>${rtSpan(c)}</time><span><b>${esc(c.sub)}</b>
    <small>${esc(c.program)} · ${esc(bName(c))}${c.tn ? ' · ' + esc(c.tn) : ''}</small></span></li>`).join('')}</ol>` : `<p class="muted">${t('noClassR')}</p>`;
  document.getElementById('duesBox').hidden = !money;
  if (!money) return;
  const dl = document.getElementById('dues');
  dl.innerHTML = d.topDues.length ? `<ol class="dlist">${d.topDues.map((x) => `<li><button type="button" data-s="${x.id}"><span>${esc(x.name)}<small>${esc(x.sid)}</small></span><b>${tk(x.amount)}</b></button></li>`).join('')}</ol>`
    : `<p class="muted">${t('noDues')}</p>`;
  dl.onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { Object.assign(fee, { student: Number(b.dataset.s), batch: 0, from: 'home' }); show('fees'); scrollTo(0, 0); } };
}

function bindNav() {
  V.querySelectorAll('[data-go]').forEach((b) => {
    const page = PAGES[b.dataset.go];
    b.onclick = page && (page === 'dash' || ALLOW[page]?.includes(user.role)) ? () => { const again = page === 'fees' && (fee.student || fee.batch); if (page === 'fees') Object.assign(fee, { student: 0, batch: 0 }); if (screen !== page || again) { show(page); scrollTo(0, 0); } } : soon;
  });
}

async function bindDash() {
  fillDash();
  if (dashData) return;
  try {
    const r = await fetch('/api/dashboard', { credentials: 'same-origin', cache: 'no-store' });
    if (r.status === 401) { user = null; show('login'); return; }
    if (!r.ok) throw 0;
    dashData = await r.json();
    if (screen === 'dash') fillDash();
  } catch { const e = document.getElementById('derr'); if (e) e.textContent = t('loadFail'); }
}

// Signed-in API call. 401 → sign-in page, 403 → back to the dashboard. Returns [status, body].
async function call(path, body) {
  const r = await fetch(path, body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { credentials: 'same-origin', cache: 'no-store' });
  if (r.status === 401) { user = null; dashData = null; show('login'); throw 0; }
  if (r.status === 403 && !body) { show('dash'); soon(t('eForbid')); throw 0; }
  return [r.status, await r.json().catch(() => ({}))];
}
const errText = (st, b) => ({ exists: 'eExists', name: 'eName', email: 'emBad', mail_off: 'eMailOff', mail_failed: 'eMailFail', forbidden: 'eForbid', inactive: 'eInactive' }[b.error]
  || (st === 429 ? 'busy' : 'loadFail'));
const when = (ms, time) => new Intl.DateTimeFormat(t('locale'), { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', ...(time && { hour: 'numeric', minute: '2-digit' }) }).format(ms);
const pill = (cls, txt) => `<span class="pill ${cls}">${txt}</span>`;

// Buttons with data-sure need a second tap within 4 s (no browser pop-ups).
function armed(b) {
  if (!b.dataset.sure || b.classList.contains('sure')) return true;
  const txt = b.textContent; b.classList.add('sure'); b.textContent = t('sure');
  setTimeout(() => { b.classList.remove('sure'); b.textContent = txt; }, 4000);
  return false;
}

async function loadStaff() {
  try {
    const [, d] = await call('/api/staff'), R = T[lang].roles;
    document.getElementById('slist').innerHTML = d.staff.map((s) => {
      const tags = pill(s.role, R[s.role]) + (s.role === 'owner' ? pill(s.mfa ? 'ok' : 'warn', t(s.mfa ? 'mfaOnP' : 'mfaOffP'))
        : pill(s.active ? 'ok' : 'bad', t(s.active ? 'active' : 'off'))) + (s.locked ? pill('warn', t('lockedP')) : '');
      const other = s.role === 'office' ? 'teacher' : 'office';
      const btns = s.role === 'owner' ? `<small class="muted">${t('ownerNote')}</small>`
        : `<button type="button" class="btn" data-a="role" data-role="${other}" data-sure="1">${t('toRole')(R[other])}</button>`
        + (s.locked ? `<button type="button" class="btn" data-a="unlock">${t('unlock')}</button>` : '')
        + (s.active ? `<button type="button" class="btn" data-a="reset">${t('resetLink')}</button><button type="button" class="btn bad" data-a="off" data-sure="1">${t('turnOff')}</button>`
          : `<button type="button" class="btn" data-a="on">${t('turnOn')}</button>`);
      return `<div class="srow" data-id="${s.id}"><div class="sinfo"><b>${esc(s.name)}</b><small>${esc(s.email)}</small><span>${tags}</span></div><div class="sact">${btns}</div></div>`;
    }).join('');
    document.getElementById('ilist').innerHTML = d.invites.map((i) => `<div class="srow" data-inv="${i.id}"><div class="sinfo"><b>${esc(i.name)}</b><small>${esc(i.email)}</small>
      <span>${pill(i.role, R[i.role])}${pill('warn', t('until')(when(i.expires_at, true)))}</span></div><div class="sact"><button type="button" class="btn" data-a="resend">${t('resend')}</button>
      <button type="button" class="btn bad" data-a="cancel" data-sure="1">${t('cancel')}</button></div></div>`).join('') || `<p class="muted">${t('noInv')}</p>`;
  } catch (e) { if (e !== 0) document.getElementById('derr').textContent = t('loadFail'); }
}

function bindStaff() {
  const form = document.getElementById('inv'), nb = document.getElementById('newBtn'), ierr = document.getElementById('ierr');
  const open = (on) => { form.hidden = !on; nb.setAttribute('aria-expanded', String(on)); if (on) document.getElementById('snm').focus(); };
  nb.onclick = () => open(form.hidden);
  document.getElementById('icancel').onclick = () => open(false);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('snm').value.trim(), email = document.getElementById('sem').value.trim();
    ierr.textContent = !name ? t('eName') : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? t(email ? 'emBad' : 'emEmpty') : '';
    if (ierr.textContent) return;
    const go = document.getElementById('igo'); go.disabled = true; go.setAttribute('aria-busy', 'true');
    try {
      const [st, b] = await call('/api/staff/invite', { name, email, role: document.getElementById('srole').value });
      if (st === 200 || b.error === 'mail_failed') { form.reset(); open(false); loadStaff(); }
      if (st === 200) soon(t('sentOk')); else if (b.error === 'mail_failed') document.getElementById('derr').textContent = t('eMailFail');
      else ierr.textContent = t(errText(st, b));
    } catch (x) { if (x !== 0) ierr.textContent = t('offline'); }
    go.disabled = false; go.removeAttribute('aria-busy');
  };
  V.querySelector('.dmain').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b || !armed(b)) return;
    const row = b.closest('.srow'), a = b.dataset.a, derr = document.getElementById('derr');
    const [path, body] = row.dataset.inv ? [`/api/staff/invite/${a}`, { id: Number(row.dataset.inv) }]
      : ['/api/staff/update', { id: Number(row.dataset.id), action: a, ...(a === 'role' && { role: b.dataset.role }) }];
    b.disabled = true; derr.textContent = '';
    try {
      const [st, r] = await call(path, body);
      if (st === 200) soon(t(a === 'reset' || a === 'resend' ? 'sentOk' : 'done')); else derr.textContent = t(errText(st, r));
      loadStaff();
    } catch (x) { if (x !== 0) { derr.textContent = t('offline'); b.disabled = false; } }
  });
  loadStaff();
}

// Role words are translated only after the last " · " (never inside a name or email).
const roleTail = (txt, R) => { const i = txt.lastIndexOf(' · '); return i < 0 ? txt : txt.slice(0, i + 3) + txt.slice(i + 3).replace(/\b(owner|office|teacher)\b/g, (m) => R[m]); };

async function bindAudit() {
  try {
    const [, d] = await call('/api/audit'), R = T[lang].roles, A = t('acts');
    document.getElementById('alist').innerHTML = d.rows.map((r) => `<li><time>${when(r.at, true)}</time><div><b>${esc(A[r.action] || r.action)}</b>
      ${r.target ? `<span>${esc(roleTail(r.target, R))}</span>` : ''}<small>${esc(t('by')(r.actor || t('system')))}</small></div></li>`).join('')
      || `<li class="muted">${t('noAudit')}</li>`;
  } catch (e) { if (e !== 0) document.getElementById('derr').textContent = t('loadFail'); }
}

// ---- Step 8: admission (owner + office). Rolls and SRS IDs come from the server at save. ----
const CLASSES = Array.from({ length: 12 }, (_, i) => String(i + 1));
const IDEAS = [['নিয়মিত ক্লাস', CLASSES.slice(0, 10)], ['৩য় শ্রেণির ভর্তি প্রস্তুতি · জিলা স্কুল', ['3']], ['৩য় শ্রেণির ভর্তি প্রস্তুতি · সরকারি বালিকা উচ্চ বিদ্যালয়', ['3']],
  ['বৃত্তি পরীক্ষার প্রস্তুতি', ['5', '8']], ['SSC ফাইনাল প্রস্তুতি', ['10']], ['HSC ফাইনাল প্রস্তুতি · মানবিক', ['11', '12']]];
const BATCH_IDEAS = ['সকাল', 'বিকাল', 'সন্ধ্যা'], BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const FIELDS = ['adm_date', 'name_bn', 'name_en', 'phone', 'guardian', 'gphone', 'dob', 'school', 'gender', 'blood', 'pay', 'address'];
const BLANK_PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 78"><rect width="68" height="78" fill="#e5f1fa"/><circle cx="34" cy="27" r="12" fill="#a3bbcf"/><path d="M12 70V61a22 22 0 0 1 44 0v9" fill="#a3bbcf"/></svg>');
const dhakaDay = (ms = Date.now()) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10);
const asc = (s) => s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
let setup = null, adm = { prog: 0, cls: null, batch: 0, f: {}, photo: null, url: '', note: '', ver: 0, done: null };
const liveProgs = () => setup.programs.filter((p) => !p.archived);
const progOf = (id) => setup.programs.find((p) => p.id === id);
const batchesOf = (pid, cls) => setup.batches.filter((b) => b.program_id === pid && b.class === cls && !b.archived);
const isNum = (c) => /^\d+$/.test(c);
const clsName = (c) => !c ? t('noCls') : isNum(c) ? t('clsN')(c) : c; // own class names (প্লে, নার্সারি…) show as written
const clsShort = (c) => isNum(c) ? num(c) : esc(c);
const opt = (v, label, on) => `<option value="${v}"${on ? ' selected' : ''}>${esc(label)}</option>`;

function admForm() {
  const F = t('f'), p = adm.prog && progOf(adm.prog), today = dhakaDay();
  const progs = liveProgs(), cl = p ? p.classes : [], bl = p && adm.cls !== null ? batchesOf(p.id, adm.cls) : [];
  const sel = (id, list, empty) => `<select id="${id}"${list ? '' : ' disabled'}>${list || opt('', empty, true)}</select>`;
  const pOpts = progs.length ? opt('', t('pick'), !adm.prog) + progs.map((x) => opt(x.id, x.name, x.id === adm.prog)).join('') : '';
  const cOpts = p && (cl.length ? (cl.length > 1 ? opt('', t('pick'), adm.cls === null) : '') + cl.map((c) => opt(c, clsName(c), c === adm.cls)).join('') : opt('', t('noCls'), true));
  const bOpts = bl.length ? (bl.length > 1 ? opt('', t('pick'), !adm.batch) : '') + bl.map((b) => opt(b.id, b.name, b.id === adm.batch)).join('') : '';
  const v = (k) => esc(adm.f[k] ?? (k === 'adm_date' ? today : ''));
  const inp = (k, a = '') => `<label>${F[k]}<input id="a_${k}" value="${v(k)}" ${a} aria-describedby="e_${k}"><small class="ferr" id="e_${k}"></small></label>`;
  const pick = (k, list) => `<label>${F[k]}<select id="a_${k}">${opt('', '—', !adm.f[k])}${list.map(([x, l]) => opt(x, l, adm.f[k] === x)).join('')}</select></label>`;
  const chips = CLASSES.map((c) => `<label class="chip"><input type="checkbox" value="${c}">${num(c)}</label>`).join('');
  const ideas = IDEAS.filter(([n]) => !setup.programs.some((x) => x.name === n)).map(([n], i) => `<button type="button" class="chip" data-idea="${IDEAS.findIndex((y) => y[0] === n)}">${esc(n)}</button>`).join('');
  const bIdeas = BATCH_IDEAS.filter((n) => !bl.some((b) => b.name === n)).map((n) => `<button type="button" class="chip" data-bidea="${n}">${n}</button>`).join('');
  return `<form id="af" novalidate><section class="dcard"><h2>${t('s1')}</h2>
    <div class="g3"><label>${t('prog')}${sel('aprog', pOpts, t('noProg'))}</label><label>${t('cls')}${sel('acls', cOpts, t('pickCls'))}</label>
      <label>${t('batch')}${sel('abatch', bOpts, p && adm.cls !== null ? t('noBatch') : t('pickCls'))}</label></div>
    <div class="row"><button type="button" class="btn" id="npBtn" aria-expanded="false" aria-controls="np">${t('addProg')}</button>
      <button type="button" class="btn" id="nbBtn" aria-expanded="false" aria-controls="nb"${p && adm.cls !== null ? '' : ' disabled'}>${t('addBatch')}</button></div>
    <div class="sub" id="np" hidden><p class="err" id="nperr" role="alert"></p><label>${t('progName')}<input id="npn" maxlength="60" autocomplete="off"></label>
      <fieldset><legend>${t('progCls')}</legend><div class="chips" id="npc">${chips}</div>
      <div class="ownc"><input id="npx" maxlength="20" autocomplete="off" placeholder="${t('ownClsPh')}" aria-label="${t('ownCls')}"><button type="button" class="btn" id="npxGo">${t('addCls')}</button></div></fieldset>
      ${ideas && `<p class="ideas"><small>${t('ideas')}</small>${ideas}</p>`}<div class="row"><button type="button" class="btn p" id="npGo">${t('save')}</button><button type="button" class="btn" data-close="np">${t('cancel')}</button></div></div>
    <div class="sub" id="nb" hidden><p class="err" id="nberr" role="alert"></p><label>${t('batchName')}<input id="nbn" maxlength="40" autocomplete="off"></label>
      ${bIdeas && `<p class="ideas">${bIdeas}</p>`}<div class="row"><button type="button" class="btn p" id="nbGo">${t('save')}</button><button type="button" class="btn" data-close="nb">${t('cancel')}</button></div></div>
    <p class="idbox" id="idbox" aria-live="polite">${t('idLater')}</p></section>
    <section class="dcard"><h2>${t('s2')}</h2>
    <div class="pbox"><img id="pimg" src="${adm.url || BLANK_PHOTO}" alt="${t('photo')}" width="68" height="78"><div>
      <div class="row"><label class="btn file">${t('pickPhoto')}<input type="file" id="pfile" accept="image/*,.heic,.heif"></label><button type="button" class="btn" id="pdel"${adm.photo ? '' : ' hidden'}>${t('phDel')}</button></div>
      <small id="pst" aria-live="polite">${esc(adm.note || t('photoHint'))}</small></div></div>
    <div class="agrid">${inp('adm_date', `type="date" min="${dhakaDay(Date.now() - 365 * 864e5)}" max="${today}"`)}${inp('name_bn', 'maxlength="80" autocomplete="off"')}
      ${inp('name_en', 'maxlength="80" autocomplete="off" autocapitalize="words"')}${inp('phone', 'type="tel" inputmode="numeric" maxlength="16" placeholder="01XXXXXXXXX" autocomplete="off"')}
      ${inp('guardian', 'maxlength="80" autocomplete="off"')}${inp('gphone', 'type="tel" inputmode="numeric" maxlength="16" placeholder="01XXXXXXXXX" autocomplete="off"')}
      ${inp('dob', `type="date" max="${today}" min="1950-01-01"`)}${inp('school', 'maxlength="120" autocomplete="off"')}
      ${pick('gender', [['Male', t('male')], ['Female', t('female')]])}${pick('blood', BLOOD.map((b) => [b, b]))}
      ${inp('pay', 'inputmode="decimal" maxlength="10" placeholder="0"')}
      <label class="w">${F.address}<textarea id="a_address" rows="2" maxlength="200" aria-describedby="e_address">${v('address')}</textarea><small class="ferr" id="e_address"></small></label></div></section>
    <p class="err" id="aerr" role="alert"></p>
    <div class="row arow"><button type="submit" class="btn p" id="ago">${t('admGo')}</button><button type="button" class="btn" id="aclr" data-sure="1">${t('clear')}</button></div></form>`;
}

function admDone() {
  const d = adm.done, p = progOf(d.prog), b = setup.batches.find((x) => x.id === d.batch);
  const kv = (k, val) => `<dt>${k}</dt><dd>${esc(val)}</dd>`;
  return `<section class="dcard done fade"><p class="ok-mark" aria-hidden="true">✓</p><h2 id="okh" tabindex="-1">${t('okTitle')}</h2>
    <div class="dpair"><img src="${d.url || BLANK_PHOTO}" alt="" width="68" height="78"><dl class="kv">${kv(t('nameL'), d.name)}${kv(t('sidL'), d.sid)}${kv(t('roll'), String(d.roll).padStart(3, '0'))}
    ${kv(t('prog'), p?.name || '')}${kv(t('cls'), clsName(b?.class))}${kv(t('batch'), b?.name || '')}</dl></div>
    <div class="row"><button type="button" class="btn p" id="anext">${t('nextAdm')}</button><button type="button" class="btn" id="aprint">${t('print')}</button></div></section>`;
}

function drawAdmit() {
  const box = document.getElementById('amain');
  if (!box || !setup) return;
  box.innerHTML = adm.done ? admDone() : admForm();
  if (adm.done) {
    document.getElementById('anext').onclick = () => { if (adm.done.url) URL.revokeObjectURL(adm.done.url); adm.done = null; drawAdmit(); document.getElementById('a_name_bn').focus(); };
    document.getElementById('aprint').onclick = () => { prTab = 'form'; openPrint('id=' + adm.done.id); };
    document.getElementById('okh').focus();
    return;
  }
  const f = document.getElementById('af');
  f.addEventListener('input', (e) => { const k = e.target.id.slice(2); if (e.target.id.startsWith('a_')) { adm.f[k] = e.target.value; fErr(k, ''); } });
  document.getElementById('aprog').onchange = (e) => {
    const p = progOf(Number(e.target.value)); adm.prog = p?.id || 0; adm.batch = 0;
    adm.cls = !p ? null : p.classes.length === 0 ? '' : p.classes.length === 1 ? p.classes[0] : null;
    autoBatch(); drawAdmit(); document.getElementById('aprog').focus();
  };
  document.getElementById('acls').onchange = (e) => { adm.cls = e.target.value || null; adm.batch = 0; autoBatch(); drawAdmit(); document.getElementById('acls').focus(); };
  document.getElementById('abatch').onchange = (e) => { adm.batch = Number(e.target.value) || 0; rollPreview(); };
  document.getElementById('a_adm_date').addEventListener('change', rollPreview);
  for (const [btn, box] of [['npBtn', 'np'], ['nbBtn', 'nb']]) document.getElementById(btn).onclick = () => openSub(box, document.getElementById(box).hidden);
  f.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => openSub(b.dataset.close, false); });
  f.querySelectorAll('[data-idea]').forEach((b) => { b.onclick = () => {
    const [n, cl] = IDEAS[b.dataset.idea]; document.getElementById('npn').value = n;
    document.querySelectorAll('#npc input').forEach((c) => { c.checked = cl.includes(c.value); });
  }; });
  f.querySelectorAll('[data-bidea]').forEach((b) => { b.onclick = () => { document.getElementById('nbn').value = b.dataset.bidea; }; });
  const addOwn = () => {
    const x = document.getElementById('npx'), v = x.value.trim().replace(/\s+/g, ' '), err = document.getElementById('nperr'), box = document.getElementById('npc');
    err.textContent = !v || /[<>"]/.test(v) ? t('e').cls : [...box.querySelectorAll('input')].some((c) => c.value.toLowerCase() === v.toLowerCase()) ? t('e').exists : '';
    if (err.textContent) return;
    box.insertAdjacentHTML('beforeend', `<label class="chip"><input type="checkbox" value="${esc(v)}" checked>${esc(v)}</label>`); x.value = ''; x.focus();
  };
  document.getElementById('npxGo').onclick = addOwn;
  document.getElementById('npx').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addOwn(); } };
  document.getElementById('npGo').onclick = () => addSetup('/api/program', { name: document.getElementById('npn').value.trim(),
    classes: [...document.querySelectorAll('#npc input:checked')].map((c) => c.value) }, 'nperr', (id) => { adm.prog = id; adm.batch = 0; const p = progOf(id); adm.cls = p.classes.length === 0 ? '' : p.classes.length === 1 ? p.classes[0] : null; });
  document.getElementById('nbGo').onclick = () => addSetup('/api/batch', { program_id: adm.prog, class: adm.cls, name: document.getElementById('nbn').value.trim() }, 'nberr', (id) => { adm.batch = id; });
  document.getElementById('pfile').onchange = (e) => onPhoto(e.target);
  document.getElementById('pdel').onclick = () => { setPhoto(null); document.getElementById('pst').textContent = adm.note = ''; drawAdmit(); };
  document.getElementById('aclr').onclick = (e) => { if (!armed(e.target)) return; adm.f = {}; setPhoto(null); adm.note = ''; drawAdmit(); };
  f.onsubmit = submitAdmit;
  rollPreview();
}

function autoBatch() { const p = progOf(adm.prog); const bl = p && adm.cls !== null ? batchesOf(p.id, adm.cls) : []; if (bl.length === 1) adm.batch = bl[0].id; }
function openSub(id, on) {
  const box = document.getElementById(id); box.hidden = !on;
  document.getElementById(id === 'np' ? 'npBtn' : 'nbBtn').setAttribute('aria-expanded', String(on));
  if (on) box.querySelector('input').focus();
}
async function addSetup(path, body, errId, pick) {
  const err = document.getElementById(errId);
  err.textContent = !body.name || body.name.length > 60 ? t('e').pname : '';
  if (err.textContent) return;
  try {
    const [st, b] = await call(path, body);
    if (st !== 200) { err.textContent = b.error === 'exists' ? t('e').exists : t(errText(st, b)); return; }
    await loadSetup(); pick(b.id); drawAdmit(); drawProgs();
  } catch (x) { if (x !== 0) err.textContent = t('offline'); }
}

let rollSeq = 0;
async function rollPreview() {
  const box = document.getElementById('idbox'), d = document.getElementById('a_adm_date')?.value || dhakaDay(), my = ++rollSeq;
  if (!box) return;
  if (!adm.batch) { box.textContent = t('idLater'); return; }
  try {
    const [st, r] = await call(`/api/roll?batch=${adm.batch}&year=${d.slice(0, 4)}`);
    if (st === 200 && my === rollSeq) box.innerHTML = `<b>${esc(t('nextId')(String(r.roll).padStart(3, '0'), r.sid))}</b><small>${t('idNote')}</small>`;
  } catch {}
}

function fErr(k, msg) {
  const el = document.getElementById('a_' + k), e = document.getElementById('e_' + k);
  if (el) el.setAttribute('aria-invalid', String(!!msg));
  if (e) e.textContent = msg;
}
const phoneOk = (v) => /^01[3-9]\d{8}$/.test(v);
const phoneNorm = (v) => asc(v).replace(/[\s-]/g, '').replace(/^\+?880/, '0');

async function submitAdmit(e) {
  e.preventDefault();
  const E = t('e'), aerr = document.getElementById('aerr'), go = document.getElementById('ago');
  const v = Object.fromEntries(FIELDS.map((k) => [k, document.getElementById('a_' + k).value.trim()]));
  v.phone = phoneNorm(v.phone); v.gphone = phoneNorm(v.gphone); v.pay = asc(v.pay);
  const bad = {};
  if (!v.name_bn && !v.name_en) bad.name_bn = E.name;
  for (const k of ['phone', 'gphone']) if (v[k] && !phoneOk(v[k])) bad[k] = E.phone;
  if (!v.phone && !v.gphone) bad.gphone = E.gphone;
  if (v.pay && !(Number(v.pay) >= 0 && Number(v.pay) <= 1e6)) bad.pay = E.pay;
  FIELDS.forEach((k) => fErr(k, bad[k] || ''));
  aerr.textContent = !adm.batch ? E.batch : Object.keys(bad).length ? Object.values(bad)[0] : '';
  if (aerr.textContent) { document.getElementById(adm.batch ? 'a_' + Object.keys(bad)[0] : 'aprog').focus(); return; }
  go.disabled = true; go.setAttribute('aria-busy', 'true');
  try {
    const photo = adm.photo && await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(adm.photo); });
    const [st, r] = await call('/api/admit', { ...v, batch_id: adm.batch, ...(photo && { photo }) });
    if (st === 200) {
      adm.done = { ...r, name: v.name_bn || v.name_en, prog: adm.prog, batch: adm.batch, url: adm.url };
      adm.url = ''; adm.photo = null; adm.note = ''; adm.f = { adm_date: v.adm_date }; dashData = null;
      drawAdmit(); return;
    }
    const k = r.field, msg = E[k === 'name_en' ? 'name' : k] || (r.field ? E.long : t(errText(st, r)));
    if (k && document.getElementById('a_' + k)) fErr(k, msg);
    aerr.textContent = msg; if (k === 'batch') { await loadSetup(); drawAdmit(); drawProgs(); }
  } catch (x) { if (x !== 0) aerr.textContent = t('offline'); }
  const g = document.getElementById('ago'); if (g) { g.disabled = false; g.removeAttribute('aria-busy'); }
}

// Photo: decoded and shrunk in the browser (≤640 px, ≤150 KB JPEG); only that copy is uploaded. HEIC decoder loads only when needed.
function setPhoto(blob, note) {
  if (adm.url) URL.revokeObjectURL(adm.url);
  adm.photo = blob; adm.url = blob ? URL.createObjectURL(blob) : '';
  if (note !== undefined) adm.note = note;
}
async function decodeImage(file) {
  try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { img: b, w: b.width, h: b.height, free: () => b.close() }; } catch {}
  const src = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; }); return { img, w: img.naturalWidth, h: img.naturalHeight, free: () => URL.revokeObjectURL(src) }; }
  catch (e) { URL.revokeObjectURL(src); throw e; }
}
let heif;
async function decodeHeif(file) {
  const head = new TextDecoder('latin1').decode(await file.slice(0, 64).arrayBuffer());
  if (!/heic|heif/i.test(file.type + ' ' + file.name) && !(head.slice(4, 8) === 'ftyp' && /heic|heix|hevc|hevx|mif1|msf1/.test(head))) throw Error('type');
  const lib = await (heif ??= import('/vendor/libheif-bundle.mjs').then((m) => m.default()).catch((e) => { heif = undefined; throw e; }));
  const dec = new lib.HeifDecoder();
  let imgs = [];
  try {
    imgs = dec.decode(new Uint8Array(await file.arrayBuffer())) || [];
    const im = imgs.find((i) => i.is_primary()) || imgs[0], w = im?.get_width(), h = im?.get_height();
    if (!w || !h || w * h > 5e7) throw Error('size');
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'), data = ctx.createImageData(w, h);
    ctx.putImageData(await new Promise((ok, no) => im.display(data, (d) => d ? ok(d) : no(Error('heic')))), 0, 0);
    return { img: c, w, h, free: () => { c.width = c.height = 0; } };
  } finally {
    for (const i of imgs) try { i.free(); } catch {}
    if (dec.decoder) try { lib._heif_context_free(dec.decoder); } catch {}
  }
}
async function shrink(file) {
  const src = await decodeImage(file).catch(() => decodeHeif(file));
  try {
    if (!src.w || !src.h) throw Error('size');
    const c = document.createElement('canvas'), ctx = c.getContext('2d', { alpha: false });
    for (const edge of [640, 512, 416, 320, 256]) {
      const s = Math.min(1, edge / Math.max(src.w, src.h)); // never upscale
      c.width = Math.max(1, Math.round(src.w * s)); c.height = Math.max(1, Math.round(src.h * s));
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src.img, 0, 0, c.width, c.height);
      for (const q of [0.88, 0.76, 0.64, 0.52]) {
        const b = await new Promise((ok, no) => c.toBlob((x) => x ? ok(x) : no(Error('enc')), 'image/jpeg', q));
        if (b.size <= 150 * 1024) return { b, w: c.width, h: c.height };
      }
    }
    throw Error('big');
  } finally { src.free(); }
}
async function onPhoto(input) {
  const file = input.files[0], my = ++adm.ver, st = document.getElementById('pst');
  input.value = '';
  if (!file) return;
  if (file.size > 40 * 1024 * 1024) { st.textContent = t('phBig'); return; }
  st.textContent = t('phBusy');
  try {
    const r = await shrink(file);
    if (my !== adm.ver) return;
    setPhoto(r.b, t('phOk')(num(r.w), num(r.h), num(Math.max(1, Math.ceil(r.b.size / 1024)))));
    if (screen === 'admit' && !adm.done) { document.getElementById('pimg').src = adm.url; document.getElementById('pdel').hidden = false; document.getElementById('pst').textContent = adm.note; }
  } catch { if (my === adm.ver && document.getElementById('pst')) document.getElementById('pst').textContent = t('phBad'); }
}

// Programs & batches list: rename / archive / restore. IDs and rolls never change.
function drawProgs() {
  const box = document.getElementById('plist');
  if (!box || !setup) return;
  const row = (kind, x, label, sub) => `<div class="srow${kind === 'batch' ? ' sb' : ''}" data-kind="${kind}" data-id="${x.id}"><div class="sinfo"><b>${esc(label)}</b>
    <span>${sub}${x.archived ? pill('warn', t('archived')) : ''}</span>
    <form class="ren" hidden><input maxlength="${kind === 'program' ? 60 : 40}" value="${esc(x.name)}" aria-label="${t('rename')}"><button class="btn p">${t('save')}</button></form>
    ${kind === 'program' && x.classes.length ? `<form class="ren addc" hidden><input maxlength="20" placeholder="${t('ownClsPh2')}" aria-label="${t('addClsL')}"><button class="btn p">${t('addCls')}</button></form>` : ''}</div>
    <div class="sact">${kind === 'program' && x.classes.length && !x.archived ? `<button type="button" class="btn" data-c="1">${t('addClsL')}</button>` : ''}<button type="button" class="btn" data-r="1">${t('rename')}</button>${x.archived ? `<button type="button" class="btn" data-ar="0">${t('restore')}</button>`
      : `<button type="button" class="btn bad" data-ar="1" data-sure="1">${t('archive')}</button>`}</div></div>`;
  box.innerHTML = setup.programs.map((p) => row('program', p, p.name, (p.classes.length ? p.classes.map((c) => pill('', clsShort(c))) : [pill('', t('noCls'))]).join(''))
    + setup.batches.filter((b) => b.program_id === p.id).map((b) => row('batch', b, b.name, pill('owner', clsName(b.class)))).join('')).join('') || `<p class="muted">${t('noSetup')}</p>`;
}
function bindSetupList() {
  const box = document.getElementById('plist'), derr = document.getElementById('derr');
  const send = async (b, body) => {
    try { const [st, r] = await call('/api/setup/edit', body); if (st !== 200) { derr.textContent = r.error === 'exists' ? t('e').exists : r.field === 'name' ? t('e').pname : r.field === 'class' ? t('e').cls : t(errText(st, r)); return; }
      derr.textContent = ''; await loadSetup(); if (!liveProgs().some((p) => p.id === adm.prog)) { adm.prog = 0; adm.cls = null; adm.batch = 0; }
      if (adm.batch && !setup.batches.some((x) => x.id === adm.batch && !x.archived)) adm.batch = 0;
      drawProgs(); drawAdmit(); soon(t('done'));
    } catch (x) { if (x !== 0) derr.textContent = t('offline'); }
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-r],button[data-ar],button[data-c]'); if (!b || !armed(b)) return;
    const r = b.closest('.srow'), body = { kind: r.dataset.kind, id: Number(r.dataset.id) };
    if (b.dataset.r || b.dataset.c) { const f = r.querySelector(b.dataset.c ? '.addc' : '.ren:not(.addc)'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); return; }
    send(b, { ...body, archived: b.dataset.ar === '1' });
  });
  box.addEventListener('submit', (e) => {
    e.preventDefault(); const r = e.target.closest('.srow');
    const v = e.target.querySelector('input').value.trim();
    send(null, { kind: r.dataset.kind, id: Number(r.dataset.id), ...(e.target.classList.contains('addc') ? { add_class: v } : { name: v }) });
  });
}
async function loadSetup() { const [st, d] = await call('/api/setup'); if (st === 200) setup = d; else throw 1; }
async function bindAdmit() {
  const sb = document.getElementById('setBtn'), sp = document.getElementById('setup');
  sb.onclick = () => { sp.hidden = !sp.hidden; sb.setAttribute('aria-expanded', String(!sp.hidden)); };
  bindSetupList();
  if (openSetup) { openSetup = false; sb.click(); }
  try { if (!setup) await loadSetup(); } catch (x) { if (x !== 0) document.getElementById('derr').textContent = t('loadFail'); return; }
  if (screen !== 'admit') return;
  drawProgs(); drawAdmit();
}

// ---- Step 8খ: prints (admission form + slip, two-sided ID card). Layout and labels follow the academy's own paper form and card. ----
const ACAD = { phone: '01314607780', phoneCard: '01314-607780', email: 'srsacademy2@gmail.com', addr: 'Thakurgaon Road, Thakurgaon',
  fb: 'https://www.facebook.com/people/SRS-Academy/61584823626761/' };
let prStudent = null, prTab = 'form';
const photoSrc = (s) => '/api/photo?id=' + s.id; // private photo; the session cookie goes with it
const LOGO = '<svg viewBox="0 0 27 25" aria-hidden="true"><path d="M12 6L5 3 2 20l10 3 2-2 10-2V3l-10 3v14m-8-13-2 11 6 2m-3-11 3 1m6 3 5-2m-5 5 5-2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>SRS<small>academy</small></span>';
const dmy = (d) => d ? d.split('-').reverse().join('/') : '';
// Class field: the class number; a special program's name goes inside the same printed field (no new rows).
const printClass = (s) => [s.class, /নিয়মিত|regular/i.test(s.program) ? '' : s.program].filter(Boolean).join(' · ');
const taka = (v) => '৳' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
function sheetHtml(s) {
  const head = `<header class="fhead"><span class="flogo">${LOGO}</span><strong>SRS Academy</strong><span>${ACAD.addr.replace(',', ',')}</span>
    <span class="fcon">Contact : ${ACAD.phone} &nbsp; E-mail: ${ACAD.email}</span></header>`;
  const row = (l, v, k = '') => `<div class="prow${k ? ' ' + k : ''}"><b>${l}</b><i>:</i><span>${esc(v)}</span></div>`;
  const box = (on) => on ? '☑' : '☐';
  const signs = '<div class="signs"><div>Signature of Guardian</div><div>Signature of Student</div><div>Signature of Authority</div></div>';
  const name = s.name_en || s.name_bn;
  return `<article class="sheet" aria-label="Admission Form">${head}<img class="fphoto" src="${s.photo ? photoSrc(s) : BLANK_PHOTO}" alt="" ${s.photo ? '' : 'hidden'}><div class="fbody">
    <div class="ftop"><span>Date: <b>${dmy(s.adm_date)}</b></span><h3>Admission Form</h3></div>
    ${row("Student's Name", name)}${row('Contact Number', s.phone)}${row("Guardian's Name", s.guardian)}${row('Contact Number', s.gphone)}
    ${row('Date of Birth', dmy(s.dob), 'half')}${row('Address', s.address, 'addr')}${row('School/College Name', s.school)}
    <div class="prow"><b>Gender</b><i>:</i><em>${box(s.gender === 'Male')} Male &nbsp; ${box(s.gender === 'Female')} Female</em></div>
    ${row('Blood Group', s.blood, 'half')}${row('Class', printClass(s), 'half')}${row('Admission Roll', String(s.roll).padStart(3, '0'), 'half')}${row('Payment', taka(s.pay), 'half')}
    ${signs}</div><div class="cut"><small>Form Fee:</small></div>${head}<div class="fbody">
    ${row("Student's Name", name)}${row('Contact Number', s.gphone || s.phone)}${row('Admission Roll', String(s.roll).padStart(3, '0'), 'half')}${row('Payment', taka(s.pay), 'half')}${signs}</div></article>`;
}
function cardHtml(s) {
  const r = (l, v) => `<div class="idrow"><span>${l}</span><b>${esc(v)}</b></div>`;
  return `<div class="cards"><article class="idc front" aria-label="ID card front"><svg class="waves" preserveAspectRatio="none" viewBox="0 0 200 320" aria-hidden="true"><path d="M0 232Q91 288 200 217V320H0Z" fill="#23a8d8"/><path d="M0 254Q104 300 200 230V320H0Z" fill="#0d65ad"/><path d="M0 283Q108 310 200 254V320H0Z" fill="#123e72"/><path d="M148 0h52v47Q184 14 148 0" fill="#1da6d6"/></svg>
    <div class="face"><h3>SRS ACADEMY</h3><span class="clogo">${LOGO}</span><img class="cphoto" src="${s.photo ? photoSrc(s) : BLANK_PHOTO}" alt="">
    ${r('নাম:', s.name_bn)}${r('NAME:', s.name_en)}${r('ID NO:', s.sid)}${r('CONTACT:', s.phone || s.gphone)}</div><div class="idsign">Signature of the Authority</div></article>
    <article class="idc back" aria-label="ID card back"><svg class="waves" preserveAspectRatio="none" viewBox="0 0 200 320" aria-hidden="true"><path d="M0 0h200v73Q101 33 0 87Z" fill="#103f72"/><path d="M0 22Q95 8 200 49v39Q100 43 0 96Z" fill="#1b89ca"/><path d="M0 54Q95 26 200 68v23Q106 59 0 105Z" fill="#53b5e2"/><path d="M0 307q111 6 200-10v23H0" fill="#1593ca"/></svg>
    <div class="face"><span class="clogo">${LOGO}</span><p class="ret">If found, please contact:<br><b>${ACAD.phoneCard}</b></p><div class="cqr" id="cqr" role="img" aria-label="QR: SRS Academy Facebook"></div>
    <p class="ccon">Facebook · SRS Academy<br>${ACAD.email}<br><b>${ACAD.addr}</b></p></div></article></div>`;
}
async function drawPrint() {
  const box = document.getElementById('pmain'); if (!box) return;
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === prTab)));
  document.getElementById('pgo').disabled = !prStudent;
  if (!prStudent) { box.innerHTML = `<p class="muted">${t('prEmpty')}</p>`; return; }
  box.innerHTML = prTab === 'form' ? sheetHtml(prStudent) : cardHtml(prStudent);
  if (prTab === 'card') {
    try { await loadQr(); const q = window.qrcode(0, 'M'); q.addData(ACAD.fb); q.make(); // only the public Facebook page: no student data, no tracking
      const el = document.getElementById('cqr'); if (el) el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true }); } catch {}
  }
}
async function openPrint(q) {
  const err = document.getElementById('perr');
  try {
    const [st, r] = await call('/api/student?' + q);
    if (st !== 200) { if (err) err.textContent = st === 404 || st === 400 ? t('prNone') : t(errText(st, r)); return; }
    prStudent = r.student; if (err) err.textContent = '';
    if (screen !== 'print') show('print'); else drawPrint();
  } catch (x) { if (x !== 0 && err) err.textContent = t('offline'); }
}
function bindPrint() {
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { prTab = b.dataset.tab; drawPrint(); }; });
  document.getElementById('pfind').onsubmit = (e) => { e.preventDefault(); const v = document.getElementById('psid').value.trim(); if (v) openPrint('sid=' + encodeURIComponent(v)); };
  document.getElementById('pgo').onclick = () => { document.body.dataset.print = prTab; window.print(); };
  drawPrint();
}
addEventListener('afterprint', () => { delete document.body.dataset.print; });

const BINDS = { dash: bindDash, staff: bindStaff, audit: bindAudit, admit: bindAdmit, print: bindPrint };

// ---- Step 9: batches (roster) and student attendance. Once per batch per date; unmarked = not taken (never absent). ----
Object.assign(T.bn, { bHint: 'প্রোগ্রাম → শ্রেণি → ব্যাচ অনুযায়ী শিক্ষার্থী। প্রতিটি ব্যাচের "রুটিন" বোতামে সাত দিনের সময়সূচি।', bNone: 'কোনো ব্যাচ নেই। "নতুন ভর্তি" পাতায় প্রোগ্রাম ও ব্যাচ যোগ করুন।',
  bN: (n) => `${n} জন শিক্ষার্থী`, roster: 'শিক্ষার্থী তালিকা', hide: 'লুকান', bFind: 'নাম, রোল বা SRS ID দিয়ে খুঁজুন', bEmpty: 'এই ব্যাচে কেউ নেই।', noMatch: 'মিল পাওয়া যায়নি।',
  aHint: 'প্রতি ব্যাচে দিনে একবার হাজিরা। ব্যাচ বেছে রোল ধরে চিহ্ন দিন, শেষে সংরক্ষণ করুন।', aDate: 'তারিখ', aOpen: 'হাজিরা নিন', aView: 'দেখুন',
  aNot: 'নেওয়া হয়নি', aSaved: (m, n) => `সংরক্ষিত ${m}/${n}`, aLocked: 'লক করা', aBack: '← সব ব্যাচ', aAll: 'বাকি সবাই উপস্থিত',
  aCount: (n, m) => `মোট ${num(n)} · নেওয়া হয়েছে ${num(m)} · বাকি ${num(n - m)}`, aReason: 'আগের চিহ্ন বদলালে কারণ', aReasonPh: 'যেমন: দেরিতে এসেছিল',
  aSave: 'সংরক্ষণ', aLock: 'সংরক্ষণ ও লক', aLockedT: 'এই হাজিরা লক করা। সংশোধন শুধু মালিক করতে পারেন।', aLockedO: 'লক করা হাজিরা। বদলালে কারণ লিখুন, ইতিহাসে থাকবে।',
  aHist: 'সংশোধনের ইতিহাস', aNoHist: 'কোনো সংশোধন নেই।', aBy: (n, d) => `${n} · ${d}`, aLockBy: (n, d) => `লক করেছেন ${n} · ${d}`,
  aNoChange: 'নতুন কোনো চিহ্ন দেওয়া হয়নি।', aOk: 'হাজিরা সংরক্ষিত ✓', aLockOk: 'হাজিরা লক হয়েছে ✓', aNoSt: 'এই তারিখে এই ব্যাচে কোনো শিক্ষার্থী নেই।',
  eReason: 'আগের চিহ্ন বদলাতে কারণ লিখুন (অন্তত ৩ অক্ষর)।', eLocked: 'এই হাজিরা লক করা হয়েছে।', eUnmarked: (n) => `লক হয়নি: ${n} জনের চিহ্ন বাকি। দেওয়া চিহ্নগুলো সংরক্ষিত হয়েছে।`,
  eDate: 'আজ বা গত এক বছরের মধ্যের তারিখ দিন।', sAttB: (a, b) => `${a}/${b} ব্যাচের হাজিরা হয়েছে`,
  st: { present: 'উপস্থিত', absent: 'অনুপস্থিত', late: 'দেরি', leave: 'ছুটি' }, stK: { present: 'P', absent: 'A', late: 'L', leave: 'ছুটি' } });
Object.assign(T.en, { bHint: 'Students by Program → Class → Batch. Each batch’s "Routine" button opens its seven-day timetable.', bNone: 'No batches yet. Add programs and batches on the "New admission" page.',
  bN: (n) => `${n} students`, roster: 'Student list', hide: 'Hide', bFind: 'Search by name, roll or SRS ID', bEmpty: 'No one in this batch.', noMatch: 'No match.',
  aHint: 'Attendance once per batch per day. Choose a batch, mark by roll, then save.', aDate: 'Date', aOpen: 'Take attendance', aView: 'View',
  aNot: 'Not taken', aSaved: (m, n) => `Saved ${m}/${n}`, aLocked: 'Locked', aBack: '← All batches', aAll: 'Rest all present',
  aCount: (n, m) => `Total ${num(n)} · marked ${num(m)} · left ${num(n - m)}`, aReason: 'Reason (when changing a saved mark)', aReasonPh: 'e.g. came late',
  aSave: 'Save', aLock: 'Save & lock', aLockedT: 'This attendance is locked. Only the owner can correct it.', aLockedO: 'Locked attendance. Changes need a reason and are kept in history.',
  aHist: 'Correction history', aNoHist: 'No corrections.', aBy: (n, d) => `${n} · ${d}`, aLockBy: (n, d) => `Locked by ${n} · ${d}`,
  aNoChange: 'No new marks.', aOk: 'Attendance saved ✓', aLockOk: 'Attendance locked ✓', aNoSt: 'No students in this batch on this date.',
  eReason: 'Write a reason (3+ characters) to change a saved mark.', eLocked: 'This attendance has been locked.', eUnmarked: (n) => `Not locked: ${n} still unmarked. The marks given were saved.`,
  eDate: 'Use today or a date within the last year.', sAttB: (a, b) => `${a}/${b} batches taken`,
  st: { present: 'Present', absent: 'Absent', late: 'Late', leave: 'Leave' }, stK: { present: 'P', absent: 'A', late: 'L', leave: 'Lv' } });
Object.assign(views, {
  batches: () => shell('routine', `<div class="phead"><h1 id="h">${t('nav').routine}</h1>${ALLOW.admit.includes(user.role) ? `<button type="button" class="btn" id="toSetup">${t('setupBtn')}</button>` : ''}</div>
    <p class="muted">${t('bHint')}</p><p class="err" id="derr" role="alert"></p><div id="bmain"><div class="spin" aria-hidden="true"></div></div>`),
  attend: () => shell('attend', `<h1 id="h">${t('attend')}</h1><p class="muted">${t('aHint')}</p><p class="err" id="derr" role="alert"></p><div id="atmain"><div class="spin" aria-hidden="true"></div></div>`),
});
Object.assign(PAGES, { routine: 'batches', attend: 'attend' });
Object.assign(ALLOW, { batches: ['owner', 'office', 'teacher'], attend: ['owner', 'teacher'] });
const bName = (b) => `${clsName(b.class)} · ${b.name}`;
const rollTxt = (r) => { const v = String(r).padStart(3, '0'); return lang === 'bn' ? v.replace(/\d/g, (x) => '০১২৩৪৫৬৭৮৯'[x]) : v; };
const att = { date: '', batch: 0, day: null, draft: {} };
let openSetup = false;

async function bindBatches() {
  const box = document.getElementById('bmain'), derr = document.getElementById('derr'), ts = document.getElementById('toSetup');
  if (ts) ts.onclick = () => { openSetup = true; show('admit'); };
  let d; try { [, d] = await call('/api/batches'); } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'batches') return;
  const canAtt = ALLOW.attend.includes(user.role), groups = [...new Set(d.batches.map((b) => b.program_id))];
  box.innerHTML = groups.map((pid) => { const bl = d.batches.filter((b) => b.program_id === pid);
    return `<section class="dcard"><h2>${esc(bl[0].program)}</h2>${bl.map((b) => `<div class="srow" data-b="${b.id}"><div class="sinfo"><b>${esc(bName(b))}</b>
      <span>${pill('', t('bN')(num(b.n)))}${attPill(b)}</span></div><div class="sact"><button type="button" class="btn" data-rtn>${t('rtBtn')}</button><button type="button" class="btn" data-ros aria-expanded="false">${t('roster')}</button>
      ${canAtt ? `<button type="button" class="btn p" data-att>${t('aOpen')}</button>` : ''}</div><div class="ros" hidden></div></div>`).join('')}</section>`; }).join('')
    || `<section class="dcard"><p class="muted">${t('bNone')}</p></section>`;
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const row = b.closest('[data-b]'), id = Number(row.dataset.b);
    if (b.hasAttribute('data-rtn')) { openRoutine(id); return; }
    if (b.hasAttribute('data-att')) { Object.assign(att, { date: dhakaDay(), batch: id, day: null, draft: {} }); show('attend'); scrollTo(0, 0); return; }
    if (!b.hasAttribute('data-ros')) return;
    const ros = row.querySelector('.ros'), on = ros.hidden; ros.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.textContent = t(on ? 'hide' : 'roster');
    if (!on || ros.dataset.ok) return;
    try {
      const [st, r] = await call('/api/roster?batch=' + id); if (st !== 200) throw 1; ros.dataset.ok = 1;
      ros.innerHTML = r.students.length ? `<input type="search" maxlength="40" placeholder="${t('bFind')}" aria-label="${t('bFind')}"><ol class="rlist">${r.students.map((s) =>
        `<li data-q="${esc([s.roll, rollTxt(s.roll), s.name, s.name_en, s.sid].filter(Boolean).join(' ').toLowerCase())}"><b>${rollTxt(s.roll)}</b><span>${esc(s.name)}</span>${s.sid ? `<small>${esc(s.sid)}</small>` : ''}</li>`).join('')}</ol><p class="muted" hidden>${t('noMatch')}</p>`
        : `<p class="muted">${t('bEmpty')}</p>`;
      const q = ros.querySelector('input');
      if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); let n = 0;
        ros.querySelectorAll('li').forEach((li) => { const hit = !v || li.dataset.q.includes(v); li.hidden = !hit; n += hit; }); ros.querySelector('p').hidden = n > 0; };
    } catch (x) { if (x !== 0) ros.innerHTML = `<p class="err">${t('loadFail')}</p>`; }
  };
}
const attTally = (p, a, l) => pill('ok', `${t('st').present} ${num(p)}`) + pill('bad', `${t('st').absent} ${num(a)}`) + (l ? pill('owner', `${t('st').leave} ${num(l)}`) : '');
const attPill = (b) => !b.taken ? pill('warn', t('aNot')) : (b.locked ? pill('ok', t('aLocked')) : pill('owner', t('aSaved')(num(b.marked), num(b.due)))) + (b.marked ? attTally(b.present, b.absent, b.leave) : '');

async function bindAttend() {
  if (!att.date) att.date = dhakaDay();
  return att.batch ? loadDay() : drawAttList();
}
async function drawAttList() {
  const box = document.getElementById('atmain'), derr = document.getElementById('derr');
  let d; try { const [st, r] = await call('/api/batches?date=' + att.date); if (st !== 200) { derr.textContent = t('eDate'); att.date = dhakaDay(); return; } d = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'attend' || att.batch) return;
  box.innerHTML = `<label class="adate">${t('aDate')}<input type="date" id="adate" value="${att.date}" max="${dhakaDay()}"></label>
    <section class="dcard">${d.batches.map((b) => `<div class="srow" data-b="${b.id}"><div class="sinfo"><b>${esc(b.program)} · ${esc(bName(b))}</b><span>${pill('', t('bN')(num(b.due)))}${attPill(b)}</span></div>
      <div class="sact"><button type="button" class="btn${b.locked ? '' : ' p'}">${t(b.locked ? 'aView' : 'aOpen')}</button></div></div>`).join('') || `<p class="muted">${t('bNone')}</p>`}</section>`;
  document.getElementById('adate').onchange = (e) => { if (e.target.value) { att.date = e.target.value; derr.textContent = ''; drawAttList(); } };
  box.querySelector('.dcard').onclick = (e) => { const r = e.target.closest('button') && e.target.closest('[data-b]'); if (r) { Object.assign(att, { batch: Number(r.dataset.b), day: null, draft: {} }); loadDay(); scrollTo(0, 0); } };
}
async function loadDay() {
  const derr = document.getElementById('derr');
  try { const [st, r] = await call(`/api/att?batch=${att.batch}&date=${att.date}`); if (st !== 200) { att.batch = 0; derr.textContent = t(st === 400 ? 'eDate' : 'loadFail'); return drawAttList(); } att.day = r; }
  catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen === 'attend') drawDay();
}
function drawDay() {
  const box = document.getElementById('atmain'), d = att.day, S = t('st'), K = t('stK');
  const ro = d.locked && user.role !== 'owner', cur = (s) => att.draft[s.id] || s.status, n = d.students.length, m = d.students.filter(cur).length;
  const chips = (s) => ro ? `<span class="astat ${s.status || ''}">${s.status ? S[s.status] : t('aNot')}</span>`
    : `<div class="achips" role="group" aria-label="${t('roll')} ${rollTxt(s.roll)}">${Object.keys(S).map((k) => `<button type="button" class="ach ${k}" data-k="${k}" aria-pressed="${cur(s) === k}" title="${S[k]}">${K[k]}</button>`).join('')}</div>`;
  box.innerHTML = `<div class="dcard aday"><div class="phead"><h2>${esc(d.batch.program)} · ${esc(bName(d.batch))}</h2><button type="button" class="btn" id="aback">${t('aBack')}</button></div>
    <p class="muted">${new Intl.DateTimeFormat(t('locale'), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(new Date(att.date + 'T00:00:00Z'))}
     · <span id="acount">${t('aCount')(n, m)}</span> ${d.locked ? pill('ok', t('aLocked')) : ''}</p>
    <p class="atally" id="atally"></p>
    ${d.locked ? `<p class="note ${ro ? 'warn' : ''}">${t(ro ? 'aLockedT' : 'aLockedO')}<br><small>${t('aLockBy')(esc(d.locked_by || '—'), when(d.locked_at, true))}</small></p>` : ''}
    ${!n ? `<p class="muted">${t('aNoSt')}</p>` : `${ro ? '' : `<p class="row alegend"><span>${Object.keys(S).map((k) => `<b>${K[k]}</b> ${S[k]}`).join(' · ')}</span><button type="button" class="btn" id="aall">${t('aAll')}</button></p>`}
    <ol class="alist">${d.students.map((s) => `<li data-s="${s.id}"><b>${rollTxt(s.roll)}</b><span>${esc(s.name)}</span>${chips(s)}</li>`).join('')}</ol>
    ${ro ? '' : `${d.taken ? `<label class="areason">${t('aReason')}<input id="areason" maxlength="200" placeholder="${t('aReasonPh')}"></label>` : ''}
    <p class="err" id="aerr" role="alert"></p><div class="row asave"><button type="button" class="btn p" id="asave">${t('aSave')}</button>${d.locked ? '' : `<button type="button" class="btn" id="alock" data-sure="1">${t('aLock')}</button>`}</div>`}`}</div>
    <details class="dcard ahist"><summary>${t('aHist')} (${num(d.changes.length)})</summary>${d.changes.length ? `<ol class="alog">${d.changes.map((c) =>
      `<li><time>${when(c.at, true)}</time><div><span>${t('roll')} ${rollTxt(c.roll)} · ${esc(c.name)}: ${S[c.old]} → <b>${S[c.new]}</b></span><small>${esc(c.reason)} · ${esc(c.by || '—')}</small></div></li>`).join('')}</ol>` : `<p class="muted">${t('aNoHist')}</p>`}</details>`;
  const tally = () => { const c = (k) => d.students.filter((s) => (k === 'present' ? /present|late/ : RegExp(k)).test(cur(s) || '')).length;
    document.getElementById('atally').innerHTML = d.students.some(cur) ? attTally(c('present'), c('absent'), c('leave')) : ''; };
  tally();
  document.getElementById('aback').onclick = () => { att.batch = 0; att.draft = {}; drawAttList(); };
  if (ro || !n) return;
  const list = box.querySelector('.alist');
  const recount = () => { document.getElementById('acount').textContent = t('aCount')(n, d.students.filter(cur).length); tally(); };
  list.onclick = (e) => { const b = e.target.closest('.ach'); if (!b) return; const id = Number(b.closest('li').dataset.s), s = d.students.find((x) => x.id === id);
    if (b.dataset.k === s.status) delete att.draft[id]; else att.draft[id] = b.dataset.k;
    b.parentNode.querySelectorAll('.ach').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); recount(); };
  document.getElementById('aall').onclick = () => { for (const s of d.students) if (!cur(s)) att.draft[s.id] = 'present'; drawDay(); };
  const go = async (lock, btn) => {
    const aerr = document.getElementById('aerr'), marks = Object.entries(att.draft).map(([id, status]) => ({ id: Number(id), status }));
    if (!marks.length && !lock) { aerr.textContent = t('aNoChange'); return; }
    const reason = document.getElementById('areason')?.value.trim() || '';
    if (marks.some((x) => d.students.find((s) => s.id === x.id).status) && reason.length < 3) { aerr.textContent = t('eReason'); document.getElementById('areason').focus(); return; }
    btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    try {
      const [st, r] = await call('/api/att/save', { batch: att.batch, date: att.date, marks, reason, lock });
      if (st === 200) { att.draft = {}; att.day = r; dashData = null; drawDay(); soon(t(lock ? 'aLockOk' : 'aOk')); return; }
      if (r.error === 'unmarked') { att.draft = {}; await loadDay(); document.getElementById('aerr').textContent = t('eUnmarked')(num(r.n)); return; }
      aerr.textContent = r.error === 'locked' ? t('eLocked') : r.field === 'reason' ? t('eReason') : r.field === 'date' ? t('eDate') : t(errText(st, r));
      if (r.error === 'locked') { att.draft = {}; loadDay(); }
    } catch (x) { if (x !== 0) aerr.textContent = t('offline'); }
    btn.disabled = false; btn.removeAttribute('aria-busy');
  };
  document.getElementById('asave').onclick = (e) => go(false, e.currentTarget);
  const lb = document.getElementById('alock'); if (lb) lb.onclick = () => { if (armed(lb)) go(true, lb); };
}
Object.assign(BINDS, { batches: bindBatches, attend: bindAttend });

// ---- Step 11: routine, one batch at a time (owner edits; office and teachers view and print) ----
const DIRECTORS = ['মো. সারওয়ারে খোদা', 'মো. সুলতানুল নাঈম রাজু'];
const RT_PAT = { all: [0, 1, 2, 3, 4, 5, 6], smw: [0, 2, 4], stt: [1, 3, 5] };
const RT_SUBS = ['বাংলা ১ম পত্র', 'বাংলা ২য় পত্র', 'English 1st Paper', 'English 2nd Paper', 'গণিত', 'উচ্চতর গণিত', 'সাধারণ বিজ্ঞান', 'পদার্থবিজ্ঞান', 'রসায়ন',
  'জীববিজ্ঞান', 'ICT', 'বাংলাদেশ ও বিশ্বপরিচয়', 'ধর্ম ও নৈতিক শিক্ষা', 'হিসাববিজ্ঞান'];
Object.assign(T.bn, { rtTitle: 'রুটিন', rtBtn: 'রুটিন', rtBack: '← সব ব্যাচ', rtHint: 'সাত দিনের খাতা, একবারে একটা ব্যাচ। ঘরে চাপ দিয়ে বিষয় আর শিক্ষক দিন, পিরিয়ডের মাথায় চাপ দিয়ে সময় বদলান।',
  rtView: 'সাত দিনের খাতা। বদলাতে পারেন শুধু মালিক।', rtDays: ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র'],
  rtPat: { all: 'প্রতিদিন', smw: 'সপ্তাহে ৩ দিন (শনি, সোম, বুধ)', stt: 'সপ্তাহে ৩ দিন (রবি, মঙ্গল, বৃহস্পতি)' }, rtFri: 'শুক্রবার বন্ধ', rtPatL: 'সপ্তাহে কোন দিন', rtShift: 'শিফট (যেমন সকাল)',
  rtAddP: '+ পিরিয়ড', rtP: (n) => `${n} নং পিরিয়ড`, rtCorner: 'দিন / সময়', rtOff: 'বন্ধ', rtEmpty: '—', rtSub: 'বিষয়', rtTeacher: 'শিক্ষক', rtNoT: '— শিক্ষক নেই —',
  rtOther: 'অন্য শিক্ষক (নাম লিখুন)', rtTName: 'শিক্ষকের নাম', rtAll: 'এই পিরিয়ডে সব দিনে একই', rtOk: 'ঠিক আছে', rtClear: 'ঘর খালি করুন', rtCancel: 'বাতিল',
  rtStart: 'শুরু', rtEnd: 'শেষ', rtDelP: 'পিরিয়ড মুছুন', rtSave: 'রুটিন সংরক্ষণ', rtPrint: 'প্রিন্ট', rtSaved: 'রুটিন সংরক্ষণ হয়েছে ✓', rtUnsaved: 'বদল এখনো সংরক্ষণ হয়নি।',
  rtNone: 'এই ব্যাচের রুটিন এখনো বানানো হয়নি।', rtUpd: (by, at) => `শেষ বদল: ${by} · ${at}`, rtWeekly: 'সাপ্তাহিক ক্লাস রুটিন', rtDir: 'পরিচালক',
  rtClash: (tn, d, b, tm) => `${tn}: ${d} ${tm}-এ ${b} ব্যাচেও ক্লাস আছে।`, eTime: 'শেষের সময় শুরুর পরে দিন।', eOverlap: 'দুটি পিরিয়ডের সময় একটার ওপর আরেকটা পড়েছে।',
  eSubReq: 'বিষয়ের নাম লিখুন।', eMaxP: 'সর্বোচ্চ ১২টি পিরিয়ড।', eClash: 'শিক্ষকের সময় মিলছে না, লাল ঘরগুলো ঠিক করুন।', eRtChanged: 'অন্য কেউ এই রুটিন বদলেছেন। পাতা আবার লোড হচ্ছে।',
  noClassR: 'আজ কোনো ক্লাস নেই।' });
Object.assign(T.en, { rtTitle: 'Routine', rtBtn: 'Routine', rtBack: '← All batches', rtHint: 'Seven-day notebook, one batch at a time. Tap a cell for subject and teacher, tap a period heading to change its time.',
  rtView: 'Seven-day notebook. Only the owner can change it.', rtDays: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  rtPat: { all: 'Every day', smw: '3 days a week (Sat, Mon, Wed)', stt: '3 days a week (Sun, Tue, Thu)' }, rtFri: 'Friday closed', rtPatL: 'Which days', rtShift: 'Shift (e.g. Morning)',
  rtAddP: '+ Period', rtP: (n) => `Period ${n}`, rtCorner: 'Day / time', rtOff: 'Off', rtEmpty: '—', rtSub: 'Subject', rtTeacher: 'Teacher', rtNoT: '— No teacher —',
  rtOther: 'Other teacher (type name)', rtTName: 'Teacher name', rtAll: 'Same on every day of this period', rtOk: 'OK', rtClear: 'Clear cell', rtCancel: 'Cancel',
  rtStart: 'Start', rtEnd: 'End', rtDelP: 'Delete period', rtSave: 'Save routine', rtPrint: 'Print', rtSaved: 'Routine saved ✓', rtUnsaved: 'Changes not saved yet.',
  rtNone: 'No routine for this batch yet.', rtUpd: (by, at) => `Last change: ${by} · ${at}`, rtWeekly: 'Weekly class routine', rtDir: 'Director',
  rtClash: (tn, d, b, tm) => `${tn}: also teaching ${b} on ${d} at ${tm}.`, eTime: 'End time must be after the start.', eOverlap: 'Two periods overlap in time.',
  eSubReq: 'Write the subject.', eMaxP: 'At most 12 periods.', eClash: "Teacher times clash. Fix the red cells.", eRtChanged: 'Someone else changed this routine. Reloading.',
  noClassR: 'No classes today.' });
Object.assign(T.bn.acts, { routine_save: 'রুটিন বদল' }); Object.assign(T.en.acts, { routine_save: 'Routine changed' });
const rt = { batch: 0, d: null, data: null, ver: 0, dirty: false, edit: null };
const rtMin = (v) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };
const rtTime = (v) => { const [h, m] = v.split(':').map(Number); const x = `${h % 12 || 12}:${String(m).padStart(2, '0')}`; return lang === 'bn' ? x.replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]) : x; };
const rtSpan = (p) => `${rtTime(p.s)}–${rtTime(p.e)}`;
const rtDaysOn = (r) => RT_PAT[r.pattern].filter((d) => !(d === 6 && r.fri));
const rtKeyOf = (c) => c.t ? 's' + c.t : c.tn ? 'n' + c.tn.toLowerCase() : '';
function rtClashList() {
  const r = rt.data, out = [], busy = rt.d.busy || [];
  r.periods.forEach((p, pi) => { for (const d of rtDaysOn(r)) { const c = p.c[d], k = c && rtKeyOf(c); if (!k) continue;
    for (const o of busy) if (o.d === d && o.k === k && rtMin(o.s) < rtMin(p.e) && rtMin(p.s) < rtMin(o.e)) out.push({ p: pi, d, tn: c.tn, b: o.b, s: o.s, e: o.e }); } });
  return out;
}
function openRoutine(id) { Object.assign(rt, { batch: id, d: null, data: null, dirty: false, edit: null }); show('rtn'); scrollTo(0, 0); }

Object.assign(views, {
  rtn: () => shell('routine', `<div class="no-print"><div class="phead"><h1 id="h">${t('rtTitle')}</h1><button type="button" class="btn" id="rtback">${t('rtBack')}</button></div>
    <p class="muted">${t(user.role === 'owner' ? 'rtHint' : 'rtView')}</p><p class="err" id="derr" role="alert"></p><div id="rtmain"><div class="spin" aria-hidden="true"></div></div></div><div id="rtprint"></div>`),
});
Object.assign(ALLOW, { rtn: ['owner', 'office', 'teacher'] });

async function bindRoutine() {
  document.getElementById('rtback').onclick = () => { if (rt.dirty && !confirmLeave()) return; rt.batch = 0; show('batches'); };
  if (!rt.batch) { show('batches'); return; }
  const derr = document.getElementById('derr');
  try { const [st, r] = await call('/api/routine?batch=' + rt.batch); if (st !== 200) { derr.textContent = t('loadFail'); return; }
    rt.d = r; rt.ver = r.ver; rt.data = r.routine ? JSON.parse(JSON.stringify(r.routine)) : { pattern: 'all', fri: 1, shift: '', periods: [] }; rt.dirty = false; rt.edit = null;
  } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen === 'rtn') drawRoutine();
}
const confirmLeave = () => { const n = document.getElementById('rtmsg'); if (n && n.dataset.warned) return true; if (n) { n.textContent = t('rtUnsaved'); n.dataset.warned = 1; } return false; };

function rtGrid(r, own, clash) {
  const days = rtDaysOn(r), bad = new Set(clash.map((c) => `${c.p}:${c.d}`));
  const head = `<div class="hd">${t('rtCorner')}</div>` + r.periods.map((p, i) => own
    ? `<button type="button" class="hd" data-p="${i}"><b>${t('rtP')(num(i + 1))}</b><small>${rtSpan(p)}</small></button>`
    : `<div class="hd"><b>${t('rtP')(num(i + 1))}</b><small>${rtSpan(p)}</small></div>`).join('');
  const rows = [0, 1, 2, 3, 4, 5, 6].map((d) => `<div class="day">${t('rtDays')[d]}</div>` + r.periods.map((p, i) => {
    if (!days.includes(d)) return `<div class="off">${t('rtOff')}</div>`;
    const c = p.c[d], inner = c ? `<b>${esc(c.sub)}</b>${c.tn ? `<small>${esc(c.tn)}</small>` : ''}` : `<small>${t('rtEmpty')}</small>`;
    const cls = `cl${bad.has(`${i}:${d}`) ? ' clash' : ''}`;
    return own ? `<button type="button" class="${cls}" data-c="${i}:${d}">${inner}</button>` : `<div class="${cls}">${inner}</div>`;
  }).join('')).join('');
  return `<div class="tw" tabindex="0"><div class="nb" data-n="${r.periods.length}">${head}${rows}</div></div>`;
}

function drawRoutine() {
  const box = document.getElementById('rtmain'), r = rt.data, own = user.role === 'owner', b = rt.d.batch, clash = own ? rtClashList() : [];
  const label = `${esc(b.program)} · ${esc(bName(b))}`;
  box.innerHTML = `<section class="dcard rtcard"><div class="phead"><h2>${label}${r.shift ? ` · ${esc(r.shift)}` : ''}</h2></div>
    ${rt.d.updated ? `<p class="muted">${esc(t('rtUpd')(rt.d.updated.by || '—', when(rt.d.updated.at, true)))}</p>` : ''}
    ${own ? `<div class="rtbar"><select id="rtpat" aria-label="${t('rtPatL')}">${Object.entries(t('rtPat')).map(([k, v]) => opt(k, v, r.pattern === k)).join('')}</select>
      <label class="confirm"><input type="checkbox" id="rtfri"${r.fri ? ' checked' : ''}> ${t('rtFri')}</label>
      <label class="rtshift">${t('rtShift')}<input id="rtshift" maxlength="20" value="${esc(r.shift)}"></label>
      <button type="button" class="btn" id="rtadd"${r.periods.length >= 12 ? ' disabled' : ''}>${t('rtAddP')}</button></div>` : ''}
    ${r.periods.length ? rtGrid(r, own, clash) : `<p class="muted">${t('rtNone')}</p>`}
    <div id="rted"></div>
    <div class="err" id="rtclash" role="alert">${clash.map((c) => esc(t('rtClash')(c.tn, t('rtDays')[c.d], `${c.b.program} · ${bName(c.b)}`, `${rtTime(c.s)}–${rtTime(c.e)}`))).join('<br>')}</div>
    <p class="err" id="rterr" role="alert"></p><p class="muted" id="rtmsg" aria-live="polite">${rt.dirty ? t('rtUnsaved') : ''}</p>
    <div class="row rtact">${own ? `<button type="button" class="btn p" id="rtsave"${rt.dirty ? '' : ' disabled'}>${t('rtSave')}</button>` : ''}
      <button type="button" class="btn" id="rtpr"${r.periods.length ? '' : ' disabled'}>${t('rtPrint')}</button></div></section>`;
  box.querySelectorAll('.nb[data-n]').forEach((g) => { g.style.gridTemplateColumns = `6.5em repeat(${g.dataset.n},minmax(118px,1fr))`; }); // CSSOM, allowed by the CSP
  document.getElementById('rtpr').onclick = () => { drawRtPrint(); document.body.dataset.print = 'rt'; window.print(); };
  if (!own) return;
  const change = () => { rt.dirty = true; rt.edit = null; drawRoutine(); };
  document.getElementById('rtpat').onchange = (e) => { r.pattern = e.target.value; change(); };
  document.getElementById('rtfri').onchange = (e) => { r.fri = e.target.checked ? 1 : 0; change(); };
  document.getElementById('rtshift').onchange = (e) => { r.shift = e.target.value.trim().slice(0, 20); change(); };
  document.getElementById('rtadd').onclick = () => {
    const last = r.periods[r.periods.length - 1], s = last ? last.e : '15:00', m = Math.min(rtMin(s) + 60, 23 * 60 + 59);
    r.periods.push({ s, e: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, c: {} }); rt.dirty = true; rt.edit = { p: r.periods.length - 1 }; drawRoutine(); };
  box.querySelector('.nb')?.addEventListener('click', (e) => { const x = e.target.closest('[data-c],[data-p]'); if (!x) return;
    if (x.dataset.c) { const [p, d] = x.dataset.c.split(':').map(Number); rt.edit = { p, d }; } else rt.edit = { p: Number(x.dataset.p) };
    drawEditor(); });
  document.getElementById('rtsave').onclick = (e) => busy(e.currentTarget, async () => {
    const er = document.getElementById('rterr'); er.textContent = '';
    if (rtClashList().length) { er.textContent = t('eClash'); return; }
    const [st, res] = await call('/api/routine/save', { batch: rt.batch, ver: rt.ver, routine: r });
    if (st === 200) { rt.ver = res.ver; rt.data = res.routine; rt.dirty = false; rt.d.updated = { at: Date.now(), by: user.name }; drawRoutine(); soon(t('rtSaved')); return; }
    if (res.error === 'changed') { er.textContent = t('eRtChanged'); setTimeout(bindRoutine, 1500); return; }
    if (res.error === 'clash') { er.textContent = t('eClash'); return; }
    er.textContent = res.field === 'overlap' ? t('eOverlap') : res.field === 'time' ? t('eTime') : res.field === 'periods' ? t('eMaxP') : t('loadFail');
  });
  if (rt.edit) drawEditor();
}

function drawEditor() {
  const ed = document.getElementById('rted'), r = rt.data, e = rt.edit, p = r.periods[e.p];
  if (e.d == null) {
    ed.innerHTML = `<form class="rted" id="rtf" novalidate><h3>${t('rtP')(num(e.p + 1))}</h3><div class="frow2">
      <label>${t('rtStart')}<input type="time" name="s" value="${p.s}" required></label><label>${t('rtEnd')}<input type="time" name="e" value="${p.e}" required aria-describedby="rte-t"></label></div>
      <small class="ferr" id="rte-t"></small><div class="row"><button class="btn p">${t('rtOk')}</button><button type="button" class="btn bad" id="rtdel">${t('rtDelP')}</button>
      <button type="button" class="btn" id="rtno">${t('rtCancel')}</button></div></form>`;
  } else {
    const c = p.c[e.d] || { sub: '', t: 0, tn: '' }, ts = rt.d.teachers || [], other = !c.t && !!c.tn;
    const used = [...new Set(r.periods.flatMap((x) => Object.values(x.c).map((y) => y.sub)))];
    ed.innerHTML = `<form class="rted" id="rtf" novalidate><h3>${t('rtDays')[e.d]} · ${t('rtP')(num(e.p + 1))} · ${rtSpan(p)}</h3><div class="frow2">
      <label>${t('rtSub')}<input name="sub" maxlength="40" list="rtsubs" value="${esc(c.sub)}" aria-describedby="rte-s"><small class="ferr" id="rte-s"></small></label>
      <label>${t('rtTeacher')}<select name="t"><option value="0">${t('rtNoT')}</option>${ts.map((x) => opt(x.id, x.name, c.t === x.id)).join('')}<option value="-1"${other ? ' selected' : ''}>${t('rtOther')}</option></select></label>
      <label id="rttn"${other ? '' : ' hidden'}>${t('rtTName')}<input name="tn" maxlength="40" value="${esc(other ? c.tn : '')}"></label></div>
      <datalist id="rtsubs">${[...new Set([...used, ...RT_SUBS])].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      <label class="confirm"><input type="checkbox" name="all"> ${t('rtAll')}</label>
      <div class="row"><button class="btn p">${t('rtOk')}</button><button type="button" class="btn" id="rtclr">${t('rtClear')}</button><button type="button" class="btn" id="rtno">${t('rtCancel')}</button></div></form>`;
    const f = ed.querySelector('form'); f.t.onchange = () => { document.getElementById('rttn').hidden = f.t.value !== '-1'; };
    document.getElementById('rtclr').onclick = () => { const days = f.all.checked ? rtDaysOn(r) : [e.d]; days.forEach((d) => delete p.c[d]); rt.dirty = true; rt.edit = null; drawRoutine(); };
  }
  const f = document.getElementById('rtf');
  document.getElementById('rtno').onclick = () => { rt.edit = null; ed.innerHTML = ''; };
  const del = document.getElementById('rtdel');
  if (del) del.onclick = () => { r.periods.splice(e.p, 1); rt.dirty = true; rt.edit = null; drawRoutine(); };
  f.onsubmit = (ev) => { ev.preventDefault();
    if (e.d == null) { const s = f.s.value, en = f.e.value, er = document.getElementById('rte-t'); er.textContent = '';
      if (!/^\d\d:\d\d$/.test(s) || !/^\d\d:\d\d$/.test(en) || rtMin(en) <= rtMin(s)) { er.textContent = t('eTime'); f.e.setAttribute('aria-invalid', 'true'); return; }
      if (r.periods.some((x, i) => i !== e.p && rtMin(s) < rtMin(x.e) && rtMin(x.s) < rtMin(en))) { er.textContent = t('eOverlap'); f.e.setAttribute('aria-invalid', 'true'); return; }
      p.s = s; p.e = en; r.periods.sort((a, b) => rtMin(a.s) - rtMin(b.s)); rt.edit = null; rt.dirty = true; drawRoutine(); return; }
    const sub = f.sub.value.trim().replace(/\s+/g, ' '), er = document.getElementById('rte-s'); er.textContent = '';
    if (!sub) { er.textContent = t('eSubReq'); f.sub.setAttribute('aria-invalid', 'true'); f.sub.focus(); return; }
    const tv = Number(f.t.value), cell = { sub, t: tv > 0 ? tv : 0, tn: tv > 0 ? (rt.d.teachers.find((x) => x.id === tv)?.name || '') : tv === -1 ? f.tn.value.trim().replace(/\s+/g, ' ').slice(0, 40) : '' };
    (f.all.checked ? rtDaysOn(r) : [e.d]).forEach((d) => { p.c[d] = { ...cell }; });
    rt.dirty = true; rt.edit = null; drawRoutine(); };
  ed.querySelector('input,select')?.focus();
}

function drawRtPrint() {
  const r = rt.data, b = rt.d.batch, days = rtDaysOn(r);
  document.getElementById('rtprint').innerHTML = `<div class="rtsheet"><div class="rthead"><b>SRS Academy</b><span>${t('rtWeekly')}</span>
    <strong>${esc(b.program)} · ${esc(bName(b))}${r.shift ? ` · ${esc(r.shift)}` : ''}</strong></div>
    <table><thead><tr><th>${t('rtCorner')}</th>${r.periods.map((p, i) => `<th>${t('rtP')(num(i + 1))}<small>${rtSpan(p)}</small></th>`).join('')}</tr></thead>
    <tbody>${[0, 1, 2, 3, 4, 5, 6].map((d) => `<tr><th>${t('rtDays')[d]}</th>${r.periods.map((p) => !days.includes(d) ? `<td class="off">${t('rtOff')}</td>`
      : p.c[d] ? `<td><b>${esc(p.c[d].sub)}</b>${p.c[d].tn ? `<small>${esc(p.c[d].tn)}</small>` : ''}</td>` : '<td></td>').join('')}</tr>`).join('')}</tbody></table>
    <div class="rtdirs">${DIRECTORS.map((n) => `<div><b>${n}</b>${t('rtDir')}</div>`).join('')}</div><p class="rtcr">Built in Thakurgaon · Supported by Thakurgaon IT</p></div>`;
}
Object.assign(BINDS, { rtn: bindRoutine });

// ---- Step 12: exams and results (owner, office and teachers create exams, enter marks, lock and unlock; changes to locked marks are audited). Merit: complete marks only, equal totals share a place. ----
const EX_ADDR = 'ঠাকুরগাঁও সুগার মিলসের ১ নম্বর গেটের বিপরীতে, জাকির প্লাজা (নিচতলা), ঠাকুরগাঁও।';
const GRADES = [[80, 'A+', 5], [70, 'A', 4], [60, 'A-', 3.5], [50, 'B', 3], [40, 'C', 2], [33, 'D', 1], [0, 'F', 0]];
const gradeOf = (pct) => GRADES.find((g) => pct >= g[0]);
Object.assign(T.bn, { exHint: 'ব্যাচ বেছে পরীক্ষা খুলুন। নম্বর দিলে মোট আর মেধাক্রম নিজে বসে; সমান নম্বরে একই স্থান, কোনো নম্বর খালি বা অনুপস্থিত থাকলে "অসম্পূর্ণ"।',
  exBatch: 'ব্যাচ', exNone: 'এই ব্যাচে এখনো কোনো পরীক্ষা নেই।', exNew: '+ নতুন পরীক্ষা', exKind: 'ধরন', exK: { weekly: 'সাপ্তাহিক', monthly: 'মাসিক', model: 'মডেল টেস্ট' },
  exName: 'পরীক্ষার নাম', exDate: 'তারিখ', exPapers: 'পেপার ও পূর্ণ নম্বর', exPaper: 'পেপার', exMax: 'পূর্ণ নম্বর', exAddP: '+ পেপার', exDel: 'মুছুন', exCreate: 'পরীক্ষা যোগ করুন',
  exEdit: 'পেপার/নাম বদলান', exUpdate: 'সংরক্ষণ', exOpen: 'খুলুন', exEntered: (n) => `${n}টি নম্বর দেওয়া`, exLocked: 'লক', exBack: '← সব পরীক্ষা',
  exRoll: 'রোল', exStudent: 'নাম', exTotal: 'মোট', exPct: '%', exGpa: 'GPA', exMerit: 'মেধাক্রম', exInc: 'অসম্পূর্ণ', exAbs: 'অনু.',
  exMarkHint: 'নম্বর লিখুন; অনুপস্থিত হলে A লিখুন। খালি রাখলে সেই পেপার বাকি থাকে।', exSave: 'নম্বর সংরক্ষণ', exSaved: 'নম্বর সংরক্ষণ হয়েছে ✓', exNoChange: 'নতুন কোনো নম্বর নেই।',
  exLock: 'ফল লক করুন', exUnlock: 'লক খুলুন', exLockedT: 'ফল লক করা হয়েছে। এখন শুধু মালিক বদলাতে পারেন।', exLockedO: (b, d) => `লক করেছেন ${b} · ${d}। বদলালে অডিট লগে থাকবে।`,
  exSheet: 'ব্যাচের রেজাল্ট শিট', exCards: 'সবার কার্ড একসাথে প্রিন্ট', exCard: 'কার্ড', exNoSt: 'পরীক্ষার তারিখে এই ব্যাচে কোনো শিক্ষার্থী ছিল না।',
  eMark: (r, p, m) => `রোল ${r}, ${p}: ০ থেকে ${m} এর মধ্যে নম্বর দিন (A = অনুপস্থিত)।`, eExName: 'পরীক্ষার নাম লিখুন।', eExPapers: 'প্রতিটি পেপারের নাম আর পূর্ণ নম্বর (১–১০০০) দিন।',
  eExUsed: 'যে পেপারে নম্বর দেওয়া হয়েছে তা মোছা যায় না।', eExMax: 'পূর্ণ নম্বর দেওয়া সর্বোচ্চ নম্বরের চেয়ে কম হতে পারে না।', eExLocked: 'ফল লক করা, বদলানো যাবে না।', eExDate: 'সঠিক তারিখ দিন।',
  cBand: 'একাডেমিক পরীক্ষা বিভাগ', cStudent: 'শিক্ষার্থী', cClass: 'শ্রেণি', cBatch: 'ব্যাচ', cDate: 'পরীক্ষার তারিখ', cPaper: 'পেপার', cFull: 'পূর্ণ নম্বর', cGot: 'প্রাপ্ত নম্বর',
  cGrade: 'গ্রেড', cPoint: 'পয়েন্ট', cTotal: 'মোট নম্বর', cPctW: 'শতকরা', cSign: 'অনুমোদিত স্বাক্ষর', cIncNote: 'সব পেপারের নম্বর নেই, তাই GPA ও মেধাক্রম দেওয়া হয়নি।',
  mcTitle: 'মাসিক কার্ড', mcHint: 'মাস ও ব্যাচ বেছে সবার মাসিক কার্ড: সেই মাসের সব পরীক্ষা আর হাজিরা।', mcMonth: 'মাস', mcNone: 'এই মাসে এই ব্যাচের কোনো পরীক্ষা বা হাজিরা নেই।',
  mcPrint: 'সবার মাসিক কার্ড প্রিন্ট', mcExam: 'পরীক্ষা', mcAtt: 'হাজিরা', mcAttV: (p, d) => `${p}/${d} দিন উপস্থিত`, mcAttNone: 'হাজিরা নেওয়া হয়নি' });
Object.assign(T.en, { exHint: 'Pick a batch and open an exam. Totals and merit order fill in as you type; equal totals share a place, and a blank or absent paper makes it "Incomplete".',
  exBatch: 'Batch', exNone: 'No exams in this batch yet.', exNew: '+ New exam', exKind: 'Type', exK: { weekly: 'Weekly', monthly: 'Monthly', model: 'Model test' },
  exName: 'Exam name', exDate: 'Date', exPapers: 'Papers and full marks', exPaper: 'Paper', exMax: 'Full marks', exAddP: '+ Paper', exDel: 'Remove', exCreate: 'Add exam',
  exEdit: 'Change papers/name', exUpdate: 'Save', exOpen: 'Open', exEntered: (n) => `${n} marks entered`, exLocked: 'Locked', exBack: '← All exams',
  exRoll: 'Roll', exStudent: 'Name', exTotal: 'Total', exPct: '%', exGpa: 'GPA', exMerit: 'Merit', exInc: 'Incomplete', exAbs: 'Abs.',
  exMarkHint: 'Type the marks; type A for absent. A blank paper stays pending.', exSave: 'Save marks', exSaved: 'Marks saved ✓', exNoChange: 'No new marks.',
  exLock: 'Lock results', exUnlock: 'Unlock', exLockedT: 'Results are locked. Only the owner can change them now.', exLockedO: (b, d) => `Locked by ${b} · ${d}. Changes go to the audit log.`,
  exSheet: 'Batch result sheet', exCards: 'Print all cards at once', exCard: 'Card', exNoSt: 'No students were in this batch on the exam date.',
  eMark: (r, p, m) => `Roll ${r}, ${p}: give 0 to ${m} (A = absent).`, eExName: 'Write the exam name.', eExPapers: 'Give each paper a name and full marks (1–1000).',
  eExUsed: 'A paper that has marks cannot be removed.', eExMax: 'Full marks cannot be lower than the highest mark given.', eExLocked: 'Results are locked.', eExDate: 'Give a valid date.',
  cBand: 'Academic examinations', cStudent: 'Student', cClass: 'Class', cBatch: 'Batch', cDate: 'Exam date', cPaper: 'Paper', cFull: 'Full marks', cGot: 'Marks',
  cGrade: 'Grade', cPoint: 'Point', cTotal: 'Total', cPctW: 'Percent', cSign: 'Authorised signature', cIncNote: 'Not every paper has marks, so no GPA or merit place is given.',
  mcTitle: 'Monthly card', mcHint: "Pick a month and batch for everyone's monthly card: that month's exams and attendance.", mcMonth: 'Month', mcNone: 'No exams or attendance for this batch in this month.',
  mcPrint: 'Print all monthly cards', mcExam: 'Exam', mcAtt: 'Attendance', mcAttV: (p, d) => `Present ${p}/${d} days`, mcAttNone: 'Attendance not taken' });
Object.assign(T.bn.acts, { exam_add: 'পরীক্ষা যোগ', exam_edit: 'পরীক্ষা বদল', exam_lock: 'ফল লক', exam_unlock: 'ফলের লক খোলা', exam_fix: 'লক করা ফল বদল' });
Object.assign(T.en.acts, { exam_add: 'Exam added', exam_edit: 'Exam changed', exam_lock: 'Results locked', exam_unlock: 'Results unlocked', exam_fix: 'Locked results changed' });
const ex = { batch: 0, exam: 0, d: null, list: null, draft: {}, form: null };
const mc = { batch: 0, month: '' };
const exNum = (v) => lang === 'bn' ? String(v).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]) : String(v);
const exFix = (v) => exNum(Math.round(v * 100) / 100);
// Results for one exam: per student marks, total, percent, GPA (complete only) and merit place (complete only, ties share).
function exCalc(papers, students, marks) {
  const by = new Map(); for (const m of marks) by.set(`${m.s}:${m.p}`, m.a ? 'A' : m.v);
  const rows = students.map((s) => { const m = papers.map((_, i) => by.has(`${s.id}:${i}`) ? by.get(`${s.id}:${i}`) : null);
    const nums = m.map((v, i) => typeof v === 'number' ? { v, pct: v * 100 / papers[i].m } : null), complete = nums.every(Boolean);
    const total = nums.reduce((a, x) => a + (x ? x.v : 0), 0), max = papers.reduce((a, p) => a + p.m, 0);
    return { s, m, g: nums.map((x) => x && gradeOf(x.pct)), total, max, complete, pct: complete ? total * 100 / max : null,
      gpa: complete ? nums.reduce((a, x) => a + gradeOf(x.pct)[2], 0) / nums.length : null }; });
  for (const r of rows) r.rank = r.complete ? 1 + rows.filter((o) => o.complete && o.total > r.total + 1e-9).length : null;
  return rows;
}
const exPage = (sub, info, table, note = '') => `<section class="rpad"><div class="band"><h1>SRS ACADEMY</h1><p>${t('cBand')}</p></div><div class="sub">${sub}</div>
  <table class="info">${info}</table>${table}${note}<div class="sign"><div>${t('cSign')}</div></div><div class="rfoot">${EX_ADDR}</div></section>`;
const exInfo = (s, b, dateTxt) => `<tr><td class="k">${t('cStudent')}</td><td>${esc(s.name)}</td><td class="k">${t('exRoll')}</td><td>${rollTxt(s.roll)}</td></tr>
  <tr><td class="k">${t('cClass')}</td><td>${esc(clsName(b.class))}</td><td class="k">${t('cBatch')}</td><td>${esc(b.program)} · ${esc(b.name)}</td></tr>
  <tr>${s.sid ? `<td class="k">SRS ID</td><td>${esc(s.sid)}</td>` : '<td class="k"></td><td></td>'}<td class="k">${dateTxt[0]}</td><td>${dateTxt[1]}</td></tr>`;
function exCardHtml(e, b, r) {
  const rows = e.papers.map((p, i) => { const v = r.m[i], g = r.g[i];
    return `<tr><td>${esc(p.n)}</td><td class="num">${exNum(p.m)}</td><td class="num">${v === 'A' ? t('exAbs') : v == null ? '—' : exFix(v)}</td><td>${g ? g[1] : '—'}</td><td class="num">${g ? exNum(g[2].toFixed(2)) : '—'}</td></tr>`; }).join('');
  const table = `<table><tr><th>${t('cPaper')}</th><th class="num">${t('cFull')}</th><th class="num">${t('cGot')}</th><th>${t('cGrade')}</th><th class="num">${t('cPoint')}</th></tr>${rows}
    <tr class="total"><td>${t('cTotal')}</td><td class="num">${exNum(r.max)}</td><td class="num">${r.complete ? exFix(r.total) : '—'}</td><td colspan="2" class="num">${t('cPctW')} ${r.pct == null ? '—' : exFix(r.pct)}</td></tr>
    ${r.gpa != null ? `<tr class="total"><td colspan="4">GPA</td><td class="num">${exNum(r.gpa.toFixed(2))} / ${exNum('5.00')}</td></tr>` : ''}
    <tr><td colspan="4">${t('exMerit')}</td><td class="num">${r.rank ? exNum(r.rank) : '—'}</td></tr></table>`;
  return exPage(`${esc(e.name)} · ${t('exK')[e.kind]}`, exInfo(r.s, b, [t('cDate'), dmy(e.date)]), table, r.complete ? '' : `<p class="note">${t('cIncNote')}</p>`);
}
function exSheetHtml(e, b, rows) {
  return `<section class="rsheet"><div class="band"><h1>SRS ACADEMY</h1><p>${t('cBand')}</p></div><div class="sub">${esc(e.name)} · ${t('exK')[e.kind]} · ${esc(b.program)} · ${esc(bName(b))} · ${dmy(e.date)}</div>
    <table><tr><th>${t('exRoll')}</th><th>${t('exStudent')}</th>${e.papers.map((p) => `<th class="num">${esc(p.n)}<small>(${exNum(p.m)})</small></th>`).join('')}<th class="num">${t('exTotal')}</th><th class="num">${t('exPct')}</th><th class="num">GPA</th><th class="num">${t('exMerit')}</th></tr>
    ${rows.map((r) => `<tr><td>${rollTxt(r.s.roll)}</td><td>${esc(r.s.name)}</td>${r.m.map((v) => `<td class="num">${v === 'A' ? t('exAbs') : v == null ? '—' : exFix(v)}</td>`).join('')}
      <td class="num">${exFix(r.total)}</td><td class="num">${r.pct == null ? '—' : exFix(r.pct)}</td><td class="num">${r.gpa == null ? '—' : exNum(r.gpa.toFixed(2))}</td><td class="num">${r.rank ? exNum(r.rank) : t('exInc')}</td></tr>`).join('')}</table>
    <div class="dirs">${DIRECTORS.map((n) => `<div><b>${n}</b>${t('rtDir')}</div>`).join('')}</div></section>`;
}
const exPrint = (html) => { document.getElementById('exprint').innerHTML = html; document.body.dataset.print = 'ex'; window.print(); };

Object.assign(views, {
  exams: () => shell(user.role === 'teacher' ? 'marks' : 'exams', `<div class="no-print"><h1 id="h">${t('nav').exams}</h1><p class="muted">${t('exHint')}</p><p class="err" id="derr" role="alert"></p>
    <div id="exmain"><div class="spin" aria-hidden="true"></div></div></div><div id="exprint"></div>`),
  monthly: () => shell(user.role === 'teacher' ? 'monthly' : 'exams', `<div class="no-print"><h1 id="h">${t('mcTitle')}</h1><p class="muted">${t('mcHint')}</p><p class="err" id="derr" role="alert"></p>
    <div id="mcmain"><div class="spin" aria-hidden="true"></div></div></div><div id="exprint"></div>`),
});
Object.assign(PAGES, { exams: 'exams', marks: 'exams', monthly: 'monthly' });
Object.assign(ALLOW, { exams: ['owner', 'office', 'teacher'], monthly: ['owner', 'office', 'teacher'] });

async function exBatchPicker(box, cur, onPick) {
  const [, d] = await call('/api/batches');
  if (!d.batches.length) { box.innerHTML = `<section class="dcard"><p class="muted">${t('bNone')}</p></section>`; return 0; }
  const id = d.batches.some((b) => b.id === cur) ? cur : d.batches[0].id;
  box.innerHTML = `<section class="dcard expick"><label>${t('exBatch')}<select id="exb">${d.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, b.id === id)).join('')}</select></label><div id="exslot"></div></section><div id="exbody"></div>`;
  box.querySelector('#exb').onchange = (e) => onPick(Number(e.target.value));
  return id;
}
async function bindExams() {
  const box = document.getElementById('exmain'), derr = document.getElementById('derr');
  try {
    if (ex.exam) return await loadExam();
    const id = await exBatchPicker(box, ex.batch, (v) => { ex.batch = v; ex.form = null; loadExList(); }); if (!id) return;
    ex.batch = id; await loadExList();
  } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); }
}
async function loadExList() {
  const body = document.getElementById('exbody'), [st, d] = await call('/api/exams?batch=' + ex.batch);
  if (st !== 200) { document.getElementById('derr').textContent = t('loadFail'); return; }
  ex.list = d; const own = true; // every role may add exams
  body.innerHTML = `${own ? `<div class="row exnewrow"><button type="button" class="btn p" id="exnew" aria-expanded="${!!ex.form}">${t('exNew')}</button></div><div id="exform"></div>` : ''}
    <section class="dcard exlist">${d.exams.length ? d.exams.map((e) => `<div class="srow" data-e="${e.id}"><div class="sinfo"><b>${esc(e.name)}</b>
      <small>${t('exK')[e.kind]} · ${dmy(e.date)} · ${e.papers.map((p) => esc(p.n)).join(', ')}</small>
      <span>${pill('', t('exEntered')(num(e.entered)))}${e.locked ? pill('ok', t('exLocked')) : ''}</span></div>
      <div class="sact"><button type="button" class="btn p" data-open>${t('exOpen')}</button></div></div>`).join('') : `<p class="muted">${t('exNone')}</p>`}</section>`;
  body.querySelector('.exlist').onclick = (e) => { const b = e.target.closest('[data-open]'); if (!b) return; ex.exam = Number(b.closest('[data-e]').dataset.e); ex.draft = {}; show('exams'); scrollTo(0, 0); };
  if (own) { document.getElementById('exnew').onclick = () => { ex.form = ex.form ? null : { kind: 'weekly', name: '', date: dhakaDay(), papers: d.subjects.slice(0, 3).map((n) => ({ n, m: 50 })) }; loadExList(); };
    if (ex.form) drawExForm(document.getElementById('exform'), d.subjects); }
}
function drawExForm(slot, subjects, edit) {
  const f0 = ex.form; if (!f0.papers.length) f0.papers.push({ n: '', m: 50 });
  slot.innerHTML = `<form class="dcard exform" id="exf" novalidate><h2>${edit ? t('exEdit') : t('exNew').replace('+ ', '')}</h2><div class="g3">
    <label>${t('exKind')}<select name="kind">${Object.entries(t('exK')).map(([k, v]) => opt(k, v, f0.kind === k)).join('')}</select></label>
    <label>${t('exName')}<input name="name" maxlength="60" value="${esc(f0.name)}" placeholder="${t('exK')[f0.kind]} ${t('nav').exams.split(' ')[0]}"></label>
    <label>${t('exDate')}<input type="date" name="date" value="${f0.date}"></label></div>
    <fieldset><legend>${t('exPapers')}</legend><ol class="plist">${f0.papers.map((p, i) => `<li><input name="pn" maxlength="40" list="exsubs" value="${esc(p.n)}" aria-label="${t('exPaper')} ${i + 1}">
      <input name="pm" inputmode="numeric" maxlength="4" value="${p.m}" aria-label="${t('exMax')}"><button type="button" class="btn bad" data-rm="${i}"${f0.papers.length < 2 ? ' disabled' : ''}>${t('exDel')}</button></li>`).join('')}</ol>
    <datalist id="exsubs">${[...new Set([...subjects, ...RT_SUBS])].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <button type="button" class="btn" id="exaddp"${f0.papers.length >= 15 ? ' disabled' : ''}>${t('exAddP')}</button></fieldset>
    <p class="err" id="exferr" role="alert"></p><button class="btn p">${edit ? t('exUpdate') : t('exCreate')}</button></form>`;
  const f = slot.querySelector('form');
  const read = () => { f0.kind = f.kind.value; f0.name = f.name.value; f0.date = f.date.value;
    f0.papers = [...f.querySelectorAll('.plist li')].map((li) => ({ n: li.querySelector('[name=pn]').value, m: li.querySelector('[name=pm]').value })); };
  f.kind.onchange = () => { read(); };
  document.getElementById('exaddp').onclick = () => { read(); f0.papers.push({ n: '', m: 50 }); drawExForm(slot, subjects, edit); slot.querySelector('.plist li:last-child input').focus(); };
  f.querySelector('.plist').onclick = (e) => { const b = e.target.closest('[data-rm]'); if (!b) return; read(); f0.papers.splice(Number(b.dataset.rm), 1); drawExForm(slot, subjects, edit); };
  f.onsubmit = (e) => { e.preventDefault(); read(); const er = document.getElementById('exferr'); er.textContent = '';
    const name = f0.name.trim() || f.name.placeholder, papers = f0.papers.map((p) => ({ n: p.n.trim(), m: Number(asc(String(p.m).trim())) }));
    if (papers.some((p) => !p.n || !Number.isInteger(p.m) || p.m < 1 || p.m > 1000)) { er.textContent = t('eExPapers'); return; }
    if (!f0.date) { er.textContent = t('eExDate'); return; }
    busy(f.querySelector('.btn.p:last-child'), async () => {
      const [st, r] = await call('/api/exam/save', { ...(edit ? { id: ex.exam } : { batch: ex.batch }), kind: f0.kind, name, date: f0.date, papers });
      if (st !== 200) { er.textContent = t({ name: 'eExName', papers: 'eExPapers', paper_used: 'eExUsed', max_low: 'eExMax', date: 'eExDate' }[r.field] || (r.error === 'locked' ? 'eExLocked' : 'loadFail')); return; }
      ex.form = null; if (edit) return loadExam(); ex.exam = r.id; ex.draft = {}; show('exams'); scrollTo(0, 0); });
  };
}
async function loadExam() {
  const box = document.getElementById('exmain'), [st, d] = await call('/api/exam?id=' + ex.exam);
  if (st !== 200) { ex.exam = 0; show('exams'); return; }
  ex.d = d; ex.batch = d.exam.batch; drawExam();
}
function drawExam() {
  const box = document.getElementById('exmain'), { exam: e, batch: b, students, marks } = ex.d, own = true, ro = false; // every role has full access (owner's decision)
  const merged = marks.filter((m) => !(`${m.s}:${m.p}` in ex.draft)).concat(Object.entries(ex.draft).filter(([, v]) => v !== null).map(([k, v]) => { const [s, p] = k.split(':').map(Number); return { s, p, v: v === 'A' ? null : v, a: v === 'A' ? 1 : 0 }; }));
  const rows = exCalc(e.papers, students, merged), val = (v) => v === 'A' ? 'A' : v == null ? '' : exNum(v);
  box.innerHTML = `<section class="dcard exhead"><div class="phead"><h2>${esc(e.name)}</h2><button type="button" class="btn" id="exback">${t('exBack')}</button></div>
    <p class="muted">${t('exK')[e.kind]} · ${dmy(e.date)} · ${esc(b.program)} · ${esc(bName(b))}</p>
    ${e.locked ? `<p class="note">${own ? esc(t('exLockedO')(e.locked.by || '—', when(e.locked.at, true))) : t('exLockedT')}</p>` : ''}
    <div class="row exbtns">${ro ? '' : `<button type="button" class="btn" id="exedit"${e.locked ? ' disabled' : ''}>${t('exEdit')}</button>`}${own || !e.locked ? `<button type="button" class="btn" id="exlock">${t(e.locked ? 'exUnlock' : 'exLock')}</button>` : ''}
      <button type="button" class="btn" id="exsheet"${students.length ? '' : ' disabled'}>${t('exSheet')}</button><button type="button" class="btn p" id="excards"${students.length ? '' : ' disabled'}>${t('exCards')}</button>${user.role !== 'teacher' && students.length ? `<button type="button" class="btn" id="exsms">${t('exSms')}</button>` : ''}</div>
    <div id="exform"></div></section>
    <section class="dcard"><p class="muted">${ro ? '' : t('exMarkHint')}</p>${students.length ? `<div class="tw" tabindex="0"><table class="mtab"><thead><tr><th>${t('exRoll')}</th><th>${t('exStudent')}</th>
      ${e.papers.map((p) => `<th class="num">${esc(p.n)}<small>(${exNum(p.m)})</small></th>`).join('')}<th class="num">${t('exTotal')}</th><th class="num">${t('exMerit')}</th><th></th></tr></thead>
      <tbody>${rows.map((r, ri) => `<tr data-s="${r.s.id}"><td>${rollTxt(r.s.roll)}</td><td>${esc(r.s.name)}</td>${r.m.map((v, i) => `<td><input class="mk" data-p="${i}" inputmode="decimal" maxlength="6" value="${val(v)}"
        aria-label="${esc(r.s.name)} · ${esc(e.papers[i].n)}"${ro ? ' disabled' : ''}></td>`).join('')}<td class="num tot">${exFix(r.total)}</td>
        <td class="num rk">${r.rank ? exNum(r.rank) : `<span class="pill warn">${t('exInc')}</span>`}</td><td><button type="button" class="more" data-card="${ri}">${t('exCard')}</button></td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted">${t('exNoSt')}</p>`}
    <p class="err" id="exerr" role="alert"></p>${ro || !students.length ? '' : `<div class="row"><button type="button" class="btn p" id="exsave">${t('exSave')}</button></div>`}</section>`;
  document.getElementById('exback').onclick = () => { ex.exam = 0; ex.d = null; ex.draft = {}; show('exams'); };
  document.getElementById('exsheet').onclick = () => exPrint(exSheetHtml(e, b, rows));
  document.getElementById('excards').onclick = () => exPrint(rows.map((r) => exCardHtml(e, b, r)).join(''));
  document.getElementById('exsms')?.addEventListener('click', () => { smPre = { kind: 'result', eb: e.batch, exam: e.id, exams: null, mode: 'b' }; show('sms'); scrollTo(0, 0); });
  box.querySelector('.mtab')?.addEventListener('click', (ev) => { const c = ev.target.closest('[data-card]'); if (c) exPrint(exCardHtml(e, b, rows[Number(c.dataset.card)])); });
  const eb = document.getElementById('exedit');
  if (eb) eb.onclick = () => { ex.form = { kind: e.kind, name: e.name, date: e.date, papers: e.papers.map((p) => ({ ...p })) }; drawExForm(document.getElementById('exform'), [], true); };
  if (document.getElementById('exlock')) {
    document.getElementById('exlock').onclick = (ev) => busy(ev.currentTarget, async () => { const [s2] = await call('/api/exam/lock', { id: e.id, on: !e.locked }); if (s2 === 200) await loadExam(); });
  }
  if (ro || !students.length) return;
  const parse = (txt, max) => { const v = asc(txt.trim()).toUpperCase(); if (v === '') return null; if (v === 'A' || v === 'অ') return 'A';
    if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) > max) return undefined; return Number(v); };
  box.querySelector('.mtab').addEventListener('input', (ev) => { const inp = ev.target.closest('.mk'); if (!inp) return;
    const sId = Number(inp.closest('tr').dataset.s), p = Number(inp.dataset.p), v = parse(inp.value, e.papers[p].m);
    inp.setAttribute('aria-invalid', String(v === undefined)); if (v === undefined) return;
    const old = marks.find((m) => m.s === sId && m.p === p), was = old ? (old.a ? 'A' : old.v) : null;
    if (v === was) delete ex.draft[`${sId}:${p}`]; else ex.draft[`${sId}:${p}`] = v;
    const merged2 = marks.filter((m) => !(`${m.s}:${m.p}` in ex.draft)).concat(Object.entries(ex.draft).filter(([, x]) => x !== null).map(([k, x]) => { const [s, pp] = k.split(':').map(Number); return { s, p: pp, v: x === 'A' ? null : x, a: x === 'A' ? 1 : 0 }; }));
    exCalc(e.papers, students, merged2).forEach((r) => { const tr = box.querySelector(`tr[data-s="${r.s.id}"]`);
      tr.querySelector('.tot').textContent = exFix(r.total); tr.querySelector('.rk').innerHTML = r.rank ? exNum(r.rank) : `<span class="pill warn">${t('exInc')}</span>`; }); });
  document.getElementById('exsave').onclick = (ev) => { const er = document.getElementById('exerr'); er.textContent = '';
    const bad = [...box.querySelectorAll('.mk[aria-invalid=true]')];
    if (bad.length) { const inp = bad[0], s = students.find((x) => x.id === Number(inp.closest('tr').dataset.s)), p = e.papers[Number(inp.dataset.p)];
      er.textContent = t('eMark')(rollTxt(s.roll), p.n, exNum(p.m)); inp.focus(); return; }
    const list = Object.entries(ex.draft).map(([k, v]) => { const [s, p] = k.split(':').map(Number); return { s, p, v }; });
    if (!list.length) { er.textContent = t('exNoChange'); return; }
    busy(ev.currentTarget, async () => { const [s2, r] = await call('/api/exam/marks', { id: e.id, marks: list });
      if (s2 !== 200) { er.textContent = r.error === 'locked' ? t('eExLocked') : t('loadFail'); return; }
      ex.draft = {}; await loadExam(); soon(t('exSaved')); }); };
}

async function bindMonthly() {
  const box = document.getElementById('mcmain'), derr = document.getElementById('derr');
  if (!mc.month) mc.month = dhakaDay().slice(0, 7);
  try { const id = await exBatchPicker(box, mc.batch, (v) => { mc.batch = v; loadMonthly(); }); if (!id) return; mc.batch = id;
    document.getElementById('exslot').innerHTML = `<label>${t('mcMonth')}<input type="month" id="mcm" value="${mc.month}" max="${dhakaDay().slice(0, 7)}"></label>`;
    document.getElementById('mcm').onchange = (e) => { if (e.target.value) { mc.month = e.target.value; loadMonthly(); } };
    await loadMonthly();
  } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); }
}
async function loadMonthly() {
  const body = document.getElementById('exbody'), [st, d] = await call(`/api/exams/month?batch=${mc.batch}&month=${mc.month}`);
  if (st !== 200) { document.getElementById('derr').textContent = t('loadFail'); return; }
  const att = new Map(d.attendance.map((a) => [a.s, a])), per = d.exams.map((e) => ({ e, rows: exCalc(e.papers, d.students.filter((s) => s.adm_date <= e.date), d.marks.filter((m) => m.e === e.id)) }));
  const card = (s) => { const items = per.map(({ e, rows }) => ({ e, r: rows.find((x) => x.s.id === s.id) })).filter((x) => x.r), a = att.get(s.id);
    const table = `<table><tr><th>${t('mcExam')}</th><th class="num">${t('cFull')}</th><th class="num">${t('cGot')}</th><th class="num">${t('cPctW')}</th><th class="num">${t('exMerit')}</th></tr>
      ${items.map(({ e, r }) => `<tr><td>${esc(e.name)}<small> · ${dmy(e.date)}</small></td><td class="num">${exNum(r.max)}</td><td class="num">${exFix(r.total)}</td><td class="num">${r.pct == null ? '—' : exFix(r.pct)}</td><td class="num">${r.rank ? exNum(r.rank) : t('exInc')}</td></tr>`).join('')
        || `<tr><td colspan="5">${t('exNone')}</td></tr>`}
      <tr class="total"><td>${t('mcAtt')}</td><td colspan="4" class="num">${a ? t('mcAttV')(exNum(a.present), exNum(a.days)) : t('mcAttNone')}</td></tr></table>`;
    return exPage(`${t('mcTitle')} · ${monthName(mc.month)}`, exInfo(s, d.batch, [t('mcMonth'), monthName(mc.month)]), table); };
  const empty = !d.exams.length && !d.attendance.length;
  body.innerHTML = `<section class="dcard"><div class="phead"><h2>${monthName(mc.month)}</h2><button type="button" class="btn p" id="mcall"${empty || !d.students.length ? ' disabled' : ''}>${t('mcPrint')}</button></div>
    ${empty ? `<p class="muted">${t('mcNone')}</p>` : `<ol class="mclist">${d.students.map((s, i) => { const a = att.get(s.id);
      return `<li><span><b>${rollTxt(s.roll)} · ${esc(s.name)}</b><small>${per.map(({ e, rows }) => { const r = rows.find((x) => x.s.id === s.id); return r ? `${esc(e.name)}: ${r.rank ? `${t('exMerit')} ${exNum(r.rank)}` : t('exInc')}` : ''; }).filter(Boolean).join(' · ')}
        ${a ? ` · ${t('mcAttV')(exNum(a.present), exNum(a.days))}` : ''}</small></span><button type="button" class="more" data-i="${i}">${t('exCard')}</button></li>`; }).join('')}</ol>`}</section>`;
  document.getElementById('mcall').onclick = () => exPrint(d.students.map(card).join(''));
  body.querySelector('.mclist')?.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) exPrint(card(d.students[Number(b.dataset.i)])); });
}
Object.assign(BINDS, { exams: bindExams, monthly: bindMonthly });

// ---- Step 13a: notices on the A4 pad (owner and office write, teachers read; owner deletes). Title and body are typed straight on the pad. ----
Object.assign(T.bn, { ntTitle: 'নোটিশ', ntHint: 'A4 নোটিশ প্যাড। প্যাডের শিরোনাম আর লেখায় চাপ দিয়ে সরাসরি লিখুন। জরুরি নোটিশ নির্দিষ্ট ব্যাচের জন্য বাছা যায়।',
  ntHintT: 'একাডেমির নোটিশ। খুলে দেখুন বা প্রিন্ট করুন।', ntNew: '+ নতুন নোটিশ', ntNone: 'এখনো কোনো নোটিশ নেই।', ntOpen: 'খুলুন', ntBack: '← সব নোটিশ',
  ntK: { notice: 'নোটিশ', event: 'ইভেন্ট ঘোষণা' }, ntKind: 'প্যাডের ধরন', ntDate: 'তারিখ', ntUrgent: 'জরুরি নোটিশ', ntFor: 'কোন ব্যাচের জন্য (কিছু না বাছলে সবার জন্য)',
  ntSign: 'স্বাক্ষরকারী', ntSignPh: 'খালি রাখলে দুই পরিচালকের নাম', ntSave: 'সংরক্ষণ', ntPrint: 'প্রিন্ট', ntDel: 'মুছুন', ntDelSure: 'নিশ্চিত? আবার চাপুন',
  ntSaved: 'নোটিশ সংরক্ষণ হয়েছে ✓', ntRef: 'সূত্র', ntRefNew: 'সংরক্ষণের পর বসবে', ntTitlePh: 'নোটিশের শিরোনাম', ntBodyPh: 'এখানে নোটিশের লেখা লিখুন…',
  ntTo: 'প্রাপক', ntAll: 'সকল শিক্ষার্থী ও অভিভাবক', ntUrg: 'জরুরি', eNtTitle: 'শিরোনাম লিখুন।', eNtBody: 'নোটিশের লেখা দিন (৪০০০ অক্ষরের মধ্যে)।', eNtDate: 'সঠিক তারিখ দিন।' });
Object.assign(T.en, { ntTitle: 'Notices', ntHint: 'A4 notice pad. Tap the title and text on the pad and type. An urgent notice can name the batches it is for.',
  ntHintT: "The academy's notices. Open to read or print.", ntNew: '+ New notice', ntNone: 'No notices yet.', ntOpen: 'Open', ntBack: '← All notices',
  ntK: { notice: 'Notice', event: 'Event announcement' }, ntKind: 'Pad type', ntDate: 'Date', ntUrgent: 'Urgent notice', ntFor: 'For which batches (none = everyone)',
  ntSign: 'Signed by', ntSignPh: "Empty = the two directors' names", ntSave: 'Save', ntPrint: 'Print', ntDel: 'Delete', ntDelSure: 'Sure? Tap again',
  ntSaved: 'Notice saved ✓', ntRef: 'Ref', ntRefNew: 'given when saved', ntTitlePh: 'Notice title', ntBodyPh: 'Write the notice here…',
  ntTo: 'To', ntAll: 'All students and guardians', ntUrg: 'URGENT', eNtTitle: 'Write a title.', eNtBody: 'Write the notice (up to 4000 characters).', eNtDate: 'Give a valid date.' });
Object.assign(T.bn.acts, { notice_add: 'নোটিশ যোগ', notice_edit: 'নোটিশ বদল', notice_delete: 'নোটিশ মোছা' });
Object.assign(T.en.acts, { notice_add: 'Notice added', notice_edit: 'Notice changed', notice_delete: 'Notice deleted' });
const nt = { list: null, batches: [], edit: null };
const ntRef = (r) => `SRS/${lang === 'bn' ? 'নোটিশ' : 'Notice'}/${exNum(r[0])}/${exNum(String(r[1]).padStart(2, '0'))}`;
const ntCan = () => user.role !== 'teacher';
Object.assign(views, {
  notices: () => shell('notice', `<div class="no-print"><h1 id="h">${t('ntTitle')}</h1><p class="muted">${t(ntCan() ? 'ntHint' : 'ntHintT')}</p><p class="err" id="derr" role="alert"></p>
    <div id="ntmain"><div class="spin" aria-hidden="true"></div></div></div><div id="ntprint"></div>`),
});
Object.assign(PAGES, { notice: 'notices' });
Object.assign(ALLOW, { notices: ['owner', 'office', 'teacher'] });
const bLabel = (id) => { const b = nt.batches.find((x) => x.id === id); return b ? `${b.program} · ${bName(b)}` : ''; };

async function bindNotices() {
  const derr = document.getElementById('derr');
  try { const [[, l], [, b]] = await Promise.all([call('/api/notices'), call('/api/batches')]); nt.list = l.notices; nt.batches = b.batches; }
  catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen === 'notices') nt.edit ? drawNotice() : drawNoticeList();
}
function drawNoticeList() {
  const box = document.getElementById('ntmain');
  box.innerHTML = `${ntCan() ? `<div class="row"><button type="button" class="btn p" id="ntnew">${t('ntNew')}</button></div>` : ''}
    <section class="dcard ntlist">${nt.list.length ? nt.list.map((n, i) => `<div class="srow"><div class="sinfo"><b>${esc(n.title)}</b>
      <small>${ntRef(n.ref)} · ${dmy(n.date)} · ${t('ntK')[n.kind]}${n.batches.length ? ' · ' + n.batches.map((id) => esc(bLabel(id))).join(', ') : ''}</small>
      ${n.urgent ? `<span>${pill('bad', t('ntUrg'))}</span>` : ''}</div><div class="sact"><button type="button" class="btn" data-i="${i}">${t('ntOpen')}</button></div></div>`).join('')
      : `<p class="muted">${t('ntNone')}</p>`}</section>`;
  document.getElementById('ntnew')?.addEventListener('click', () => { nt.edit = { kind: 'notice', date: dhakaDay(), title: '', body: '', sign: '', urgent: false, batches: [] }; drawNotice(); scrollTo(0, 0); });
  box.querySelector('.ntlist').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; nt.edit = JSON.parse(JSON.stringify(nt.list[Number(b.dataset.i)])); drawNotice(); scrollTo(0, 0); };
}
function ntPad(n, edit) {
  const ce = edit ? ' contenteditable="plaintext-only" spellcheck="false"' : '';
  return `<div class="npad${n.urgent ? ' u' : ''}"><div class="ph"><b>SRS Academy</b><p>${EX_ADDR}</p></div><div class="bd">
    <div class="meta"><span>${t('ntRef')}: ${n.ref ? ntRef(n.ref) : `<i>${t('ntRefNew')}</i>`}</span><span>${t('ntDate')}: ${dmy(n.date)}</span></div>
    ${n.urgent ? `<div class="urg">${t('ntUrg')}</div>` : ''}<p class="to">${t('ntTo')}: ${n.urgent && n.batches.length ? n.batches.map((id) => esc(bLabel(id))).join(', ') : t('ntAll')}</p>
    <h2 class="nt-t" id="ntt"${ce} data-ph="${t('ntTitlePh')}" aria-label="${t('ntTitlePh')}" aria-describedby="ntt-e">${esc(n.title)}</h2><small class="ferr" id="ntt-e"></small>
    <div class="nt-b" id="ntb"${ce} data-ph="${t('ntBodyPh')}" aria-label="${t('ntBodyPh')}" aria-describedby="ntb-e">${esc(n.body)}</div><small class="ferr" id="ntb-e"></small></div>
    <div class="df">${(n.sign ? [[n.sign, '']] : DIRECTORS.map((d) => [d, t('rtDir')])).map(([a, b]) => `<div><b>${esc(a)}</b>${b}</div>`).join('')}</div>
    <div class="cr">Built in Thakurgaon · Supported by Thakurgaon IT</div></div>`;
}
function drawNotice() {
  const box = document.getElementById('ntmain'), n = nt.edit, can = ntCan();
  box.innerHTML = `<div class="ntwrap"><section class="dcard ntctl"><div class="phead"><h2>${n.id ? esc(n.title) : t('ntNew').replace('+ ', '')}</h2><button type="button" class="btn" id="ntback">${t('ntBack')}</button></div>
    ${can ? `<label>${t('ntKind')}<select id="ntkind">${Object.entries(t('ntK')).map(([k, v]) => opt(k, v, n.kind === k)).join('')}</select></label>
    <label>${t('ntDate')}<input type="date" id="ntdate" value="${n.date}" aria-describedby="ntd-e"><small class="ferr" id="ntd-e"></small></label>
    <label class="confirm"><input type="checkbox" id="nturg"${n.urgent ? ' checked' : ''}> ${t('ntUrgent')}</label>
    <fieldset id="ntbs"${n.urgent ? '' : ' hidden'}><legend>${t('ntFor')}</legend><div class="chips">${nt.batches.map((b) => `<label class="chip"><input type="checkbox" value="${b.id}"${n.batches.includes(b.id) ? ' checked' : ''}> ${esc(b.program)} · ${esc(bName(b))}</label>`).join('')}</div></fieldset>
    <label>${t('ntSign')}<input id="ntsign" maxlength="80" value="${esc(n.sign)}" placeholder="${t('ntSignPh')}"></label>
    <p class="err" id="nterr" role="alert"></p>` : ''}
    <div class="row ntbtns">${can ? `<button type="button" class="btn p" id="ntsave">${t('ntSave')}</button>` : ''}<button type="button" class="btn" id="ntpr">${t('ntPrint')}</button>${can && n.id ? `<button type="button" class="btn" id="ntsms">${t('smToSms')}</button>` : ''}
      ${user.role === 'owner' && n.id ? `<button type="button" class="btn bad" id="ntdel">${t('ntDel')}</button>` : ''}</div></section>
    <div class="ntpadbox" id="ntpad">${ntPad(n, can)}</div></div>`;
  const read = () => { if (!can) return; n.kind = document.getElementById('ntkind').value; n.date = document.getElementById('ntdate').value; n.sign = document.getElementById('ntsign').value.trim();
    n.urgent = document.getElementById('nturg').checked; n.batches = [...box.querySelectorAll('#ntbs input:checked')].map((x) => Number(x.value));
    n.title = document.getElementById('ntt').innerText.replace(/\s+/g, ' ').trim(); n.body = document.getElementById('ntb').innerText.replace(/\u00a0/g, ' ').trim(); };
  const repad = () => { read(); document.getElementById('ntpad').innerHTML = ntPad(n, can); };
  document.getElementById('ntback').onclick = () => { nt.edit = null; bindNotices(); };
  document.getElementById('ntsms')?.addEventListener('click', () => { smPre = { kind: 'notice', notice: n.id, pick: [...n.batches], mode: 'b' }; nt.edit = null; show('sms'); scrollTo(0, 0); });
  document.getElementById('ntpr').onclick = () => { read(); const pr = document.getElementById('ntprint'); pr.innerHTML = ntPad(n, false);
    // measure the pad at print width (190 mm); up to ~136 mm tall fits half an A4
    Object.assign(pr.style, { display: 'block', position: 'absolute', left: '-9999px', top: '0' }); const mm = pr.firstElementChild.offsetHeight / 3.7795;
    Object.assign(pr.style, { display: '', position: '', left: '', top: '' }); pr.firstElementChild.classList.toggle('half', mm <= 136);
    document.body.dataset.print = 'nt'; window.print(); };
  if (!can) return;
  ['ntkind', 'ntdate', 'ntsign'].forEach((id) => { document.getElementById(id).onchange = repad; });
  document.getElementById('nturg').onchange = (e) => { document.getElementById('ntbs').hidden = !e.target.checked; repad(); };
  document.getElementById('ntbs').onchange = repad;
  document.getElementById('ntsave').onclick = (e) => { read(); ['ntt-e', 'ntb-e', 'ntd-e', 'nterr'].forEach((id) => { document.getElementById(id).textContent = ''; });
    const fail = (id, k, focus) => { document.getElementById(id).textContent = t(k); document.getElementById(focus)?.focus(); };
    if (!n.title) return fail('ntt-e', 'eNtTitle', 'ntt'); if (!n.body || n.body.length > 4000) return fail('ntb-e', 'eNtBody', 'ntb'); if (!n.date) return fail('ntd-e', 'eNtDate', 'ntdate');
    busy(e.currentTarget, async () => { const [st, r] = await call('/api/notice/save', { id: n.id, kind: n.kind, date: n.date, title: n.title, body: n.body, sign: n.sign, urgent: n.urgent, batches: n.batches });
      if (st !== 200) { const k = { title: ['ntt-e', 'eNtTitle'], body: ['ntb-e', 'eNtBody'], date: ['ntd-e', 'eNtDate'] }[r.field]; if (k) fail(k[0], k[1]); else document.getElementById('nterr').textContent = t('loadFail'); return; }
      if (!n.id) { n.id = r.id; n.ref = r.ref; } soon(t('ntSaved')); const [, l] = await call('/api/notices'); nt.list = l.notices; drawNotice(); }); };
  const del = document.getElementById('ntdel');
  if (del) del.onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('ntDelSure'); b.classList.add('sure'); return; }
    busy(b, async () => { const [st] = await call('/api/notice/delete', { id: n.id }); if (st === 200) { nt.edit = null; bindNotices(); } }); };
}
Object.assign(BINDS, { notices: bindNotices });



// ---- Step 10: fees (টাকা নিন), receipts, expenses (বিল), accounts (আয়-খরচ). The server computes every amount; this only shows and sends. ----
Object.assign(T.bn, { fHint: 'মাস বেছে ব্যাচ খুলুন, অথবা যেকোনো শিক্ষার্থী খুঁজুন।', fMonth: 'মাস', fFind: 'নাম, রোল, ফোন বা SRS ID', fFee: (v) => `মাসিক ফি ${v}`, fNoFee: 'ফি ঠিক করা হয়নি',
  fs: { paid: 'পরিশোধ', partial: 'আংশিক', due: 'বকেয়া', waived: 'মওকুফ', nofee: 'ফি নেই' }, fAll: 'সব', fOpen: 'তালিকা', fBack: '← সব ব্যাচ', fBackB: '← তালিকা',
  fBal: (v) => `মোট বকেয়া ${v}`, fNoDue: 'বকেয়া নেই', fTake: 'টাকা নিন', fSetFee: 'ফি ঠিক করুন', fFrom: 'কোন মাস থেকে', fAmt: 'টাকা (৳)', fSave: 'সংরক্ষণ',
  fFeeHint: 'নতুন ফি বাছাই করা মাস থেকে ধরা হবে। আগের মাসগুলো আগের ফি-তেই থাকবে।', fOwn: 'এই শিক্ষার্থীর নিজস্ব ফি', fOwnNow: (v) => `নিজস্ব ফি ${v}`, fOwnOff: 'ব্যাচের ফি-তে ফেরান',
  fMonths: 'মাসভিত্তিক হিসাব', fAhead: 'অগ্রিম নেওয়া যাবে', fMethod: 'পদ্ধতি', fm: { cash: 'নগদ', bank: 'ব্যাংক' }, fBankHint: 'বিকাশ / নগদ (মোবাইল) হলে "ব্যাংক" বাছুন।',
  fNote: 'নোট (ঐচ্ছিক)', fCovers: 'এই টাকায় শোধ হবে:', fAdv: 'অগ্রিম', fPay: 'টাকা নিন ও রসিদ', fPaid: (n) => `রসিদ ${n} তৈরি হয়েছে ✓`, fPrint: 'রসিদ প্রিন্ট',
  fReceipts: 'রসিদের ইতিহাস', fNoRc: 'কোনো রসিদ নেই।', fVoid: 'বাতিল', fVoided: 'বাতিল', fWaive: 'মওকুফ', fUnwaive: 'মওকুফ ফেরান', fReason: 'কারণ', fReasonPh: 'যেমন: বৃত্তি / ভুল এন্ট্রি',
  fAdmFee: 'ভর্তি ফি', eAmt: 'সঠিক টাকার পরিমাণ লিখুন।', eMax: (v) => `সর্বোচ্চ ${v} নেওয়া যাবে (বকেয়া + ১২ মাস অগ্রিম)।`, eChanged: 'এর মধ্যে হিসাব বদলেছে। আবার দেখে নিন।',
  eReason3: 'কারণ লিখুন (অন্তত ৩ অক্ষর)।', eMonth: 'সঠিক মাস দিন।', eSetFee: 'আগে মাসিক ফি ঠিক করুন (মালিক)।', fNoSt: 'কাউকে পাওয়া যায়নি।',
  rHint: 'রসিদ নম্বর, নাম বা SRS ID দিয়ে খুঁজুন। বেছে নিয়ে একসাথে প্রিন্ট করুন।', rFrom: 'তারিখ থেকে', rTo: 'তারিখ পর্যন্ত', rFind: 'খুঁজুন', rPer: 'প্রতি A4 পাতায়',
  rSel: (n) => `${n}টি বাছাই করা`, rPrint: 'প্রিন্ট', rNone: 'কোনো রসিদ মেলেনি।', rQ: 'খুঁজুন', rPrev: 'প্রিন্টের আগে দেখুন', rPick: 'প্রিন্ট করতে তালিকা থেকে রসিদ বাছুন।',
  rTitle: 'টাকা প্রাপ্তির রসিদ', rNo: 'রসিদ নং', rDate: 'তারিখ', rName: 'নাম', rCls: 'শ্রেণি / ব্যাচ', rFor: 'বিবরণ', rTot: 'মোট', rBy: 'গ্রহণকারী', rSign: 'কর্তৃপক্ষের স্বাক্ষর',
  rVoidMark: 'বাতিল', rMonthFee: (m) => `মাসিক ফি · ${m}`,
  xHint: 'খরচের বিল জমা দিন। মালিক অনুমোদন দিলে তবেই হিসাবে যোগ হবে।', xHintO: 'আপনার যোগ করা খরচ সঙ্গে সঙ্গে হিসাবে যোগ হয়। অফিসের বিল এখানে অনুমোদন দিন।',
  xNew: 'নতুন খরচ / বিল', xCat: 'খাত', xTitle: 'বিবরণ', xDate: 'বিলের তারিখ', xAdd: 'জমা দিন', xAddO: 'খরচ যোগ করুন', xOk: 'বিল জমা হয়েছে ✓ অনুমোদনের অপেক্ষায়', xOkO: 'খরচ যোগ হয়েছে ✓',
  xc: { salary: 'শিক্ষক বেতন (স্থায়ী)', guest: 'শিক্ষক সম্মানী (অতিথি)', rent: 'ভাড়া', utility: 'বিদ্যুৎ / পানি / ইন্টারনেট', print: 'প্রিন্টিং', office: 'অফিস খরচ', other: 'অন্যান্য' },
  xs: { pending: 'অপেক্ষায়', approved: 'অনুমোদিত', rejected: 'বাতিল' }, xList: 'বিলের তালিকা', xNone: 'কোনো বিল নেই।', xApprove: 'অনুমোদন', xReject: 'বাতিল', xNoteR: 'বাতিলের কারণ',
  eTitle: 'বিবরণ লিখুন।', eCat: 'খাত বাছুন।', eBillDate: 'আজ বা গত এক বছরের মধ্যের তারিখ দিন।',
  aHintF: 'মাস বেছে দেখুন। আয় = রসিদ (বাতিল বাদে), খরচ = অনুমোদিত বিল।', aCash: 'ক্যাশ ব্যালান্স', aBank: 'ব্যাংক ব্যালান্স', aIn: 'এই মাসের আয়', aOut: 'এই মাসের খরচ', aNet: 'নিট',
  aInSub: (f, a) => `মাসিক ফি ${f} · ভর্তি ${a}`, aPend: (n, v) => `${n}টি বিল অনুমোদনের অপেক্ষায় (${v})`, aBills: 'খরচ / বিল', aByCat: 'খাতভিত্তিক খরচ', aNoOut: 'এই মাসে কোনো খরচ নেই।',
  aBatch: 'ব্যাচভিত্তিক আদায় ও বকেয়া', aLedger: 'ক্যাশ ও ব্যাংক খাতা', aNoLed: 'এই মাসে কোনো লেনদেন নেই।', aCol: 'আদায়', aDueAmt: 'বকেয়া', aAllTime: 'সব সময়ের হিসাব', lFee: 'মাসিক ফি' });
Object.assign(T.en, { fHint: 'Pick a month and open a batch, or search any student.', fMonth: 'Month', fFind: 'Name, roll, phone or SRS ID', fFee: (v) => `Monthly fee ${v}`, fNoFee: 'Fee not set',
  fs: { paid: 'Paid', partial: 'Partial', due: 'Due', waived: 'Waived', nofee: 'No fee' }, fAll: 'All', fOpen: 'List', fBack: '← All batches', fBackB: '← List',
  fBal: (v) => `Total due ${v}`, fNoDue: 'No dues', fTake: 'Take payment', fSetFee: 'Set fee', fFrom: 'From month', fAmt: 'Amount (৳)', fSave: 'Save',
  fFeeHint: 'The new fee counts from the chosen month. Earlier months keep the old fee.', fOwn: "This student's own fee", fOwnNow: (v) => `Own fee ${v}`, fOwnOff: 'Back to batch fee',
  fMonths: 'Month by month', fAhead: 'Can be paid in advance', fMethod: 'Method', fm: { cash: 'Cash', bank: 'Bank' }, fBankHint: 'For bKash / Nagad (mobile) choose "Bank".',
  fNote: 'Note (optional)', fCovers: 'This payment covers:', fAdv: 'advance', fPay: 'Take payment & receipt', fPaid: (n) => `Receipt ${n} created ✓`, fPrint: 'Print receipt',
  fReceipts: 'Receipt history', fNoRc: 'No receipts.', fVoid: 'Void', fVoided: 'Void', fWaive: 'Waive', fUnwaive: 'Undo waiver', fReason: 'Reason', fReasonPh: 'e.g. scholarship / wrong entry',
  fAdmFee: 'Admission fee', eAmt: 'Enter a valid amount.', eMax: (v) => `At most ${v} (dues + 12 months ahead).`, eChanged: 'The account changed meanwhile. Please check again.',
  eReason3: 'Write a reason (3+ characters).', eMonth: 'Pick a valid month.', eSetFee: 'Set the monthly fee first (owner).', fNoSt: 'No one found.',
  rHint: 'Search by receipt no, name or SRS ID. Select and print together.', rFrom: 'From date', rTo: 'To date', rFind: 'Search', rPer: 'Per A4 page',
  rSel: (n) => `${n} selected`, rPrint: 'Print', rNone: 'No receipts found.', rQ: 'Search', rPrev: 'Print preview', rPick: 'Select receipts from the list to print.',
  rTitle: 'Money Receipt', rNo: 'Receipt no', rDate: 'Date', rName: 'Name', rCls: 'Class / batch', rFor: 'Details', rTot: 'Total', rBy: 'Received by', rSign: 'Signature of Authority',
  rVoidMark: 'VOID', rMonthFee: (m) => `Monthly fee · ${m}`,
  xHint: 'Submit expense bills. They count only after the owner approves.', xHintO: 'Expenses you add count at once. Approve office bills here.',
  xNew: 'New expense / bill', xCat: 'Category', xTitle: 'Details', xDate: 'Bill date', xAdd: 'Submit', xAddO: 'Add expense', xOk: 'Bill submitted ✓ waiting for approval', xOkO: 'Expense added ✓',
  xc: { salary: 'Teacher pay (permanent)', guest: 'Teacher honorarium (guest)', rent: 'Rent', utility: 'Electricity / water / internet', print: 'Printing', office: 'Office costs', other: 'Other' },
  xs: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }, xList: 'Bills', xNone: 'No bills.', xApprove: 'Approve', xReject: 'Reject', xNoteR: 'Reason to reject',
  eTitle: 'Write the details.', eCat: 'Choose a category.', eBillDate: 'Use today or a date within the last year.',
  aHintF: 'Pick a month. Income = receipts (not void), expenses = approved bills.', aCash: 'Cash balance', aBank: 'Bank balance', aIn: "This month's income", aOut: "This month's expenses", aNet: 'Net',
  aInSub: (f, a) => `Fees ${f} · admission ${a}`, aPend: (n, v) => `${n} bills waiting for approval (${v})`, aBills: 'Expenses / bills', aByCat: 'Expenses by category', aNoOut: 'No expenses this month.',
  aBatch: 'Collected and due by batch', aLedger: 'Cash & bank ledger', aNoLed: 'No entries this month.', aCol: 'Collected', aDueAmt: 'Due', aAllTime: 'All time', lFee: 'Monthly fee' });

const sTk = (v) => (v < 0 ? '−' : '') + tk(Math.abs(v));
const thisMonth = () => dhakaDay().slice(0, 7);
const monthName = (m, short) => new Intl.DateTimeFormat(t('locale'), { month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(m + '-01T00:00:00Z'));
const FS_TONE = { paid: 'ok', partial: 'owner', due: 'bad', waived: 'teacher', nofee: '' };
const fsPill = (s) => pill(FS_TONE[s], t('fs')[s]);
const errMsg = (st, r) => r.error === 'too_much' ? t('eMax')(tk(r.max)) : r.error === 'changed' ? t('eChanged') : r.field === 'amount' ? t('eAmt') : r.field === 'reason' ? t('eReason3')
  : r.field === 'month' || r.field === 'from' ? t('eMonth') : r.field === 'title' ? t('eTitle') : r.field === 'category' ? t('eCat') : r.field === 'bill_date' ? t('eBillDate') : t(errText(st, r));
const fee = { month: '', batch: 0, student: 0, filter: '', paid: null };
const busy = async (btn, fn) => { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); try { await fn(); } catch (x) { if (x instanceof TypeError && !navigator.onLine) soon(t('offline')); else if (x !== 0) throw x; } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); } };
const isOwner = () => user.role === 'owner';
const feeForm = (id, from) => `<form class="ffee" id="${id}" hidden novalidate><label>${t('fAmt')}<input name="amount" inputmode="decimal" maxlength="9" required></label>
  <label>${t('fFrom')}<input type="month" name="from" value="${from}" required></label><button class="btn p">${t('fSave')}</button><p class="muted">${t('fFeeHint')}</p><p class="err" role="alert"></p></form>`;

Object.assign(views, {
  fees: () => shell('collect', `<h1 id="h">${t('nav').collect}</h1><p class="muted">${t('fHint')}</p><p class="err" id="derr" role="alert"></p><div id="fmain"><div class="spin" aria-hidden="true"></div></div>`),
  receipts: () => shell('receipts', `<div class="no-print"><h1 id="h">${t('nav').receipts}</h1><p class="muted">${t('rHint')}</p><p class="err" id="derr" role="alert"></p>
    <form class="dcard rfind" id="rfind"><label>${t('rQ')}<input type="search" name="q" maxlength="40" placeholder="${t('fFind')}"></label>
     <label>${t('rFrom')}<input type="date" name="from"></label><label>${t('rTo')}<input type="date" name="to"></label><button class="btn p">${t('rFind')}</button></form>
    <div class="dcard"><div id="rlist"><div class="spin" aria-hidden="true"></div></div>
     <div class="row rbar"><label>${t('rPer')} <select id="rper">${[1, 2, 4].map((n) => opt(n, num(n), n === 2)).join('')}</select></label><span id="rsel" class="muted"></span><button type="button" class="btn p" id="rgo" disabled>${t('rPrint')}</button></div></div></div>
    <h2 class="sec no-print">${t('rPrev')}</h2><div id="rprint"></div>`),
  bills: () => shell(isOwner() ? 'finance' : 'bills', `<h1 id="h">${t('nav').bills}</h1><p class="muted">${t(isOwner() ? 'xHintO' : 'xHint')}</p><p class="err" id="derr" role="alert"></p>
    <form class="dcard xform" id="xform" novalidate><h2>${t('xNew')}</h2><div class="frow">
     <label>${t('xCat')}<select name="category" required><option value=""></option>${Object.entries(t('xc')).map(([k, v]) => opt(k, v)).join('')}</select></label>
     <label>${t('xTitle')}<input name="title" maxlength="100" required></label><label>${t('fAmt')}<input name="amount" inputmode="decimal" maxlength="10" required></label>
     <label>${t('xDate')}<input type="date" name="bill_date" value="${dhakaDay()}" max="${dhakaDay()}" required></label>
     <fieldset class="fmeth"><legend>${t('fMethod')}</legend>${Object.entries(t('fm')).map(([k, v], i) => `<label><input type="radio" name="method" value="${k}"${i ? '' : ' checked'}> ${v}</label>`).join('')}</fieldset>
     <label>${t('fNote')}<input name="note" maxlength="200"></label></div><p class="err" id="xerr" role="alert"></p><button class="btn p">${t(isOwner() ? 'xAddO' : 'xAdd')}</button></form>
    <section class="dcard"><h2>${t('xList')}</h2><div id="xlist"><div class="spin" aria-hidden="true"></div></div></section>`),
  accounts: () => shell('finance', `<div class="phead"><h1 id="h">${t('nav').finance}</h1><button type="button" class="btn" data-go="bills">${t('aBills')}</button></div><p class="muted">${t('aHintF')}</p>
    <p class="err" id="derr" role="alert"></p><label class="adate">${t('fMonth')}<input type="month" id="amonth" max="${thisMonth()}"></label><div id="acmain"><div class="spin" aria-hidden="true"></div></div>`),
});
Object.assign(PAGES, { collect: 'fees', receipts: 'receipts', bills: 'bills', finance: 'accounts' });
Object.assign(ALLOW, { fees: ['owner', 'office'], receipts: ['owner', 'office'], bills: ['owner', 'office'], accounts: ['owner'] });

// --- টাকা নিন ---
async function bindFees() {
  if (!fee.month) fee.month = thisMonth();
  if (fee.student) return drawStudent();
  return fee.batch ? drawFeeBatch() : drawFeeHome();
}
async function drawFeeHome() {
  const box = document.getElementById('fmain'), derr = document.getElementById('derr');
  let d; try { const [st, r] = await call('/api/fees?month=' + fee.month); if (st !== 200) { fee.month = thisMonth(); derr.textContent = t('eMonth'); return; } d = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'fees' || fee.batch || fee.student) return;
  box.innerHTML = `<div class="ftools"><label class="adate">${t('fMonth')}<input type="month" id="fmonth" value="${fee.month}" max="${addMonth(thisMonth(), 12)}"></label>
    <div class="ffind"><input type="search" id="ffind" maxlength="40" placeholder="${t('fFind')}" aria-label="${t('fFind')}"><ul class="fhits" id="fhits" hidden></ul></div></div>
    <section class="dcard">${d.batches.map((b) => `<div class="srow" data-b="${b.id}"><div class="sinfo"><b>${esc(b.program)} · ${esc(bName(b))}</b>
      <small>${b.fee ? t('fFee')(tk(b.fee)) : t('fNoFee')} · ${t('bN')(num(b.n))}</small><span>${['paid', 'partial', 'due', 'waived'].filter((k) => b[k] || k !== 'waived').map((k) => pill(FS_TONE[k], `${t('fs')[k]} ${num(b[k])}`)).join('')}</span>
      ${b.collected || b.dueAmt ? `<small>${t('aCol')} ${tk(b.collected)} · ${t('aDueAmt')} ${tk(b.dueAmt)}</small>` : ''}</div>
      <div class="sact"><button type="button" class="btn p">${t('fOpen')}</button></div></div>`).join('') || `<p class="muted">${t('bNone')}</p>`}</section>`;
  document.getElementById('fmonth').onchange = (e) => { if (e.target.value) { fee.month = e.target.value; derr.textContent = ''; drawFeeHome(); } };
  box.querySelector('.dcard').onclick = (e) => { const r = e.target.closest('[data-b]'); if (r) { fee.batch = Number(r.dataset.b); fee.filter = ''; drawFeeBatch(); scrollTo(0, 0); } };
  const q = document.getElementById('ffind'), hits = document.getElementById('fhits'); let tm;
  q.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { const v = q.value.trim();
    if (!v) { hits.hidden = true; return; }
    try { const [, r] = await call('/api/fees/find?q=' + encodeURIComponent(v)); if (q.value.trim() !== v) return;
      hits.innerHTML = r.students.length ? r.students.map((s) => `<li><button type="button" data-s="${s.id}"><b>${esc(s.name)}</b><small>${esc(s.sid)} · ${esc(s.program)} · ${esc(bName({ class: s.class, name: s.batch }))}</small></button></li>`).join('')
        : `<li class="muted">${t('fNoSt')}</li>`; hits.hidden = false;
    } catch {} }, 250); };
  hits.onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { fee.student = Number(b.dataset.s); fee.from = 'home'; drawStudent(); scrollTo(0, 0); } };
}
const addMonth = (m, n) => { const x = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(x / 12)}-${String((x % 12) + 1).padStart(2, '0')}`; };
async function drawFeeBatch() {
  const box = document.getElementById('fmain'), derr = document.getElementById('derr');
  let d; try { const [st, r] = await call(`/api/fees/batch?batch=${fee.batch}&month=${fee.month}`); if (st !== 200) { fee.batch = 0; return drawFeeHome(); } d = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'fees' || fee.student) return;
  const own = isOwner(), cnt = (k) => d.students.filter((s) => s.status === k).length;
  box.innerHTML = `<div class="dcard"><div class="phead"><h2>${esc(d.batch.program)} · ${esc(bName(d.batch))}</h2><button type="button" class="btn" id="fback">${t('fBack')}</button></div>
    <p class="muted">${monthName(fee.month)} · ${d.batch.fee ? t('fFee')(tk(d.batch.fee)) : t('fNoFee')} ${own ? `<button type="button" class="more" id="fset" aria-expanded="false">${t('fSetFee')}</button>` : ''}</p>
    ${own ? feeForm('bfee', d.batch.fee ? thisMonth() : fee.month) : ''}
    <div class="ftools"><input type="search" id="fq" maxlength="40" placeholder="${t('bFind')}" aria-label="${t('bFind')}">
    <div class="row fchips" role="group">${['', 'due', 'partial', 'paid'].map((k) => `<button type="button" class="btn" data-f="${k}" aria-pressed="${fee.filter === k}">${k ? `${t('fs')[k]} ${num(cnt(k))}` : `${t('fAll')} ${num(d.students.length)}`}</button>`).join('')}</div></div>
    <ol class="flist">${d.students.map((s) => `<li data-s="${s.id}" data-st="${s.status}" data-q="${esc([s.roll, rollTxt(s.roll), s.name, s.sid].join(' ').toLowerCase())}"><button type="button">
      <b>${rollTxt(s.roll)}</b><span>${esc(s.name)}<small>${esc(s.sid)}</small></span><em>${fsPill(s.status)}<small>${s.balance ? t('fBal')(tk(s.balance)) : t('fNoDue')}</small></em></button></li>`).join('')}</ol>
    <p class="muted" id="fnone" hidden>${d.students.length ? t('noMatch') : t('bEmpty')}</p></div>`;
  document.getElementById('fback').onclick = () => { fee.batch = 0; drawFeeHome(); };
  const q = document.getElementById('fq'), apply = () => { const v = q.value.trim().toLowerCase(); let n = 0;
    box.querySelectorAll('.flist li').forEach((li) => { const hit = (!v || li.dataset.q.includes(v)) && (!fee.filter || li.dataset.st === fee.filter); li.hidden = !hit; n += hit; });
    document.getElementById('fnone').hidden = n > 0; };
  q.oninput = apply; apply();
  box.querySelector('.fchips').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; fee.filter = b.dataset.f;
    box.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); apply(); };
  box.querySelector('.flist').onclick = (e) => { const li = e.target.closest('[data-s]'); if (li) { fee.student = Number(li.dataset.s); fee.from = 'batch'; drawStudent(); scrollTo(0, 0); } };
  if (own) bindFeeForm('fset', 'bfee', (v) => ({ batch: fee.batch, ...v }), drawFeeBatch);
}
function bindFeeForm(btnId, formId, body, after, extra) {
  const btn = document.getElementById(btnId), f = document.getElementById(formId); if (!btn || !f) return;
  btn.onclick = () => { f.hidden = !f.hidden; btn.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) f.amount.focus(); };
  const err = f.querySelector('.err');
  const send = async (amount, b) => busy(b, async () => {
    const [st, r] = await call('/api/fees/rate', body({ from: f.from.value, amount }));
    if (st === 200) { dashData = null; soon(t('fSave') + ' ✓'); after(); } else err.textContent = errMsg(st, r);
  });
  f.onsubmit = (e) => { e.preventDefault(); const v = asc(f.amount.value.trim()); if (!/^\d+(\.\d{1,2})?$/.test(v)) { err.textContent = t('eAmt'); return; } send(Number(v), f.querySelector('.btn.p')); };
  if (extra) { const x = document.getElementById(extra); if (x) x.onclick = () => send(null, x); }
}

async function drawStudent() {
  const box = document.getElementById('fmain'), derr = document.getElementById('derr');
  let d; try { const [st, r] = await call('/api/fees/student?id=' + fee.student); if (st !== 200) { fee.student = 0; return bindFees(); } d = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'fees') return;
  const s = d.student, own = isOwner(), cur = thisMonth(), st = (x) => x.waived ? 'waived' : !x.fee && !x.paid ? 'nofee' : x.paid >= x.fee ? 'paid' : x.paid ? 'partial' : 'due';
  const dueMonths = [...d.months.filter((x) => x.due), ...d.ahead];
  const mrow = (x) => `<li data-m="${x.m}" class="${x.m > cur ? 'adv' : ''}"><span><b>${monthName(x.m, true)}</b><small>${x.fee ? tk(x.fee) : '—'}${x.paid ? ` · ${t('fs').paid} ${tk(x.paid)}` : ''}${x.waived && x.reason ? ` · ${esc(x.reason)}` : ''}</small></span>
    ${x.m > cur && !x.paid ? '' : fsPill(st(x))}${own && x.m <= addMonth(cur, 12) && (x.waived || x.due) ? `<button type="button" class="more" data-w="${x.waived ? 0 : 1}">${t(x.waived ? 'fUnwaive' : 'fWaive')}</button>` : ''}</li>`;
  box.innerHTML = `<div class="dcard fst"><div class="phead"><h2>${esc(s.name)}</h2><button type="button" class="btn" id="fback">${t(fee.from === 'batch' ? 'fBackB' : 'fBack')}</button></div>
    <p class="muted">${esc(s.sid)} · ${t('roll')} ${rollTxt(s.roll)} · ${esc(s.batch.program)} · ${esc(bName(s.batch))}</p>
    <p class="fbig ${d.balance ? 'bad' : 'ok'}">${d.balance ? t('fBal')(tk(d.balance)) : t('fNoDue')}</p>
    <p class="muted">${s.fee ? t('fFee')(tk(s.fee)) : t('fNoFee')}${s.own != null ? ' · ' + t('fOwnNow')(tk(s.own)) : ''}
     ${own ? `<button type="button" class="more" id="oset" aria-expanded="false">${t('fOwn')}</button>` : ''}</p>
    ${own ? feeForm('ofee', cur).replace('</form>', s.own != null ? `<button type="button" class="btn" id="ooff">${t('fOwnOff')}</button></form>` : '</form>') : ''}
    <p class="note" id="fdone" hidden></p>
    <form class="fpay" id="fpay" novalidate><label>${t('fAmt')}<input name="amount" inputmode="decimal" maxlength="9" value="${d.balance || s.fee || ''}" required></label>
     <fieldset class="fmeth"><legend>${t('fMethod')}</legend>${Object.entries(t('fm')).map(([k, v], i) => `<label><input type="radio" name="method" value="${k}"${i ? '' : ' checked'}> ${v}</label>`).join('')}<small class="muted">${t('fBankHint')}</small></fieldset>
     <label>${t('fNote')}<input name="note" maxlength="120"></label><p class="fcov" id="fcov" aria-live="polite"></p><p class="err" id="perr" role="alert"></p>
     <button class="btn p">${t('fPay')}</button></form>
    <details class="fmon" open><summary>${t('fMonths')}</summary><ol class="mlist">${d.months.slice().reverse().map(mrow).join('')}</ol>
     ${d.ahead.length ? `<p class="muted">${t('fAhead')}</p><ol class="mlist">${d.ahead.slice(0, 3).map(mrow).join('')}</ol>` : ''}</details>
    <div class="wform" id="wform" hidden><label>${t('fReason')} <span id="wm"></span><input id="wreason" maxlength="200" placeholder="${t('fReasonPh')}"></label><p class="err" role="alert"></p>
     <div class="row"><button type="button" class="btn p" id="wgo">${t('fSave')}</button></div></div></div>
    <section class="dcard"><h2>${t('fReceipts')}</h2>${d.receipts.length ? `<ol class="rclist">${d.receipts.map((r) => `<li data-r="${r.id}"><span><b>${esc(r.no)}</b>
      <small>${dmy(r.paid_on)} · ${r.kind === 'admission' ? t('fAdmFee') : t('fm')[r.method]} · ${esc(r.by || '—')}${r.void_at ? ` · ${esc(r.void_reason)}` : ''}</small></span>
      <em>${tk(r.amount)}${r.void_at ? pill('bad', t('fVoided')) : ''}</em><div class="sact"><button type="button" class="btn" data-p>${t('rPrint')}</button>
      ${own && !r.void_at ? `<button type="button" class="btn bad" data-v>${t('fVoid')}</button>` : ''}</div></li>`).join('')}</ol>` : `<p class="muted">${t('fNoRc')}</p>`}
      <div class="wform" id="vform" hidden><label>${t('fReason')}<input id="vreason" maxlength="200" placeholder="${t('fReasonPh')}"></label><p class="err" role="alert"></p>
      <div class="row"><button type="button" class="btn bad" id="vgo" data-sure="1">${t('fVoid')}</button></div></div></section>`;
  document.getElementById('fback').onclick = () => { fee.student = 0; bindFees(); };
  if (own) bindFeeForm('oset', 'ofee', (v) => ({ student: s.id, ...v }), drawStudent, 'ooff');
  const f = document.getElementById('fpay'), cov = document.getElementById('fcov'), perr = document.getElementById('perr');
  const preview = () => { let left = Math.round(Number(asc(f.amount.value.trim())) * 100) || 0; const out = [];
    for (const x of dueMonths) { if (left <= 0) break; const a = Math.min(Math.round(x.due * 100), left); out.push(`${monthName(x.m, true)} ${tk(a / 100)}${a < x.due * 100 ? ` (${t('fs').partial})` : ''}${x.m > cur ? ` · ${t('fAdv')}` : ''}`); left -= a; }
    cov.textContent = out.length ? `${t('fCovers')} ${out.join(', ')}` : !dueMonths.length ? t('eSetFee') : ''; };
  f.amount.oninput = preview; preview();
  f.onsubmit = (e) => { e.preventDefault(); perr.textContent = ''; const v = asc(f.amount.value.trim());
    if (!/^\d+(\.\d{1,2})?$/.test(v) || !Number(v)) { perr.textContent = t('eAmt'); f.amount.focus(); return; }
    busy(f.querySelector('.btn.p'), async () => {
      const [code, r] = await call('/api/fees/pay', { student: s.id, amount: Number(v), method: f.method.value, note: f.note.value.trim(), ver: s.ver });
      if (code !== 200) { perr.textContent = errMsg(code, r); if (r.error === 'changed') setTimeout(drawStudent, 1200); return; }
      dashData = null; fee.paid = r; await drawStudent();
    }); };
  if (fee.paid) { const n = document.getElementById('fdone'), r = fee.paid; fee.paid = null;
    n.innerHTML = `${esc(t('fPaid')(r.no))} <button type="button" class="btn p" data-pr="${r.id}">${t('fPrint')}</button>`; n.hidden = false;
    n.querySelector('button').onclick = () => openReceipts([r.id]); }
  // waiver / void (owner): one small reason box each
  let wm = null; const wf = document.getElementById('wform');
  box.querySelector('.fmon').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; wm = { m: b.closest('li').dataset.m, on: b.dataset.w === '1' };
    document.getElementById('wm').textContent = `· ${monthName(wm.m, true)} · ${b.textContent}`; wf.hidden = false; b.closest('li').after(wf); document.getElementById('wreason').focus(); };
  document.getElementById('wgo').onclick = (e) => { const reason = document.getElementById('wreason').value.trim(), err = wf.querySelector('.err');
    if (reason.length < 3) { err.textContent = t('eReason3'); return; }
    busy(e.currentTarget, async () => { const [code, r] = await call('/api/fees/waive', { student: s.id, month: wm.m, on: wm.on, reason });
      if (code === 200) { dashData = null; drawStudent(); } else err.textContent = errMsg(code, r); }); };
  let vid = 0; const vf = document.getElementById('vform');
  const rl = box.parentNode.querySelector('.rclist');
  if (rl) rl.onclick = (e) => { const b = e.target.closest('button'), li = b && b.closest('[data-r]'); if (!li) return;
    if (b.hasAttribute('data-p')) return openReceipts([Number(li.dataset.r)]);
    if (b.hasAttribute('data-v')) { vid = Number(li.dataset.r); vf.hidden = false; li.after(vf); document.getElementById('vreason').focus(); } };
  document.getElementById('vgo').onclick = (e) => { const b = e.currentTarget, reason = document.getElementById('vreason').value.trim(), err = vf.querySelector('.err');
    if (reason.length < 3) { err.textContent = t('eReason3'); return; } if (!armed(b)) return;
    busy(b, async () => { const [code, r] = await call('/api/fees/void', { id: vid, reason }); if (code === 200) { dashData = null; drawStudent(); } else err.textContent = errMsg(code, r); }); };
}

// --- রসিদ খুঁজুন ও প্রিন্ট (1/2/4 per A4) ---
const rc = { pick: new Set(), list: [], q: '' };
function openReceipts(ids) { rc.pick = new Set(ids); show('receipts'); scrollTo(0, 0); }
async function bindReceipts() {
  const f = document.getElementById('rfind');
  f.onsubmit = (e) => { e.preventDefault(); loadReceipts(new URLSearchParams({ q: f.q.value.trim(), from: f.from.value, to: f.to.value })); };
  document.getElementById('rper').onchange = drawRprint;
  document.getElementById('rgo').onclick = () => { document.body.dataset.print = 'rc'; window.print(); };
  document.getElementById('rlist').onchange = (e) => { const c = e.target.closest('input[data-r]'); if (!c) return; const id = Number(c.dataset.r);
    c.checked ? rc.pick.add(id) : rc.pick.delete(id); drawRprint(); };
  await loadReceipts(new URLSearchParams());
}
async function loadReceipts(qs) {
  const box = document.getElementById('rlist'), derr = document.getElementById('derr');
  try { const [st, r] = await call('/api/receipts?' + qs); if (st !== 200) { derr.textContent = t('eDate'); return; } rc.list = r.receipts; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'receipts') return;
  if (!rc.pick.size && rc.list.length) rc.pick.add(rc.list[0].id); // show the newest receipt's print view at once
  box.innerHTML = rc.list.length ? `<ol class="rclist pick">${rc.list.map((r) => `<li><label><input type="checkbox" data-r="${r.id}"${rc.pick.has(r.id) ? ' checked' : ''}>
    <span><b>${esc(r.no)}</b><small>${esc(r.name)} · ${esc(r.sid)} · ${dmy(r.paid_on)} · ${r.kind === 'admission' ? t('fAdmFee') : t('fm')[r.method]}</small></span></label>
    <em>${tk(r.amount)}${r.void ? pill('bad', t('fVoided')) : ''}</em></li>`).join('')}</ol>` : `<p class="muted">${t('rNone')}</p>`;
  drawRprint();
}
let rcCache = new Map();
async function drawRprint() {
  const out = document.getElementById('rprint'), per = Number(document.getElementById('rper').value), ids = [...rc.pick];
  document.getElementById('rsel').textContent = ids.length ? t('rSel')(num(ids.length)) : '';
  document.getElementById('rgo').disabled = !ids.length;
  if (!ids.length) { out.innerHTML = `<p class="muted no-print">${t('rPick')}</p>`; return; }
  const need = ids.filter((id) => !rcCache.has(id));
  for (let i = 0; i < need.length; i += 40) {
    try { const [st, r] = await call('/api/receipt?ids=' + need.slice(i, i + 40).join(',')); if (st === 200) r.receipts.forEach((x) => rcCache.set(x.id, x)); } catch { return; }
  }
  const list = ids.map((id) => rcCache.get(id)).filter(Boolean), pages = [];
  for (let i = 0; i < list.length; i += per) pages.push(list.slice(i, i + per));
  out.innerHTML = pages.map((p) => `<div class="rpage p${per}">${p.map(receiptHtml).join('')}</div>`).join('');
}
function receiptHtml(r) {
  const head = `<header class="rhead"><span class="flogo">${LOGO}</span><div><strong>SRS Academy</strong><span>${ACAD.addr}</span><small>${ACAD.phone} · ${ACAD.email}</small></div></header>`;
  const lines = r.kind === 'admission' ? [[t('fAdmFee'), r.amount]] : r.lines.map((l) => [t('rMonthFee')(monthName(l.m)), l.amount]);
  return `<article class="rcpt${r.void_at ? ' void' : ''}" aria-label="${t('rTitle')} ${esc(r.no)}">${head}<h3>${t('rTitle')}</h3>
    <div class="rmeta"><span>${t('rNo')}: <b>${esc(r.no)}</b></span><span>${t('rDate')}: <b>${dmy(r.paid_on)}</b></span></div>
    <dl><dt>${t('rName')}</dt><dd>${esc(r.name_bn || r.name_en)}</dd><dt>SRS ID</dt><dd>${esc(r.sid)} · ${t('roll')} ${String(r.roll).padStart(3, '0')}</dd>
    <dt>${t('rCls')}</dt><dd>${esc([r.class ? clsName(r.class) : '', /নিয়মিত|regular/i.test(r.program) ? '' : r.program, r.batch].filter(Boolean).join(' · '))}</dd></dl>
    <table><thead><tr><th>${t('rFor')}</th><th>৳</th></tr></thead><tbody>${lines.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${taka(b)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th>${t('rTot')} (${t('fm')[r.method]})</th><th>${taka(r.amount)}</th></tr></tfoot></table>${r.note ? `<p class="rnote">${esc(r.note)}</p>` : ''}
    <div class="rsign"><span>${t('rBy')}: ${esc(r.by || '')}</span><span>${t('rSign')}</span></div>${r.void_at ? `<p class="rvoid">${t('rVoidMark')}<small>${esc(r.void_reason)}</small></p>` : ''}</article>`;
}

// --- খরচ / বিল ---
async function bindBills() {
  const f = document.getElementById('xform'), xerr = document.getElementById('xerr');
  f.onsubmit = (e) => { e.preventDefault(); xerr.textContent = ''; const v = asc(f.amount.value.trim());
    if (!f.category.value) { xerr.textContent = t('eCat'); return; } if (!f.title.value.trim()) { xerr.textContent = t('eTitle'); return; }
    if (!/^\d+(\.\d{1,2})?$/.test(v) || !Number(v)) { xerr.textContent = t('eAmt'); return; }
    busy(f.querySelector('.btn.p'), async () => {
      const [st, r] = await call('/api/expense', { category: f.category.value, title: f.title.value.trim(), amount: Number(v), method: f.method.value, bill_date: f.bill_date.value, note: f.note.value.trim() });
      if (st !== 200) { xerr.textContent = errMsg(st, r); return; }
      f.reset(); f.bill_date.value = dhakaDay(); soon(t(r.status === 'approved' ? 'xOkO' : 'xOk')); acData = null; loadBills();
    }); };
  loadBills();
}
async function loadBills() {
  const box = document.getElementById('xlist'), own = isOwner();
  let d; try { const [st, r] = await call('/api/expenses'); if (st !== 200) throw 1; d = r; } catch (x) { if (x !== 0) box.innerHTML = `<p class="err">${t('loadFail')}</p>`; return; }
  if (screen !== 'bills') return;
  const tone = { pending: 'warn', approved: 'ok', rejected: 'bad' };
  box.innerHTML = d.expenses.length ? d.expenses.map((x) => `<div class="srow" data-x="${x.id}"><div class="sinfo"><b>${esc(x.title)} · ${tk(x.amount)}</b>
    <small>#${x.id} · ${t('xc')[x.category]} · ${t('fm')[x.method]} · ${dmy(x.bill_date)} · ${esc(x.by || '—')}${x.note ? ' · ' + esc(x.note) : ''}</small>
    <span>${pill(tone[x.status], t('xs')[x.status])}${x.decided_by && x.status !== 'pending' ? `<small>${esc(x.decided_by)}${x.decision_note ? ' · ' + esc(x.decision_note) : ''}</small>` : ''}</span></div>
    ${own && x.status === 'pending' ? `<div class="sact"><button type="button" class="btn p" data-ok>${t('xApprove')}</button><button type="button" class="btn bad" data-no>${t('xReject')}</button></div>
    <div class="ren" hidden><input maxlength="200" placeholder="${t('xNoteR')}" aria-label="${t('xNoteR')}"><button type="button" class="btn bad" data-nogo>${t('xReject')}</button></div><p class="err" role="alert"></p>` : ''}</div>`).join('')
    : `<p class="muted">${t('xNone')}</p>`;
  box.onclick = (e) => { const b = e.target.closest('button'), row = b && b.closest('[data-x]'); if (!row) return; const err = row.querySelector('.err');
    if (b.hasAttribute('data-no')) { const r = row.querySelector('.ren'); r.hidden = false; r.querySelector('input').focus(); return; }
    const ok = b.hasAttribute('data-ok'), note = ok ? '' : row.querySelector('.ren input').value.trim();
    if (!ok && !b.hasAttribute('data-nogo')) return; if (!ok && note.length < 3) { err.textContent = t('eReason3'); return; }
    busy(b, async () => { const [st, r] = await call('/api/expense/decide', { id: Number(row.dataset.x), approve: ok, note }); if (st === 200) { acData = null; loadBills(); } else err.textContent = errMsg(st, r); }); };
}

// --- আয়-খরচ (owner) ---
let acData = null, acMonth = '';
async function bindAccounts() {
  if (!acMonth) acMonth = thisMonth();
  const m = document.getElementById('amonth'); m.value = acMonth;
  m.onchange = () => { if (m.value) { acMonth = m.value; acData = null; drawAccounts(); } };
  drawAccounts();
}
async function drawAccounts() {
  const box = document.getElementById('acmain'), derr = document.getElementById('derr');
  if (!acData || acData.month !== acMonth) {
    try { const [st, r] = await call('/api/accounts?month=' + acMonth); if (st !== 200) { derr.textContent = t('eMonth'); return; } acData = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  }
  if (screen !== 'accounts') return;
  const d = acData, card = (tone, icon, label, value, sub, bad) => `<div class="st ${tone}"><i>${ic(icon)}</i><small>${label}</small><b>${value}</b><em${bad ? ' class="bad"' : ''}>${sub}</em></div>`;
  box.innerHTML = `<div class="stats">${card('t1', 'money', t('aCash'), sTk(d.balance.cash), t('aAllTime'), d.balance.cash < 0)}${card('t2', 'db', t('aBank'), sTk(d.balance.bank), t('aAllTime'), d.balance.bank < 0)}
    ${card('t3', 'chart', t('aIn'), tk(d.inTotal), t('aInSub')(tk(d.income.fee), tk(d.income.admission)))}${card('t4', 'due', t('aOut'), tk(d.out), `${t('aNet')} ${sTk(d.net)}`, d.net < 0)}</div>
    ${d.pending.n ? `<p class="note warn"><button type="button" class="more" data-go="bills">${t('aPend')(num(d.pending.n), tk(d.pending.amount))} →</button></p>` : ''}
    <div class="grid2"><section class="dcard"><h2>${t('aByCat')}</h2>${Object.keys(d.expense).length ? `<ol class="clist">${Object.entries(d.expense).map(([k, v]) => `<li><span>${t('xc')[k] || esc(k)}</span><b>${tk(v)}</b></li>`).join('')}</ol>` : `<p class="muted">${t('aNoOut')}</p>`}</section>
    <section class="dcard"><h2>${t('aBatch')}</h2>${d.batches.map((b) => `<div class="srow"><div class="sinfo"><b>${esc(b.program)} · ${esc(bName(b))}</b>
      <span>${['paid', 'partial', 'due'].map((k) => pill(FS_TONE[k], `${t('fs')[k]} ${num(b[k])}`)).join('')}</span><small>${t('aCol')} ${tk(b.collected)} · ${t('aDueAmt')} ${tk(b.dueAmt)}</small></div></div>`).join('') || `<p class="muted">${t('bNone')}</p>`}</section></div>
    <section class="dcard"><h2>${t('aLedger')}</h2>${d.ledger.length ? `<ol class="ledger">${d.ledger.map((l) => `<li class="${l.dir}"><time>${dmy(l.d)}</time><span>${esc(l.what)}<small>${esc(l.ref)} · ${l.dir === 'in' ? (l.cat === 'admission' ? t('fAdmFee') : t('lFee')) : t('xc')[l.cat] || ''} · ${t('fm')[l.method]}</small></span>
      <b>${l.dir === 'in' ? '+' : '−'}${tk(l.amount)}</b></li>`).join('')}</ol>` : `<p class="muted">${t('aNoLed')}</p>`}</section>`;
  bindNav();
}
Object.assign(BINDS, { fees: bindFees, receipts: bindReceipts, bills: bindBills, accounts: bindAccounts });

// ---- Step 13b: reports. Money = owner; dues and student history = owner + office; attendance = all three. All read-only, each prints on A4. ----
Object.assign(T.bn.nav, { reports: 'রিপোর্ট' });
Object.assign(T.en.nav, { reports: 'Reports' });
Object.assign(T.bn, { rpHint: 'মাস, ব্যাচ বা শিক্ষার্থী বেছে রিপোর্ট দেখুন ও প্রিন্ট করুন।', rpT: { money: 'মাসিক আয়-খরচ', dues: 'বকেয়া তালিকা', att: 'হাজিরা রিপোর্ট', student: 'শিক্ষার্থীর ইতিহাস' },
  rpMonth: 'মাস', rpBatch: 'ব্যাচ', rpAllB: 'সব ব্যাচ', rpPick: 'ব্যাচ বাছুন', rpPrint: 'প্রিন্ট', rpIn: 'আয়', rpOut: 'খরচ (অনুমোদিত)', rpNet: 'নিট', rpFee: 'মাসিক ফি', rpAdm: 'ভর্তি ফি',
  rpCash: 'নগদ', rpBank: 'ব্যাংক', rpTotal: 'মোট', rpBal: 'এখনকার ব্যালান্স (সব সময়ের)', rpLedger: 'খাতা', rpDate: 'তারিখ', rpWhat: 'বিবরণ', rpRef: 'নং', rpAmt: 'টাকা',
  rpDueH: (m) => `${m} পর্যন্ত বকেয়া`, rpDueNone: 'কোনো বকেয়া নেই ✓', rpDueN: (n, a) => `${n} জন · মোট ${a}`, rpPhone: 'অভিভাবকের ফোন', rpMonths: 'মাস', rpFrom: 'যে মাস থেকে',
  rpAttNone: 'এই মাসে এই ব্যাচের হাজিরা নেওয়া হয়নি।', rpDays: (n) => `${n} দিন হাজিরা নেওয়া হয়েছে`, rpPct: 'উপস্থিতি %', rpKey: 'P = উপস্থিত, L = দেরি (উপস্থিত ধরা), A = অনুপস্থিত, ছুটি = ছুটি, — = নেওয়া হয়নি',
  rpFind: 'নাম, রোল, ফোন বা SRS ID', rpGo: 'খুঁজুন', rpNoFind: 'কাউকে পাওয়া যায়নি।', rpBack: '← অন্য শিক্ষার্থী', rpProfile: 'পরিচিতি', rpGuard: 'অভিভাবক', rpSchool: 'স্কুল/কলেজ', rpAdmD: 'ভর্তির তারিখ',
  rpFees: 'ফি — মাসভিত্তিক', rpBalance: 'এখন বকেয়া', rpRcpts: 'রসিদ', rpVoid: 'বাতিল', rpNoRc: 'কোনো রসিদ নেই।', rpAttM: 'হাজিরা — মাসভিত্তিক', rpNoAtt: 'এখনো হাজিরা নেই।',
  rpExams: 'পরীক্ষার ফল', rpExam: 'পরীক্ষা', rpNoEx: 'এখনো কোনো পরীক্ষা নেই।', rpGot: 'প্রাপ্ত', rpOf: 'পূর্ণ', rpMade: 'তৈরি', rpPaidC: 'পরিশোধ', rpDueC: 'বকেয়া' });
Object.assign(T.en, { rpHint: 'Pick a month, batch or student to see and print a report.', rpT: { money: 'Monthly income & expenses', dues: 'Dues list', att: 'Attendance report', student: 'Student history' },
  rpMonth: 'Month', rpBatch: 'Batch', rpAllB: 'All batches', rpPick: 'Pick a batch', rpPrint: 'Print', rpIn: 'Income', rpOut: 'Expenses (approved)', rpNet: 'Net', rpFee: 'Monthly fees', rpAdm: 'Admission fees',
  rpCash: 'Cash', rpBank: 'Bank', rpTotal: 'Total', rpBal: 'Balance now (all time)', rpLedger: 'Ledger', rpDate: 'Date', rpWhat: 'Details', rpRef: 'No.', rpAmt: 'Amount',
  rpDueH: (m) => `Dues up to ${m}`, rpDueNone: 'No dues ✓', rpDueN: (n, a) => `${n} students · total ${a}`, rpPhone: 'Guardian phone', rpMonths: 'Months', rpFrom: 'Since',
  rpAttNone: 'No attendance was taken for this batch this month.', rpDays: (n) => `Attendance taken on ${n} days`, rpPct: 'Present %', rpKey: 'P = present, L = late (counts as present), A = absent, Lv = leave, — = not taken',
  rpFind: 'Name, roll, phone or SRS ID', rpGo: 'Find', rpNoFind: 'No one found.', rpBack: '← Another student', rpProfile: 'Profile', rpGuard: 'Guardian', rpSchool: 'School/college', rpAdmD: 'Admitted on',
  rpFees: 'Fees — month by month', rpBalance: 'Due now', rpRcpts: 'Receipts', rpVoid: 'Void', rpNoRc: 'No receipts.', rpAttM: 'Attendance — month by month', rpNoAtt: 'No attendance yet.',
  rpExams: 'Exam results', rpExam: 'Exam', rpNoEx: 'No exams yet.', rpGot: 'Got', rpOf: 'Full', rpMade: 'Made', rpPaidC: 'Paid', rpDueC: 'Due' });
ROLE_UI.owner.side.splice(ROLE_UI.owner.side.indexOf('finance') + 1, 0, 'reports'); ROLE_UI.owner.tiles.splice(ROLE_UI.owner.tiles.indexOf('finance') + 1, 0, 'reports');
ROLE_UI.office.side.splice(ROLE_UI.office.side.indexOf('exams') + 1, 0, 'reports'); ROLE_UI.office.tiles.splice(ROLE_UI.office.tiles.indexOf('exams') + 1, 0, 'reports');
ROLE_UI.teacher.side.splice(ROLE_UI.teacher.side.indexOf('monthly') + 1, 0, 'reports'); ROLE_UI.teacher.tiles.splice(ROLE_UI.teacher.tiles.indexOf('monthly') + 1, 0, 'reports');
ICONS.reports = 'chart';
const RP_TABS = { money: ['owner'], dues: ['owner', 'office'], att: ['owner', 'office', 'teacher'], student: ['owner', 'office'] };
const rp = { tab: null, month: null, batch: 0, batches: null, data: null, sid: 0, q: '' };
const rpTabs = () => Object.keys(RP_TABS).filter((k) => RP_TABS[k].includes(user.role));
Object.assign(views, {
  reports: () => shell('reports', `<div class="no-print"><h1 id="h">${t('nav').reports}</h1><p class="muted">${t('rpHint')}</p><p class="err" id="derr" role="alert"></p>
    <div class="row ptabs rptabs" role="group" aria-label="${t('nav').reports}">${rpTabs().map((k) => `<button type="button" class="btn" data-rt="${k}">${t('rpT')[k]}</button>`).join('')}</div>
    <section class="dcard rppick" id="rppick"></section><div id="rpmain"></div></div><div id="rpprint"></div>`),
});
Object.assign(PAGES, { reports: 'reports' });
Object.assign(ALLOW, { reports: ['owner', 'office', 'teacher'] });
const rpBand = (title, sub) => `<div class="band"><h1>SRS ACADEMY</h1><p>${EX_ADDR}</p></div><div class="sub">${title}${sub ? ' · ' + sub : ''}</div>`;
const rpFoot = () => `<div class="dirs">${DIRECTORS.map((n) => `<div><b>${n}</b>${t('rtDir')}</div>`).join('')}</div><p class="rtcr">${t('rpMade')}: ${dmy(dhakaDay())} · Built in Thakurgaon · Supported by Thakurgaon IT</p>`;
const rpBatchLbl = (b) => `${esc(b.program)} · ${esc(bName(b))}`;
function rpPrint(html, land) {
  const pr = document.getElementById('rpprint'); pr.innerHTML = `<section class="rsheet${land ? '' : ' port'}">${html}${rpFoot()}</section>`;
  document.body.dataset.print = 'rp'; window.print();
}

async function bindReports() {
  const derr = document.getElementById('derr');
  if (!rp.tab || !rpTabs().includes(rp.tab)) rp.tab = rpTabs()[0];
  if (!rp.month) rp.month = thisMonth();
  if (!rp.batches) { try { const [, b] = await call('/api/batches'); rp.batches = b.batches; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; } }
  if (screen !== 'reports') return;
  document.querySelector('.rptabs').onclick = (e) => { const b = e.target.closest('[data-rt]'); if (!b || b.dataset.rt === rp.tab) return; rp.tab = b.dataset.rt; rp.data = null; rpDraw(); };
  rpDraw();
}
function rpDraw() {
  document.querySelectorAll('.rptabs [data-rt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rt === rp.tab)));
  const pick = document.getElementById('rppick'), main = document.getElementById('rpmain'), k = rp.tab;
  document.getElementById('derr').textContent = '';
  const month = `<label>${t('rpMonth')}<input type="month" id="rpm" value="${rp.month}" max="${thisMonth()}"></label>`;
  const batch = (all) => `<label>${t('rpBatch')}<select id="rpb">${all ? opt(0, t('rpAllB'), !rp.batch) : `<option value="0">${t('rpPick')}</option>`}
    ${rp.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, rp.batch === b.id)).join('')}</select></label>`;
  if (k === 'money') pick.innerHTML = month;
  else if (k === 'dues') pick.innerHTML = batch(true);
  else if (k === 'att') pick.innerHTML = month + batch(false);
  else pick.innerHTML = `<form class="row pfind" id="rpf"><input id="rpq" maxlength="40" value="${esc(rp.q)}" placeholder="${t('rpFind')}" aria-label="${t('rpFind')}" autocomplete="off" spellcheck="false"><button class="btn p">${t('rpGo')}</button></form>`;
  pick.querySelector('#rpm')?.addEventListener('change', (e) => { if (e.target.value) { rp.month = e.target.value; rpLoad(); } });
  pick.querySelector('#rpb')?.addEventListener('change', (e) => { rp.batch = Number(e.target.value); rpLoad(); });
  pick.querySelector('#rpf')?.addEventListener('submit', (e) => { e.preventDefault(); rp.q = document.getElementById('rpq').value.trim(); rp.sid = 0; rpLoad(); });
  if (k === 'att' && !rp.batch) { main.innerHTML = ''; return; }
  if (k === 'student' && !rp.q && !rp.sid) { main.innerHTML = ''; return; }
  rpLoad();
}
async function rpLoad() {
  const main = document.getElementById('rpmain'), derr = document.getElementById('derr'), k = rp.tab;
  derr.textContent = '';
  if (k === 'att' && !rp.batch) { main.innerHTML = ''; return; }
  main.innerHTML = '<div class="spin" aria-hidden="true"></div>';
  const url = k === 'money' ? '/api/accounts?month=' + rp.month : k === 'dues' ? '/api/report/dues' + (rp.batch ? '?batch=' + rp.batch : '')
    : k === 'att' ? `/api/report/att?batch=${rp.batch}&month=${rp.month}` : rp.sid ? null : '/api/fees/find?q=' + encodeURIComponent(rp.q);
  let d;
  try {
    if (url) { const [st, r] = await call(url); if (st !== 200) { main.innerHTML = ''; derr.textContent = t(r.field === 'month' ? 'eMonth' : 'loadFail'); return; } d = r; }
    else { const [[s1, a], [s2, f]] = await Promise.all([call('/api/report/student?id=' + rp.sid), call('/api/fees/student?id=' + rp.sid)]);
      if (s1 !== 200 || s2 !== 200) { main.innerHTML = ''; derr.textContent = t('loadFail'); return; } d = { ...a, fee: f }; }
  } catch (x) { main.innerHTML = ''; if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'reports' || rp.tab !== k) return;
  rp.data = d;
  ({ money: rpMoney, dues: rpDues, att: rpAtt, student: url ? rpFound : rpStudent })[k](main, d);
}
const rpTable = (head, rows, foot = '') => `<div class="tw" tabindex="0"><table class="mtab rptab"><tr>${head.map(([h, n]) => `<th${n ? ' class="num"' : ''}>${h}</th>`).join('')}</tr>${rows.join('')}${foot}</table></div>`;
const rpPrintBtn = () => `<div class="row"><button type="button" class="btn p" id="rpgo">${t('rpPrint')}</button></div>`;

function rpMoney(main, d) {
  const inc = [[t('rpFee'), d.income.fee], [t('rpAdm'), d.income.admission]], byM = [[t('rpCash'), d.income.cash], [t('rpBank'), d.income.bank]];
  const exp = Object.entries(d.expense).map(([c, v]) => [t('xc')[c] || esc(c), v]);
  const two = (rows, total) => rows.map(([a, b]) => `<tr><td>${a}</td><td class="num">${tk(b)}</td></tr>`).join('') + `<tr class="total"><td>${t('rpTotal')}</td><td class="num">${tk(total)}</td></tr>`;
  const summary = (cls) => `<div class="${cls}"><div><h3>${t('rpIn')}</h3><table class="mtab sm">${two(inc, d.inTotal)}${byM.map(([a, b]) => `<tr><td><small>${a}</small></td><td class="num"><small>${tk(b)}</small></td></tr>`).join('')}</table></div>
    <div><h3>${t('rpOut')}</h3><table class="mtab sm">${exp.length ? two(exp, d.out) : `<tr><td>${t('aNoOut')}</td></tr>`}</table></div></div>
    <p class="rpnet"><b>${t('rpNet')}: ${sTk(d.net)}</b> · ${t('rpBal')}: ${t('rpCash')} ${sTk(d.balance.cash)}, ${t('rpBank')} ${sTk(d.balance.bank)}</p>`;
  const ledger = rpTable([[t('rpDate')], [t('rpWhat')], [t('rpRef')], [t('fMethod')], [t('rpIn'), 1], [t('rpOut'), 1]],
    d.ledger.map((l) => `<tr><td>${dmy(l.d)}</td><td>${esc(l.what)} <small>${l.dir === 'in' ? (l.cat === 'admission' ? t('fAdmFee') : t('lFee')) : t('xc')[l.cat] || ''}</small></td><td>${esc(l.ref)}</td><td>${t('fm')[l.method]}</td>
      <td class="num">${l.dir === 'in' ? tk(l.amount) : ''}</td><td class="num">${l.dir === 'out' ? tk(l.amount) : ''}</td></tr>`));
  main.innerHTML = `<section class="dcard"><h2>${t('rpT').money} · ${monthName(d.month)}</h2>${summary('grid2 rpsum')}${rpPrintBtn()}</section>
    <section class="dcard"><h2>${t('rpLedger')}</h2>${d.ledger.length ? ledger : `<p class="muted">${t('aNoLed')}</p>`}</section>`;
  document.getElementById('rpgo').onclick = () => rpPrint(rpBand(t('rpT').money, monthName(d.month)) + summary('rp2') + (d.ledger.length ? `<h3>${t('rpLedger')}</h3>${ledger}` : ''));
}
function rpDues(main, d) {
  const by = new Map(d.batches.map((b) => [b.id, []])); for (const s of d.students) by.get(s.batch)?.push(s);
  const total = d.students.reduce((a, s) => a + s.balance, 0), m = monthName(d.month);
  const blocks = [...by].filter(([, l]) => l.length).map(([id, l]) => { const b = d.batches.find((x) => x.id === id), sum = l.reduce((a, s) => a + s.balance, 0);
    return `<h3>${rpBatchLbl(b)} <small>(${t('rpDueN')(num(l.length), tk(sum))})</small></h3>` + rpTable([[t('exRoll')], [t('exStudent')], ['SRS ID'], [t('rpPhone')], [t('rpFrom')], [t('rpMonths'), 1], [t('rpAmt'), 1]],
      l.map((s) => `<tr><td>${rollTxt(s.roll)}</td><td>${esc(s.name)}</td><td>${esc(s.sid)}</td><td>${esc(s.phone)}</td><td>${s.from ? monthName(s.from, 1) : ''}</td><td class="num">${num(s.months)}</td><td class="num">${tk(s.balance)}</td></tr>`),
      `<tr class="total"><td colspan="6">${t('rpTotal')}</td><td class="num">${tk(sum)}</td></tr>`); }).join('');
  const head = `${t('rpDueH')(m)} · ${rp.batch ? rpBatchLbl(d.batches[0]) : t('rpAllB')}`;
  main.innerHTML = `<section class="dcard"><h2>${head}</h2>${d.students.length ? `<p><b>${t('rpDueN')(num(d.students.length), tk(total))}</b></p>${rpPrintBtn()}${blocks}` : `<p class="muted">${t('rpDueNone')}</p>`}</section>`;
  document.getElementById('rpgo')?.addEventListener('click', () => rpPrint(rpBand(t('rpT').dues, head) + `<p><b>${t('rpDueN')(num(d.students.length), tk(total))}</b></p>` + blocks));
}
function rpAtt(main, d) {
  const M = new Map(d.marks.map((x) => [x.s + ':' + x.d, x.v])), key = { present: 'P', late: 'L', absent: 'A', leave: t('stK').leave };
  const rows = d.students.map((s) => { const c = { present: 0, late: 0, absent: 0, leave: 0 }; let n = 0;
    const cells = d.days.map((x) => { const v = M.get(s.id + ':' + x.id); if (v) { c[v]++; n++; } return `<td class="c ${v || 'na'}">${v ? key[v] : '—'}</td>`; }).join('');
    return `<tr><td>${rollTxt(s.roll)}</td><th scope="row">${esc(s.name)}</th>${cells}<td class="num">${num(c.present + c.late)}</td><td class="num">${num(c.absent)}</td><td class="num">${num(c.leave)}</td>
      <td class="num">${n ? num(Math.round((c.present + c.late) * 100 / n)) + '%' : '—'}</td></tr>`; });
  const head = `${monthName(d.month)} · ${esc(d.batch.program)} · ${esc(bName(d.batch))}`;
  const table = `<div class="tw" tabindex="0"><table class="mtab rpatt"><tr><th>${t('exRoll')}</th><th>${t('exStudent')}</th>${d.days.map((x) => `<th class="c">${exNum(+x.date.slice(8))}</th>`).join('')}
    <th class="num">P</th><th class="num">A</th><th class="num">${t('stK').leave}</th><th class="num">${t('rpPct')}</th></tr>${rows.join('')}</table></div><p class="muted rpkey">${t('rpKey')}</p>`;
  main.innerHTML = `<section class="dcard"><h2>${head}</h2>${d.days.length ? `<p>${t('rpDays')(num(d.days.length))}</p>${rpPrintBtn()}${table}` : `<p class="muted">${t('rpAttNone')}</p>`}</section>`;
  document.getElementById('rpgo')?.addEventListener('click', () => rpPrint(rpBand(t('rpT').att, head) + table, true));
}
function rpFound(main, d) {
  main.innerHTML = `<section class="dcard">${d.students.length ? d.students.map((s) => `<div class="srow"><div class="sinfo"><b>${esc(s.name)}</b><small>${esc(s.sid)} · ${esc(s.program)} · ${esc(clsName(s.class))} · ${esc(s.batch)} · ${t('exRoll')} ${rollTxt(s.roll)}</small></div>
    <div class="sact"><button type="button" class="btn" data-id="${s.id}">${t('ntOpen')}</button></div></div>`).join('') : `<p class="muted">${t('rpNoFind')}</p>`}</section>`;
  main.onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; rp.sid = Number(b.dataset.id); main.onclick = null; rpLoad(); };
}
function rpStudent(main, d) {
  const s = d.student, f = d.fee, b = s.batch;
  const prof = `<table class="mtab sm rpprof"><tr><td>${t('exStudent')}</td><td><b>${esc(s.name)}</b>${s.name_en && s.name_en !== s.name ? ` <small>${esc(s.name_en)}</small>` : ''}</td><td>SRS ID</td><td>${esc(s.sid)}</td></tr>
    <tr><td>${t('rpBatch')}</td><td>${rpBatchLbl(b)}</td><td>${t('exRoll')}</td><td>${rollTxt(s.roll)}</td></tr>
    <tr><td>${t('rpGuard')}</td><td>${esc(s.guardian)} ${esc(s.gphone)}</td><td>${t('rpAdmD')}</td><td>${dmy(s.adm_date)}</td></tr>
    ${s.school ? `<tr><td>${t('rpSchool')}</td><td colspan="3">${esc(s.school)}</td></tr>` : ''}</table>`;
  const fees = rpTable([[t('rpMonth')], [t('lFee'), 1], [t('rpPaidC'), 1], [t('rpDueC'), 1], ['']],
    [...f.months].reverse().map((x) => `<tr><td>${monthName(x.m, 1)}</td><td class="num">${tk(x.fee)}</td><td class="num">${tk(x.paid)}</td><td class="num">${x.due ? tk(x.due) : ''}</td>
      <td>${x.waived ? pill(FS_TONE.waived, t('fs').waived) : ''}</td></tr>`), `<tr class="total"><td colspan="3">${t('rpBalance')}</td><td class="num">${tk(f.balance)}</td><td></td></tr>`);
  const rc = f.receipts.length ? rpTable([[t('rpRef')], [t('rpDate')], [t('rpWhat')], [t('fMethod')], [t('rpAmt'), 1]], f.receipts.map((r) => `<tr${r.void_at ? ' class="void"' : ''}><td>${esc(r.no)}</td><td>${dmy(r.paid_on)}</td>
    <td>${r.kind === 'admission' ? t('fAdmFee') : t('lFee')}${r.void_at ? ` ${pill('bad', t('rpVoid'))} <small>${esc(r.void_reason)}</small>` : ''}</td><td>${t('fm')[r.method]}</td><td class="num">${tk(r.amount)}</td></tr>`)) : `<p class="muted">${t('rpNoRc')}</p>`;
  const att = d.attendance.length ? rpTable([[t('rpMonth')], [t('st').present, 1], [t('st').late, 1], [t('st').absent, 1], [t('st').leave, 1], [t('rpPct'), 1]], d.attendance.map((a) => `<tr><td>${monthName(a.m, 1)}</td>
    <td class="num">${num(a.present)}</td><td class="num">${num(a.late)}</td><td class="num">${num(a.absent)}</td><td class="num">${num(a.leave)}</td><td class="num">${num(Math.round((a.present + a.late) * 100 / a.days))}%</td></tr>`)) : `<p class="muted">${t('rpNoAtt')}</p>`;
  const ex = d.exams.length ? rpTable([[t('rpDate')], [t('rpExam')], [t('rpGot'), 1], [t('exPct'), 1], ['GPA', 1], [t('exMerit'), 1]], d.exams.map((e) => {
    const mates = d.mates.filter((m) => m.adm_date <= e.date), r = exCalc(e.papers, mates, d.marks.filter((m) => m.e === e.id)).find((x) => x.s.id === s.id);
    return `<tr><td>${dmy(e.date)}</td><td>${esc(e.name)} <small>${t('exK')[e.kind]}</small></td><td class="num">${r && r.complete ? exFix(r.total) : '—'} / ${exNum(r ? r.max : 0)}</td>
      <td class="num">${r && r.pct != null ? exFix(r.pct) : '—'}</td><td class="num">${r && r.gpa != null ? exNum(r.gpa.toFixed(2)) : '—'}</td><td class="num">${r && r.rank ? exNum(r.rank) : t('exInc')}</td></tr>`; })) : `<p class="muted">${t('rpNoEx')}</p>`;
  const body = `<h3>${t('rpProfile')}</h3>${prof}<h3>${t('rpFees')}</h3>${fees}<h3>${t('rpRcpts')}</h3>${rc}<h3>${t('rpAttM')}</h3>${att}<h3>${t('rpExams')}</h3>${ex}`;
  main.innerHTML = `<section class="dcard rpstu"><div class="phead"><h2>${esc(s.name)}</h2><button type="button" class="btn" id="rpback">${t('rpBack')}</button></div>${rpPrintBtn()}${body}</section>`;
  document.getElementById('rpback').onclick = () => { rp.sid = 0; rpLoad(); };
  document.getElementById('rpgo').onclick = () => rpPrint(rpBand(t('rpT').student, `${esc(s.name)} · ${esc(s.sid)}`) + body);
}
Object.assign(BINDS, { reports: bindReports });

// ---- Step 13c: Messages / SMS (owner + office). Real sending is OFF: "send" saves a dry run only. Settings: owner. ----
Object.assign(T.bn, { smHint: 'অভিভাবকদের SMS তৈরি, প্রিভিউ ও ইতিহাস। কাকে পাঠাবেন নিজে বাছুন — সবাইকে আপনা-আপনি যায় না।',
  smDry: 'আসল SMS পাঠানো এখন বন্ধ। "পাঠান" চাপলে শুধু ড্রাই রান হিসেবে তালিকায় জমা হয় — কোনো অভিভাবকের কাছে কিছু যায় না। প্রোভাইডার অনুমোদনের পর আলাদাভাবে চালু হবে।',
  smTabs: { new: 'নতুন মেসেজ', hist: 'পাঠানোর তালিকা ও ইতিহাস', set: 'SMS সেটিংস' }, smKind: 'মেসেজের ধরন',
  smK: { due: 'বকেয়া ফি', result: 'পরীক্ষার ফল', notice: 'জরুরি নোটিশ', custom: 'নিজের লেখা', remind: 'বকেয়া রিমাইন্ডার' },
  smTo: 'কাকে পাঠাবেন', smToB: 'নির্দিষ্ট ব্যাচের অভিভাবক', smToS: 'একজন শিক্ষার্থীর অভিভাবক', smToE: 'এই পরীক্ষার সব অভিভাবক', smPickB: 'ব্যাচ বাছুন',
  smFind: 'নাম, রোল, ফোন বা SRS ID', smGo: 'খুঁজুন', smChosen: 'বাছা হয়েছে', smChange: 'বদলান', smExB: 'ব্যাচ', smEx: 'পরীক্ষা', smExNone: 'এই ব্যাচে কোনো পরীক্ষা নেই।', smNt: 'নোটিশ', smNtNone: 'কোনো নোটিশ নেই।',
  smStu: 'শিক্ষার্থী', smText: 'মেসেজের লেখা', smVars: (v) => `বসবে: ${v}`, smTplSave: 'টেমপ্লেট হিসেবে রাখুন', smTplReset: 'আগের লেখা ফেরত', smTplSaved: 'টেমপ্লেট সংরক্ষণ হয়েছে ✓',
  smPrev: 'প্রিভিউ দেখুন', smPrevH: 'প্রিভিউ', smN: (n) => `${n} জন অভিভাবক`, smSegs: (s, m) => `আনুমানিক ${s}টি SMS খরচ (একজনের সর্বোচ্চ ${m} ভাগ)`, smSkip: (n, l) => `ফোন নম্বর ঠিক নেই বলে বাদ: ${n} জন (${l})`,
  smSample: 'প্রথম কয়েকটি মেসেজ', smConfirm: 'প্রাপক, সংখ্যা আর লেখা দেখে নিয়েছি', smSend: 'পাঠান (ড্রাই রান)', smSent: (n) => `ড্রাই রান জমা হয়েছে: ${n} জন। কাউকে আসল SMS যায়নি।`,
  smEmpty: 'পাঠানোর মতো কেউ নেই (সবাই পরিশোধ করেছে বা ফোন নেই)।', smChanged: 'এর মধ্যে তালিকা বদলেছে। আবার প্রিভিউ দেখুন।',
  smE: { text: 'মেসেজ লিখুন (১০০০ অক্ষরের মধ্যে)।', batches: 'অন্তত একটি ব্যাচ বাছুন।', student: 'একজন শিক্ষার্থী বাছুন।', exam: 'পরীক্ষা বাছুন।', notice: 'নোটিশ বাছুন।', too_many: 'একবারে ২০০০ জনের বেশি নয়।', empty: 'পাঠানোর মতো কেউ নেই।' },
  smHistNone: 'এখনো কোনো মেসেজ নেই।', smDryP: 'ড্রাই রান · পাঠানো হয়নি', smOpen: 'খুলুন', smBack: '← তালিকা', smBy: 'যিনি', smPh: 'ফোন',
  smSetH: 'SMS প্রোভাইডার', smSetHint: 'অনুমোদিত প্রোভাইডারের তথ্য পরে এখানে দিলেই হবে — আবার ডিপ্লয় লাগবে না। API কী এনক্রিপ্ট করে রাখা হয়, আর কখনো দেখানো হয় না (শুধু শেষ ৪ অক্ষর)। ব্যক্তিগত সিম ব্যবহার করা যাবে না।',
  smProv: 'প্রোভাইডারের নাম', smSender: 'সেন্ডার (একাডেমির অনুমোদিত নাম বা নম্বর)', smKey: 'API কী', smKeyNow: (m) => `এখন রাখা আছে: ${m} — খালি রাখলে আগেরটাই থাকবে`, smKeyNone: 'এখনো দেওয়া হয়নি',
  smKeyClear: 'রাখা কী মুছে দিন', smRemind: 'প্রতি মাসের ৫ ও ১০ তারিখ সকাল ১০টায় বকেয়া রিমাইন্ডার (এখন ড্রাই রান)', smRemindHint: 'পাঠানোর ঠিক আগে বকেয়া আবার দেখা হয়; পরিশোধ করলে বাদ; একই দিনে একজনকে দুবার নয়; বাদ পড়া দিনের রিমাইন্ডার পরে আর যায় না।',
  smSetSave: 'সেটিংস সংরক্ষণ', smSetSaved: 'সেটিংস সংরক্ষণ হয়েছে ✓', smRemNow: 'আজকের রিমাইন্ডার এখন ড্রাই রান করুন', smRemDone: (n) => `রিমাইন্ডার ড্রাই রান: ${n} জন (আগে যারা পেয়েছে তারা বাদ)।`,
  smLive: 'আসল পাঠানো: বন্ধ (আলাদা অনুমোদন লাগবে)', smEKey: 'API কী ৮–৩০০ অক্ষর, ফাঁকা জায়গা ছাড়া।', smToSms: 'মেসেজে পাঠান', smPickS: 'বাছুন', exSms: 'SMS-এ ফল পাঠান' });
Object.assign(T.en, { smHint: 'Write, preview and track SMS to guardians. You choose who gets it — nothing goes to everyone by default.',
  smDry: 'Real SMS sending is OFF. "Send" only saves a dry run in the list — nothing reaches any guardian. It will be turned on separately after the provider is approved.',
  smTabs: { new: 'New message', hist: 'Sent list & history', set: 'SMS settings' }, smKind: 'Message type',
  smK: { due: 'Fee due', result: 'Exam result', notice: 'Urgent notice', custom: 'Own text', remind: 'Due reminder' },
  smTo: 'Send to', smToB: 'Guardians of chosen batches', smToS: "One student's guardian", smToE: 'All guardians of this exam', smPickB: 'Choose batches',
  smFind: 'Name, roll, phone or SRS ID', smGo: 'Find', smChosen: 'Chosen', smChange: 'Change', smExB: 'Batch', smEx: 'Exam', smExNone: 'No exams in this batch.', smNt: 'Notice', smNtNone: 'No notices.',
  smStu: 'Student', smText: 'Message text', smVars: (v) => `Fills in: ${v}`, smTplSave: 'Keep as template', smTplReset: 'Back to original', smTplSaved: 'Template saved ✓',
  smPrev: 'Preview', smPrevH: 'Preview', smN: (n) => `${n} guardians`, smSegs: (s, m) => `About ${s} SMS credits (longest message ${m} parts)`, smSkip: (n, l) => `Left out, no valid phone: ${n} (${l})`,
  smSample: 'First few messages', smConfirm: 'I checked the recipients, count and text', smSend: 'Send (dry run)', smSent: (n) => `Dry run saved: ${n} guardians. No real SMS was sent.`,
  smEmpty: 'No one to send to (all paid or no phone).', smChanged: 'The list changed meanwhile. Preview again.',
  smE: { text: 'Write the message (up to 1000 characters).', batches: 'Choose at least one batch.', student: 'Choose a student.', exam: 'Choose an exam.', notice: 'Choose a notice.', too_many: 'At most 2000 at a time.', empty: 'No one to send to.' },
  smHistNone: 'No messages yet.', smDryP: 'Dry run · not sent', smOpen: 'Open', smBack: '← List', smBy: 'By', smPh: 'Phone',
  smSetH: 'SMS provider', smSetHint: 'Enter the approved provider here later — no redeploy needed. The API key is stored encrypted and never shown again (only its last 4 characters). No personal SIM.',
  smProv: 'Provider name', smSender: "Sender (academy's approved name or number)", smKey: 'API key', smKeyNow: (m) => `Stored now: ${m} — leave empty to keep it`, smKeyNone: 'Not set yet',
  smKeyClear: 'Remove the stored key', smRemind: 'Due reminders on the 5th and 10th at 10 AM (dry run for now)', smRemindHint: 'Dues are checked again right before sending; paid students are skipped; no one gets two the same day; missed days are not sent later.',
  smSetSave: 'Save settings', smSetSaved: 'Settings saved ✓', smRemNow: "Dry-run today's reminders now", smRemDone: (n) => `Reminder dry run: ${n} guardians (those already reminded today skipped).`,
  smLive: 'Real sending: OFF (needs separate approval)', smEKey: 'API key: 8–300 characters, no spaces.', smToSms: 'Send as message', smPickS: 'Choose', exSms: 'Send result by SMS' });
Object.assign(T.bn.acts, { sms_dry: 'SMS ড্রাই রান', sms_template: 'SMS টেমপ্লেট বদল', sms_settings: 'SMS সেটিংস বদল', sms_remind: 'রিমাইন্ডার ড্রাই রান' });
Object.assign(T.en.acts, { sms_dry: 'SMS dry run', sms_template: 'SMS template changed', sms_settings: 'SMS settings changed', sms_remind: 'Reminder dry run' });
ROLE_UI.office.side.splice(ROLE_UI.office.side.indexOf('notice') + 1, 0, 'sms'); ROLE_UI.office.tiles.push('sms');
const SM_VARS = { due: '{name} {due} {months}', result: '{name} {exam} {total} {full} {gpa} {merit}', notice: '{name} {title} {body}', custom: '{name}' };
const sm = { tab: 'new', home: null, batches: null, notices: null, kind: 'due', mode: 'b', pick: [], student: null, eb: 0, exams: null, exam: 0, examSt: [], notice: 0, text: null, prev: null, send: 0 };
let smPre = null; // set by the notice / exam screens before opening Messages
const smTabsFor = () => user.role === 'owner' ? ['new', 'hist', 'set'] : ['new', 'hist'];
Object.assign(views, {
  sms: () => shell('sms', `<h1 id="h">${t('nav').sms}</h1><p class="muted">${t('smHint')}</p><p class="note warn smdry">${t('smDry')}</p><p class="err" id="derr" role="alert"></p>
    <div class="row ptabs rptabs smtabs" role="group" aria-label="${t('nav').sms}">${smTabsFor().map((k) => `<button type="button" class="btn" data-st="${k}">${t('smTabs')[k]}</button>`).join('')}</div><div id="smmain"></div>`),
});
Object.assign(PAGES, { sms: 'sms' });
Object.assign(ALLOW, { sms: ['owner', 'office'] });

async function bindSms() {
  const derr = document.getElementById('derr');
  if (smPre) { Object.assign(sm, { tab: 'new', prev: null, student: null, text: null, pick: [] }, smPre); smPre = null; }
  try { const [[, h], [, b], [, n]] = await Promise.all([call('/api/sms'), call('/api/batches'), call('/api/notices')]); sm.home = h; sm.batches = b.batches; sm.notices = n.notices; }
  catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'sms') return;
  if (!smTabsFor().includes(sm.tab)) sm.tab = 'new';
  document.querySelector('.smtabs').onclick = (e) => { const b = e.target.closest('[data-st]'); if (!b) return; sm.tab = b.dataset.st; sm.send = 0; smDraw(); };
  if (sm.kind === 'result' && sm.eb && !sm.exams) await smLoadExams();
  smDraw();
}
function smDraw() {
  document.querySelectorAll('.smtabs [data-st]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.st === sm.tab)));
  ({ new: smNew, hist: smHist, set: smSet })[sm.tab](document.getElementById('smmain'));
}
async function smLoadExams() {
  const [st, r] = await call('/api/exams?batch=' + sm.eb); sm.exams = st === 200 ? r.exams : [];
  if (sm.exam && !sm.exams.some((e) => e.id === sm.exam)) sm.exam = 0;
  sm.examSt = []; if (sm.exam) { const [s2, d] = await call('/api/exam?id=' + sm.exam); if (s2 === 200) sm.examSt = d.students; }
}
function smNew(box) {
  const k = sm.kind, tpl = sm.home.templates;
  if (sm.text == null) sm.text = k === 'custom' ? '' : tpl[k];
  const bOpts = sm.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, sm.eb === b.id)).join('');
  const toLbl = k === 'result' ? [['b', t('smToE')], ['s', t('smToS')]] : [['b', t('smToB')], ['s', t('smToS')]];
  box.innerHTML = `<section class="dcard smform"><fieldset><legend>${t('smKind')}</legend><div class="chips">${['due', 'result', 'notice', 'custom'].map((x) => `<label class="chip"><input type="radio" name="smk" value="${x}"${x === k ? ' checked' : ''}> ${t('smK')[x]}</label>`).join('')}</div></fieldset>
    ${k === 'result' ? `<div class="frow2"><label>${t('smExB')}<select id="smeb"><option value="0">${t('rpPick')}</option>${bOpts}</select></label>
      <label>${t('smEx')}<select id="smex"${sm.eb ? '' : ' disabled'}><option value="0">—</option>${(sm.exams || []).map((e) => opt(e.id, `${e.name} · ${dmy(e.date)}`, sm.exam === e.id)).join('')}</select></label></div>
      ${sm.eb && sm.exams && !sm.exams.length ? `<p class="muted">${t('smExNone')}</p>` : ''}` : ''}
    ${k === 'notice' ? `<label>${t('smNt')}<select id="smnt"><option value="0">—</option>${sm.notices.map((n) => opt(n.id, `${n.title} · ${dmy(n.date)}`, sm.notice === n.id)).join('')}</select></label>${sm.notices.length ? '' : `<p class="muted">${t('smNtNone')}</p>`}` : ''}
    <fieldset><legend>${t('smTo')}</legend><div class="chips">${toLbl.map(([v, l]) => `<label class="chip"><input type="radio" name="smto" value="${v}"${sm.mode === v ? ' checked' : ''}> ${l}</label>`).join('')}</div>
    ${sm.mode === 'b' && k !== 'result' ? `<p class="muted smsub">${t('smPickB')}</p><div class="chips" id="smbs">${sm.batches.map((b) => `<label class="chip"><input type="checkbox" value="${b.id}"${sm.pick.includes(b.id) ? ' checked' : ''}> ${esc(b.program)} · ${esc(bName(b))}</label>`).join('')}</div>` : ''}
    ${sm.mode === 's' && k === 'result' ? `<label class="smsub">${t('smStu')}<select id="smes"><option value="0">—</option>${sm.examSt.map((s) => opt(s.id, `${rollTxt(s.roll)} · ${s.name}`, sm.student?.id === s.id)).join('')}</select></label>` : ''}
    ${sm.mode === 's' && k !== 'result' ? (sm.student ? `<p class="smsub">${t('smChosen')}: <b>${esc(sm.student.name)}</b> <button type="button" class="more" id="smchg">${t('smChange')}</button></p>`
      : `<form class="row pfind smsub" id="smf"><input id="smq" maxlength="40" placeholder="${t('smFind')}" aria-label="${t('smFind')}" autocomplete="off"><button class="btn">${t('smGo')}</button></form><div id="smfound"></div>`) : ''}</fieldset>
    <label>${t('smText')}<textarea id="smtext" rows="4" maxlength="1000">${esc(sm.text)}</textarea></label>
    <p class="muted smvars">${t('smVars')(SM_VARS[k])} · <span id="smlen"></span></p>
    <p class="err" id="smerr" role="alert"></p>
    <div class="row smbtns"><button type="button" class="btn p" id="smprev">${t('smPrev')}</button>${k === 'custom' ? '' : `<button type="button" class="btn" id="smtpl">${t('smTplSave')}</button>${tpl[k] !== sm.home.defaults[k] ? `<button type="button" class="btn" id="smtplr">${t('smTplReset')}</button>` : ''}`}</div></section>
    <div id="smprevbox"></div>`;
  const ta = document.getElementById('smtext'), len = () => { document.getElementById('smlen').textContent = `${num(ta.value.length)}/${num(1000)}`; }; len();
  ta.oninput = () => { sm.text = ta.value; sm.prev = null; document.getElementById('smprevbox').innerHTML = ''; len(); };
  box.querySelectorAll('[name=smk]').forEach((r) => { r.onchange = () => { sm.kind = r.value; sm.text = null; sm.prev = null; sm.mode = 'b'; sm.student = null; if (sm.kind === 'notice' && sm.notice) smNoticePick(); smDraw(); }; });
  box.querySelectorAll('[name=smto]').forEach((r) => { r.onchange = () => { sm.mode = r.value; sm.prev = null; sm.student = null; smDraw(); }; });
  document.getElementById('smbs')?.addEventListener('change', () => { sm.pick = [...box.querySelectorAll('#smbs input:checked')].map((x) => Number(x.value)); sm.prev = null; document.getElementById('smprevbox').innerHTML = ''; });
  document.getElementById('smeb')?.addEventListener('change', async (e) => { sm.eb = Number(e.target.value); sm.exam = 0; sm.exams = null; sm.student = null; if (sm.eb) await smLoadExams(); smDraw(); });
  document.getElementById('smex')?.addEventListener('change', async (e) => { sm.exam = Number(e.target.value); sm.student = null; sm.prev = null; await smLoadExams(); smDraw(); });
  document.getElementById('smes')?.addEventListener('change', (e) => { const s = sm.examSt.find((x) => x.id === Number(e.target.value)); sm.student = s ? { id: s.id, name: s.name } : null; sm.prev = null; });
  document.getElementById('smnt')?.addEventListener('change', (e) => { sm.notice = Number(e.target.value); smNoticePick(); smDraw(); });
  document.getElementById('smchg')?.addEventListener('click', () => { sm.student = null; sm.prev = null; smDraw(); });
  document.getElementById('smf')?.addEventListener('submit', async (e) => { e.preventDefault(); const q = document.getElementById('smq').value.trim(); if (!q) return;
    const [, r] = await call('/api/fees/find?q=' + encodeURIComponent(q)), f = document.getElementById('smfound');
    f.innerHTML = r.students?.length ? r.students.map((s) => `<div class="srow"><div class="sinfo"><b>${esc(s.name)}</b><small>${esc(s.sid)} · ${esc(s.program)} · ${esc(s.batch)}</small></div><div class="sact"><button type="button" class="btn" data-id="${s.id}" data-n="${esc(s.name)}">${t('smPickS')}</button></div></div>`).join('') : `<p class="muted">${t('rpNoFind')}</p>`;
    f.onclick = (ev) => { const b = ev.target.closest('[data-id]'); if (!b) return; sm.student = { id: Number(b.dataset.id), name: b.dataset.n }; sm.prev = null; smDraw(); }; });
  const body = () => ({ kind: sm.kind, text: ta.value, ...(sm.mode === 's' ? { student: sm.student?.id ?? 0 } : { batches: sm.pick }), ...(k === 'result' ? { exam: sm.exam } : {}), ...(k === 'notice' ? { notice: sm.notice } : {}) });
  const fail = (f) => { document.getElementById('smerr').textContent = t('smE')[f] || t('loadFail'); };
  document.getElementById('smprev').onclick = (e) => { document.getElementById('smerr').textContent = '';
    if (k === 'result' && !sm.exam) return fail('exam'); if (k === 'notice' && !sm.notice) return fail('notice');
    if (sm.mode === 's' && !sm.student) return fail('student'); if (sm.mode === 'b' && k !== 'result' && !sm.pick.length) return fail('batches');
    if (!ta.value.trim()) return fail('text');
    busy(e.currentTarget, async () => { const [st, r] = await call('/api/sms/preview', body()); if (st !== 200) return fail(r.field); sm.prev = r; smPrevDraw(body); }); };
  document.getElementById('smtpl')?.addEventListener('click', (e) => busy(e.currentTarget, async () => { const [st, r] = await call('/api/sms/template', { key: k, body: ta.value });
    if (st !== 200) return fail('text'); sm.home.templates = r.templates; soon(t('smTplSaved')); smDraw(); }));
  document.getElementById('smtplr')?.addEventListener('click', (e) => busy(e.currentTarget, async () => { const [, r] = await call('/api/sms/template', { key: k, reset: true });
    sm.home.templates = r.templates; sm.text = null; smDraw(); }));
  if (sm.prev) smPrevDraw(body);
}
function smNoticePick() { const n = sm.notices.find((x) => x.id === sm.notice); if (n && n.batches.length) { sm.pick = [...n.batches]; sm.mode = 'b'; } sm.prev = null; }
function smPrevDraw(body) {
  const p = sm.prev, box = document.getElementById('smprevbox');
  box.innerHTML = `<section class="dcard smprev"><h2>${t('smPrevH')}</h2>${p.n ? `<p class="smbig"><b>${t('smN')(num(p.n))}</b> · ${t('smSegs')(num(p.segments), num(p.max))}</p>` : `<p class="muted">${t('smEmpty')}</p>`}
    ${p.skipped.length ? `<p class="note warn">${esc(t('smSkip')(num(p.skipped.length), p.skipped.slice(0, 10).join(', ')))}</p>` : ''}
    ${p.n ? `<h3>${t('smSample')}</h3><ol class="smsample">${p.sample.map((m) => `<li><small>${esc(m.name)} · ${esc(m.phone)} · ${num(m.segments)} SMS</small><p>${esc(m.text)}</p></li>`).join('')}</ol>
    <label class="confirm"><input type="checkbox" id="smok"> ${t('smConfirm')}</label><p class="err" id="smserr" role="alert"></p>
    <div class="row"><button type="button" class="btn p" id="smsend" disabled>${t('smSend')}</button></div>` : ''}</section>`;
  const ok = document.getElementById('smok'), go = document.getElementById('smsend');
  if (!ok) return;
  ok.onchange = () => { go.disabled = !ok.checked; };
  go.onclick = (e) => busy(e.currentTarget, async () => { const [st, r] = await call('/api/sms/send', { ...body(), confirm: p.n }), er = document.getElementById('smserr');
    if (st === 409) { er.textContent = t('smChanged'); return; } if (st !== 200) { er.textContent = t('smE')[r.field] || t('loadFail'); return; }
    soon(t('smSent')(num(r.n))); sm.prev = null; sm.tab = 'hist'; sm.send = r.id; const [, h] = await call('/api/sms'); sm.home = h; smDraw(); });
}
async function smHist(box) {
  if (sm.send) {
    box.innerHTML = '<div class="spin" aria-hidden="true"></div>';
    const [st, d] = await call('/api/sms/send?id=' + sm.send); if (st !== 200 || screen !== 'sms') { sm.send = 0; return smDraw(); }
    const s = d.send;
    box.innerHTML = `<section class="dcard"><div class="phead"><h2>${t('smK')[s.kind]} · ${esc(s.target)}</h2><button type="button" class="btn" id="smhb">${t('smBack')}</button></div>
      <p class="muted">${when(s.at, true)} · ${t('smBy')}: ${esc(s.by || '—')} · ${t('smN')(num(s.n))} · ${num(s.segments)} SMS · ${pill('warn', t('smDryP'))}</p>
      <div class="tw" tabindex="0"><table class="mtab rptab"><tr><th>${t('smStu')}</th><th>${t('smPh')}</th><th>${t('smText')}</th><th class="num">SMS</th></tr>
      ${d.msgs.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.phone)}</td><td class="smtxt">${esc(m.text)}</td><td class="num">${num(m.segments)}</td></tr>`).join('')}</table></div></section>`;
    document.getElementById('smhb').onclick = () => { sm.send = 0; smDraw(); };
    return;
  }
  const h = sm.home.history;
  box.innerHTML = `<section class="dcard smhist">${h.length ? h.map((s) => `<div class="srow"><div class="sinfo"><b>${t('smK')[s.kind]} · ${esc(s.target)}</b>
    <small>${when(s.at, true)} · ${esc(s.by || '—')} · ${t('smN')(num(s.n))} · ${num(s.segments)} SMS</small><span>${pill('warn', t('smDryP'))}</span></div>
    <div class="sact"><button type="button" class="btn" data-id="${s.id}">${t('smOpen')}</button></div></div>`).join('') : `<p class="muted">${t('smHistNone')}</p>`}</section>`;
  box.querySelector('.smhist').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { sm.send = Number(b.dataset.id); smDraw(); } };
}
function smSet(box) {
  const s = sm.home.settings;
  box.innerHTML = `<form class="dcard smset" id="smsf" novalidate><h2>${t('smSetH')}</h2><p class="muted">${t('smSetHint')}</p><p class="note">${t('smLive')}</p>
    <div class="frow2"><label>${t('smProv')}<input id="smpv" maxlength="60" value="${esc(s.provider)}" autocomplete="off"></label><label>${t('smSender')}<input id="smsd" maxlength="20" value="${esc(s.sender)}" autocomplete="off"></label></div>
    <label>${t('smKey')}<input id="smkey" type="password" maxlength="300" autocomplete="new-password" spellcheck="false" aria-describedby="smkey-h smkey-e"><small class="muted" id="smkey-h">${s.key ? esc(t('smKeyNow')(s.key)) : t('smKeyNone')}</small><small class="ferr" id="smkey-e"></small></label>
    ${s.key ? `<label class="confirm"><input type="checkbox" id="smclr"> ${t('smKeyClear')}</label>` : ''}
    <label class="confirm"><input type="checkbox" id="smrem"${s.remind ? ' checked' : ''}> ${t('smRemind')}</label><p class="muted">${t('smRemindHint')}</p>
    <p class="err" id="smseterr" role="alert"></p><div class="row smbtns"><button class="btn p">${t('smSetSave')}</button><button type="button" class="btn" id="smremnow">${t('smRemNow')}</button></div></form>`;
  document.getElementById('smsf').onsubmit = (e) => { e.preventDefault(); const key = document.getElementById('smkey').value.trim(), ke = document.getElementById('smkey-e'); ke.textContent = '';
    if (key && (key.length < 8 || /\s/.test(key))) { ke.textContent = t('smEKey'); return; }
    busy(e.submitter, async () => { const [st, r] = await call('/api/sms/settings', { provider: document.getElementById('smpv').value, sender: document.getElementById('smsd').value, key,
      clearKey: !!document.getElementById('smclr')?.checked, remind: document.getElementById('smrem').checked });
      if (st !== 200) { if (r.field === 'key') ke.textContent = t('smEKey'); else document.getElementById('smseterr').textContent = t('loadFail'); return; }
      sm.home = r; soon(t('smSetSaved')); smDraw(); }); };
  document.getElementById('smremnow').onclick = (e) => busy(e.currentTarget, async () => { const [st, r] = await call('/api/sms/remind', {});
    if (st !== 200) { document.getElementById('smseterr').textContent = t('loadFail'); return; } soon(t('smRemDone')(num(r.n))); const [, h] = await call('/api/sms'); sm.home = h; });
}
Object.assign(BINDS, { sms: bindSms });

// ---- Step 14: ডেটা ও ব্যাকআপ (owner only): export, import, backup / restore. ----
Object.assign(T.bn, { dtHint: 'পুরোনো ডেটা পড়ার মতো ফাইলে নামান, পুরোনো ভর্তির তালিকা আনুন, আর পুরো ডেটার ব্যাকআপ রাখুন বা ফেরত আনুন।',
  dtTabs: { exp: 'পুরোনো ডেটা এক্সপোর্ট', imp: 'পুরোনো ডেটা ইমপোর্ট', bk: 'ব্যাকআপ / রিস্টোর' },
  xpType: 'কোন ডেটা', xpT: { admissions: 'ভর্তি (শিক্ষার্থীর তথ্য)', receipts: 'ফি ও রসিদ (বাতিলসহ)', attendance: 'হাজিরা', results: 'পরীক্ষার নম্বর', expenses: 'খরচ / বিল' },
  xpAll: 'সব তারিখ', xpRange: 'তারিখ থেকে–পর্যন্ত (দুই দিনই ধরা হবে)', xpFrom: 'থেকে', xpTo: 'পর্যন্ত', xpProg: 'প্রোগ্রাম', xpCls: 'শ্রেণি', xpBatch: 'ব্যাচ', xpAny: 'সব',
  xpPrev: 'প্রিভিউ', xpN: (n) => `${n}টি সারি`, xpFields: 'কলাম', xpNone: 'এই বাছাইয়ে কিছু নেই।', xpCsv: 'CSV ডাউনলোড', xpXlsx: 'Excel (XLSX) ডাউনলোড',
  xpNote: 'Excel-এ ফোন নম্বরের শুরুর ০ ঠিক রাখতে XLSX নিন। এটা পড়ার ফাইল — পুরো ব্যাকআপ নয়।', xpBadDate: '"থেকে" তারিখ "পর্যন্ত" তারিখের পরে হতে পারে না।',
  ipHint: 'পুরোনো ভর্তির তালিকা (Excel .xlsx বা .csv) আনুন। আগে যাচাই হবে — আপনি অনুমোদন না দেওয়া পর্যন্ত কিছু সংরক্ষণ হবে না। PDF বা ছবি হলে আগে Excel/CSV-তে নিন।',
  ipBatch: 'কোন ব্যাচে যাবে', ipFile: 'ফাইল বাছুন', ipPdf: 'PDF সরাসরি আনা যায় না। Excel বা CSV-তে সেভ করে আনুন।', ipBadFile: 'ফাইল পড়া যায়নি। .xlsx বা .csv দিন।',
  ipRows: (n, f) => `${n}টি সারি পাওয়া গেছে (${f})`, ipMap: 'কোন কলাম কোথায় যাবে', ipSkipCol: '— বাদ —', ipCheck: 'যাচাই করুন', ipNeedBatch: 'আগে ব্যাচ বাছুন।', ipNeedName: 'নামের কলাম বাছুন।',
  ipF: { sid: 'SRS ID (থাকলে)', roll: 'রোল', name_bn: 'নাম (বাংলা)', name_en: 'নাম (ইংরেজি)', guardian: 'অভিভাবক', gphone: 'অভিভাবকের ফোন', phone: 'শিক্ষার্থীর ফোন', dob: 'জন্ম তারিখ', adm_date: 'ভর্তির তারিখ', address: 'ঠিকানা', school: 'স্কুল/কলেজ', gender: 'লিঙ্গ', blood: 'রক্তের গ্রুপ' },
  ipE: { name: 'নাম নেই', gphone: 'ফোন নেই/ভুল', phone: 'ফোন ভুল', adm_date: 'ভর্তির তারিখ নেই/ভুল', dob: 'জন্ম তারিখ ভুল', sid: 'SRS ID ভুল', roll: 'রোল ভুল', sid_taken: 'SRS ID আগেই আছে', save: 'সংরক্ষণ হয়নি' },
  ipD: { sid_in_srs: 'এই SRS ID আগেই আছে', person_in_srs: 'একই নাম ও ফোন আগেই আছে', sid_in_file: 'ফাইলে একই SRS ID দুবার', person_in_file: 'ফাইলে একই জন দুবার' },
  ipRollTaken: 'রোল ব্যস্ত, নতুন রোল হবে', ipOk: 'ঠিক আছে', ipSum: (ok, w, b) => `ঠিক ${ok} · দেখে নিন ${w} · বাদ ${b}`, ipConfirm: 'টিক দেওয়া সারিগুলো দেখে নিয়েছি, সংরক্ষণ করুন',
  ipSave: (n) => `${n}টি সারি সংরক্ষণ`, ipDone: (n) => `${n} জন শিক্ষার্থী যোগ হয়েছে ✓`, ipRow: 'সারি',
  bkH: 'পুরো ব্যাকআপ', bkHint: 'সব ভর্তি, ফি, রসিদ, হাজিরা, ফল, রুটিন, নোটিশ ও মেসেজ এক ফাইলে। পাসওয়ার্ড, লগইন, SMS কী থাকে না। ছবি আলাদা নিরাপদ স্টোরেজে থাকে। ফাইলটি গোপন রাখুন।',
  bkDown: 'ব্যাকআপ ফাইল ডাউনলোড', bkSnapH: 'সংরক্ষিত স্ন্যাপশট', bkSnapHint: 'প্রতিদিন সকাল ১০টায় নিজে থেকে স্ন্যাপশট হয় (শেষ ৭ দিন), প্রতি মাসের ১ তারিখে মাসিক (শেষ ১২ মাস)। রিস্টোরের আগে নিজে থেকেই একটি রাখা হয়।',
  bkSnapNow: 'এখন স্ন্যাপশট নিন', bkSnapNone: 'এখনো কোনো স্ন্যাপশট নেই।', bkK: { daily: 'দৈনিক', monthly: 'মাসিক', manual: 'নিজে নেওয়া', prerestore: 'রিস্টোরের আগের' }, bkRows: (n) => `${n}টি সারি`,
  bkDl: 'ডাউনলোড', bkUse: 'এটা থেকে রিস্টোর', bkResH: 'রিস্টোর (ডেটা ফেরত আনা)', bkResHint: 'আগে পুরো ফাইল যাচাই হবে, এখনকার ডেটায় হাত না দিয়ে। তারপর আপনি নিশ্চিত করলে এখনকার ডেটার একটি স্ন্যাপশট রেখে সব একবারে বদলানো হবে। স্টাফ অ্যাকাউন্ট ও লগইন বদলায় না।',
  bkFile: 'ব্যাকআপ ফাইল বাছুন', bkChecked: 'যাচাই ফল', bkTbl: 'টেবিল', bkIn: 'ব্যাকআপে', bkNow: 'এখন আছে', bkOkMsg: (d) => `ফাইল ঠিক আছে (${d} তারিখের ব্যাকআপ)।`, bkBadMsg: 'ফাইলে সমস্যা আছে — রিস্টোর করা যাবে না:',
  bkType: 'নিশ্চিত করতে বড় হাতে RESTORE লিখুন', bkGo: 'এখনকার সব ডেটা বদলে রিস্টোর করুন', bkDone: 'রিস্টোর হয়েছে ✓ আগের ডেটার স্ন্যাপশট রাখা আছে।', bkFmt: 'এটা SRS-এর ব্যাকআপ ফাইল নয়।', bkSnapDone: 'স্ন্যাপশট নেওয়া হয়েছে ✓', bkT: { programs: 'প্রোগ্রাম', batches: 'ব্যাচ', students: 'শিক্ষার্থী', att_days: 'হাজিরার দিন', att_marks: 'হাজিরা', att_changes: 'হাজিরা বদলের ইতিহাস', fee_rates: 'ফি হার', waivers: 'মওকুফ', waiver_log: 'মওকুফের ইতিহাস', receipts: 'রসিদ', receipt_lines: 'রসিদের মাস', expenses: 'খরচ / বিল', routines: 'রুটিন', exams: 'পরীক্ষা', exam_marks: 'নম্বর', notices: 'নোটিশ', sms_templates: 'SMS টেমপ্লেট', sms_sends: 'মেসেজ পাঠানো', sms_msgs: 'মেসেজ', sms_reminded: 'রিমাইন্ডার' } });
Object.assign(T.en, { dtHint: 'Download old data as readable files, bring in old admission lists, and keep or bring back a full backup.',
  dtTabs: { exp: 'Export old data', imp: 'Import old data', bk: 'Backup / restore' },
  xpType: 'Which data', xpT: { admissions: 'Admissions (student details)', receipts: 'Fees & receipts (incl. void)', attendance: 'Attendance', results: 'Exam marks', expenses: 'Expenses / bills' },
  xpAll: 'All dates', xpRange: 'From–to (both days included)', xpFrom: 'From', xpTo: 'To', xpProg: 'Program', xpCls: 'Class', xpBatch: 'Batch', xpAny: 'All',
  xpPrev: 'Preview', xpN: (n) => `${n} rows`, xpFields: 'Columns', xpNone: 'Nothing matches.', xpCsv: 'Download CSV', xpXlsx: 'Download Excel (XLSX)',
  xpNote: 'Use XLSX to keep the leading 0 of phone numbers in Excel. This is a readable file, not a full backup.', xpBadDate: '"From" cannot be after "To".',
  ipHint: 'Bring in an old admission list (Excel .xlsx or .csv). It is checked first — nothing is saved until you approve. For PDF or photos, save as Excel/CSV first.',
  ipBatch: 'Into which batch', ipFile: 'Choose file', ipPdf: 'PDF cannot be read directly. Save it as Excel or CSV first.', ipBadFile: 'Could not read the file. Use .xlsx or .csv.',
  ipRows: (n, f) => `${n} rows found (${f})`, ipMap: 'Which column goes where', ipSkipCol: '— skip —', ipCheck: 'Check', ipNeedBatch: 'Choose a batch first.', ipNeedName: 'Choose the name column.',
  ipF: { sid: 'SRS ID (if any)', roll: 'Roll', name_bn: 'Name (Bangla)', name_en: 'Name (English)', guardian: 'Guardian', gphone: 'Guardian phone', phone: 'Student phone', dob: 'Date of birth', adm_date: 'Admission date', address: 'Address', school: 'School/college', gender: 'Gender', blood: 'Blood group' },
  ipE: { name: 'no name', gphone: 'phone missing/wrong', phone: 'phone wrong', adm_date: 'admission date missing/wrong', dob: 'birth date wrong', sid: 'SRS ID wrong', roll: 'roll wrong', sid_taken: 'SRS ID already used', save: 'not saved' },
  ipD: { sid_in_srs: 'SRS ID already in SRS', person_in_srs: 'same name and phone already in SRS', sid_in_file: 'same SRS ID twice in file', person_in_file: 'same person twice in file' },
  ipRollTaken: 'roll in use, a new roll will be given', ipOk: 'OK', ipSum: (ok, w, b) => `OK ${ok} · check ${w} · left out ${b}`, ipConfirm: 'I checked the ticked rows — save them',
  ipSave: (n) => `Save ${n} rows`, ipDone: (n) => `${n} students added ✓`, ipRow: 'Row',
  bkH: 'Full backup', bkHint: 'All admissions, fees, receipts, attendance, results, routines, notices and messages in one file. No passwords, logins or SMS key. Photos stay in private storage. Keep the file private.',
  bkDown: 'Download backup file', bkSnapH: 'Saved snapshots', bkSnapHint: 'A snapshot is taken every day at 10 AM (last 7 days) and monthly on the 1st (last 12 months). One is also kept before every restore.',
  bkSnapNow: 'Take a snapshot now', bkSnapNone: 'No snapshots yet.', bkK: { daily: 'Daily', monthly: 'Monthly', manual: 'Manual', prerestore: 'Before restore' }, bkRows: (n) => `${n} rows`,
  bkDl: 'Download', bkUse: 'Restore from this', bkResH: 'Restore (bring data back)', bkResHint: 'The whole file is checked first without touching current data. When you confirm, a snapshot of the current data is kept and everything is replaced at once. Staff accounts and logins do not change.',
  bkFile: 'Choose backup file', bkChecked: 'Check result', bkTbl: 'Table', bkIn: 'In backup', bkNow: 'Now', bkOkMsg: (d) => `File is fine (backup of ${d}).`, bkBadMsg: 'The file has problems — it cannot be restored:',
  bkType: 'Type RESTORE in capitals to confirm', bkGo: 'Replace all current data and restore', bkDone: 'Restored ✓ A snapshot of the earlier data is kept.', bkFmt: 'This is not an SRS backup file.', bkSnapDone: 'Snapshot taken ✓', bkT: { programs: 'Programs', batches: 'Batches', students: 'Students', att_days: 'Attendance days', att_marks: 'Attendance', att_changes: 'Attendance changes', fee_rates: 'Fee rates', waivers: 'Waivers', waiver_log: 'Waiver history', receipts: 'Receipts', receipt_lines: 'Receipt months', expenses: 'Expenses / bills', routines: 'Routines', exams: 'Exams', exam_marks: 'Marks', notices: 'Notices', sms_templates: 'SMS templates', sms_sends: 'Message sends', sms_msgs: 'Messages', sms_reminded: 'Reminders' } });
Object.assign(T.bn.acts, { import: 'পুরোনো ভর্তি ইমপোর্ট', backup_download: 'ব্যাকআপ ডাউনলোড', backup_snapshot: 'স্ন্যাপশট', restore: 'রিস্টোর' });
Object.assign(T.en.acts, { import: 'Old admissions imported', backup_download: 'Backup downloaded', backup_snapshot: 'Snapshot', restore: 'Restore' });
const dt = { tab: 'exp', batches: null, xp: { type: 'admissions', range: false, from: '', to: '', program: '', cls: '', batch: '' }, xd: null, ip: null, bk: null, chk: null, chkSrc: null };
Object.assign(views, {
  backup: () => shell('backup', `<h1 id="h">${t('nav').backup}</h1><p class="muted">${t('dtHint')}</p><p class="err" id="derr" role="alert"></p>
    <div class="row ptabs rptabs dttabs" role="group" aria-label="${t('nav').backup}">${Object.keys(t('dtTabs')).map((k) => `<button type="button" class="btn" data-dt="${k}">${t('dtTabs')[k]}</button>`).join('')}</div><div id="dtmain"></div>`),
});
Object.assign(PAGES, { backup: 'backup' });
Object.assign(ALLOW, { backup: ['owner'] });
async function bindBackup() {
  try { const [, b] = await call('/api/batches'); dt.batches = b.batches; } catch (x) { if (x !== 0) document.getElementById('derr').textContent = t('loadFail'); return; }
  if (screen !== 'backup') return;
  document.querySelector('.dttabs').onclick = (e) => { const b = e.target.closest('[data-dt]'); if (b) { dt.tab = b.dataset.dt; dtDraw(); } };
  dtDraw();
}
function dtDraw() {
  document.querySelectorAll('.dttabs [data-dt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dt === dt.tab)));
  ({ exp: xpDraw, imp: ipDraw, bk: bkDraw })[dt.tab](document.getElementById('dtmain'));
}
// --- files: CSV (UTF-8 with BOM, spreadsheet-safe) and a small XLSX writer/reader (no extra packages)
const safeCell = (v) => { const s = v == null ? '' : String(v); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; };
const toCsv = (fields, rows) => '\ufeff' + [fields, ...rows].map((r) => r.map((v) => `"${safeCell(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zipStore(files) { // [[name, Uint8Array]] → stored (uncompressed) zip
  const te = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const [name, data] of files) { const nb = te.encode(name), crc = crc32(data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true); cen.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length; }
  const cl = cen.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function toXlsx(fields, rows) {
  const te = new TextEncoder(), cell = (v, r, c) => { const ref = colName(c) + r;
    return typeof v === 'number' && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v ?? '')}</t></is></c>`; };
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${[fields, ...rows].map((r, i) => `<row r="${i + 1}">${r.map((v, j) => cell(v, i + 1, j)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zipStore([
    ['[Content_Types].xml', te.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')],
    ['_rels/.rels', te.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')],
    ['xl/workbook.xml', te.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="SRS" sheetId="1" r:id="rId1"/></sheets></workbook>')],
    ['xl/_rels/workbook.xml.rels', te.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')],
    ['xl/worksheets/sheet1.xml', te.encode(sheet)]]);
}
async function unzip(buf) { // → Map(name → Uint8Array); stored + deflate (browser DecompressionStream)
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = new Map(); let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), td = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!/^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(name)) continue;
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), data = u8.subarray(start, start + size);
    out.set(name, method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
  }
  return out;
}
async function readXlsx(buf) {
  const z = await unzip(buf), td = new TextDecoder(), dp = new DOMParser();
  const ss = z.has('xl/sharedStrings.xml') ? [...dp.parseFromString(td.decode(z.get('xl/sharedStrings.xml')), 'application/xml').getElementsByTagName('si')].map((si) => [...si.getElementsByTagName('t')].map((x) => x.textContent).join('')) : [];
  const name = [...z.keys()].filter((k) => k.startsWith('xl/worksheets/')).sort()[0]; if (!name) throw new Error('sheet');
  const doc = dp.parseFromString(td.decode(z.get(name)), 'application/xml'), rows = [];
  for (const r of doc.getElementsByTagName('row')) { const row = [];
    for (const c of r.getElementsByTagName('c')) { const ref = c.getAttribute('r') || '', col = ref ? [...ref.replace(/\d+/g, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
      const tp = c.getAttribute('t'), val = c.getElementsByTagName('v')[0]?.textContent ?? '';
      row[col] = tp === 's' ? ss[+val] ?? '' : tp === 'inlineStr' ? [...c.getElementsByTagName('t')].map((x) => x.textContent).join('') : tp === 'str' || tp === 'b' ? val : val === '' ? '' : Number(val); }
    rows.push([...row].map((x) => x ?? '')); }
  return rows;
}
function readCsv(text) {
  text = text.replace(/^\ufeff/, ''); const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim()));
}
const saveFile = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); };

function xpDraw(box) {
  const x = dt.xp, progs = [...new Map(dt.batches.map((b) => [b.program_id, b.program])).entries()], classes = [...new Set(dt.batches.map((b) => b.class).filter(Boolean))];
  box.innerHTML = `<section class="dcard dtform"><label>${t('xpType')}<select id="xpt">${Object.entries(t('xpT')).map(([k, v]) => opt(k, v, x.type === k)).join('')}</select></label>
    <div class="chips"><label class="chip"><input type="radio" name="xpr" value="0"${x.range ? '' : ' checked'}> ${t('xpAll')}</label><label class="chip"><input type="radio" name="xpr" value="1"${x.range ? ' checked' : ''}> ${t('xpRange')}</label></div>
    ${x.range ? `<div class="frow2"><label>${t('xpFrom')}<input type="date" id="xpf" value="${x.from}"></label><label>${t('xpTo')}<input type="date" id="xpto" value="${x.to}"></label></div>` : ''}
    ${x.type === 'expenses' ? '' : `<div class="frow3"><label>${t('xpProg')}<select id="xpp">${opt('', t('xpAny'), !x.program)}${progs.map(([id, n]) => opt(id, n, String(x.program) === String(id))).join('')}</select></label>
      <label>${t('xpCls')}<select id="xpc">${opt('', t('xpAny'), !x.cls)}${classes.map((c) => opt(c, clsName(c), x.cls === c)).join('')}</select></label>
      <label>${t('xpBatch')}<select id="xpb">${opt('', t('xpAny'), !x.batch)}${dt.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, String(x.batch) === String(b.id))).join('')}</select></label></div>`}
    <p class="muted">${t('xpNote')}</p><p class="err" id="xperr" role="alert"></p><div class="row smbtns"><button type="button" class="btn p" id="xpgo">${t('xpPrev')}</button></div></section><div id="xpout"></div>`;
  const rd = () => { x.type = document.getElementById('xpt').value; x.from = document.getElementById('xpf')?.value || ''; x.to = document.getElementById('xpto')?.value || '';
    x.program = document.getElementById('xpp')?.value || ''; x.cls = document.getElementById('xpc')?.value || ''; x.batch = document.getElementById('xpb')?.value || ''; dt.xd = null; };
  document.getElementById('xpt').onchange = () => { rd(); xpDraw(box); };
  box.querySelectorAll('[name=xpr]').forEach((r) => { r.onchange = () => { rd(); x.range = r.value === '1'; xpDraw(box); }; });
  document.getElementById('xpgo').onclick = (e) => { rd(); const er = document.getElementById('xperr'); er.textContent = '';
    if (x.range && x.from && x.to && x.from > x.to) { er.textContent = t('xpBadDate'); return; }
    const q = new URLSearchParams({ type: x.type }); if (x.range) { if (x.from) q.set('from', x.from); if (x.to) q.set('to', x.to); }
    if (x.type !== 'expenses') { if (x.program) q.set('program', x.program); if (x.cls) q.set('class', x.cls); if (x.batch) q.set('batch', x.batch); }
    busy(e.currentTarget, async () => { const [st, d] = await call('/api/export?' + q); if (st !== 200) { er.textContent = t('loadFail'); return; } dt.xd = d; xpOut(); }); };
  if (dt.xd) xpOut();
}
function xpOut() {
  const d = dt.xd, out = document.getElementById('xpout'), name = `srs-${d.type}-${dhakaDay()}`;
  out.innerHTML = `<section class="dcard"><h2>${t('xpT')[d.type]} · ${t('xpN')(num(d.rows.length))}</h2><p class="muted">${t('xpFields')}: ${d.fields.map(esc).join(', ')}</p>
    ${d.rows.length ? `<div class="tw" tabindex="0"><table class="mtab rptab"><tr>${d.fields.map((f) => `<th>${esc(f)}</th>`).join('')}</tr>${d.rows.slice(0, 5).map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>
    <div class="row smbtns"><button type="button" class="btn p" id="xpx">${t('xpXlsx')}</button><button type="button" class="btn" id="xpcsv">${t('xpCsv')}</button></div>` : `<p class="muted">${t('xpNone')}</p>`}</section>`;
  document.getElementById('xpx')?.addEventListener('click', () => saveFile(toXlsx(d.fields, d.rows), name + '.xlsx'));
  document.getElementById('xpcsv')?.addEventListener('click', () => saveFile(new Blob([toCsv(d.fields, d.rows)], { type: 'text/csv;charset=utf-8' }), name + '.csv'));
}

const IP_GUESS = { sid: /srs|id/i, roll: /roll|রোল/i, name_bn: /নাম|bangla|বাংলা/i, name_en: /english|name|ইংরেজি/i, guardian: /guardian|father|অভিভাবক|পিতা/i, gphone: /guardian.*(phone|mobile)|অভিভাবক.*(ফোন|মোবাইল)|parent.*phone/i,
  phone: /phone|mobile|ফোন|মোবাইল/i, dob: /birth|dob|জন্ম/i, adm_date: /admission|adm|ভর্তি.*তারিখ|date|তারিখ/i, address: /address|ঠিকানা/i, school: /school|college|স্কুল|কলেজ|প্রতিষ্ঠান/i, gender: /gender|sex|লিঙ্গ/i, blood: /blood|রক্ত/i };
const IP_DATE = (v) => { if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const s = asc(String(v ?? '').trim()); let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s; };
function ipDraw(box) {
  const ip = dt.ip;
  box.innerHTML = `<section class="dcard dtform"><p class="muted">${t('ipHint')}</p>
    <label>${t('ipBatch')}<select id="ipb"><option value="">—</option>${dt.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, ip && String(ip.batch) === String(b.id))).join('')}</select></label>
    <label>${t('ipFile')}<input type="file" id="ipf" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.pdf"></label><p class="err" id="iperr" role="alert"></p>
    ${ip?.head ? `<p><b>${t('ipRows')(num(ip.rows.length), esc(ip.file))}</b></p><h3>${t('ipMap')}</h3><div class="ipmap">${Object.keys(t('ipF')).map((k) => `<label>${t('ipF')[k]}<select data-k="${k}">${opt('', t('ipSkipCol'), ip.map[k] === '')}${ip.head.map((h, i) => opt(i, h || `#${i + 1}`, String(ip.map[k]) === String(i))).join('')}</select></label>`).join('')}</div>
    <div class="row smbtns"><button type="button" class="btn p" id="ipchk">${t('ipCheck')}</button></div>` : ''}</section><div id="ipout"></div>`;
  document.getElementById('ipb').onchange = (e) => { dt.ip = { ...(dt.ip || {}), batch: e.target.value, res: null }; document.getElementById('ipout').innerHTML = ''; };
  document.getElementById('ipf').onchange = async (e) => { const f = e.target.files[0], er = document.getElementById('iperr'); er.textContent = ''; if (!f) return;
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { er.textContent = t('ipPdf'); return; }
    let rows; try { rows = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer()) : readCsv(await f.text()); } catch { er.textContent = t('ipBadFile'); return; }
    if (rows.length < 2) { er.textContent = t('ipBadFile'); return; }
    const head = rows[0].map((h) => String(h).trim()), map = {}, used = new Set();
    for (const k of ['gphone', 'adm_date', 'dob', 'name_en', 'name_bn', 'sid', 'roll', 'guardian', 'phone', 'address', 'school', 'gender', 'blood']) {
      const i = head.findIndex((h, j) => !used.has(j) && IP_GUESS[k].test(h) && !(k === 'name_en' && /বাংলা|bangla/i.test(h)) && !(k === 'sid' && /guardian|অভিভাবক/i.test(h)));
      map[k] = i < 0 ? '' : i; if (i >= 0) used.add(i); }
    dt.ip = { batch: document.getElementById('ipb').value, file: f.name, head, rows: rows.slice(1), map, res: null }; ipDraw(box); };
  box.querySelectorAll('.ipmap select').forEach((s) => { s.onchange = () => { dt.ip.map[s.dataset.k] = s.value === '' ? '' : Number(s.value); dt.ip.res = null; document.getElementById('ipout').innerHTML = ''; }; });
  document.getElementById('ipchk')?.addEventListener('click', (e) => { const er = document.getElementById('iperr'); er.textContent = '';
    if (!ip.batch) { er.textContent = t('ipNeedBatch'); return; } if (ip.map.name_bn === '' && ip.map.name_en === '') { er.textContent = t('ipNeedName'); return; }
    ip.objs = ip.rows.map((r) => Object.fromEntries(Object.entries(ip.map).filter(([, i]) => i !== '').map(([k, i]) => [k, ['dob', 'adm_date'].includes(k) ? IP_DATE(r[i]) : String(r[i] ?? '').trim()])));
    busy(e.currentTarget, async () => { const res = []; for (let i = 0; i < ip.objs.length; i += 2000) { const [st, r] = await call('/api/import/check', { batch: Number(ip.batch), rows: ip.objs.slice(i, i + 2000) });
      if (st !== 200) { er.textContent = t('loadFail'); return; } res.push(...r.rows); }
      ip.res = res; ip.pick = res.map((r) => !r.err.length && !r.dup.length); ipOut(); }); });
  if (ip?.res) ipOut();
}
function ipOut() {
  const ip = dt.ip, out = document.getElementById('ipout'), ok = ip.res.filter((r) => !r.err.length && !r.dup.length).length, bad = ip.res.filter((r) => r.err.length).length;
  out.innerHTML = `<section class="dcard"><p><b>${t('ipSum')(num(ok), num(ip.res.length - ok - bad), num(bad))}</b></p><div class="tw" tabindex="0"><table class="mtab rptab iptab"><tr><th></th><th>${t('ipRow')}</th><th>${t('ipF').name_bn}</th><th>${t('ipF').gphone}</th><th>${t('ipF').adm_date}</th><th>SRS ID</th><th></th></tr>
    ${ip.res.map((r, i) => { const o = ip.objs[i]; return `<tr><td><input type="checkbox" data-i="${i}"${ip.pick[i] ? ' checked' : ''}${r.err.length ? ' disabled' : ''} aria-label="${t('ipRow')} ${i + 2}"></td><td>${num(i + 2)}</td><td>${esc(o.name_bn || o.name_en || '')}</td><td>${esc(o.gphone || o.phone || '')}</td><td>${esc(o.adm_date || '')}</td><td>${esc(o.sid || '')}</td>
      <td>${r.err.map((x) => pill('bad', t('ipE')[x] || x)).join(' ')}${r.dup.map((x) => pill('warn', t('ipD')[x])).join(' ')}${r.roll_taken ? pill('', t('ipRollTaken')) : ''}${!r.err.length && !r.dup.length ? pill('ok', t('ipOk')) : ''}</td></tr>`; }).join('')}</table></div>
    <label class="confirm"><input type="checkbox" id="ipok"> ${t('ipConfirm')}</label><p class="err" id="ipserr" role="alert"></p><div class="row"><button type="button" class="btn p" id="ipsave" disabled>${t('ipSave')(num(ip.pick.filter(Boolean).length))}</button></div></section>`;
  const sv = document.getElementById('ipsave'), okb = document.getElementById('ipok'), upd = () => { const n = ip.pick.filter(Boolean).length; sv.textContent = t('ipSave')(num(n)); sv.disabled = !okb.checked || !n; };
  out.querySelector('.iptab').onchange = (e) => { const c = e.target.closest('[data-i]'); if (c) { ip.pick[Number(c.dataset.i)] = c.checked; upd(); } };
  okb.onchange = upd;
  sv.onclick = (e) => busy(e.currentTarget, async () => { const rows = ip.objs.filter((_, i) => ip.pick[i]); let saved = 0;
    for (let i = 0; i < rows.length; i += 500) { const [st, r] = await call('/api/import/commit', { batch: Number(ip.batch), rows: rows.slice(i, i + 500) }); if (st !== 200) { document.getElementById('ipserr').textContent = t('loadFail'); return; } saved += r.saved; }
    soon(t('ipDone')(num(saved))); dt.ip = null; dtDraw(); });
}

async function bkDraw(box) {
  box.innerHTML = '<div class="spin" aria-hidden="true"></div>';
  const [st, d] = await call('/api/backup'); if (st !== 200 || screen !== 'backup' || dt.tab !== 'bk') return;
  const kb = (n) => num(Math.max(1, Math.round(n / 1024))) + ' KB';
  box.innerHTML = `<section class="dcard"><h2>${t('bkH')}</h2><p class="muted">${t('bkHint')}</p><div class="row smbtns"><a class="btn p" href="/api/backup/download" download id="bkdl">${t('bkDown')}</a></div></section>
    <section class="dcard"><div class="phead"><h2>${t('bkSnapH')}</h2><button type="button" class="btn" id="bksnap">${t('bkSnapNow')}</button></div><p class="muted">${t('bkSnapHint')}</p>
      <div id="bklist">${d.snapshots.length ? d.snapshots.map((s) => `<div class="srow"><div class="sinfo"><b>${t('bkK')[s.kind]} · ${when(s.at, true)}</b><small>${t('bkRows')(num(s.rows))} · ${kb(s.size)}</small></div>
        <div class="sact"><a class="btn" href="/api/backup/snapshot?key=${encodeURIComponent(s.key)}" download>${t('bkDl')}</a><button type="button" class="btn" data-key="${esc(s.key)}">${t('bkUse')}</button></div></div>`).join('') : `<p class="muted">${t('bkSnapNone')}</p>`}</div></section>
    <section class="dcard dtform" id="bkres"><h2>${t('bkResH')}</h2><p class="muted">${t('bkResHint')}</p><label>${t('bkFile')}<input type="file" id="bkf" accept=".json,application/json"></label><p class="err" id="bkerr" role="alert"></p><div id="bkchk"></div></section>`;
  document.getElementById('bksnap').onclick = (e) => busy(e.currentTarget, async () => { const [s2] = await call('/api/backup/snapshot', {}); if (s2 === 200) { soon(t('bkSnapDone')); bkDraw(box); } });
  document.getElementById('bklist').onclick = async (e) => { const b = e.target.closest('[data-key]'); if (!b) return;
    busy(b, async () => { const r = await fetch('/api/backup/snapshot?key=' + encodeURIComponent(b.dataset.key), { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) return;
      dt.chkSrc = { key: b.dataset.key }; await bkCheck(await r.json()); document.getElementById('bkres').scrollIntoView({ behavior: 'smooth' }); }); };
  document.getElementById('bkf').onchange = async (e) => { const f = e.target.files[0], er = document.getElementById('bkerr'); er.textContent = ''; document.getElementById('bkchk').innerHTML = ''; if (!f) return;
    let bk; try { bk = JSON.parse(await f.text()); } catch { er.textContent = t('bkFmt'); return; } dt.chkSrc = { backup: bk }; await bkCheck(bk); };
}
async function bkCheck(bk) {
  const er = document.getElementById('bkerr'), out = document.getElementById('bkchk');
  const [st, r] = await call('/api/restore/check', bk); if (st !== 200) { er.textContent = t('bkFmt'); return; }
  out.innerHTML = `<h3>${t('bkChecked')}</h3>${r.ok ? `<p class="note ok">${t('bkOkMsg')(dmy(r.day))}</p>` : `<p class="note warn">${t('bkBadMsg')}</p><ul>${r.problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`}
    <div class="tw" tabindex="0"><table class="mtab sm"><tr><th>${t('bkTbl')}</th><th class="num">${t('bkIn')}</th><th class="num">${t('bkNow')}</th></tr>${Object.keys(r.counts).map((k) => `<tr><td>${esc(t('bkT')[k] || k)}</td><td class="num">${num(r.counts[k])}</td><td class="num">${num(r.current[k])}</td></tr>`).join('')}</table></div>
    ${r.ok ? `<label>${t('bkType')}<input id="bkword" autocomplete="off" spellcheck="false" autocapitalize="characters"></label><div class="row"><button type="button" class="btn bad" id="bkgo" disabled>${t('bkGo')}</button></div>` : ''}`;
  const w = document.getElementById('bkword'); if (!w) return;
  w.oninput = () => { document.getElementById('bkgo').disabled = w.value.trim() !== 'RESTORE'; };
  document.getElementById('bkgo').onclick = (e) => busy(e.currentTarget, async () => { const [s2] = await call('/api/restore', { confirm: 'RESTORE', ...dt.chkSrc });
    if (s2 !== 200) { er.textContent = t('loadFail'); return; } soon(t('bkDone')); dt.chkSrc = null; bkDraw(document.getElementById('dtmain')); });
}
Object.assign(BINDS, { backup: bindBackup });


function toggleMenu(open) {
  const m = document.getElementById('menu'), b = document.getElementById('acct');
  const on = open ?? m.hidden;
  if (on) { document.getElementById('mname').textContent = user.name; document.getElementById('mrole').textContent = T[lang].roles[user.role] || ''; }
  m.hidden = !on; b.setAttribute('aria-expanded', String(on));
}

function show(next) { screen = next; render(); }

// Field check before sending: returns the first invalid input, or null.
function checkFields(em, pw) {
  const set = fieldErr;
  const v = em.value.trim();
  const a = set(em, !v ? 'emEmpty' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'emBad');
  const b = set(pw, pw.value ? '' : 'pwEmpty');
  return a || b;
}

// Disables the button with a minute countdown while the cooldown lasts for this email.
function showLock() {
  const go = document.getElementById('go'), em = document.getElementById('em');
  clearInterval(lockTimer);
  const tick = () => {
    const left = lockUntil - Date.now();
    if (!go.isConnected) return clearInterval(lockTimer);
    if (left <= 0 || em.value.trim().toLowerCase() !== lockEmail) {
      clearInterval(lockTimer); go.disabled = false; go.textContent = t('submit'); return;
    }
    go.disabled = true; go.textContent = t('retryIn')(Math.ceil(left / 60000));
  };
  tick(); lockTimer = setInterval(tick, 15000);
}

function bindEye(pw, eye) {
  eye.onclick = () => {
    const on = pw.type === 'password';
    pw.type = on ? 'text' : 'password';
    eye.textContent = t(on ? 'hide' : 'show');
    eye.setAttribute('aria-pressed', String(on));
  };
}

function fieldErr(el, k) {
  document.getElementById(el.id + '-err').textContent = k ? t(k) : '';
  if (k) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  return k ? el : null;
}

// Mirrors the server rules (server is the authority).
const COMMON = ['password123', '1234567890', 'qwertyuiop', '0123456789', 'bangladesh', 'srsacademy', 'thakurgaon', 'admin12345', 'welcome123'];
function pwProblem(v, email) {
  if (v.length < 10) return 'short';
  const low = v.toLowerCase(), local = email.split('@')[0].toLowerCase();
  if (local.length >= 3 && low.includes(local)) return 'pwEmail';
  if (COMMON.includes(low) || /^(.)\1+$/.test(v)) return 'common';
  return '';
}

function bindAct(keep) {
  const pw = document.getElementById('pw'), pw2 = document.getElementById('pw2');
  document.getElementById('iname').textContent = invite.name; // textContent: never parse as HTML
  document.getElementById('iemail').textContent = invite.email;
  document.getElementById('uname').value = invite.email; // lets password managers save the right username
  document.getElementById('irole').textContent = T[lang].roles[invite.role] || '';
  if (keep) [pw.value, pw2.value] = keep;
  bindEye(pw, document.getElementById('eye'));
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById('go'), err = document.getElementById('err');
    err.textContent = '';
    const a = fieldErr(pw, pwProblem(pw.value, invite.email));
    const b = fieldErr(pw2, !a && pw2.value !== pw.value ? 'mismatch' : '');
    if (a || b) { (a || b).focus(); return; }
    go.disabled = true; go.textContent = t('wait');
    try {
      const r = await fetch(reset ? '/api/reset' : '/api/activate', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: actToken, password: pw.value }),
      });
      if (r.ok) { prefill = invite.email; actToken = ''; invite = null; show('actDone'); return; }
      if (r.status === 410) { actToken = ''; show('actBad'); return; }
      if (r.status === 429) { show('actBusy'); return; }
      const reason = (await r.json().catch(() => ({}))).reason;
      if (r.status === 400 && reason) { fieldErr(pw, reason === 'email' ? 'pwEmail' : reason).focus(); }
      else err.textContent = t('offline');
    } catch { err.textContent = t('offline'); }
    go.disabled = false; go.textContent = t('actGo');
  };
}

async function startActivation() {
  actToken = location.hash.slice(1);
  history.replaceState(null, '', location.pathname); // drop the token from the address bar and history
  show('check');
  if (!/^[A-Za-z0-9_-]{43}$/.test(actToken)) { show('actBad'); return; }
  try {
    const r = await fetch(reset ? '/api/reset/check' : '/api/invite/check', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: actToken }),
    });
    if (r.ok) { invite = (await r.json()).invite; show('act'); return; }
    show(r.status === 429 ? 'actBusy' : 'actBad');
  } catch { show('actBad'); }
}

// Always the same answer, whether or not the email has an account (the server sends the mail).
function bindForgot() {
  const em = document.getElementById('em');
  em.value = prefill;
  em.oninput = () => { prefill = em.value.trim(); }; // kept across language switch
  document.getElementById('back').onclick = () => { prefill = em.value.trim(); show('login'); };
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById('go'), err = document.getElementById('err'), v = em.value.trim();
    err.textContent = '';
    if (fieldErr(em, !v ? 'emEmpty' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'emBad')) { em.focus(); return; }
    go.disabled = true; go.textContent = t('wait');
    try {
      const r = await fetch('/api/reset/request', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: v }),
      });
      if (r.ok) { prefill = v; show('sent'); return; }
      err.textContent = t(r.status === 429 ? 'busy' : 'offline');
    } catch { err.textContent = t('offline'); }
    go.disabled = false; go.textContent = t('fgGo');
  };
}

function bindLogin(keep) {
  const em = document.getElementById('em'), pw = document.getElementById('pw');
  document.getElementById('forgot').onclick = () => { prefill = em.value.trim(); show('forgot'); };
  if (keep) { em.value = keep.em; pw.value = keep.pw; }
  bindEye(pw, document.getElementById('eye'));
  em.oninput = () => { if (lockUntil > Date.now()) showLock(); };
  if (flash) { document.getElementById('err').textContent = t(flash); flash = ''; }
  if (lockUntil > Date.now()) { em.value = em.value || lockEmail; document.getElementById('err').textContent = t('locked'); showLock(); }
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById('go'), err = document.getElementById('err');
    err.textContent = '';
    const bad = checkFields(em, pw);
    if (bad) { bad.focus(); return; }
    go.disabled = true; go.textContent = t('wait');
    try {
      const r = await fetch('/api/login', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: em.value, password: pw.value }),
      });
      if (r.ok) {
        const d = await r.json();
        lockUntil = 0; lockEmail = em.value.trim().toLowerCase();
        if (d.mfa) { recMode = false; mfa = { setup: d.mfa === 'setup' }; show(d.mfa === 'setup' ? 'mfaSetup' : 'mfaCode'); return; }
        user = d.user; show('dash'); return;
      }
      if (r.status === 429) {
        const secs = Number((await r.json().catch(() => ({}))).retry_after) || 900;
        lockUntil = Date.now() + Math.min(secs, 900) * 1000; lockEmail = em.value.trim().toLowerCase();
        err.textContent = t('locked'); pw.value = ''; showLock(); return;
      }
      err.textContent = t('failed');
    } catch { err.textContent = t('offline'); }
    pw.value = '';
    go.disabled = false; go.textContent = t('submit');
  };
}

// Back to sign-in, with a message (expired / locked). The server already dropped the pending step.
function toLogin(msg) { mfa = null; flash = msg || ''; prefill = lockEmail; show('login'); document.getElementById('pw').focus(); }

function loadQr() {
  return window.qrcode ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = '/vendor/qrcode.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
}

async function drawSetup() {
  try {
    if (!mfa.uri) {
      const r = await fetch('/api/mfa/setup', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) return toLogin('expiredMsg');
      Object.assign(mfa, await r.json());
    }
    await loadQr();
  } catch { document.getElementById('err').textContent = t('offline'); return; }
  const cv = document.getElementById('qr');
  if (!cv) return;
  document.getElementById('key').textContent = mfa.secret.match(/.{1,4}/g).join(' ');
  const q = window.qrcode(0, 'M'); q.addData(mfa.uri); q.make();
  const n = q.getModuleCount(), cell = 6, pad = 4, size = (n + pad * 2) * cell, c = cv.getContext('2d');
  cv.width = cv.height = size;
  c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect((x + pad) * cell, (y + pad) * cell, cell, cell);
}

function bindMfa(keep) {
  const code = document.getElementById('code');
  if (keep) code.value = keep;
  if (screen === 'mfaSetup') drawSetup();
  document.getElementById('back').onclick = () => toLogin();
  const rec = document.getElementById('rec');
  if (rec) rec.onclick = () => { recMode = !recMode; render(); document.getElementById('code').focus(); };
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const go = document.getElementById('go'), err = document.getElementById('err'), label = go.textContent;
    err.textContent = '';
    const v = code.value.replace(/[\s-]/g, '');
    const isRec = recMode && screen === 'mfaCode';
    if (fieldErr(code, !v ? 'codeEmpty' : isRec ? (/^[A-Za-z2-7]{10}$/.test(v) ? '' : 'recBad') : (/^\d{6}$/.test(v) ? '' : 'codeBad'))) { code.focus(); return; }
    go.disabled = true; go.textContent = t('wait');
    try {
      const r = await fetch('/api/mfa/verify', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: v }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { user = d.user; mfa = null; if (d.recovery) { recCodes = d.recovery; show('mfaCodes'); } else show('dash'); return; }
      if (r.status === 429) { lockUntil = Date.now() + Math.min(Number(d.retry_after) || 900, 900) * 1000; return toLogin(); }
      if (r.status === 401 && d.error === 'expired') return toLogin('expiredMsg');
      if (r.status === 401) { code.value = ''; fieldErr(code, 'wrong'); code.focus(); }
      else err.textContent = t('offline');
    } catch { err.textContent = t('offline'); }
    go.disabled = false; go.textContent = label;
  };
}

function bindCodes() {
  const fmt = recCodes.map((c) => c.slice(0, 5) + '-' + c.slice(5));
  const ul = document.getElementById('codes');
  for (const c of fmt) { const li = document.createElement('li'); li.textContent = c; ul.append(li); }
  const text = `SRS Academy recovery codes (${new Date().toISOString().slice(0, 10)})\n${fmt.join('\n')}\n`;
  document.getElementById('copy').onclick = async (e) => {
    try { await navigator.clipboard.writeText(text); e.target.textContent = t('copied'); } catch {}
  };
  document.getElementById('dl').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'srs-recovery-codes.txt';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const saved = document.getElementById('saved'), go = document.getElementById('todash');
  saved.onchange = () => { go.disabled = !saved.checked; };
  go.onclick = () => { recCodes = null; show('dash'); };
}

async function signOut() {
  try { await fetch('/api/logout', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch {}
  user = null; dashData = null; setup = null; prStudent = null; acData = null; rcCache = new Map(); rc.pick = new Set(); Object.assign(fee, { month: '', batch: 0, student: 0, filter: '', paid: null }); setPhoto(null); adm = { prog: 0, cls: null, batch: 0, f: {}, photo: null, url: '', note: '', ver: 0, done: null }; toggleMenu(false);
  show('login');
}

async function checkSession() {
  show('check');
  try {
    const r = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
    if (r.ok) { user = (await r.json()).user; show('dash'); return; }
  } catch {}
  show('login');
}

document.getElementById('lang').onclick = document.getElementById('lang2').onclick = (e) => {
  const b = e.target.closest('button[data-lang]');
  if (!b || b.dataset.lang === lang) return;
  lang = b.dataset.lang; store.set('srs-lang', lang); applyLang(); render();
};
document.getElementById('acct').onclick = () => toggleMenu();
document.getElementById('out').onclick = signOut;
document.getElementById('bell').onclick = () => soon();
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.getElementById('menu').hidden) { toggleMenu(false); document.getElementById('acct').focus(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('#menu,#acct') && !document.getElementById('menu').hidden) toggleMenu(false); });
document.getElementById('theme').onclick = () => {
  const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('srs-theme', mode); setTheme(mode);
};

// ---- Students (owner + office): find, open, correct details (reason required, audited), jump to fees / history / print.
// ---- Teachers (owner): directory with name, subject, phone, email, address. ----
Object.assign(T.bn, { stHint: 'সব শিক্ষার্থী খুঁজুন, খুলুন, তথ্য ঠিক করুন। SRS ID, ব্যাচ আর রোল বদলায় না।', stAllB: 'সব ব্যাচ', stFind: 'নাম, রোল, ফোন বা SRS ID', stGo: 'খুঁজুন',
  stN: (n, m) => n > m ? `মোট ${n} জন · প্রথম ${m} জন দেখানো হচ্ছে (খুঁজে ছোট করুন)` : `মোট ${n} জন`, stNone: 'কেউ পাওয়া যায়নি।', stOpen: 'খুলুন', stBack: '← তালিকা',
  stPay: 'টাকা নিন', stHist: 'পুরো ইতিহাস (ফি, হাজিরা, ফল)', stPrint: 'ফর্ম / আইডি কার্ড প্রিন্ট', stEdit: 'তথ্য সংশোধন', stReason: 'সংশোধনের কারণ', stSave: 'সংরক্ষণ', stCancel: 'বাতিল',
  stSaved: 'তথ্য সংশোধন হয়েছে ✓', stSame: 'কিছু বদলানো হয়নি।', stEditHint: 'নাম, ফোন, ঠিকানা ইত্যাদি ঠিক করা যায়। কারণসহ অডিট লগে থাকে।', stPh: 'অভিভাবকের ফোন',
  stE: { reason: 'কারণ লিখুন (৩–২০০ অক্ষর)।', name: 'বাংলা বা ইংরেজি নাম দিন।', phone: 'শিক্ষার্থীর ফোন ঠিক নয় (01XXXXXXXXX)।', gphone: 'অভিভাবকের ফোন ঠিক নয় (একটি ফোন লাগবেই)।', dob: 'জন্ম তারিখ ঠিক নয়।' },
  tcHint: 'শিক্ষকদের যোগাযোগের তালিকা। অ্যাপে লগইনের অ্যাকাউন্ট আলাদা: "স্টাফ অ্যাকাউন্ট" থেকে আমন্ত্রণ পাঠান। ক্লাস ভাগ রুটিনে।',
tcAdd: 'শিক্ষক যোগ করুন', tcName: 'নাম', tcSub: 'বিষয় (ঐচ্ছিক)', tcPhone: 'ফোন', tcEmail: 'ইমেইল', tcAddr: 'ঠিকানা', tcSave: 'সংরক্ষণ', tcCancel: 'বাতিল', tcEdit: 'বদলান', tcDel: 'তালিকা থেকে সরান',
  tcNone: 'এখনো কোনো শিক্ষক যোগ করা হয়নি।', tcLogin: 'অ্যাপ অ্যাকাউন্ট আছে', tcSaved: 'সংরক্ষণ হয়েছে ✓', tcDelOk: 'তালিকা থেকে সরানো হয়েছে ✓', tcCall: 'কল করুন',
  tcE: { name: 'নাম দিন (৮০ অক্ষরের মধ্যে)।', phone: 'ফোন ঠিক নয় (01XXXXXXXXX)।', email: 'ইমেইল ঠিক নয়।', address: 'ঠিকানা ২০০ অক্ষরের মধ্যে।', subject: 'বিষয় ৮০ অক্ষরের মধ্যে।' } });
Object.assign(T.en, { stHint: 'Find any student, open them and correct details. SRS ID, batch and roll never change.', stAllB: 'All batches', stFind: 'Name, roll, phone or SRS ID', stGo: 'Find',
  stN: (n, m) => n > m ? `${n} in total · first ${m} shown (search to narrow)` : `${n} in total`, stNone: 'No one found.', stOpen: 'Open', stBack: '← List',
  stPay: 'Take payment', stHist: 'Full history (fees, attendance, results)', stPrint: 'Print form / ID card', stEdit: 'Correct details', stReason: 'Reason for the change', stSave: 'Save', stCancel: 'Cancel',
  stSaved: 'Details corrected ✓', stSame: 'Nothing was changed.', stEditHint: 'Name, phones, address and so on can be corrected. Kept in the audit log with the reason.', stPh: 'Guardian phone',
  stE: { reason: 'Write a reason (3–200 characters).', name: 'Give a Bangla or English name.', phone: 'Student phone is not valid (01XXXXXXXXX).', gphone: 'Guardian phone is not valid (one phone is needed).', dob: 'Date of birth is not valid.' },
  tcHint: 'Contact list of teachers. App sign-in accounts are separate: invite them from "Staff accounts". Class assignments live in the routine.',
tcAdd: 'Add teacher', tcName: 'Name', tcSub: 'Subject (optional)', tcPhone: 'Phone', tcEmail: 'Email', tcAddr: 'Address', tcSave: 'Save', tcCancel: 'Cancel', tcEdit: 'Edit', tcDel: 'Remove from list',
  tcNone: 'No teachers added yet.', tcLogin: 'Has app account', tcSaved: 'Saved ✓', tcDelOk: 'Removed from the list ✓', tcCall: 'Call',
  tcE: { name: 'Give a name (up to 80 characters).', phone: 'Phone is not valid (01XXXXXXXXX).', email: 'Email is not valid.', address: 'Address up to 200 characters.', subject: 'Subject up to 80 characters.' } });
Object.assign(T.bn.acts, { student_edit: 'শিক্ষার্থীর তথ্য সংশোধন', teacher_add: 'শিক্ষক যোগ', teacher_edit: 'শিক্ষকের তথ্য বদল', teacher_remove: 'শিক্ষক তালিকা থেকে সরানো' });
Object.assign(T.en.acts, { student_edit: 'Student details corrected', teacher_add: 'Teacher added', teacher_edit: 'Teacher edited', teacher_remove: 'Teacher removed' });
Object.assign(views, {
  students: () => shell('students', `<h1 id="h">${t('nav').students}</h1><p class="muted">${t('stHint')}</p><p class="err" id="derr" role="alert"></p>
    <form class="dcard row stfind" id="stf"><label>${t('rpBatch')}<select id="stb"><option value="0">${t('stAllB')}</option></select></label>
      <input type="search" id="stq" maxlength="40" placeholder="${t('stFind')}" aria-label="${t('stFind')}" autocomplete="off" spellcheck="false"><button class="btn p">${t('stGo')}</button></form>
    <div id="stmain"><div class="spin" aria-hidden="true"></div></div>`),
  teachers: () => shell('teachers', `<div class="phead"><h1 id="h">${t('nav').teachers}</h1><button type="button" class="btn p" id="tcnew">${t('tcAdd')}</button></div>
    <p class="muted">${t('tcHint')}</p><p class="err" id="derr" role="alert"></p><div id="tcform"></div><div id="tcmain"><div class="spin" aria-hidden="true"></div></div>`),
});
Object.assign(PAGES, { students: 'students', teachers: 'teachers' });
Object.assign(ALLOW, { students: ['owner', 'office'], teachers: ['owner', 'office'] }); // office adds and edits teachers; only the owner removes
ROLE_UI.office.side.splice(ROLE_UI.office.side.indexOf('students') + 1, 0, 'teachers'); ROLE_UI.office.tiles.splice(ROLE_UI.office.tiles.indexOf('students') + 1, 0, 'teachers');
const stu = { batch: 0, q: '', open: 0, batches: null };

async function bindStudents() {
  const derr = document.getElementById('derr'), f = document.getElementById('stf');
  if (!stu.batches) { try { const [, b] = await call('/api/batches'); stu.batches = b.batches; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; } }
  if (screen !== 'students') return;
  const sel = document.getElementById('stb');
  sel.insertAdjacentHTML('beforeend', stu.batches.map((b) => opt(b.id, `${b.program} · ${bName(b)}`, stu.batch === b.id)).join(''));
  document.getElementById('stq').value = stu.q;
  sel.onchange = () => { stu.batch = Number(sel.value); stu.open = 0; stLoad(); };
  f.onsubmit = (e) => { e.preventDefault(); stu.q = asc(document.getElementById('stq').value.trim()); stu.open = 0; stLoad(); };
  stu.open ? stOpen(stu.open) : stLoad();
}
async function stLoad() {
  const main = document.getElementById('stmain'), derr = document.getElementById('derr');
  derr.textContent = ''; document.getElementById('stf').hidden = false;
  main.innerHTML = '<div class="spin" aria-hidden="true"></div>';
  const qs = new URLSearchParams(); if (stu.batch) qs.set('batch', stu.batch); if (stu.q) qs.set('q', stu.q);
  let d; try { const [st, r] = await call('/api/students?' + qs); if (st !== 200) { main.innerHTML = ''; derr.textContent = t('loadFail'); return; } d = r; }
  catch (x) { main.innerHTML = ''; if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'students' || stu.open) return;
  main.innerHTML = `<section class="dcard"><p class="muted stn">${t('stN')(num(d.total), num(d.students.length))}</p>${d.students.length ? d.students.map((s) => `<div class="srow"><div class="sinfo"><b>${esc(s.name)}</b>
    <small>${esc(s.sid)} · ${esc(s.program)} · ${esc(clsName(s.class))} · ${esc(s.batch)} · ${t('exRoll')} ${rollTxt(s.roll)}</small>${s.gphone ? `<small>${t('stPh')}: <bdi>${esc(s.gphone)}</bdi></small>` : ''}</div>
    <div class="sact"><button type="button" class="btn" data-id="${s.id}">${t('stOpen')}</button></div></div>`).join('') : `<p class="muted">${t('stNone')}</p>`}</section>`;
  main.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) stOpen(Number(b.dataset.id)); };
}
async function stOpen(id) {
  const main = document.getElementById('stmain'), derr = document.getElementById('derr');
  stu.open = id; derr.textContent = ''; main.onclick = null;
  main.innerHTML = '<div class="spin" aria-hidden="true"></div>';
  let s; try { const [st, r] = await call('/api/student?id=' + id); if (st !== 200) { stu.open = 0; return stLoad(); } s = r.student; }
  catch (x) { main.innerHTML = ''; if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'students' || stu.open !== id) return;
  document.getElementById('stf').hidden = true;
  const F = t('f'), kv = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  main.innerHTML = `<section class="dcard ststu"><div class="phead"><h2 id="sth" tabindex="-1">${esc(s.name_bn || s.name_en)}</h2><button type="button" class="btn" id="stback">${t('stBack')}</button></div>
    <div class="dpair">${s.photo ? `<img src="${photoSrc(s)}" alt="" width="68" height="78">` : ''}<dl class="kv">${kv('SRS ID', s.sid)}${kv(t('rpBatch'), `${s.program} · ${clsName(s.class)} · ${s.batch}`)}${kv(t('exRoll'), String(s.roll).padStart(3, '0'))}
      ${kv(F.adm_date, dmy(s.adm_date))}${kv(F.name_en, s.name_en)}${kv(F.guardian, s.guardian)}${kv(F.gphone, s.gphone)}${kv(F.phone, s.phone)}${kv(F.school, s.school)}
      ${kv(F.dob, s.dob && dmy(s.dob))}${kv(F.blood, s.blood)}${kv(F.gender, s.gender && t(s.gender === 'Male' ? 'male' : 'female'))}${kv(F.address, s.address)}</dl></div>
    <div class="row stacts"><button type="button" class="btn p" id="stpay">${t('stPay')}</button><button type="button" class="btn" id="sthist">${t('stHist')}</button>
      <button type="button" class="btn" id="stprint">${t('stPrint')}</button><button type="button" class="btn" id="stedit" aria-expanded="false" aria-controls="stef">${t('stEdit')}</button></div>
    ${stForm(s)}</section>`;
  document.getElementById('sth').focus();
  document.getElementById('stback').onclick = () => { stu.open = 0; stLoad(); };
  document.getElementById('stpay').onclick = () => { Object.assign(fee, { student: id, batch: 0, from: 'home' }); show('fees'); scrollTo(0, 0); };
  document.getElementById('sthist').onclick = () => { rp.tab = 'student'; rp.sid = id; rp.q = ''; show('reports'); };
  document.getElementById('stprint').onclick = () => openPrint('id=' + id);
  const form = document.getElementById('stef'), eb = document.getElementById('stedit');
  eb.onclick = () => { form.hidden = !form.hidden; eb.setAttribute('aria-expanded', String(!form.hidden)); if (!form.hidden) form.querySelector('input').focus(); };
  form.querySelector('[data-x]').onclick = () => { form.hidden = true; eb.setAttribute('aria-expanded', 'false'); eb.focus(); };
  form.onsubmit = (e) => {
    e.preventDefault(); const err = document.getElementById('steerr'), val = (k) => form.elements[k].value;
    const b = { id, reason: val('reason').trim() }; for (const k of ['name_bn', 'name_en', 'phone', 'guardian', 'gphone', 'dob', 'address', 'school', 'gender', 'blood']) b[k] = k.endsWith('phone') ? asc(val(k)) : val(k);
    if (b.reason.length < 3) { err.textContent = t('stE').reason; form.elements.reason.focus(); return; }
    busy(form.querySelector('.btn.p'), async () => {
      const [st, r] = await call('/api/student/edit', b);
      if (st === 200) { soon(r.changed ? t('stSaved') : t('stSame')); if (r.changed) { dashData = null; stOpen(id); } return; }
      err.textContent = t('stE')[r.field] || t('loadFail');
    });
  };
}
function stForm(s) {
  const F = t('f'), today = dhakaDay();
  const inp = (k, a = '') => `<label>${F[k]}<input name="${k}" value="${esc(s[k])}" ${a}></label>`;
  const pk = (k, list) => `<label>${F[k]}<select name="${k}">${opt('', '—', !s[k])}${list.map(([x, l]) => opt(x, l, s[k] === x)).join('')}</select></label>`;
  return `<form id="stef" class="sub" hidden novalidate><p class="muted">${t('stEditHint')}</p><div class="agrid">${inp('name_bn', 'maxlength="80" autocomplete="off"')}${inp('name_en', 'maxlength="80" autocomplete="off"')}
    ${inp('phone', 'type="tel" inputmode="numeric" maxlength="16" autocomplete="off"')}${inp('guardian', 'maxlength="80" autocomplete="off"')}${inp('gphone', 'type="tel" inputmode="numeric" maxlength="16" autocomplete="off"')}
    ${inp('dob', `type="date" max="${today}" min="1950-01-01"`)}${inp('school', 'maxlength="120" autocomplete="off"')}${pk('gender', [['Male', t('male')], ['Female', t('female')]])}${pk('blood', BLOOD.map((b) => [b, b]))}
    <label class="w">${F.address}<textarea name="address" rows="2" maxlength="200">${esc(s.address)}</textarea></label>
    <label class="w">${t('stReason')}<input name="reason" maxlength="200" required autocomplete="off"></label></div>
    <p class="err" id="steerr" role="alert"></p><div class="row"><button class="btn p">${t('stSave')}</button><button type="button" class="btn" data-x="1">${t('stCancel')}</button></div></form>`;
}

let tcRows = [];
async function bindTeachers() {
  const nb = document.getElementById('tcnew'); if (nb) nb.onclick = () => tcEdit(null);
  tcLoad();
}
async function tcLoad() {
  const main = document.getElementById('tcmain'), derr = document.getElementById('derr');
  let d; try { const [st, r] = await call('/api/teachers'); if (st !== 200) { derr.textContent = t('loadFail'); return; } d = r; } catch (x) { if (x !== 0) derr.textContent = t('loadFail'); return; }
  if (screen !== 'teachers') return;
  tcRows = d.teachers;
  main.innerHTML = tcRows.length ? `<div class="tcgrid">${tcRows.map((x) => `<article class="dcard tcard"><h2>${esc(x.name)}</h2>${x.subject ? `<p class="muted">${esc(x.subject)}</p>` : ''}
    <dl class="kv">${x.phone ? `<dt>${t('tcPhone')}</dt><dd><a href="tel:${esc(x.phone)}" aria-label="${t('tcCall')} ${esc(x.phone)}"><bdi>${esc(x.phone)}</bdi></a></dd>` : ''}
      ${x.email ? `<dt>${t('tcEmail')}</dt><dd><bdi>${esc(x.email)}</bdi></dd>` : ''}${x.address ? `<dt>${t('tcAddr')}</dt><dd>${esc(x.address)}</dd>` : ''}</dl>
    ${x.has_login ? `<p>${pill('ok', t('tcLogin'))}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-e="${x.id}">${t('tcEdit')}</button>${isOwner() ? `<button type="button" class="btn bad" data-d="${x.id}" data-sure="1">${t('tcDel')}</button>` : ''}</div></article>`).join('')}</div>`
    : `<section class="dcard"><p class="muted">${t('tcNone')}</p></section>`;
  main.onclick = (e) => {
    const ed = e.target.closest('[data-e]'), del = e.target.closest('[data-d]');
    if (ed) tcEdit(tcRows.find((x) => x.id === Number(ed.dataset.e)));
    if (del && armed(del)) busy(del, async () => { const [st] = await call('/api/teacher/remove', { id: Number(del.dataset.d) }); if (st === 200) { soon(t('tcDelOk')); tcLoad(); } else derr.textContent = t('loadFail'); });
  };
}
function tcEdit(x) {
  const box = document.getElementById('tcform'), v = (k) => esc(x ? x[k] : '');
  box.innerHTML = `<form class="dcard" id="tcf" novalidate><h2>${x ? esc(x.name) : t('tcAdd')}</h2><div class="agrid">
    <label>${t('tcName')}<input name="name" maxlength="80" required autocomplete="off" value="${v('name')}"></label><label>${t('tcSub')}<input name="subject" maxlength="80" autocomplete="off" value="${v('subject')}"></label>
    <label>${t('tcPhone')}<input name="phone" type="tel" inputmode="numeric" maxlength="16" placeholder="01XXXXXXXXX" autocomplete="off" value="${v('phone')}"></label>
    <label>${t('tcEmail')}<input name="email" type="email" maxlength="120" autocomplete="off" value="${v('email')}"></label>
    <label class="w">${t('tcAddr')}<input name="address" maxlength="200" autocomplete="off" value="${v('address')}"></label></div>
    <p class="err" id="tcerr" role="alert"></p><div class="row"><button class="btn p">${t('tcSave')}</button><button type="button" class="btn" data-x="1">${t('tcCancel')}</button></div></form>`;
  const f = document.getElementById('tcf'); f.elements.name.focus();
  f.querySelector('[data-x]').onclick = () => { box.innerHTML = ''; document.getElementById('tcnew').focus(); };
  f.onsubmit = (e) => {
    e.preventDefault(); const err = document.getElementById('tcerr'), b = { name: f.elements.name.value, subject: f.elements.subject.value, phone: asc(f.elements.phone.value), email: f.elements.email.value, address: f.elements.address.value };
    if (!b.name.trim()) { err.textContent = t('tcE').name; f.elements.name.focus(); return; }
    if (x) b.id = x.id;
    busy(f.querySelector('.btn.p'), async () => { const [st, r] = await call('/api/teacher/save', b);
      if (st === 200) { box.innerHTML = ''; soon(t('tcSaved')); tcLoad(); } else err.textContent = t('tcE')[r.field] || t('loadFail'); });
  };
}
Object.assign(BINDS, { students: bindStudents, teachers: bindTeachers });

// ---- Step 15: phone install (Android: install prompt; iPhone: Share → Add to Home Screen) and an offline notice. Nothing installs by itself. ----
Object.assign(T.bn, { install: 'ফোনে অ্যাপ হিসেবে রাখুন', offline: 'ইন্টারনেট নেই — নতুন তথ্য আসবে না, কিছু সংরক্ষণও হবে না।',
  instIos: 'iPhone/iPad: Safari-তে নিচের Share (□↑) চাপুন → "Add to Home Screen" → Add। তারপর হোম স্ক্রিনের SRS Academy আইকন থেকে খুলুন।',
  instOther: 'ব্রাউজারের মেনু (⋮) থেকে "Install app" বা "Add to Home screen" বাছুন।', instDone: 'অ্যাপ হিসেবে রাখা হয়েছে ✓' });
Object.assign(T.en, { install: 'Install on this phone', offline: 'No internet — nothing new will load and nothing will be saved.',
  instIos: 'iPhone/iPad: in Safari tap Share (□↑) → "Add to Home Screen" → Add. Then open SRS Academy from the home screen icon.',
  instOther: 'From the browser menu (⋮) choose "Install app" or "Add to Home screen".', instDone: 'Installed ✓' });
let instEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function instShow() { document.getElementById('inst').hidden = standalone() || !(instEvt || isIos() || matchMedia('(pointer:coarse)').matches); }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instEvt = e; instShow(); });
addEventListener('appinstalled', () => { instEvt = null; instShow(); soon(t('instDone')); });
document.getElementById('inst').onclick = async () => {
  const help = document.getElementById('insthelp');
  if (instEvt) { instEvt.prompt(); await instEvt.userChoice.catch(() => {}); instEvt = null; instShow(); return; } // only after the person taps
  help.textContent = t(isIos() ? 'instIos' : 'instOther'); help.hidden = !help.hidden;
};
const offSync = () => { document.getElementById('offbar').hidden = navigator.onLine; document.body.classList.toggle('offline', !navigator.onLine); };
addEventListener('online', () => { offSync(); if (user && screen === 'dash') render(); });
addEventListener('offline', offSync);
// Back to the app after a while: refresh only the dashboard (read-only), never a screen that may have typing in it.
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (user && screen === 'dash' && Date.now() - hiddenAt > 60000) { dashData = null; render(); } });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/sw.js').catch(() => {});
instShow(); offSync();

const saved = store.get('srs-theme');
root.dataset.theme = saved === 'dark' || saved === 'light' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyLang();
reset = location.pathname === '/reset';
if (reset || location.pathname === '/activate') startActivation(); else checkSession();
