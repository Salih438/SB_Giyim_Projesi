'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';

interface ProductFilterSidebarProps {
  categories: CategoryEntity[];
  selectedCategorySlug?: string;
}

const AVAILABLE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '30', '32', '34'];
const AVAILABLE_COLORS = ['Siyah', 'Beyaz', 'Mavi', 'Lacivert', 'Kırmızı', 'Bej', 'Yeşil', 'Kahverengi', 'Gri'];

export function ProductFilterSidebar({ categories, selectedCategorySlug }: ProductFilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSize = searchParams.get('size') ?? '';
  const currentColor = searchParams.get('color') ?? '';
  const currentMinPrice = searchParams.get('minPrice') ?? '';
  const currentMaxPrice = searchParams.get('maxPrice') ?? '';
  const currentSort = searchParams.get('sortBy') ?? 'newest';

  const [minPrice, setMinPrice] = useState(currentMinPrice);
  const [maxPrice, setMaxPrice] = useState(currentMaxPrice);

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

  const hasActiveFilters = Boolean(
    currentSize || currentColor || currentMinPrice || currentMaxPrice || currentSort !== 'newest',
  );

  return (
    <aside className="bg-zinc-900 border border-zinc-800/90 rounded-2xl p-6 text-zinc-200 space-y-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <h3 className="font-bold text-sm text-zinc-100 flex items-center gap-2">
          <span>⚙️</span>
          <span>Filtreler</span>
        </h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-orange-400 hover:text-orange-300 transition-colors"
          >
            Temizle
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Kategoriler
        </h4>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          <button
            onClick={() => updateFilters({ category: null })}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
              !selectedCategorySlug && !searchParams.get('category')
                ? 'bg-orange-600/20 text-orange-300 font-semibold border border-orange-500/30'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            Tüm Kategoriler
          </button>
          {categories.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <button
                onClick={() => updateFilters({ category: cat.slug })}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors font-medium ${
                  selectedCategorySlug === cat.slug || searchParams.get('category') === cat.slug
                    ? 'bg-orange-600/20 text-orange-300 font-semibold border border-orange-500/30'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {cat.name}
              </button>
              {cat.children && cat.children.length > 0 && (
                <div className="pl-4 space-y-1">
                  {cat.children.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => updateFilters({ category: sub.slug })}
                      className={`w-full text-left px-2 py-1 rounded text-[11px] transition-colors ${
                        searchParams.get('category') === sub.slug
                          ? 'text-orange-400 font-semibold'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      ↳ {sub.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Size Filter */}
      <div className="space-y-3 pt-4 border-t border-zinc-800">
        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Beden Seçimi
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_SIZES.map((size) => {
            const isSelected = currentSize === size;
            return (
              <button
                key={size}
                onClick={() => updateFilters({ size: isSelected ? null : size })}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                  isSelected
                    ? 'bg-orange-600 text-white font-bold shadow-sm'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Filter */}
      <div className="space-y-3 pt-4 border-t border-zinc-800">
        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Renk Seçimi
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_COLORS.map((color) => {
            const isSelected = currentColor === color;
            return (
              <button
                key={color}
                onClick={() => updateFilters({ color: isSelected ? null : color })}
                className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                  isSelected
                    ? 'bg-orange-600 text-white font-semibold shadow-sm'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {color}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range in TL */}
      <div className="space-y-3 pt-4 border-t border-zinc-800">
        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Fiyat Aralığı (TL)
        </h4>
        <form onSubmit={handlePriceApply} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <input
                type="number"
                placeholder="Min TL"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
              />
            </div>
            <div>
              <input
                type="number"
                placeholder="Max TL"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-lg transition-colors"
          >
            Filtrele
          </button>
        </form>
      </div>

      {/* Sort By */}
      <div className="space-y-3 pt-4 border-t border-zinc-800">
        <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Sıralama
        </h4>
        <select
          value={currentSort}
          onChange={(e) => updateFilters({ sortBy: e.target.value })}
          className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
        >
          <option value="newest">En Yeniler</option>
          <option value="price-asc">Fiyat: Düşükten Yükseğe</option>
          <option value="price-desc">Fiyat: Yüksekten Düşüğe</option>
        </select>
      </div>
    </aside>
  );
}
