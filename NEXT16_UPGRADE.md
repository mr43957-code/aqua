# ترقية Next.js 16 وNode 26

## الإصدارات المعتمدة
- `next` **16.5.0**
- `react` / `react-dom` **19.3.1**
- `@types/react` **19.3.3** / `@types/react-dom` **19.3.0**
- `typescript` **5.9.3**
- `eslint` **9.39.5** + `eslint-config-next` **16.5.0**
- `@supabase/ssr` **0.12.7**
- `sharp` **0.35.6**
- Node.js **26.x** (Vercel) — مضبوط في `package.json > engines.node`

## تغييرات الكود
- `lib/supabase/server.ts`: أصبح `createClient()` دالة async، وكل الاستدعاءات تستخدم `await createClient()`.
- `cookies()` و`headers()` أصبحتا async في Next.js 16.
- `params` و`searchParams` في الصفحات أصبحت `Promise` ويتم انتظارها قبل الاستخدام.
- `revalidateTag(tag, 'max')` — وفي Route Handler استُخدم `{ expire: 0 }`.
- `useFormState` من `react-dom` استُبدل بـ `useActionState` من `react`.
- `middleware.ts` أُعيدت تسميته إلى `proxy.ts` (اصطلاح Next.js 16)، مع الحفاظ على حماية `/admin`.
- ESLint: حُذف `.eslintrc.json` وأُضيف `eslint.config.mjs` (Flat Config)، وتحوّل السكربت من `next lint` إلى `eslint .`.
- `tsconfig.json` حُدِّث تلقائيًا بواسطة Next.js (`jsx: react-jsx` وأنواع `.next`).

## متغيرات البيئة الجديدة
- `NEXT_PUBLIC_SITE_URL` — عنوان الموقع العام (Production/Preview).
- `REVALIDATE_SECRET` — سر اختياري لـ `POST /api/revalidate`؛ بدونه يرجع المسار `503`.

## أوامر التحقق
```bash
npm install
npm run type-check
npm run lint
npm run build
```

## ملاحظات
- `next-env.d.ts` و`tsconfig.json` يُحدَّثان تلقائيًا بواسطة Next.js 16؛ لا تُعِد ضبطهما يدويًا.
- قواعد React Compiler الجديدة في `eslint-plugin-react-hooks` v7 عُطِّلت مؤقتًا للحفاظ على السلوك الحالي، ويمكن تفعيلها تدريجيًا لاحقًا.
- `any` في طبقة البيانات أُبقي عليه مؤقتًا لتجنّب إعادة كتابة واسعة أثناء الترقية.
- ما زال مطلوبًا (خارج نطاق هذه الترقية): تدوير مفاتيح Supabase/Resend المكشوفة في تاريخ Git، ومراجعة سياسات RLS، وإضافة متغيرات البريد.
