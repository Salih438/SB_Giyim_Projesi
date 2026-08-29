'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';

interface ProductPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  limit: number;
}

export function ProductPagination({
  currentPage,
  totalPages,
  totalItems,
  limit,
}: ProductPaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalPages <= 1 && totalItems <= 12) {
    return null;
  }

  const createPageURL = (pageNumber: number | string, newLimit?: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', pageNumber.toString());
    if (newLimit) {
      params.set('limit', newLimit.toString());
    }
    return `${pathname}?${params.toString()}`;
  };

  const handlePageChange = (pageNumber: number) => {
    router.push(createPageURL(pageNumber));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLimitChange = (newLimit: number) => {
    router.push(createPageURL(1, newLimit));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Generate page numbers array (with ellipsis if needed)
  const pages: (number | string)[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('...');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-[#EAE7E1]">
      {/* Items per page selector */}
      <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
        <span>Sayfa Başına:</span>
        <div className="flex items-center bg-[#FBF9F6] border border-[#EAE7E1] rounded-xl p-0.5">
          {[12, 24, 48].map((l) => (
            <button
              key={l}
              onClick={() => handleLimitChange(l)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                limit === l
                  ? 'bg-neutral-950 text-white shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Page Number Buttons */}
      <div className="flex items-center gap-1.5">
        {/* Previous */}
        <button
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="px-3 py-1.5 bg-white hover:bg-[#F7F5F0] disabled:opacity-30 text-neutral-800 text-xs font-bold rounded-xl transition-colors border border-[#EAE7E1] disabled:cursor-not-allowed"
        >
          ‹ Önceki
        </button>

        {pages.map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 text-neutral-400 text-xs font-mono">
                ...
              </span>
            );
          }

          const pageNum = p as number;
          const isActive = pageNum === currentPage;

          return (
            <button
              key={pageNum}
              onClick={() => handlePageChange(pageNum)}
              className={`min-w-8 h-8 flex items-center justify-center rounded-xl text-xs font-mono font-bold transition-all ${
                isActive
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'bg-white hover:bg-[#F7F5F0] text-neutral-700 border border-[#EAE7E1]'
              }`}
            >
              {pageNum}
            </button>
          );
        })}

        {/* Next */}
        <button
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="px-3 py-1.5 bg-white hover:bg-[#F7F5F0] disabled:opacity-30 text-neutral-800 text-xs font-bold rounded-xl transition-colors border border-[#EAE7E1] disabled:cursor-not-allowed"
        >
          Sonraki ›
        </button>
      </div>

      {/* Item info counter */}
      <span className="text-xs text-neutral-400 font-mono">
        Toplam {totalItems} ürün
      </span>
    </div>
  );
}
