import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminHeader } from '@/components/admin/admin-header';
import { requireAdminUser } from '@/lib/auth/admin-guard';
import { ForbiddenError, UnauthorizedError } from '@/lib/errors';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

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
  } catch (error) {
    // A logged-in non-admin user (ForbiddenError) or unauthenticated user
    // (UnauthorizedError) hitting a non-login admin route gets a clean redirect.
    // This avoids showing a raw 500 page and leaking the admin layout shell.
    // Note: the middleware should have already caught the unauthenticated case,
    // so ForbiddenError is the primary path here.
    if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
      redirect('/');
    }
    // For unexpected errors (DB failures etc.), re-throw so the error boundary
    // can handle it gracefully.
    throw error;
  }

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader email={adminEmail} />
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto">{children}</main>
      </div>

    </div>
  );
}

