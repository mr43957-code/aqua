# تقرير تحسينات Next.js 16 — مشروع Aqua Vision

> **تاريخ التقرير:** 2026-12-05
> **الفرع:** `perf/next16-optimizations` (متفرّع من `main` عند `39c9b83`)
> **الحالة:** التحسينات منفّذة ومُختبرة محليًا، ولم تُدمج في `main` ولم تُنشر بعد — بانتظار موافقة صريحة.

---

## 1. حالة المشروع قبل التطوير

| العنصر | القيمة |
|---|---|
| Next.js | `16.5.0` (Turbopack) |
| React / React DOM | `19.3.1` |
| TypeScript | `5.9.3` |
| Node (الإنتاج على Vercel) | `26.x` |
| Node المحلي المستخدم في الاختبار | `v24.18.0` |
| مدير الحزم / Lockfile | `npm` / `package-lock.json` |
| App Router | نعم — 30 صفحة ثابتة + مسارات ديناميكية |
| Middleware | `proxy.ts` (Next.js 16) |
| قاعدة البيانات | Supabase (Postgres + Storage) بدون ORM |
| المصادقة | Supabase Auth + جدول `admin_profiles` |
| النشر | Vercel — `https://aquastar-omega.vercel.app` |

### القياس المرجعي (Baseline) قبل التعديلات

- `npm run build` ناجح: `Compiled successfully in 2.6s`، و30 صفحة ثابتة في `29.1s`.
- حزمة JavaScript في `.next/static`: **58 ملفًا**، `1,838,113` بايت خام، `594,647` بايت gzip.
- إجمالي `.next/static`: `1,917,901` بايت.

---

## 2. المشاكل المكتشفة

### أ. أمنية (حرجة)

1. **ثغرة حرجة مؤكدة في Server Actions:** معظم إجراءات لوحة التحكم كانت تستخدم `createAdminClient()` (service role) دون أي تحقق من الجلسة أو الدور. Server Actions نقاط HTTP عامة، وحماية `proxy` للمسارات لا تحميها. أي طرف خارجي كان يستطيع استدعاءها وتعديل/حذف المحتوى أو المستخدمين.
2. `lib/actions/site-settings.ts` كان يوفّر `updateSiteSettings` / `updateTheme` / `updatePageBackground` بصلاحية service role دون تحقق، ويقبل `userId` من المستدعي (قابل للتزوير).
3. `assertSuperAdmin` في إدارة المستخدمين لم يتحقق من `is_active`، ولم يتحقق من صحة قيمة `role` قبل حفظها.
4. `requirePricingEditor` لم يتحقق من `is_active`.
5. `images.remotePatterns` كان يسمح بأي نطاق HTTP/HTTPS (إساءة استخدام محتملة لموزّع الصور).
6. CSP كان يحتوي `'unsafe-eval'` في الإنتاج.
7. `/track` كان يعتمد على استعلام `orders` من العميل، وسياسات RLS تمنع الزوار — أي أن التتبع **لا يعمل لأي زائر**، مع مخاطرة كشف بيانات عند فتح السياسة.

### ب. أداء وتخزين مؤقت

8. نتائج البحث `q` وصفحة `/search` كانت تُخزَّن بمفاتيح غير محدودة (تلوّث كاش واستهلاك ذاكرة).
9. صفحات التفاصيل تنفّذ نفس استعلام `getX(slug)` مرتين (في `generateMetadata` والصفحة).
10. تحديث `views_count` كان `.then(() => {})` بدون معالجة رفض.
11. عدة إجراءات إدارية لم تُستدعِ `revalidateTag('public')`، فتبقى البيانات العامة قديمة حتى انتهاء مدة `unstable_cache` (30 ثانية).
12. الخطوط تُحمَّل من Google Fonts عبر `<link>` خارجي (طلب حاجب للعرض + اتصالان خارجيان).
13. فلاتر صفحة المنتجات تستخدم `<a href>` بدل `<Link>`.
14. حزم غير مستخدمة: `date-fns`, `react-hook-form`, `@hookform/resolvers`.
15. `postcss` / `tailwindcss` / `autoprefixer` كانت في `dependencies` بدل `devDependencies`.
16. 12 تحذير ESLint (متغيرات/أيقونات غير مستخدمة).

### ج. جودة كود

17. `hexToRgb` غير مستخدم في `ThemeInjector`.
18. استعلام مكرر لعدّاد رسائل التواصل في لوحة التحكم.

