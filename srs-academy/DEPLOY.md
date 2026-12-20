# SRS Academy · লাইভ করার ধাপ (Cloudflare)

> এখনো লাইভ করা হয়নি। মালিকের অনুমতি ছাড়া এই ধাপগুলো চালাবেন না। বিলিং চালু করবেন না।

## যা আগে থেকে তৈরি
- D1 ডাটাবেস `srs-academy` তৈরি আছে (খালি)। আইডি `wrangler.jsonc`-এ বসানো আছে।
- `wrangler.jsonc`-এ আছে: D1 (`DB`), R2 (`PHOTOS` → `srs-photos`), দৈনিক ক্রন `0 4 * * *` (ঢাকা সকাল ১০টা: অটো রিমাইন্ডার + দৈনিক ব্যাকআপ)।

## মালিককে নিজে করতে হবে (Cloudflare ড্যাশবোর্ডে)
1. R2 চালু (Activate R2) এবং `srs-photos` বাকেট বানানো। ছবি ও ব্যাকআপ এখানে থাকে।
2. Workers & Pages → Create → GitHub যুক্ত করুন → রিপো `hamjuuuu-code/hamjuuuu-code`।
   - Root directory: `srs-academy`
   - Deploy command: `npx wrangler d1 migrations apply DB --remote && npx wrangler deploy`
3. Settings → Variables and Secrets (গোপন মান শুধু মালিক বসাবেন, কোডে/চ্যাটে নয়):
   - Secret `MFA_KEY`: `openssl rand -base64 32` দিয়ে বানানো নতুন মান। **হারালে MFA ও SMS কী আর খোলা যাবে না; নিরাপদে লিখে রাখুন।**
   - Secret `RESEND_API_KEY`: Resend থেকে (রিসেট/ইনভাইট ইমেইল)।
   - Var `APP_URL`: লাইভ ঠিকানা, যেমন `https://srs-academy.<আপনার-নাম>.workers.dev`
   - Var `MAIL_FROM`: Resend-এ যাচাই করা ঠিকানা।
   - `DEV_MAIL` লাইভে **দেবেন না**।

## প্রথম মালিক অ্যাকাউন্ট (একবারই)
কম্পিউটারে `npx wrangler login` করে, `srs-academy` ফোল্ডারে:

    INVITE_EMAIL=owner@example.com INVITE_NAME='নাম' APP_URL=https://<লাইভ-ঠিকানা> npm run invite:owner -- --remote

২৪ ঘণ্টার এককালীন লিংক আসবে; শুধু মালিককে দিন। মালিক পাসওয়ার্ড + MFA সেট করবেন, পরে অন্য স্টাফ প্যানেল থেকে ইনভাইট।

## লাইভের পর যাচাই
- লগইন, MFA, পাসওয়ার্ড রিসেট ইমেইল আসে কিনা।
- একটি ভর্তি + ছবি, ফি রসিদ প্রিন্ট, ব্যাকআপ → "এখনই স্ন্যাপশট" (R2 কাজ করছে কিনা)।
- পরীক্ষার ডেটা মুছে ফেলুন বা নতুন ডাটাবেসে শুরু করুন: লাইভ ডাটাবেস খালি থাকবে।
- SMS: শুধু "ড্রাই রান"। আসল পাঠানো আলাদা অনুমতি + প্রোভাইডার ঠিক হলে।

## ফ্রি প্ল্যান সীমা (লাইভের আগে আবার দেখে নিন)
Workers ফ্রি: দিনে ১ লাখ রিকোয়েস্ট, প্রতি রিকোয়েস্টে CPU সময় খুব কম। D1 ফ্রি: ৫ GB, দৈনিক পড়া/লেখার সীমা (২০২৬-এর সেপ্টেম্বর থেকে কড়াভাবে প্রয়োগ)। R2 ফ্রি: ১০ GB।
একটা কোচিংয়ের জন্য যথেষ্ট; তবে অনেক বড় ব্যাকআপ রিস্টোর/ইমপোর্ট ফ্রি CPU সীমায় আটকাতে পারে, তখন ছোট ভাগে করুন।
সূত্র: https://developers.cloudflare.com/workers/platform/limits · https://developers.cloudflare.com/d1/platform/pricing/

## পরে আপডেট
GitHub-এ মার্জ হলে নিজে থেকে ডিপ্লয় হয়; নতুন মাইগ্রেশন আগে চলে। বড় পরিবর্তনের আগে ব্যাকআপ → "এখনই স্ন্যাপশট"। সমস্যা হলে Cloudflare-এ আগের ভার্সনে Rollback, আর দরকারে স্ন্যাপশট থেকে রিস্টোর।
