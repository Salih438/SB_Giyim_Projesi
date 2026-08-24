import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminHeader } from '@/components/admin/admin-header';
import { requireAdminUser } from '@/lib/auth/admin-guard';
import { headers } from 'next/headers';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Check request headers to identify login page
  const headersList = await headers();
  const pathname = headersList.get('x-next-pathname') ?? '';

  // If on login page, render plain container without sidebar/header
  if (pathname.includes('/admin/login')) {
    return <div className="min-h-screen bg-zinc-950 text-zinc-100">{children}</div>;
  }

  let adminEmail: string | undefined;

  try {
    const admin = await requireAdminUser();
    adminEmail = admin.email;
  } catch {
    // If not authenticated, render content (login page will handle its own redirect or display)
  }

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader email={adminEmail} />
        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