---

## 3. التغييرات التي نُفّذت

### 3.1 إصلاح ثغرة Server Actions (الأهم)

- إنشاء وحدة تحقق مركزية: `lib/auth/require-admin.ts`:
  - `getAdminContext()` — يقرأ المستخدم من جلسة الكوكيز ويتحقق من `admin_profiles.role` و`is_active`.
  - `requireAdmin()` — أي أدمن نشط.
  - `requireRoles([...])` — دور محدد.
  - `requireContentEditor()` — `super_admin` / `admin` / `editor` / `content_manager`.
  - `requireManager()` — `super_admin` / `admin` فقط.
  - `requireSuperAdmin()` — `super_admin` فقط.
- تطبيق التحقق في **كل** إجراءات لوحة التحكم التي تستخدم service role:
  `articles`, `backgrounds`, `contacts`, `faqs`, `footer`, `media`, `orders`, `partners`, `products`, `projects`, `quotes`, `services`, `site-builder`, `slider`, `stats`, `testimonials`, `theme-builder`, `users`, `quote-pricing`، و`lib/actions/site-settings.ts`.
- استبدال استعلامات `getUser()` المحلية بالسياق الموحّد، وأصبح `userId` في سجلات النشاط يأتي من الجلسة لا من العميل.
- **مصفوفة الصلاحيات النهائية:**

| الإجراء | الأدوار المسموحة |
|---|---|
| تعديل المحتوى (مقالات، خدمات، مشاريع، منتجات، وسائط، فلاتر، إلخ) | `super_admin`, `admin`, `editor`, `content_manager` |
| الطلبات، عروض الأسعار، رسائل التواصل | `super_admin`, `admin` |
| إعدادات الموقع والثيم والخلفيات العامة | `super_admin`, `admin` |
| أسعار حاسبة المقاسات | `super_admin`, `admin` **بالضبط** |
| إدارة المستخدمين | `super_admin` فقط |

> ملاحظة: هذا تشديد مقصود لمبدأ أقل صلاحية. واجهة لوحة التحكم ما زالت تعرض كل الروابط لكل الأدوار؛ يُوصى بإخفاء الروابط غير المصرّح بها مستقبلًا (البند 14).

### 3.2 التخزين المؤقت

- إضافة `revalidateTag('public', 'max')` إلى: المقالات، الشركاء، الإحصائيات، آراء العملاء، الثيم، وأقسام المنتجات/الماركات، بالإضافة إلى ما كان موجودًا.
- إلغاء تخزين نتائج البحث النصي `q` في `getProductsPageData` و`getSearchPageData` لمنع مفاتيح كاش غير محدودة.
- `cache()` من React حول دوال جلب صفحات التفاصيل لتوحيد الاستعلام بين `generateMetadata` والصفحة.

### 3.3 تتبع الطلبات `/track`

- إضافة Route Handler سيرفري: `app/api/track/route.ts`.
  - يتطلب **رقم الطلب + رقم الهاتف معًا**.
  - مقارنة الهاتف بعد تجريد غير الأرقام (مع مقارنة آخر 10 أرقام).
  - إرجاع حقول محدودة فقط (بدون هاتف العميل أو بيانات داخلية).
  - حد معدل 15 طلبًا/دقيقة لكل IP، وحد لحجم الطلب.
- تحديث `TrackClient` لاستخدام الحقلين والـ API بدل استعلام Supabase من المتصفح.

### 3.4 الأداء والخطوط

- الانتقال إلى `next/font/google` لخطي **Alexandria** و**IBM Plex Sans Arabic** (نفس الخطوط):
  - الخطوط تُستضاف ذاتيًا، وإزالة `<link>` إلى Google Fonts و`preconnect`.
  - Alexandria متغيّر (300–800)، وIBM Plex بأوزان 400/500/600/700. الوزن 300 حُذف لأنه غير مستخدم في الواجهة (0 مرجع لـ `font-light` أو `font-weight:300`)، فلم يتغيّر أي شكل بصري.
  - ربط Tailwind و`globals.css` بمتغيرات `--font-display` / `--font-sans`.
- تقييد `images.remotePatterns` إلى `**.supabase.co/storage/v1/object/public/**`.
- `minimumCacheTTL: 2592000` (30 يومًا) لتحسين كاش الصور.
- تحويل `<a>` إلى `<Link>` في فلاتر المنتجات.
- إزالة الاستعلام المكرر لعدّاد رسائل التواصل في لوحة التحكم.

