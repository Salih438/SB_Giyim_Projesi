'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ModalDialog } from '@/components/ui/modal-dialog';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';

interface ProductFilterSidebarProps {
  categories: CategoryEntity[];
  selectedCategorySlug?: string;
}

const AVAILABLE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '30', '32', '34', '36', '38', '40', '42', '104', '110', '116', '122'];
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
  const [priceError, setPriceError] = useState(false);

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
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      setPriceError(true);
      return;
    }
    setPriceError(false);
    updateFilters({
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
    });
    setMobileDrawerOpen(false);
  };

  const clearAllFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setPriceError(false);
    updateFilters({ size: null, color: null, minPrice: null, maxPrice: null, inStock: null, category: null });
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
  const filterContent = (formId: string) => (
    <div className="space-y-8 text-neutral-900">
      {/* Header & Clear */}
      <div className="flex items-center justify-between border-b border-stone-brand pb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-950">
          Filtreler
        </h3>
        {isPending && <span role="status" className="text-[10px] text-neutral-600">Sonuçlar güncelleniyor</span>}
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
        <label htmlFor={`${formId}-in-stock`} className="text-xs font-bold text-neutral-900 cursor-pointer select-none">
          Sadece Stoktakiler
        </label>
        <input
          id={`${formId}-in-stock`}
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

        <select aria-label="Ürünleri sırala"
          value={currentSort}
          onChange={(e) => updateFilters({ sortBy: e.target.value })}
          className="w-full px-3 py-2 bg-white border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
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
                  aria-pressed={isSelected}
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
              type="button"
              aria-label="Beden filtresini kaldır"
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
                aria-pressed={isSelected}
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
              type="button"
              aria-label="Renk filtresini kaldır"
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
                aria-pressed={isSelected}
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
        <form id={formId} onSubmit={handlePriceApply} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              aria-invalid={priceError || undefined}
              aria-describedby={priceError ? `${formId}-error` : undefined}
              aria-label="Minimum fiyat"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); setPriceError(false); }}
              className="min-w-0 w-full px-2.5 py-1.5 bg-white border border-stone-brand rounded-lg text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
            <span className="text-neutral-400 text-xs">-</span>
            <input
              type="number"
              min="0"
              step="0.01"
              aria-invalid={priceError || undefined}
              aria-describedby={priceError ? `${formId}-error` : undefined}
              aria-label="Maksimum fiyat"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); setPriceError(false); }}
              className="min-w-0 w-full px-2.5 py-1.5 bg-white border border-stone-brand rounded-lg text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>
          {priceError && <p id={`${formId}-error`} role="alert" className="text-xs text-red-800">Minimum fiyat, maksimum fiyattan büyük olamaz.</p>}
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
          aria-label="Ürünleri sırala"
          value={currentSort}
          onChange={(e) => updateFilters({ sortBy: e.target.value })}
          className="flex-1 py-2.5 px-3 bg-white border border-stone-brand rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors shadow-xs"
        >
          <option value="newest">En Yeniler</option>
          <option value="price-asc">Fiyat: Artan</option>
          <option value="price-desc">Fiyat: Azalan</option>
          <option value="name-asc">İsim: A-Z</option>
        </select>

      </div>

      {/* Desktop Sidebar (>= lg) */}
      <aside className="hidden lg:block w-64 shrink-0 bg-cream border border-stone-brand p-6 rounded-2xl shadow-xs">
        {filterContent('catalog-desktop-price')}
      </aside>

      {/* Mobile Slide-Over Filter Drawer (< lg) */}
      {mobileDrawerOpen && (
        <ModalDialog labelId="filter-dialog-title" onClose={() => setMobileDrawerOpen(false)} className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-sm bg-white p-0 border-l border-stone-brand shadow-2xl open:flex flex-col backdrop:bg-neutral-950/60">
              {/* Sticky Drawer Header */}
              <div className="p-5 border-b border-stone-brand flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
                <div className="flex items-center gap-2">
                  <h3 id="filter-dialog-title" className="font-serif text-lg font-bold text-neutral-950">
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
                  data-dialog-initial-focus
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Filter List with Touch Momentum */}
              <div className="flex-1 overflow-y-auto p-6 overscroll-contain space-y-6">
                {filterContent('catalog-mobile-price')}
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
                  type="submit"
                  form="catalog-mobile-price"
                  className="flex-1 py-3 px-4 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 text-center"
                >
                  Uygula
                </button>
              </div>
        </ModalDialog>
      )}

    </>
  );
}
