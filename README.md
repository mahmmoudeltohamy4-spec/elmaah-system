# سيستم إلماح

سيستم داخلي للمهام والعملاء والفريق. صفحة ثابتة على GitHub Pages، والبيانات والدخول على Supabase.

## 1. البيانات (Supabase)
1. اعمل حساب على supabase.com ومشروع جديد، واحتفظ بباسورد قاعدة البيانات عندك.
2. من Authentication ثم Users اعمل حساب المسؤول (Add user، مع Auto Confirm User).
3. افتح SQL Editor، وانسخ فيه ملف `setup.sql` كله، ودوس Run. إيميل المسؤول مكتوب جواه.
4. من Authentication ثم Sign In / Providers شغّل **Allow new users to sign up**، واقفل **Confirm email**، واحفظ.
5. من زرار Connect أو Settings ثم API Keys، انسخ Project URL وPublishable key.

## 2. التوصيل
افتح `config.js` بأي محرر نصوص، وحط الاتنين مكان الكلام العربي بين علامتين التنصيص.
ممنوع تحط المفتاح السري (sb_secret أو service_role) في أي ملف هنا، لأن الملفات دي بيشوفها أي حد.

## 3. الرفع (GitHub Pages)
1. اعمل repository جديد Public باسم `elmaah-system`.
2. Add file ثم Upload files، وارفع الملفات اللي جوه الفولدر (مش الفولدر نفسه ولا الـ ZIP)، وبعدين Commit changes.
3. Settings ثم Pages، واختار Deploy from a branch ثم main ثم root، واحفظ.
4. اللينك: `https://اسم-حسابك.github.io/elmaah-system/`

## موظف جديد
يفتح اللينك ويدوس «حساب جديد». الطلب بيظهر للمسؤول جوه السيستم، ومش بيشوف أي بيانات قبل الموافقة.

## إشعارات الموبايل
من Supabase: Edge Functions، ودالة اسمها `notify` فيها كود الإرسال، و**Verify JWT** مقفولة لأن الكود بيتأكد من الدخول بنفسه. كل واحد يدوس «فعّل الإشعارات» على جهازه.

## حد ساب الشركة
من صفحة الفريق، تحت «مين يقدر يدخل السيستم»، دوس «إلغاء الدخول».

## الملفات
- `index.html` الشكل، `app.js` السيستم، `start.js` الدخول والتوصيل بـ Supabase
- `config.js` بيانات التوصيل، `setup.sql` تجهيز قاعدة البيانات
- `supabase.js` مكتبة supabase-js 2.121.0 (رخصة MIT)