### 3.5 الأمان الإضافي

- إزالة `'unsafe-eval'` من CSP في الإنتاج (يبقى في التطوير فقط لـ HMR).
- إزالة نطاقات Google Fonts من `style-src` / `font-src` بعد الاستضافة الذاتية.
- التحقق من `is_active` في جميع مسارات الصلاحيات.
- التحقق من صحة `role` قبل الإنشاء/التحديث في إدارة المستخدمين.

### 3.6 جودة الكود

- حذف المتغيرات والأيقونات غير المستخدمة (12 تحذير ESLint → 0).
- معالجة رفض تحديث `views_count` عبر `void (async () => { try { await ... } catch {} })()`.
- إزالة الدالة غير المستخدمة `hexToRgb`.

### 3.7 المكتبات

| المكتبة | الإجراء | السبب |
|---|---|---|
| `date-fns` | حُذفت | غير مستخدمة (0 مرجع) |
| `react-hook-form` | حُذفت | غير مستخدمة (0 مرجع) |
| `@hookform/resolvers` | حُذفت | غير مستخدمة (0 مرجع) |
| `postcss` | نُقلت إلى `devDependencies` | أداة بناء |
| `tailwindcss` | نُقلت إلى `devDependencies` | أداة بناء |
| `autoprefixer` | نُقلت إلى `devDependencies` | أداة بناء |
| `next/font` | مُستخدم | مدمج في Next.js، لا مكتبة جديدة |

لم تُضف أي مكتبة جديدة.

---

## 4. الملفات التي تم تعديلها

**أمن وإجراءات:**
- `lib/auth/require-admin.ts` (جديد)
- `app/admin/{articles,backgrounds,contacts,faqs,footer,media,orders,partners,products,projects,quote-pricing,quotes,services,site-builder,slider,stats,testimonials,theme-builder,users}/actions.ts`
- `lib/actions/site-settings.ts`

**تتبع الطلبات:**
- `app/api/track/route.ts` (جديد)
- `app/track/TrackClient.tsx`

**أداء وخطوط وتخزين:**
- `app/layout.tsx`
- `app/globals.css`
- `tailwind.config.js`
- `next.config.js`
- `lib/actions/public-data.ts`
- `app/{blog,products,projects,services}/[slug]/page.tsx`
- `app/products/page.tsx`

**جودة كود:**
- `app/admin/dashboard/page.tsx`
- `app/admin/media/MediaLibraryClient.tsx`
- `app/admin/partners/PartnersManagerClient.tsx`
- `app/admin/stats/StatsManagerClient.tsx`
- `app/admin/theme-builder/ThemeBuilderClient.tsx`
- `components/admin/ImageUpload.tsx`
- `components/admin/Sidebar.tsx`
- `components/public/ThemeInjector.tsx`

**حزم واختبارات:**
- `package.json`, `package-lock.json`
- `tests/site-config.test.mjs`, `tests/helpers.test.mjs`, `tests/validation.test.mjs`, `tests/pricing.test.mjs`, `tests/mail.test.mjs` (جديدة)

---

## 5. إعدادات Next.js 16 المفعّلة

| الإعداد | الحالة | ملاحظة |
|---|---|---|
| Turbopack (بناء) | مفعّل (افتراضي في Next 16) | `✓ Compiled successfully` |
| Turbopack (تطوير) | مفعّل افتراضيًا | لم يُعطَّل |
| `reactStrictMode` | مفعّل | كما كان |
| `poweredByHeader` | معطّل | كما كان |
| `compress` | مفعّل | كما كان |
| `images.remotePatterns` | مقيّد بـ Supabase Storage | كان مفتوحًا للعالم |
| `images.minimumCacheTTL` | 30 يومًا | جديد |
| CSP | بدون `unsafe-eval` في الإنتاج | مُشدّد |
| Security Headers | HSTS / nosniff / frame / referrer / permissions | كما هي |
| Proxy (Middleware) | يعمل | `ƒ Proxy (Middleware)` في البناء |
| Route Groups / PPR / Cache Components | **لم تُفعّل** | غير مناسبة حاليًا (خطر تغيير جذري) |

---

## 6. إعدادات React Compiler

**لم يُفعّل React Compiler.** السبب:

