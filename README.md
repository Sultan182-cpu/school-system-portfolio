# نظام المتابعة المدرسية

مشروع تقني لعرض نظام إدارة مدرسية عربي متعدد المدارس، مبني بـNext.js App
Router وSupabase. يطبق اتجاه RTL، والتحكم في الوصول بالأدوار (RBAC)، وسياسات
عزل البيانات على مستوى الصف (RLS)، مع واجهة إدارية متجاوبة.

> هذا مستودع Portfolio عام ببيانات وأسماء مصطنعة فقط. لا تُدخل بيانات حقيقية
> أو أسرارًا تشغيلية، ولا تستخدمه مباشرةً كبيئة إنتاج.

## النسخة التجريبية العامة

- [فتح Public Portfolio Demo](https://school-system-app-sultan182-cpus-projects.vercel.app)
- البيئة متصلة بمشروع Supabase تجريبي، وتحتوي بيانات مصطنعة فقط.
- التسجيل العام مغلق، والدخول متاح بالدعوة فقط؛ لا تُنشر كلمة مرور تجريبية عامة.
- هذه نسخة عرض تقني وليست نظامًا تشغيليًا لمدرسة حقيقية.

### لقطات الشاشة

![صفحة الدخول للنسخة التجريبية](docs/screenshots/login-1440.png)

| لوحة التحكم — 1440px | لوحة التحكم — 768px | لوحة التحكم — 390px |
| --- | --- | --- |
| ![لوحة التحكم بعرض 1440](docs/screenshots/dashboard-1440.png) | ![لوحة التحكم بعرض 768](docs/screenshots/dashboard-768.png) | ![لوحة التحكم بعرض 390](docs/screenshots/dashboard-390.png) |

## النطاق الوظيفي

- الهيكل الأكاديمي والطلاب وأولياء الأمور والمعلمون والموظفون.
- حضور الطلاب والموظفين ودورات الاعتماد والأعذار.
- المتابعات الإدارية والطلابية، والأمن والسلامة والجولات التفقدية.
- الأصول والعهد والجرد وبلاغات الصيانة.
- التقارير التشغيلية وتصدير CSV الآمن.
- إدارة المستخدمين والدعوات والأدوار وسجل الوصول.
- عزل المدارس في قاعدة البيانات واختبارات RLS آلية.

## التقنيات

- Next.js 16 وReact 19 وTypeScript.
- Supabase Auth وPostgres وRow Level Security.
- Vitest وTesting Library وPlaywright وpgTAP.
- Tailwind CSS وواجهات RTL متجاوبة.

## التشغيل المحلي

المتطلبات: Node.js `24.18.1`، وnpm `11`، وDocker Desktop.

```bash
nvm use
npm ci
cp .env.example .env.local
npm run db:start
npm run db:reset
npm run env:local
npm run dev
```

تستخدم ملفات Seed أسماء وعناوين بريد مصطنعة. لا تحفظ `.env.local` في Git،
ولا تضع مفتاح `service_role` في متغير يبدأ بـ`NEXT_PUBLIC_`.

## التحقق

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run security:scan
npm run audit:prod
npm run db:lint
npm run db:test
```

تشغيل E2E محليًا:

```bash
npx playwright install chromium
npm run test:e2e
```

## التصميم والأمان

- [المعمارية](docs/architecture.md)
- [مخطط البيانات](docs/database-schema.md)
- [نظام التصميم](docs/design-system.md)
- [نموذج الأمان](docs/security.md)
- [الدعوات والاستعادة](docs/auth-invitations-recovery.md)
- [تعريفات التقارير](docs/report-definitions.md)
- [سجل القرارات المعمارية](docs/adr/0001-foundation.md)

## حدود النسخة العامة

لا يحتوي هذا المستودع على تاريخ Git الداخلي، أو تقارير البوابات والمراحل، أو
نسخ قواعد البيانات، أو مراجع المشاريع السحابية، أو مفاتيح وأسرار، أو إعدادات
Production. إعداد أي بيئة مستضافة مسؤولية مشغّلها ويتطلب مراجعة أمنية مستقلة.

## الترخيص

المشروع غير مرخّص لإعادة الاستخدام (`UNLICENSED`). الكود متاح للعرض والتقييم
التقني فقط ما لم يمنح المالك إذنًا كتابيًا مختلفًا.
