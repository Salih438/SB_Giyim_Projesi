'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function StorefrontError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[StorefrontError]', error.digest ?? error.message);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20 text-center space-y-6 text-neutral-900">
      <div className="w-16 h-16 mx-auto rounded-full bg-red-50 border border-red-200 text-red-700 flex items-center justify-center text-2xl font-bold shadow-xs">
        ⚠️
      </div>

      <div role="alert" className="space-y-2">
        <h1 className="font-serif text-2xl font-bold text-neutral-950">Bir Sorun Oluştu</h1>
        <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
          Sayfa yüklenirken beklenmeyen bir hata meydana geldi. Lütfen tekrar deneyin veya ana sayfaya dönün.
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-neutral-400">
            Hata Kodu: {error.digest}
          </p>
        )}
        {process.env.NODE_ENV !== 'production' && error.message && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-left max-w-xl mx-auto overflow-x-auto">
            <p className="text-xs font-bold font-mono text-red-800 break-words">
              {error.message}
            </p>
            {error.stack && (
              <pre className="text-[10px] font-mono text-red-700 mt-2 whitespace-pre-wrap">
                {error.stack}
              </pre>
            )}
          </div>
        )}
      </div>


      <div className="flex flex-wrap gap-4 justify-center">
        <button
          type="button"
          onClick={() => retry()}
          className="px-6 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md"
        >
          Tekrar Dene
        </button>
        <Link
          href="/"
          className="px-6 py-3.5 bg-white hover:bg-sand text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-stone-brand"
        >
          Ana Sayfaya Dön
        </Link>
      </div>
    </div>
  );
}
