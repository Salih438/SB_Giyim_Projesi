'use client';

import { useState, useEffect, useRef, useTransition, useCallback, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getSearchSuggestionsAction } from '@/lib/actions/storefront.search.actions';
import type { SearchSuggestionsResult } from '@/lib/services/product.service';
import { SearchTrendingTags, saveRecentSearch } from './search-trending-tags';

interface SearchAutocompleteDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
}

export function SearchAutocompleteDropdown({ isOpen, onClose, trigger }: SearchAutocompleteDropdownProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestionsResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    setQuery('');
    setResults(null);
    onClose();
  }, [onClose]);

  // Focus input when opened & setup ESC listener
  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Node && !containerRef.current?.contains(target) && !trigger.current?.contains(target)) {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, handleClose, trigger]);

  // Debounced search effect (250ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!query.trim() || query.trim().length < 2) {
        setResults(null);
        return;
      }

      startTransition(async () => {
        const res = await getSearchSuggestionsAction(query);
        if (res.success && res.data) {
          setResults(res.data);
        }
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    saveRecentSearch(query.trim());
    router.push(`/products?search=${encodeURIComponent(query.trim())}`);
    handleClose();
  };

  const handleSelectTag = (tag: string) => {
    saveRecentSearch(tag);
    router.push(`/products?search=${encodeURIComponent(tag)}`);
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className="relative" ref={containerRef}>
      {/* Search Input Bar */}
      <form onSubmit={handleSubmit} className="flex items-center relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ürün veya kategori ara..."
          aria-label="Ürün veya kategori ara"
          className="w-full pl-9 pr-8 py-2 bg-cream border border-neutral-300 focus:border-transparent focus:ring-1 focus:ring-neutral-950 rounded-full text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-all shadow-xs"
        />
        <span className="absolute left-3 text-neutral-400 text-xs pointer-events-none">
          🔍
        </span>
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults(null);
            }}
            aria-label="Aramayı temizle"
            className="absolute right-3 text-xs text-neutral-400 hover:text-neutral-900"
          >
            ✕
          </button>
        ) : (
          <button
            type="button"
            onClick={handleClose}
            className="absolute right-3 text-xs text-neutral-400 hover:text-neutral-900"
          >
            ✕
          </button>
        )}
      </form>

      {/* Autocomplete Suggestions Dropdown Pane */}
      <div className="absolute right-0 top-full mt-2 w-full bg-white border border-stone-brand rounded-3xl shadow-2xl p-5 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
        {isPending && (
          <div className="absolute top-4 right-4 text-[10px] text-neutral-400 font-mono animate-pulse">
            Aranıyor...
          </div>
        )}

        {/* Empty Query State: Trending & Recent Searches */}
        {(!query || query.length < 2) && (
          <SearchTrendingTags onSelectTag={handleSelectTag} />
        )}

        {/* Active Query Suggestions */}
        {query && query.length >= 2 && results && (
          <div className="space-y-4">
            {/* Matching Categories */}
            {results.categories.length > 0 && (
              <div className="space-y-2 border-b border-stone-brand pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                  İlgili Kategoriler
                </span>
                <div className="flex flex-wrap gap-2">
                  {results.categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.slug}`}
                      onClick={handleClose}
                      className="px-3 py-1 bg-cream hover:bg-neutral-950 hover:text-white border border-stone-brand rounded-full text-xs text-neutral-800 transition-colors"
                    >
                      📁 {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Matching Products */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Önerilen Ürünler ({results.products.length})
              </span>

              {results.products.length === 0 ? (
                <div className="py-6 text-center text-xs text-neutral-500">
                  &ldquo;{query}&rdquo; ile eşleşen ürün bulunamadı.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {results.products.map((item) => {
                    const formattedTL = (item.price / 100).toLocaleString('tr-TR', {
                      style: 'currency',
                      currency: 'TRY',
                    });

                    return (
                      <Link
                        key={item.id}
                        href={`/products/${item.id}`}
                        onClick={() => {
                          saveRecentSearch(query);
                          handleClose();
                        }}
                        className="flex items-center justify-between p-2 hover:bg-cream rounded-2xl transition-colors group"
                      >

                        <div className="flex items-center gap-3">
                          <div className="w-11 h-14 bg-sand rounded-xl overflow-hidden relative shrink-0 border border-stone-brand">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="44px"
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs">👔</div>
                            )}
                          </div>

                          <div>
                            <h5 className="font-bold text-xs text-neutral-900 group-hover:text-neutral-950 line-clamp-1">
                              {item.name}
                            </h5>
                            {item.categoryName && (
                              <span className="text-[10px] text-neutral-400 block">
                                {item.categoryName}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="font-mono text-xs font-bold text-neutral-900 pl-2 shrink-0">
                          {formattedTL}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* View All Results Footer */}
            {results.totalMatches > 0 && (
              <div className="border-t border-stone-brand pt-3">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-center"
                >
                  Tüm Sonuçları Gör ({results.totalMatches} Ürün) →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
