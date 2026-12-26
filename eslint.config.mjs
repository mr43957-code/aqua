// eslint.config.mjs — إعداد ESLint 9 (Flat Config) الخاص بـ Next.js 16
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@next/next/no-page-custom-font': 'off',
      // قاعدة موجودة في Next 14 كتحذير فقط — نُبقيها تحذيرًا بدل تعطيل البناء
      '@next/next/no-html-link-for-pages': 'warn',
      // الكود الحالي يستخدم any في طبقة البيانات؛ لا نُحوِّل الترقية إلى إعادة كتابة كاملة
      '@typescript-eslint/no-explicit-any': 'off',
      // قواعد React Compiler الجديدة في react-hooks v7 — تُعطَّل مؤقتًا للحفاظ على السلوك الحالي
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/purity': 'off',
    },
  },
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      '.taste-skill-kit/**',
      '.team-tools/**',
      '.opencode/**',
      '.agents/**',
      '.claude/**',
      '.codex/**',
      '.dsh/**',
      '.impeccable/**',
      'public/**',
      'next-env.d.ts',
      'next.config.js',
      'postcss.config.js',
      'tailwind.config.js',
    ],
  },
];

export default config;
