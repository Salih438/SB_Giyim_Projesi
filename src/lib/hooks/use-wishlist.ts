'use client';

import { useSyncExternalStore, useCallback } from 'react';

const WISHLIST_STORAGE_KEY = 'sb_giyim_wishlist_ids';
const WISHLIST_EVENT = 'sb_wishlist_updated';

// Empty snapshot for SSR
const EMPTY_WISHLIST: string[] = [];

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener(WISHLIST_EVENT, callback);
  window.addEventListener('storage', callback);

  return () => {
    window.removeEventListener(WISHLIST_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_WISHLIST;

function getSnapshot(): string[] {
  if (typeof window === 'undefined') return EMPTY_WISHLIST;
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cachedParsed = parsed;
        return cachedParsed;
      }
    }
  } catch {
    // Ignore parse error
  }
  cachedParsed = EMPTY_WISHLIST;
  return cachedParsed;
}

function getServerSnapshot(): string[] {
  return EMPTY_WISHLIST;
}

export function useWishlist() {
  const wishlistIds = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleWishlist = useCallback((productId: string) => {
    if (typeof window === 'undefined') return;
    try {
      const current = getSnapshot();
      let updated: string[];
      if (current.includes(productId)) {
        updated = current.filter((id) => id !== productId);
      } else {
        updated = [...current, productId];
      }

      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(updated));
      cachedRaw = JSON.stringify(updated);
      cachedParsed = updated;
      window.dispatchEvent(new Event(WISHLIST_EVENT));
    } catch {
      // Storage unavailable fallback
    }
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  return {
    wishlistIds,
    wishlistCount: wishlistIds.length,
    isWishlisted,
    toggleWishlist,
    isLoaded: true,
  };
}
