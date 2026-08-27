'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/**
 * Admin route group error boundary.
 * Catches unhandled errors within the admin panel and provides a safe
 * recovery UI with retry and dashboard navigation.
 */
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[AdminError]', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4 space-y-6">
      <div className="w-16 h-16 rounded-full bg-red-950/60 border border-red-800/60 flex items-center justify-center text-2xl">
        ⚠️
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-zinc-100">Bir Hata Oluştu</h2>
        <p className="text-sm text-zinc-400 max-w-sm">
          Admin paneli yüklenirken beklenmeyen bir hata meydana geldi.
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-zinc-600 mt-1">
            Kod: {error.digest}
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-lg transition-colors"
        >
          Tekrar Dene
        </button>
        <Link
          href="/admin"
          className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg transition-colors border border-zinc-700"
        >
          Panele Dön
        </Link>
      </div>
    </div>
  );
}
