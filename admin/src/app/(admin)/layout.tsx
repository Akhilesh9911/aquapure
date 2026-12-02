import { AdminShell } from '@/components/layout/AdminShell';

export default function AdminLayout({ children }: LayoutProps<'/'>) {
  return <AdminShell>{children}</AdminShell>;
}
