'use client';

import { adminSignOutAction } from '@/lib/actions/admin.auth.actions';
import { useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { AdminMobileDrawer } from './admin-sidebar';

const ADMIN_PAGE_TITLES: Record<string, string> = {
  '/admin': 'Genel Bakış',
  '/admin/products': 'Ürün Yönetimi',
  '/admin/categories': 'Kategori Yönetimi',
  '/admin/orders': 'Siparişler',
  '/admin/coupons': 'Kupon & İndirimler',
  '/admin/reviews': 'Değerlendirmeler',
  '/admin/pages': 'Sayfa Yönetimi',
  '/admin/settings': 'Ayarlar',
};

interface AdminHeaderProps {
  email?: string;
}

export function AdminHeader({ email }: AdminHeaderProps) {
  const [isPending, startTransition] = useTransition();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const pathname = usePathname();

  // Determine current page title based on exact match or prefix
  const currentTitle =
    ADMIN_PAGE_TITLES[pathname] ||
    Object.entries(ADMIN_PAGE_TITLES).find(
      ([path]) => path !== '/admin' && pathname.startsWith(path),
    )?.[1] ||
    'Yönetim Paneli';

  return (
    <>
      <header className="h-16 bg-zinc-900/80 backdrop-blur border-b border-zinc-800 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          {/* Mobile Navigation Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="md:hidden p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
            aria-label="Admin Menüsünü Aç"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="text-zinc-500 hidden sm:inline">Admin</span>
            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">/</span>
            <h1 className="font-semibold text-zinc-200">{currentTitle}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400 text-xs font-bold shrink-0">
              {email ? email.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-medium text-zinc-200">{email ?? 'Admin'}</p>
              <p className="text-[10px] text-zinc-500 font-mono">YÖNETİCİ</p>
            </div>
          </div>

          <button
            onClick={() => {
              startTransition(async () => {
                await adminSignOutAction();
              });
            }}
            disabled={isPending}
            className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isPending ? '...' : 'Çıkış Yap'}
          </button>
        </div>
      </header>

      {/* Slide-over Mobile Navigation Drawer */}
      <AdminMobileDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
      />
    </>
  );
}
