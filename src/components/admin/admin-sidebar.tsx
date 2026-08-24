'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Genel Bakış', href: '/admin', icon: '📊' },
  { label: 'Ürün Yönetimi', href: '/admin/products', icon: '👕' },
  { label: 'Kategoriler', href: '/admin/categories', icon: '📁' },
  { label: 'Stok & Envanter', href: '/admin/inventory', icon: '📦' },
  { label: 'Siparişler', href: '/admin/orders', icon: '🛍️' },
  { label: 'Özel Sayfalar (CMS)', href: '/admin/pages', icon: '📄' },
  { label: 'Site Ayarları', href: '/admin/settings', icon: '⚙️' },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-zinc-900 text-zinc-100 flex flex-col min-h-screen border-r border-zinc-800">
      <div className="p-6 border-b border-zinc-800 flex items-center gap-3">
        <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
          SB Giyim
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono border border-zinc-700">
          Admin
        </span>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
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
                  ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30'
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
