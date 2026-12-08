'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useState, useTransition, useEffect, useRef } from 'react';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';
import { useCart } from './cart-provider';
import { useWishlist } from '@/lib/hooks/use-wishlist';
import { customerSignOutAction } from '@/lib/actions/storefront.auth.actions';
import { SearchAutocompleteDropdown } from './search/search-autocomplete-dropdown';
import { MobileSearchModal } from './search/mobile-search-modal';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { SBMonogram } from '@/components/ui/sb-monogram';
import {
  BoltIcon,
  UserIcon,
  PackageIcon,
  MapPinIcon,
  HeartIcon,
  LockIcon,
} from '@/components/ui/icons';

interface StorefrontNavbarProps {
  isDemo: boolean;
  categories: CategoryEntity[];
  userEmail?: string;
  isAdmin?: boolean;
  announcementText?: string | null;
  announcementLink?: string | null;
}

export function StorefrontNavbar({
  categories,
  isDemo,
  userEmail,
  isAdmin,
  announcementText,
  announcementLink,
}: StorefrontNavbarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toggleCart, itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [isPending, startTransition] = useTransition();

  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchTrigger = useRef<HTMLButtonElement>(null);
  const closeDesktopSearch = useCallback(() => {
    setDesktopSearchOpen(false);
    desktopSearchTrigger.current?.focus();
  }, []);

  // Outside click handler for user menu dropdown
  useEffect(() => {
    if (!userMenuOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [userMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenuOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [mobileMenuOpen]);

  const handleSignOut = () => {
    startTransition(async () => {
      await customerSignOutAction();
    });
  };

  const displayText =
    isDemo ? 'DEMO MAĞAZA · ÖDEME VE TESLİMAT SİMÜLASYONU' : announcementText || 'TÜM SİPARİŞLERDE ÜCRETSİZ KARGO & İADE | YENİ SEZON KOLEKSİYONU YAYINDA';

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-brand text-neutral-900 transition-all">
      {/* Top Slim Announcement Bar */}
      {announcementLink && !isDemo ? (
        <Link
          href={announcementLink}
          className="block bg-sand border-b border-stone-brand/80 text-neutral-700 text-[11px] py-2 text-center font-medium tracking-widest uppercase hover:text-neutral-950 transition-colors truncate px-4"
        >
          {displayText} <span className="underline ml-1">Keşfet</span>
        </Link>
      ) : (
        <div className="bg-sand border-b border-stone-brand/80 text-neutral-700 text-[11px] py-2 text-center font-medium tracking-widest uppercase truncate px-4">
          {displayText}
        </div>
      )}

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex items-center justify-between h-20 gap-2 sm:gap-8">
          {/* Brand Logo */}
          <div className="flex items-center gap-8 shrink-0">
            <Link href="/" className="flex min-h-11 items-center gap-1.5 sm:gap-2 group rounded-md focus-visible:outline-2 focus-visible:outline-offset-2" aria-label="SB Giyim ana sayfa">
              <SBMonogram className="size-8 shrink-0 sm:size-10" />
              <span className="flex flex-col whitespace-nowrap">
                <span className="font-serif text-base sm:text-2xl font-black tracking-[0.08em] sm:tracking-[0.13em] text-neutral-950 uppercase">SB GİYİM</span>
                <span className="hidden min-[375px]:block text-[8px] tracking-[0.2em] text-neutral-600 uppercase font-sans -mt-0.5">ISTANBUL • ATELIER</span>
              </span>
            </Link>

            {/* Desktop Navigation Category Tabs */}
            <nav className="hidden lg:flex items-center gap-6">
              <Link
                href="/products?sortBy=newest"
                className={`text-xs font-semibold tracking-wider py-7 border-b-2 transition-all uppercase ${
                  pathname === '/products' && searchParams.get('sortBy') === 'newest'
                    ? 'border-neutral-950 text-neutral-950 font-bold'
                    : 'border-transparent text-neutral-800 hover:text-neutral-950 hover:border-neutral-950'
                }`}
              >
                Yeni Gelenler
              </Link>

              {categories.map((cat, idx) => {
                const hasChildren = cat.children && cat.children.length > 0;
                const isRightAligned = idx >= categories.length - 2;

                return (
                  <div
                    key={cat.id}
                    className="relative py-7"
                    onMouseEnter={() => hasChildren && setActiveDropdown(cat.id)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <Link
                      href={`/category/${cat.slug}`}
                      aria-haspopup={hasChildren ? 'true' : undefined}
                      aria-expanded={hasChildren ? activeDropdown === cat.id : undefined}
                      className={`text-xs font-semibold tracking-wider border-b-2 transition-all uppercase flex items-center gap-1 ${
                        pathname.startsWith(`/category/${cat.slug}`)
                          ? 'border-neutral-950 text-neutral-950 font-bold'
                          : 'border-transparent text-neutral-700 hover:text-neutral-950 hover:border-neutral-950'
                      }`}
                    >
                      {cat.name}
                      {hasChildren && <span className="text-[9px] text-neutral-400">▾</span>}
                    </Link>

                    {/* Mega Dropdown Menu with hover bridge, anchoring and luxury aesthetics */}
                    {hasChildren && activeDropdown === cat.id && (
                      <div
                        className={`absolute top-full -mt-px pt-2 z-50 animate-in fade-in slide-in-from-top-1 duration-200 ${
                          isRightAligned ? 'right-0' : 'left-0'
                        }`}
                      >
                        {/* Caret pointing directly to parent nav tab */}
                        <div
                          className={`absolute top-0.5 w-3 h-3 bg-white border-t border-l border-stone-brand rotate-45 z-20 pointer-events-none ${
                            isRightAligned ? 'right-6' : 'left-6'
                          }`}
                        />

                        {/* Elevated Card Container */}
                        <div className="w-[540px] max-w-[calc(100vw-2rem)] bg-white/98 backdrop-blur-xl border border-stone-brand shadow-[0_25px_60px_-15px_rgba(0,0,0,0.18)] p-7 rounded-2xl relative z-10">
                          <div className="grid grid-cols-2 gap-7">
                            {/* Subcategories Column */}
                            <div>
                              <span className="text-[10px] font-bold tracking-[0.25em] text-neutral-400 uppercase block mb-3 border-b border-stone-brand pb-2">
                                {cat.name} Koleksiyonu
                              </span>
                              <div className="space-y-1.5">
                                <Link
                                  href={`/category/${cat.slug}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-neutral-950 bg-sand hover:bg-stone-brand transition-colors"
                                >
                                  <span>Tüm {cat.name} Ürünleri</span>
                                  <span className="text-xs">→</span>
                                </Link>
                                {cat.children?.map((sub) => (
                                  <Link
                                    key={sub.id}
                                    href={`/category/${sub.slug}`}
                                    onClick={() => setActiveDropdown(null)}
                                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-neutral-700 hover:text-neutral-950 hover:bg-sand transition-all group/item"
                                  >
                                    <span>{sub.name}</span>
                                    <span className="text-[10px] opacity-0 group-hover/item:opacity-100 group-hover/item:translate-x-0.5 transition-all text-neutral-400">
                                      →
                                    </span>
                                  </Link>
                                ))}
                              </div>
                            </div>

                            {/* Editorial Promo Banner Card */}
                            <div className="bg-linear-to-br from-cream to-[#F5F1E9] border border-stone-brand rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
                              <div className="space-y-2">
                                <span className="inline-block px-2.5 py-0.5 bg-neutral-950 text-white text-[9px] font-bold tracking-[0.2em] uppercase rounded-full">
                                  YENİ SEZON
                                </span>
                                <h4 className="font-serif text-sm font-bold text-neutral-950 leading-snug">
                                  {cat.name} Koleksiyonu & Zamansız Parçalar
                                </h4>
                                <p className="text-[11px] text-neutral-600 leading-relaxed">
                                  En yüksek kaliteli kumaşlar ve modern terzilik detaylarıyla hazırlanan seçkiyi hemen keşfedin.
                                </p>
                              </div>
                              <Link
                                href={`/category/${cat.slug}`}
                                onClick={() => setActiveDropdown(null)}
                                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-neutral-950 hover:text-neutral-600 transition-colors group/cta"
                              >
                                <span>Koleksiyonu Keşfet</span>
                                <span className="group-hover/cta:translate-x-1 transition-transform">→</span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}

              <Link
                href="/products"
                className={`text-xs font-semibold tracking-wider py-7 border-b-2 transition-all uppercase ${
                  pathname === '/products'
                    ? 'border-neutral-950 text-neutral-950 font-bold'
                    : 'border-transparent text-neutral-800 hover:text-neutral-950 hover:border-neutral-950'
                }`}
              >
                Koleksiyon
              </Link>
            </nav>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-0.5 sm:gap-5">
            {/* Desktop Search Trigger / Live Predictive Autocomplete */}
            <div className="hidden sm:block">
              <button
                  ref={desktopSearchTrigger}
                  aria-expanded={desktopSearchOpen}
                  type="button"
                  onClick={() => desktopSearchOpen ? closeDesktopSearch() : setDesktopSearchOpen(true)}
                  className="p-2 text-neutral-700 hover:text-neutral-950 transition-colors flex items-center gap-1.5 rounded-full hover:bg-sand"
                  aria-label="Arama Yap"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span className="hidden xl:inline text-xs font-medium text-neutral-600">Ara</span>
                </button>
                {desktopSearchOpen && (
                  <div className="absolute inset-x-4 top-full z-50 ml-auto max-w-[420px] pt-2">
                    <SearchAutocompleteDropdown isOpen onClose={closeDesktopSearch} trigger={desktopSearchTrigger} />
                  </div>
                )}
            </div>

            {/* Mobile Search Button (< sm) */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className="sm:hidden p-1.5 sm:p-2 text-neutral-700 hover:text-neutral-950"
              aria-label="Arama Yap"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Currency/Country Indicator */}
            <span className="hidden md:inline-block text-[11px] font-bold text-neutral-500 tracking-wider">
              TR | ₺
            </span>

            {/* Wishlist Icon */}
            <Link
              href="/favorites"
              className="relative p-1.5 sm:p-2 text-neutral-700 hover:text-neutral-950 transition-colors"
              aria-label="Favorilerim"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-neutral-900 text-white font-mono text-[9px] font-bold flex items-center justify-center animate-in zoom-in">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* User Profile Menu */}
            {userEmail ? (
              <div className="relative hidden min-[375px]:block" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  aria-expanded={userMenuOpen}
                  aria-label="Hesap menüsü"
                  className="flex items-center gap-2 text-xs font-medium text-neutral-800 hover:text-neutral-950 py-1.5 px-2.5 sm:px-3 rounded-full hover:bg-sand transition-colors border border-transparent hover:border-stone-brand"
                >
                  <svg className="w-4 h-4 text-neutral-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="hidden md:inline max-w-[100px] truncate">{userEmail.split('@')[0]}</span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-stone-brand rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                    <div className="px-4 py-2 border-b border-stone-brand">
                      <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block">Giriş Yapıldı</span>
                      <span className="text-xs font-semibold text-neutral-900 truncate block">{userEmail}</span>
                    </div>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-neutral-900 hover:bg-cream transition-colors"
                      >
                        <BoltIcon className="w-3.5 h-3.5 text-amber-600" />
                        <span>Admin Paneli</span>
                      </Link>
                    )}
                    <Link
                      href="/account"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:text-neutral-950 hover:bg-cream transition-colors"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Hesabım</span>
                    </Link>
                    <Link
                      href="/account/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:text-neutral-950 hover:bg-cream transition-colors"
                    >
                      <PackageIcon className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Siparişlerim</span>
                    </Link>
                    <Link
                      href="/account/addresses"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:text-neutral-950 hover:bg-cream transition-colors"
                    >
                      <MapPinIcon className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Adreslerim</span>
                    </Link>
                    <Link
                      href="/favorites"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:text-neutral-950 hover:bg-cream transition-colors"
                    >
                      <HeartIcon className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Favorilerim ({wishlistCount})</span>
                    </Link>
                    <Link
                      href="/account/privacy"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:text-neutral-950 hover:bg-cream transition-colors"
                    >
                      <LockIcon className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Gizlilik & KVKK</span>
                    </Link>

                    <div className="border-t border-stone-brand mt-1 pt-1">
                      <button
                        onClick={handleSignOut}
                        disabled={isPending}
                        className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors font-medium disabled:opacity-50"
                      >
                        {isPending ? 'Çıkış yapılıyor...' : 'Çıkış Yap'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2 sm:gap-3">
                <Link
                  href="/login"
                  className="text-xs font-semibold tracking-wider text-neutral-800 hover:text-neutral-950 transition-colors uppercase"
                >
                  Giriş
                </Link>
                <span className="text-neutral-300">/</span>
                <Link
                  href="/register"
                  className="text-xs font-semibold tracking-wider text-neutral-800 hover:text-neutral-950 transition-colors uppercase"
                >
                  Üye Ol
                </Link>
              </div>
            )}

            {/* Shopping Bag Button */}
            <button
              onClick={toggleCart}
              className="relative p-2 sm:p-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-full transition-all shadow-md flex items-center justify-center"
              aria-label="Sepeti Aç"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-neutral-950 font-mono text-[10px] font-black flex items-center justify-center border border-neutral-300 shadow-sm animate-in zoom-in">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="lg:hidden p-1.5 sm:p-2 text-neutral-700 hover:text-neutral-950"
              aria-label="Menüyü Aç"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer with Overlay */}
        {mobileMenuOpen && (
          <ModalDialog
            id="mobile-navigation"
            labelId="mobile-navigation-title"
            onClose={() => setMobileMenuOpen(false)}
            className="fixed inset-x-0 top-24 bottom-auto m-0 w-full max-w-none max-h-[calc(100dvh-6rem)] bg-white border-y border-stone-brand shadow-2xl overflow-y-auto px-4 py-5 space-y-4 backdrop:bg-black/40"
          >
            <div className="flex items-center justify-between px-3">
              <h2 id="mobile-navigation-title" className="font-semibold">Mağaza menüsü</h2>
              <button type="button" data-dialog-initial-focus aria-label="Menüyü kapat" className="size-8" onClick={() => setMobileMenuOpen(false)}>✕</button>
            </div>
              <div className="space-y-1">
                <Link
                  href="/products?sortBy=newest"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:bg-sand rounded-xl"
                >
                  Yeni Gelenler
                </Link>
                {categories.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <Link
                      href={`/category/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:bg-sand rounded-xl"
                    >
                      {cat.name}
                    </Link>
                    {cat.children?.map((sub) => (
                      <Link
                        key={sub.id}
                        href={`/category/${sub.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-6 py-1.5 text-xs text-neutral-600 hover:text-neutral-950"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                ))}
                <Link
                  href="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:bg-sand rounded-xl"
                >
                  Tüm Koleksiyon
                </Link>
              </div>

              {/* Mobile User & Wishlist Shortcuts */}
              <div className="pt-3 border-t border-stone-brand space-y-1">
                <Link
                  href="/favorites"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-bold text-neutral-900 hover:bg-sand rounded-xl"
                >
                  <div className="flex items-center gap-2.5">
                    <HeartIcon className="w-4 h-4 text-neutral-500" />
                    <span>Favorilerim</span>
                  </div>
                  {wishlistCount > 0 && (
                    <span className="px-2 py-0.5 bg-neutral-950 text-white rounded-full text-[10px] font-mono">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                {userEmail ? (
                  <>
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-sand rounded-xl"
                    >
                      <UserIcon className="w-4 h-4 text-neutral-500" />
                      <span>Hesabım ({userEmail.split('@')[0]})</span>
                    </Link>
                    <Link
                      href="/account/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-sand rounded-xl"
                    >
                      <PackageIcon className="w-4 h-4 text-neutral-500" />
                      <span>Siparişlerim</span>
                    </Link>
                    <Link
                      href="/account/addresses"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-sand rounded-xl"
                    >
                      <MapPinIcon className="w-4 h-4 text-neutral-500" />
                      <span>Adreslerim</span>
                    </Link>
                    <Link
                      href="/account/privacy"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-sand rounded-xl"
                    >
                      <LockIcon className="w-4 h-4 text-neutral-500" />
                      <span>Gizlilik & KVKK</span>
                    </Link>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl"
                    >
                      Çıkış Yap
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2.5 text-center bg-neutral-950 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
                    >
                      Giriş Yap
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2.5 text-center bg-white border border-stone-brand text-neutral-900 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-sand"
                    >
                      Üye Ol
                    </Link>
                  </div>
                )}
              </div>
          </ModalDialog>
        )}
      </div>

      {/* Full-Screen Mobile Search Modal */}
      <MobileSearchModal
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
      />
    </header>
  );
}
