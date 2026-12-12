// app/design/page.tsx — انتقل استوديو التصميم إلى لوحة التحكم
import { redirect } from 'next/navigation';

export default function DesignPage() {
  redirect('/admin/design-studio');
}
