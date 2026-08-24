'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition, useEffect } from 'react';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';
import { useCart } from './cart-provider';
import { customerSignOutAction } from '@/lib/actions/storefront.auth.actions';

interface StorefrontNavbarProps {
  categories: CategoryEntity[];
  userEmail?: string;
  isAdmin?: boolean;
  announcementText?: string | null;
  announcementLink?: string | null;
}

export function StorefrontNavbar({
  categories,
  userEmail,
  isAdmin,
  announcementText,
  announcementLink,
}: StorefrontNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleCart, itemCount } = useCart();
  const [isPending, startTransition] = useTransition();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Debounced search navigation
  useEffect(() => {
    if (!searchQuery.trim()) return;

    const timer = setTimeout(() => {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, router]);

  const handleSignOut = () => {
    startTransition(async () => {
      await customerSignOutAction();
    });
  };

  const displayText =
    announcementText || '🚀 500 TL ve Üzeri Alışverişlerde Ücretsiz Kargo | Yeni Sezon Koleksiyonu Yayında!';

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800 text-zinc-100">
      {/* Top Notification Bar */}
      {announcementLink ? (
        <Link
          href={announcementLink}
          className="block bg-gradient-to-r from-orange-600 to-amber-600 text-white text-[11px] py-1 text-center font-medium tracking-wide hover:brightness-110 transition-all"
        >
          {displayText} →
        </Link>
      ) : (
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white text-[11px] py-1 text-center font-medium tracking-wide">
          {displayText}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-amber-400 via-orange-400 to-orange-500 bg-clip-text text-transparent">
                SB GIYIM
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/products"
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  pathname === '/products'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-900'
                }`}
              >
                Tüm Ürünler
              </Link>

              {categories.map((cat) => {
                const isActive = pathname.startsWith(`/category/${cat.slug}`);
                const hasChildren = cat.children && cat.children.length > 0;

                return (
                  <div
                    key={cat.id}
                    className="relative"
                    onMouseEnter={() => hasChildren && setActiveDropdown(cat.id)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <Link
                      href={`/category/${cat.slug}`}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isActive
                          ? 'bg-zinc-800 text-orange-400'
                          : 'text-zinc-300 hover:text-white hover:bg-zinc-900'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {hasChildren && <span className="text-[10px] text-zinc-500">▼</span>}
                    </Link>

                    {/* Subcategories Dropdown */}
                    {hasChildren && activeDropdown === cat.id && (
                      <div className="absolute top-full left-0 mt-1 w-48 bg-zinc-900 border border-zinc-800 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95">
                        <Link
                          href={`/category/${cat.slug}`}
                          className="block px-3 py-2 text-xs font-bold text-orange-400 hover:bg-zinc-800/80 rounded-xl"
                        >
                          Tüm {cat.name}
                        </Link>
                        <div className="border-t border-zinc-800 my-1" />
                        {cat.children?.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/category/${sub.slug}`}
                            className="block px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Search Bar */}
          <div className="hidden lg:flex flex-1 max-w-xs relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ürün veya kategori ara..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-full px-4 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all pl-9"
            />
            <span className="absolute left-3 top-2 text-xs text-zinc-500">🔍</span>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            {/* User Account / Login Button */}
            {userEmail ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-full text-xs text-zinc-300 transition-colors"
                >
                  <span className="w-5 h-5 rounded-full bg-orange-600 flex items-center justify-center text-[10px] text-white font-bold">
                    {userEmail[0]?.toUpperCase()}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">{userEmail}</span>
                  <span className="text-[10px] text-zinc-500">▼</span>
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-800 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in"
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <div className="px-3 py-1.5 text-[11px] text-zinc-500 border-b border-zinc-800 font-mono truncate">
                      {userEmail}
                    </div>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="block px-3 py-2 text-xs font-bold text-orange-400 hover:bg-zinc-800 rounded-xl"
                      >
                        ⚡ Admin Paneli
                      </Link>
                    )}
                    <Link
                      href="/account/orders"
                      className="block px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl"
                    >
                      📦 Siparişlerim
                    </Link>
                    <button
                      onClick={handleSignOut}
                      disabled={isPending}
                      className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-zinc-800 rounded-xl"
                    >
                      {isPending ? 'Çıkış yapılıyor...' : 'Çıkış Yap'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-xs text-zinc-300 hover:text-white transition-colors"
                >
                  Giriş Yap
                </Link>
                <Link
                  href="/register"
                  className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-orange-950/40"
                >
                  Kayıt Ol
                </Link>
              </div>
            )}

            {/* Cart Trigger Button */}
            <button
              onClick={toggleCart}
              className="relative p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-full text-zinc-300 transition-colors"
              aria-label="Sepeti Aç"
            >
              <span className="text-base">🛍️</span>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-600 text-white font-mono text-[10px] font-bold flex items-center justify-center border-2 border-zinc-950 animate-in zoom-in">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-zinc-400 hover:text-white"
            >
              ☰
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-800 py-4 space-y-2">
            <Link
              href="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-900 rounded-xl"
            >
              Tüm Ürünler
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-xs text-zinc-400 hover:bg-zinc-900 rounded-xl"
              >
                {cat.name} Koleksiyonu
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
