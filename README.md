# سيستم إلماح

سيستم داخلي للمهام والعملاء والفريق. صفحة ثابتة على GitHub Pages، والبيانات والدخول على Supabase.

## 1. البيانات (Supabase)
1. اعمل حساب على supabase.com ومشروع جديد، واحتفظ بباسورد قاعدة البيانات عندك.
2. افتح SQL Editor، وانسخ فيه ملف `setup.sql` كله، ودوس Run.
3. من Authentication ثم Sign In / Providers اقفل **Allow new users to sign up** واحفظ. السيستم مش هيفتح قبل الخطوة دي.
4. من Authentication ثم Users دوس Add user، واعمل حساب لكل واحد في الفريق وعلّم على Auto Confirm User.
5. من زرار Connect أو Settings ثم API Keys، انسخ Project URL وPublishable key.

## 2. التوصيل
افتح `config.js` بأي محرر نصوص، وحط الاتنين مكان الكلام العربي بين علامتين التنصيص.
ممنوع تحط المفتاح السري (sb_secret أو service_role) في أي ملف هنا، لأن الملفات دي بيشوفها أي حد.

## 3. الرفع (GitHub Pages)
1. اعمل repository جديد Public باسم `elmaah-system`.
2. Add file ثم Upload files، وارفع الملفات اللي جوه الفولدر (مش الفولدر نفسه ولا الـ ZIP)، وبعدين Commit changes.
3. Settings ثم Pages، واختار Deploy from a branch ثم main ثم root، واحفظ.
4. اللينك: `https://اسم-حسابك.github.io/elmaah-system/`

## حد ساب الشركة
امسح حسابه من Authentication ثم Users.

## الملفات
- `index.html` الشكل، `app.js` السيستم، `start.js` الدخول والتوصيل بـ Supabase
- `config.js` بيانات التوصيل، `setup.sql` تجهيز قاعدة البيانات
- `supabase.js` مكتبة supabase-js 2.121.0 (رخصة MIT)