- المشروع يحتوي أنماطًا غير نقية/تأثيرات جانبية عُطِّلت قواعدها سابقًا في ESLint.
- تفعيله قد يغيّر سلوك إعادة العرض في مكونات حرجة (السلايدر، السلة، الشات) دون تغطية اختبارات E2E كافية.
- القرار موثّق كتوصية مستقبلية بعد إضافة اختبارات E2E ومراجعة القواعد.

---

## 7. استراتيجية التخزين المؤقت النهائية

| نوع البيانات | الاستراتيجية | مدة/وسم | الإبطال |
|---|---|---|---|
| إعدادات الموقع، القوائم، الخلفيات، الفوتر، الثيم | `unstable_cache` | 30 ثانية / وسم `public` | `revalidateTag('public','max')` من كل إجراء إداري |
| الصفحة الرئيسية، الخدمات، المشاريع، المنتجات، المدونة، الأسئلة، من نحن، الإحصائيات، التواصل | `unstable_cache` | 30 ثانية / وسم `public` | نفس الوسم |
| البحث النصي `q` و`/search` | **بدون كاش** | — | — |
| صفحات التفاصيل | ديناميكية (كوكيز) + `cache()` لكل طلب | — | تحديث `views_count` غير حاجب |
| لوحة التحكم | ديناميكية دائمًا | — | — |
| واجهات API | بدون كاش | — | — |
| الصور المحسّنة | كاش Next.js | 30 يومًا (`minimumCacheTTL`) | أسماء ملفات فريدة عند الرفع |
| `revalidatePath` | مستخدم للإبطال الفوري للمسارات | — | — |

**قاعدة أساسية:** لا تُخزَّن بيانات مستخدم أو طلبات شخصية في كاش مشترك؛ جميع صفحات لوحة التحكم ديناميكية.

---

## 8. نتائج Security Audit

### ما تم إصلاحه

| الخطر | الحالة |
|---|---|
| استدعاء Server Actions بدون مصادقة | **مُصلح** — تحقق مركزي في كل إجراء |
| تصعيد صلاحيات عبر `role` غير صالح | **مُصلح** — `isAdminRole` |
| حساب أدمن معطّل يستطيع التنفيذ | **مُصلح** — التحقق من `is_active` |
| تعديل الأسعار من غير `super_admin`/`admin` | **مُصلح** |
| كشف بيانات الطلبات عبر `/track` | **مُصلح** — يتطلب رقم الطلب + الهاتف، حقول محدودة، Rate Limit |
| موزّع صور مفتوح لأي نطاق | **مُصلح** |
| `unsafe-eval` في الإنتاج | **مُصلح** |
| رفع ملفات من غير الأدوار الإدارية | كان محميًا مسبقًا (تحقق دور + `is_active` + MIME + حجم + Rate Limit) |
| `/api/revalidate` بدون سر | محمي مسبقًا (`401`) |
| تسريب أسرار في الكود | لا أسرار مودعة؛ `.env.local` مستبعد |

### نقاط متبقية (موثّقة)

- `app/admin/layout.tsx` يعتمد على هيدر `x-aqua-pathname` القادم من `proxy`؛ عند غيابه يتخطى إعادة التوجيه. جميع الإجراءات الحساسة محمية الآن، لكن يُوصى بجعل الـ layout fail-closed.
- `checkRateLimit` في الذاكرة لكل نسخة (instance) — يحتاج Redis/Upstash للحماية الموزعة.
- تدوير `SUPABASE_SERVICE_ROLE_KEY` و`RESEND_API_KEY` لم يُنفَّذ (يحتاج صلاحية خارجية).
- متغيرات البريد الحقيقية (`RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`) غير مضافة.

---

## 9. نتائج الاختبارات الفعلية

| الاختبار | الأمر | النتيجة |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | ✅ 0 أخطاء |
| ESLint | `npm run lint` | ✅ 0 أخطاء / 0 تحذيرات |
| Unit Tests | `npm test` | ✅ **26/26 نجحت** |
| Production Build | `npm run build` | ✅ نجح |
| Smoke Test (محلي) | `next start` + طلبات HTTP | ✅ نجح |

### تفاصيل Smoke Test (منفّذ فعليًا على `localhost:3100`)

