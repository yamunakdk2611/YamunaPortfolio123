import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import AdminSidebar from '@/features/admin/components/AdminSidebar';
import { isAdminSignedIn } from '@/features/auth/server/session';

export const metadata: Metadata = { title: 'Portfolio admin', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  if (!(await isAdminSignedIn())) redirect('/admin/login');
  return (
    <div className="min-h-svh bg-background text-foreground lg:grid lg:grid-cols-[256px_minmax(0,1fr)] has-[[data-collapsed=true]]:lg:grid-cols-[76px_minmax(0,1fr)]">
      <AdminSidebar />
      <main className="mx-auto w-[min(1180px,calc(100%-32px))] py-6 pb-20 md:w-[min(1180px,calc(100%-56px))] md:pt-[38px]">{children}</main>
      <Toaster />
    </div>
  );
}
