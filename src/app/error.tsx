'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled Application Error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#FBF9F6] text-neutral-900 flex flex-col justify-between p-6 sm:p-12 selection:bg-neutral-900 selection:text-white">
      {/* Top Monogram */}
      <div className="flex justify-between items-center">
        <Link href="/" className="font-serif text-xl font-bold tracking-tight text-neutral-950">
          SB GİYİM
        </Link>
        <span className="text-[10px] font-bold uppercase tracking-widest text-red-600">
          Hata 500 • Beklenmeyen Bir Hata Oluştu
        </span>
      </div>

      {/* Main Error Body */}
      <div className="max-w-xl mx-auto text-center space-y-6 py-16">
        <span className="font-mono text-7xl sm:text-8xl font-light text-red-300/60 block tracking-tighter">
          500
        </span>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
          İşlem Sırasında Bir Sorun Oluştu
        </h1>

        <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
          Sistemlerimizde geçici bir aksaklık meydana geldi. Mühendislik ekibimiz durumdan haberdar edildi. Sayfayı yenileyebilir veya ana sayfaya dönebilirsiniz.
        </p>

        {error.digest && (
          <div className="p-3 bg-white border border-[#EAE7E1] rounded-xl text-[11px] font-mono text-neutral-400">
            Hata Referans Kodu: {error.digest}
          </div>
        )}

        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="px-6 py-3 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md"
          >
            Yeniden Dene ⟳
          </button>
          <Link
            href="/"
            className="px-6 py-3 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            Ana Sayfaya Dön
          </Link>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-[11px] text-neutral-400 border-t border-[#EAE7E1] pt-6">
        © {new Date().getFullYear()} SB Giyim Destek Ekibi • destek@sbgiyim.com
      </div>
    </div>
  );
}