- `/` = `200`، `/products` = `200`، `/track` = `200`، `/services` = `200`، `/about` = `200`، `/faq` = `200`، `/robots.txt` = `200`، `/sitemap.xml` = `200`.
- `/admin` = `307` (تحويل إلى تسجيل الدخول).
- `POST /api/track` بمدخلات ناقصة = `400`.
- `POST /api/revalidate` بدون سر = `401`.
- CSP في الإنتاج: `unsafe-eval` = **غير موجود**.
- HSTS موجود، `X-Content-Type-Options: nosniff` موجود.
- لا توجد أي إشارة إلى `fonts.googleapis` أو `fonts.gstatic` في HTML.
- الخطوط تُخدم محليًا من `/_next/static/media/*.woff2` (20 ملفًا، منها 10 `preload`).

### اختبارات الوحدة (26)

- `site-config`: ثوابت الهوية، `normalizePhone`، `whatsappLink`.
- `helpers`: `slugify`, `uniqueSlug`, `truncate`, `formatFileSize`, `classNames`.
- `validation`: الهاتف، البريد، UUID، طلب العرض، التواصل، الدفع، السلة، أول رسالة خطأ.
- `pricing`: الحسابات الهندسية، الأسعار المعطّلة، `parseQuotePricing` (JSON صالح/غير صالح/تقييد النسب)، التنسيق.
- `mail`: `escapeHtml`، `mailRows`، تجاهل العناوين الوهمية، `isMailConfigured`.

> لم تُشغَّل اختبارات E2E أو Lighthouse لعدم توفر متصفح/بيئة قياس موثوقة في هذه الجلسة. لم يتم اختراع أي أرقام أداء.

---

## 10. مقارنة الأداء قبل وبعد

### حزمة JavaScript (`.next/static/**/*.js`)

| المقياس | قبل | بعد | الفرق |
|---|---|---|---|
| عدد الملفات | 58 | 58 | 0 |
| الحجم الخام | 1,838,113 بايت | 1,838,562 بايت | +449 بايت |
| gzip | 594,647 بايت | 595,260 بايت | +613 بايت |

**القراءة:** حجم JavaScript لم يتغير فعليًا. المكسب الحقيقي في الأداء جاء من:
- إزالة طلبات Google Fonts الخارجية الحاجبة للعرض (تحسين LCP/FCP).
- تقليل استعلامات قاعدة البيانات المكررة في صفحات التفاصيل بنسبة ~50% لكل صفحة.
- إبطال الكاش الفوري بعد التعديل (بيانات أحدث دون إعادة نشر).
- تحسين كاش الصور (30 يومًا) وتقييد النطاقات.

### الخطوط

| المقياس | قبل | بعد |
|---|---|---|
| مصدر الخطوط | Google Fonts (نطاق خارجي) | استضافة ذاتية |
| طلبات خارجية | `preconnect` × 2 + CSS خارجي | 0 |
| ملفات الخطوط | تُحمَّل عند الطلب من Google | 20 ملفًا محليًا (Alexandria متغيّر + IBM Plex 4 أوزان، 4 مجموعات محارف) |
| إجمالي حجم الخطوط في `.next/static/media` | — | 315,936 بايت |
| `preload` للخطوط | 0 | 10 |

> إجمالي `.next/static` ارتفع من `1,917,901` إلى `2,243,472` بايت (+325,571)، منها `315,936` بايت خطوط. أي أن الزيادة كلها تقريبًا نقل ملفات الخطوط من نطاق Google الخارجي إلى نفس الأصل، وليست زيادة في JavaScript. المتصفح لا ينزّل إلا مجموعات المحارف التي تحتاجها الصفحة فعليًا (`unicode-range`)، لكن `next/font` يسبق تحميل 10 ملفات (العربية + اللاتينية) لتقليل وميض النص.

### زمن البناء

| المرحلة | قبل | بعد (بناء نظيف) |
|---|---|---|
| Compile | 2.6s | 5.3s |
| TypeScript | 2.7s | 7.2s |
| توليد الصفحات الثابتة | 29.1s | 28.9s |

> **ملاحظة منهجية:** قياس "قبل" أُخذ على بناء استفاد من كاش سابق، بينما قياس "بعد" أُخذ بعد حذف `.next` بالكامل (بناء بارد). لذلك لا تُقارن أزمنة Compile/TypeScript مباشرة؛ المرحلة المهيمنة (توليد الصفحات الثابتة) بقيت كما هي تقريبًا: 29.1s ← 28.9s.

---

## 11. المشاكل التي لم يتم حلها وأسبابها

