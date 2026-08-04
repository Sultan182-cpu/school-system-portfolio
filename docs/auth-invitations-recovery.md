# تشغيل الدعوات والبريد واستعادة كلمة المرور

## البيئة المحلية

يلزم في `.env.local`:

```text
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<supabase status -o env>
SUPABASE_SERVICE_ROLE_KEY=<supabase status -o env>
APP_ORIGIN=http://127.0.0.1:3000
```

لا يُحفظ الملف في Git. `SUPABASE_SERVICE_ROLE_KEY` خادمي فقط ولا يبدأ
بـ`NEXT_PUBLIC`. بعد `supabase start` يعرض Mailpit الرسائل على
`http://127.0.0.1:54324`؛ لا ترسل البيئة المحلية بريدًا خارجيًا.

## الدعوة

1. يفتح مدير مصرح `/users/invite` ويحدد البريد والدور والموظف اختياريًا.
2. تحفظ RPC الدعوة، ثم يرسل Auth بريدًا محدود الصلاحية.
3. رابط البريد يمر عبر `/auth/confirm` للتحقق من `token_hash` ثم
   `/auth/invite`.
4. يقبل المستخدم الدعوة بعد مطابقة بريد الجلسة. الإلغاء أو الانتهاء أو
   القبول السابق يمنع العملية.

للحساب الموجود يرسل النظام Magic Link دون إنشاء مستخدم جديد. النتيجة
الإدارية موحدة فلا تكشف هل الحساب موجود.

## الاستعادة

`/forgot-password` يعيد رسالة موحدة دائمًا. بريد Recovery يمر عبر
`/auth/confirm` إلى `/reset-password`، ثم يستدعي الخادم `updateUser` في جلسة
Recovery صالحة. الحد الأدنى 12 حرفًا.

## الإنتاج

- اضبط `site_url` و`additional_redirect_urls` على النطاق النهائي فقط.
- استخدم SMTP مخصصًا، راقب السمعة والفشل، واضبط Rate Limits وCAPTCHA.
- لا تنسخ مفاتيح الإنتاج إلى ملف أو Log، ولا تستخدم Service Role في العميل.
- راجع قوالب البريد وسياسة الخصوصية، واختبر انتهاء الرابط والإلغاء والبريد
  الخاطئ قبل الإطلاق.
- لا تنفذ Push أو نشرًا من هذا الإعداد المحلي دون اعتماد منفصل.
