'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { SBMonogram } from '@/components/ui/sb-monogram';

export const ADMIN_NAV_ITEMS = [
  { label: 'Genel Bakış', href: '/admin', icon: '📊' },
  { label: 'Ürün Yönetimi', href: '/admin/products', icon: '👕' },
  { label: 'Kategoriler', href: '/admin/categories', icon: '📁' },
  { label: 'Stok & Envanter', href: '/admin/inventory', icon: '📦' },
  { label: 'Siparişler', href: '/admin/orders', icon: '🛍️' },
  { label: 'Kuponlar & İndirimler', href: '/admin/coupons', icon: '🎟️' },
  { label: 'Değerlendirmeler', href: '/admin/reviews', icon: '⭐' },
  { label: 'Özel Sayfalar (CMS)', href: '/admin/pages', icon: '📄' },
  { label: 'Site Ayarları', href: '/admin/settings', icon: '⚙️' },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-64 bg-zinc-900 text-zinc-100 flex-col min-h-screen border-r border-zinc-800 shrink-0">
      <div className="p-6 border-b border-zinc-800 flex items-center gap-3">
        <SBMonogram className="size-8 shrink-0 text-amber-200" />
        <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
          SB Giyim
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono border border-zinc-700">
          Admin
        </span>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {ADMIN_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <span>←</span>
          <span>Mağazaya Dön</span>
        </Link>
      </div>
    </aside>
  );
}

interface AdminMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminMobileDrawer({ isOpen, onClose }: AdminMobileDrawerProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Body */}
      <div className="fixed inset-y-0 left-0 w-72 max-w-[80vw] bg-zinc-900 text-zinc-100 flex flex-col z-10 border-r border-zinc-800 shadow-2xl animate-in slide-in-from-left duration-300">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SBMonogram className="size-8 shrink-0 text-amber-200" />
            <span className="text-xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              SB Giyim
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono border border-zinc-700">
              Admin
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 text-sm"
            aria-label="Menüyü Kapat"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <span>←</span>
            <span>Mağazaya Dön</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
