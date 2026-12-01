# إرسال تقارير PDF إلى WhatsApp Business من VPS
الخدمة مستقلة عن NestJS وتستخدم whatsapp-web.js 1.34.8 وChromium على localhost:3032 فقط.
المكتبة غير رسمية؛ استخدمها للتقارير التي وافق العميل على استلامها فقط. لا يوجد إرسال جماعي أو إعادة إرسال تلقائية.
لا توجد تغييرات على قاعدة البيانات. التحقق من رقم العميل يتم في NestJS، وليس اعتماداً على الرقم القادم من الفرونت.
## النشر لأول مرة
من حساب root على Debian:
```bash
cd /srv/apps/elwan
bash whatsapp-worker/install-vps.sh
cd backend
npm ci --include=dev
npm run prisma:generate
npm run typecheck
npm run build
systemctl restart elwan-api
```
تُحفظ الجلسة في /var/lib/elwan-whatsapp/session. لا تحذف المجلد أثناء التحديث.
المفتاح الداخلي في /etc/elwan-whatsapp.env ولا يُضاف إلى Git أو EXPO_PUBLIC_*.
إذا تعذر تشغيل Chromium، افحص journalctl -u elwan-whatsapp -n 100 --no-pager. لا تشغله كـroot ولا تعطل sandbox افتراضياً.
## Nginx
داخل server HTTPS الخاص بـ elwan-perfumes-backend.duckdns.org (أو location الذي يمرر API إلى 3031 إذا كان فيه إعدادات خاصة)، أضف أو حدّث القيم:
```nginx
client_max_body_size 21m;
proxy_read_timeout 150s;
proxy_send_timeout 150s;
```
لا تغيّر proxy_pass أو SSL أو باقي الدومينات. لا تعرض المنفذ 3032 للإنترنت.
```bash
nginx -t && systemctl reload nginx
```
## Web
```bash
cd /srv/apps/elwan/mobile
npm ci --include=dev
npm run web:setup
npm run typecheck
EXPO_PUBLIC_API_URL=https://elwan-perfumes-backend.duckdns.org/api npm run build:web
nginx -t && systemctl reload nginx
```
تأكد من السماح لأصل واجهة الويب في ALLOWED_ORIGINS الموجود مسبقاً. لا تفتح CORS لجميع المواقع.
## ربط الجهاز
سجل الدخول لصاحب المحل، افتح ربط واتساب وامسح QR من WhatsApp Business > الأجهزة المرتبطة > ربط جهاز.
بعد ظهور الحالة متصل، جرب إرسال تقرير إلى رقم اختبار وافق على استلامه. تحقق من وصول الملف والنص في المحادثة.
لا ترسل مرة أخرى إذا لم يؤكد الخادم النتيجة؛ تحقق من المحادثة أولاً. يوجد منع تكرار مؤقت لكل رقم في ذاكرة الخدمة، لكنه لا يستمر بعد إعادة تشغيلها.
حد الملف 15 MiB. لا يتم حفظ ملفات التقارير في العامل، لكن واتساب يحتفظ بالرسائل ضمن جلسته كالمعتاد.
## Android
تستخدم النسخة الجديدة نفس مسار الإرسال؛ النسخة القديمة تستمر بالطريقة اليدوية.
من mobile على جهاز التطوير: npm ci --include=dev ثم npm run typecheck ثم npx eas-cli build --platform android --profile preview.
preview مهيأ لعنوان VPS. لا تحتاج تحديث APK لاختبار الويب.
## التحقق
```bash
systemctl status elwan-whatsapp elwan-api --no-pager
journalctl -u elwan-whatsapp -n 80 --no-pager
curl -fsS https://elwan-perfumes-backend.duckdns.org/api/health
curl -s -o /dev/null -w '%{http_code}\n' https://elwan-perfumes-backend.duckdns.org/api/whatsapp/status
```
الطلب الأخير دون تسجيل الدخول يجب أن يعيد 401. لا تشارك QR أو مفتاح الخدمة أو بيانات الجلسة.
