'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useTransition, useEffect } from 'react';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';

interface ProductFilterSidebarProps {
  categories: CategoryEntity[];
  selectedCategorySlug?: string;
}

const AVAILABLE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '30', '32', '34'];
const AVAILABLE_COLORS = [
  'Siyah',
  'Beyaz',
  'Mavi',
  'Lacivert',
  'Kırmızı',
  'Bej',
  'Yeşil',
  'Kahverengi',
  'Gri',
];

export function ProductFilterSidebar({
  categories,
  selectedCategorySlug,
}: ProductFilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const currentSize = searchParams.get('size') ?? '';
  const currentColor = searchParams.get('color') ?? '';
  const currentMinPrice = searchParams.get('minPrice') ?? '';
  const currentMaxPrice = searchParams.get('maxPrice') ?? '';
  const currentSort = searchParams.get('sortBy') ?? 'newest';
  const currentInStock = searchParams.get('inStock') === 'true';

  const [minPrice, setMinPrice] = useState(currentMinPrice);
  const [maxPrice, setMaxPrice] = useState(currentMaxPrice);

  // Handle ESC and body scroll lock for mobile drawer
  useEffect(() => {
    if (!mobileDrawerOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileDrawerOpen]);

  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    // Reset pagination to page 1 on filter update
    params.delete('page');

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
    });
  };

  const clearAllFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    startTransition(() => {
      router.push(pathname);
    });
  };

  const activeFilterCount = [
    Boolean(currentSize),
    Boolean(currentColor),
    Boolean(currentMinPrice || currentMaxPrice),
    Boolean(currentInStock),
    Boolean(searchParams.get('category') && !selectedCategorySlug),
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;

  // Filter content markup reusable across desktop sidebar and mobile drawer
  const filterContent = (
    <div className="space-y-8 text-neutral-900">
      {/* Header & Clear */}
      <div className="flex items-center justify-between border-b border-stone-brand pb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-950">
          Filtreler {isPending && <span className="text-[10px] text-neutral-400">...</span>}
        </h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-950 underline underline-offset-2 transition-colors"
          >
            Temizle
          </button>
        )}
      </div>

      {/* In-Stock Filter Toggle */}
      <div className="flex items-center justify-between p-3 bg-cream border border-stone-brand rounded-xl">
        <label htmlFor="inStockFilter" className="text-xs font-bold text-neutral-900 cursor-pointer select-none">
          Sadece Stoktakiler
        </label>
        <input
          id="inStockFilter"
          type="checkbox"
          checked={currentInStock}
          onChange={(e) => updateFilters({ inStock: e.target.checked ? 'true' : null })}
          className="w-4 h-4 rounded text-neutral-950 focus:ring-neutral-900 cursor-pointer accent-neutral-950"
        />
      </div>

      {/* Sorting */}
      <div className="space-y-3">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
          Sıralama
        </label>

        <select
          value={currentSort}
          onChange={(e) => updateFilters({ sortBy: e.target.value })}
          className="w-full px-3 py-2 bg-white border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
        >
          <option value="newest">En Yeniler (Varsayılan)</option>
          <option value="price-asc">Fiyat: Düşükten Yükseğe</option>
          <option value="price-desc">Fiyat: Yüksekten Düşüğe</option>
          <option value="name-asc">İsim: A - Z</option>
        </select>
      </div>

      {/* Categories (only on main products page) */}
      {!selectedCategorySlug && categories.length > 0 && (
        <div className="space-y-3 border-t border-stone-brand pt-6">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Kategori
          </label>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {categories.map((c) => {
              const isSelected = searchParams.get('category') === c.slug;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateFilters({ category: isSelected ? null : c.slug })}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                    isSelected
                      ? 'bg-neutral-950 text-white font-bold'
                      : 'text-neutral-700 hover:bg-[#F0EBE1]'
                  }`}
                >
                  <span>{c.name}</span>
                  {c.children && c.children.length > 0 && (
                    <span className="text-[10px] opacity-60 font-mono">({c.children.length})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size Filter */}
      <div className="space-y-3 border-t border-stone-brand pt-6">
        <div className="flex justify-between items-center">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Beden
          </label>
          {currentSize && (
            <button
              onClick={() => updateFilters({ size: null })}
              className="text-[10px] text-neutral-400 hover:text-neutral-950"
            >
              ✕
            </button>
          )}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {AVAILABLE_SIZES.map((size) => {
            const isSelected = currentSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => updateFilters({ size: isSelected ? null : size })}
                className={`py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  isSelected
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Filter */}
      <div className="space-y-3 border-t border-stone-brand pt-6">
        <div className="flex justify-between items-center">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Renk
          </label>
          {currentColor && (
            <button
              onClick={() => updateFilters({ color: null })}
              className="text-[10px] text-neutral-400 hover:text-neutral-950"
            >
              ✕
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_COLORS.map((color) => {
            const isSelected = currentColor === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => updateFilters({ color: isSelected ? null : color })}
                className={`px-2.5 py-1 rounded-lg text-xs border transition-all ${
                  isSelected
                    ? 'bg-neutral-950 text-white border-neutral-950 font-bold'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {color}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range Filter */}
      <div className="space-y-3 border-t border-stone-brand pt-6">
        <div className="flex justify-between items-center">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
            Fiyat Aralığı (₺)
          </label>
          {(currentMinPrice || currentMaxPrice) && (
            <button
              onClick={() => {
                setMinPrice('');
                setMaxPrice('');
                updateFilters({ minPrice: null, maxPrice: null });
              }}
              className="text-[10px] text-neutral-400 hover:text-neutral-950"
            >
              ✕
            </button>
          )}
        </div>
        <form onSubmit={handlePriceApply} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-stone-brand rounded-lg text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
            />
            <span className="text-neutral-400 text-xs">-</span>
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-stone-brand rounded-lg text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors"
          >
            Filtrele
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Trigger Bar (< lg) */}
      <div className="lg:hidden w-full flex items-center justify-between gap-3 bg-cream border border-stone-brand p-3 rounded-2xl mb-4">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex-1 py-2.5 px-4 bg-white border border-stone-brand hover:border-neutral-400 rounded-xl text-xs font-bold text-neutral-900 flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          <span>⚙️ Filtrele</span>
          {activeFilterCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-neutral-950 text-white text-[10px] font-mono font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>

        <select
          value={currentSort}
          onChange={(e) => updateFilters({ sortBy: e.target.value })}
          className="flex-1 py-2.5 px-3 bg-white border border-stone-brand rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors shadow-xs"
        >
          <option value="newest">En Yeniler</option>
          <option value="price-asc">Fiyat: Artan</option>
          <option value="price-desc">Fiyat: Azalan</option>
          <option value="name-asc">İsim: A-Z</option>
        </select>

      </div>

      {/* Desktop Sidebar (>= lg) */}
      <aside className="hidden lg:block w-64 shrink-0 bg-cream border border-stone-brand p-6 rounded-2xl shadow-xs">
        {filterContent}
      </aside>

      {/* Mobile Slide-Over Filter Drawer (< lg) */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden lg:hidden">
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-neutral-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
            <div className="w-screen max-w-sm bg-white border-l border-stone-brand shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col h-full">
              {/* Sticky Drawer Header */}
              <div className="p-5 border-b border-stone-brand flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-lg font-bold text-neutral-950">
                    Filtrele & Sırala
                  </h3>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-neutral-950 text-white text-[10px] font-mono font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-9 h-9 rounded-full bg-sand hover:bg-[#EAE7E1] text-neutral-700 hover:text-neutral-950 flex items-center justify-center text-sm font-bold transition-colors touch-manipulation"
                  aria-label="Filtre Kapat"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Filter List with Touch Momentum */}
              <div className="flex-1 overflow-y-auto p-6 overscroll-contain space-y-6">
                {filterContent}
              </div>

              {/* Sticky Mobile Footer Action Bar with iPhone Safe-Area Inset */}
              <div className="sticky bottom-0 bg-white/95 backdrop-blur-md border-t border-stone-brand p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex gap-3 shadow-lg z-10">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearAllFilters();
                      setMobileDrawerOpen(false);
                    }}
                    className="flex-1 py-3 px-4 bg-white border border-stone-brand hover:bg-neutral-100 text-neutral-800 font-bold text-xs uppercase tracking-wider rounded-xl transition-all active:scale-95 text-center"
                  >
                    Temizle
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex-1 py-3 px-4 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 text-center"
                >
                  Uygula
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
