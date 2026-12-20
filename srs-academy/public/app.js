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
  office: { side: ['home', 'admit', 'collect', 'receipts', 'bills', 'students', 'routine', 'notice'],
    acts: ['collect', 'admit'], bnav: ['admit', 'collect', 'receipts'], tiles: ['students', 'receipts', 'bills', 'routine', 'notice'] },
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
  document.getElementById('cls').innerHTML = `<p class="muted">${t('noClass')}</p>`; // class rows come with the routine module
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
Object.assign(T.bn, { bHint: 'প্রোগ্রাম → শ্রেণি → ব্যাচ অনুযায়ী শিক্ষার্থী। রুটিন (সময়সূচি) পরের ধাপে যোগ হবে।', bNone: 'কোনো ব্যাচ নেই। "নতুন ভর্তি" পাতায় প্রোগ্রাম ও ব্যাচ যোগ করুন।',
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
Object.assign(T.en, { bHint: 'Students by Program → Class → Batch. The routine (timetable) comes in a later step.', bNone: 'No batches yet. Add programs and batches on the "New admission" page.',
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
      <span>${pill('', t('bN')(num(b.n)))}${attPill(b)}</span></div><div class="sact"><button type="button" class="btn" data-ros aria-expanded="false">${t('roster')}</button>
      ${canAtt ? `<button type="button" class="btn p" data-att>${t('aOpen')}</button>` : ''}</div><div class="ros" hidden></div></div>`).join('')}</section>`; }).join('')
    || `<section class="dcard"><p class="muted">${t('bNone')}</p></section>`;
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const row = b.closest('[data-b]'), id = Number(row.dataset.b);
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
const busy = async (btn, fn) => { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); try { await fn(); } catch (x) { if (x !== 0) throw x; } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); } };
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

const saved = store.get('srs-theme');
root.dataset.theme = saved === 'dark' || saved === 'light' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyLang();
reset = location.pathname === '/reset';
if (reset || location.pathname === '/activate') startActivation(); else checkSession();
