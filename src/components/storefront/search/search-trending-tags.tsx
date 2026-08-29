'use client';

import { useState } from 'react';

interface SearchTrendingTagsProps {
  onSelectTag: (tag: string) => void;
}

const TRENDING_TAGS = [
  'Keten Gömlek',
  'Oversize T-Shirt',
  'Triko Kazak',
  'Takım Elbise',
  'Polo Yaka',
  'Chino Pantolon',
  'İpek Şal',
];

const STORAGE_KEY = 'sb_recent_searches';

function getInitialRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.slice(0, 5);
      }
    }
  } catch {}
  return [];
}

export function SearchTrendingTags({ onSelectTag }: SearchTrendingTagsProps) {
  const [recentSearches, setRecentSearches] = useState<string[]>(getInitialRecentSearches);

  const handleRemoveRecent = (tag: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recentSearches.filter((t) => t !== tag);
    setRecentSearches(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <div className="space-y-6 text-xs text-neutral-900">
      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Son Aramalarınız
            </span>
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[10px] text-neutral-400 hover:text-neutral-900 transition-colors"
            >
              Temizle
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {recentSearches.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="group flex items-center gap-1.5 px-3 py-1.5 bg-[#FBF9F6] hover:bg-neutral-100 border border-[#EAE7E1] rounded-full text-xs text-neutral-700 hover:text-neutral-950 transition-colors"
              >
                <span>🕒</span>
                <span>{tag}</span>
                <span
                  onClick={(e) => handleRemoveRecent(tag, e)}
                  className="text-neutral-400 group-hover:text-neutral-700 hover:text-red-600 ml-1 text-xs"
                  title="Kaldır"
                >
                  ✕
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Popular Trending Tags */}
      <div className="space-y-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
          Popüler Aramalar
        </span>
        <div className="flex flex-wrap gap-2">
          {TRENDING_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FBF9F6] hover:bg-neutral-950 hover:text-white border border-[#EAE7E1] rounded-full text-xs text-neutral-800 transition-all font-medium"
            >
              <span>🔥</span>
              <span>{tag}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function saveRecentSearch(query: string) {
  if (!query || typeof window === 'undefined') return;
  const clean = query.trim();
  if (!clean) return;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    let list: string[] = [];
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) list = parsed;
    }

    // Remove if already exists, unshift to top
    list = [clean, ...list.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
}
