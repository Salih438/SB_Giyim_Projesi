'use client';

import { useState, useEffect, useRef, useTransition, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ProductDisplayImage } from '../product-display-image';
import Link from 'next/link';
import { getSearchSuggestionsAction } from '@/lib/actions/storefront.search.actions';
import type { SearchSuggestionsResult } from '@/lib/services/product.service';
import { SearchTrendingTags, saveRecentSearch } from './search-trending-tags';

interface MobileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileSearchModal({ isOpen, onClose }: MobileSearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestionsResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    setQuery('');
    setResults(null);
    onClose();
  }, [onClose]);

  // Lock body scroll and auto-focus input
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const previouslyFocusedElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    document.body.style.overflow = 'hidden';

    // Focus input after render
    const timeout = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timeout);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedElement?.focus();
    };
  }, [isOpen, handleClose]);

  // Debounced search (250ms)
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
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label="Ürün ve kategori arama"
      className="fixed inset-0 z-50 bg-white flex flex-col animate-in fade-in duration-200"
    >
      {/* Top Search Bar */}
      <div className="p-4 border-b border-stone-brand flex items-center gap-3">
        <form onSubmit={handleSubmit} className="flex-1 relative flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ürün veya kategori ara..."
            className="w-full pl-10 pr-9 py-3 bg-cream border border-neutral-300 focus:border-transparent focus:ring-1 focus:ring-neutral-950 rounded-2xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none"
          />
          <span className="absolute left-3.5 text-neutral-400 text-sm pointer-events-none">
            🔍
          </span>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults(null);
              }}
              className="absolute right-3 text-xs text-neutral-400 hover:text-neutral-900 p-1"
            >
              ✕
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={handleClose}
          className="text-xs font-bold text-neutral-700 hover:text-neutral-950 px-2 py-1 uppercase"
        >
          Vazgeç
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {isPending && (
          <div className="text-center text-xs text-neutral-400 font-mono animate-pulse py-2">
            Sonuçlar aranıyor...
          </div>
        )}

        {/* Trending & Recent Searches when empty */}
        {(!query || query.length < 2) && (
          <SearchTrendingTags onSelectTag={handleSelectTag} />
        )}

        {/* Live Search Suggestions */}
        {query && query.length >= 2 && results && (
          <div className="space-y-5">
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
                      className="px-3 py-1.5 bg-cream hover:bg-neutral-950 hover:text-white border border-stone-brand rounded-full text-xs text-neutral-800 transition-colors"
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
                <div className="py-8 text-center text-xs text-neutral-500">
                  &ldquo;{query}&rdquo; ile eşleşen ürün bulunamadı.
                </div>
              ) : (
                <div className="divide-y divide-[#EAE7E1]/70">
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
                        className="flex items-center justify-between py-3 group"
                      >

                        <div className="flex items-center gap-3">
                          <div className="w-12 h-16 bg-sand rounded-xl overflow-hidden relative shrink-0 border border-stone-brand">
                            {item.imageUrl ? (
                              <ProductDisplayImage
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs">👔</div>
                            )}
                          </div>

                          <div>
                            <h5 className="font-bold text-xs text-neutral-900 line-clamp-1">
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

            {/* View All Button */}
            {results.totalMatches > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full py-3 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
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