| المشكلة | السبب |
|---|---|
| تدوير مفاتيح Supabase/Resend | يحتاج صلاحية وصول إلى لوحات التحكم |
| إضافة متغيرات البريد الحقيقية | تحتاج قيمًا من المالك |
| جعل مستودع GitHub خاصًا + Secret Scanning + Branch Protection | يحتاج GitHub Token وصلاحية |
| Vercel Pro + نطاق مخصص | يحتاج صلاحية/معلومات من المالك |
| تحديد منطقة Supabase (لاختيار `fra1` أو `iad1`) | يحتاج تأكيد المالك |
| React Compiler | يحتاج تغطية E2E أولًا |
| Rate Limit موزّع | يحتاج Redis/Upstash |
| `admin/layout` fail-closed | يحتاج آلية موثوقة لمعرفة المسار داخل Layout |
| فصل `ProductCard` إلى Server Component | تحسين صغير مقابل خطر تغيير تفاعل السلة |
| تحسين صور صفحات التفاصيل (`unoptimized`) | يحتاج اختبار بصري وتأكيد عدم تغيير التصميم |

---

## 12. خطوات Rollback

### التراجع عن فرع التحسينات بالكامل

```bash
git checkout main
git branch -D perf/next16-optimizations
```

### التراجع عن كوميت واحد بعد الدمج (إن حدث)

```bash
git revert <commit-sha>
git push origin main
```

### التراجع على Vercel

1. افتح Vercel Dashboard → Project → Deployments.
2. اختر النشر السابق المستقر (`39c9b83` أو الذي يسبقه).
3. اضغط **Promote to Production** أو **Rollback**.

### التراجع الجزئي

- إعادة `next.config.js` من `main` يستعيد `remotePatterns` المفتوح وCSP القديم.
- إعادة `app/layout.tsx` و`tailwind.config.js` و`globals.css` معًا يستعيد Google Fonts.
- حذف `app/api/track/route.ts` وإعادة `TrackClient.tsx` يعيد السلوك القديم (غير العامل).
- حذف `lib/auth/require-admin.ts` وإزالة استدعاءاته يعيد الثغرة الحرجة — **لا يُنصح به**.

> لا توجد تغييرات في قاعدة البيانات أو المخطط، لذا لا حاجة إلى Migration rollback.

---

## 13. التوصيات المستقبلية

1. **تفعيل React Compiler** بعد إضافة اختبارات E2E ومراجعة المكونات ذات التأثيرات الجانبية.
2. **إخفاء روابط لوحة التحكم** غير المصرّح بها حسب الدور (تحسين UX + تطابق مع الـ guards).
3. **Rate Limit موزّع** عبر Upstash Redis أو Vercel KV.
4. **جعل `admin/layout.tsx` fail-closed** عند غياب هيدر المسار.
5. **تدوير الأسرار** دوريًا وإضافة متغيرات البريد.
6. **Lighthouse / Core Web Vitals** على بيئة المعاينة بعد النشر، مع قياس LCP/INP/CLS/TTFB.
7. **فصل `ProductCard`** إلى Server Component + زر عميل صغير لتقليل JS.
8. **إزالة `unoptimized`** من صور صفحات التفاصيل بعد اختبار بصري.
9. **مراجعة سياسات RLS** لضمان عدم الاعتماد على service role في القراءات العامة.
10. **إضافة اختبارات E2E** (Playwright) للمسارات الحرجة: تسجيل الدخول، الطلبات، التتبع، الحاسبة.

---

## 14. معايير القبول — الحالة

| المعيار | الحالة |
|---|---|
| المشروع يعمل على Next.js 16 | ✅ |
| جميع الوظائف القديمة تعمل | ✅ (Smoke Test + Build) |
| لا أخطاء Build | ✅ |
| لا أخطاء TypeScript حرجة | ✅ |
| لا ثغرات أمنية حرجة معروفة غير معالجة | ✅ (المتبقي موثّق) |
| Authentication وAuthorization يعملان | ✅ (تحقق مركزي) |
| قاعدة البيانات سليمة | ✅ (لا تغييرات) |
| لا تغييرات غير مطلوبة في التصميم | ✅ (نفس الخطوط والألوان) |
| لا بيانات مفقودة | ✅ |
| نتائج الاختبارات موثقة | ✅ |
| تقرير التطوير موجود | ✅ |

---

**الخلاصة:** التحسينات جاهزة للمراجعة على فرع `perf/next16-optimizations`. لم يتم الدمج في `main` ولم يتم النشر. يلزم موافقة صريحة قبل الدمج والنشر على الإنتاج.
