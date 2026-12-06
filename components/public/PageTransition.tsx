// components/public/PageTransition.tsx
// مكوّن يُدخل كل تنقّل بين الصفحات بحركة سلسة + يبدأ كل صفحة من أعلى
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [animKey, setAnimKey] = useState(pathname);

  useEffect(() => {
    setAnimKey(pathname);
    // html يستخدم scroll-behavior: smooth — نعطّله لحظة الانتقال حتى لا تصعد الصفحة ببطء
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, [pathname]);

  return (
    <div key={animKey} className="animate-page-in">
      {children}
    </div>
  );
}