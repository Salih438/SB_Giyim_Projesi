'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import type { ReviewWithProductEntity } from '@/lib/repositories/interfaces/review.repository.interface';
import { adminDeleteReviewAction } from '@/lib/actions/admin.review.actions';

interface ReviewModerationTableProps {
  reviews: ReviewWithProductEntity[];
}

export function ReviewModerationTable({ reviews }: ReviewModerationTableProps) {
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | 'ALL'>('ALL');

  const filtered = reviews.filter((r) => {
    if (ratingFilter !== 'ALL' && r.rating !== ratingFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchProduct = r.product?.name.toLowerCase().includes(q);
      const matchComment = r.comment.toLowerCase().includes(q);
      const matchTitle = r.title?.toLowerCase().includes(q);
      const matchUserId = r.userId.toLowerCase().includes(q);
      return matchProduct || matchComment || matchTitle || matchUserId;
    }
    return true;
  });

  const handleDelete = (id: string, authorLabel?: string) => {
    if (!confirm(`${authorLabel || 'Bu kullanıcının'} değerlendirmesini silmek istediğinizden emin misiniz?`)) {
      return;
    }

    startTransition(async () => {
      const res = await adminDeleteReviewAction(id);
      if (!res.success) {
        alert(res.error ?? 'Yorum silinemedi');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Search & Rating Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ürün Adı, Yorum veya Kullanıcı ID Ara..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-600"
          />
          <span className="absolute left-3 top-2.5 text-zinc-500 text-xs">🔍</span>
        </div>

        {/* Rating Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setRatingFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              ratingFilter === 'ALL'
                ? 'bg-zinc-100 text-zinc-900 font-semibold'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            Tümü ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((stars) => (
            <button
              key={stars}
              onClick={() => setRatingFilter(stars)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                ratingFilter === stars
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              <span>{stars}★</span>
              <span className="text-[10px] text-zinc-500">
                ({reviews.filter((r) => r.rating === stars).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-zinc-950/60 uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Ürün</th>
                <th className="px-6 py-3.5">Puan & Başlık</th>
                <th className="px-6 py-3.5">Müşteri / ID</th>
                <th className="px-6 py-3.5">Yorum İçeriği</th>
                <th className="px-6 py-3.5">Fotoğraflar</th>
                <th className="px-6 py-3.5">Tarih</th>
                <th className="px-6 py-3.5 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-zinc-500">
                    Değerlendirme bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((review) => {
                  const authorLabel = `Müşteri (${review.userId.slice(0, 8)})`;
                  const formattedDate = new Date(review.createdAt).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <tr key={review.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-bold text-zinc-100 block max-w-[160px] truncate">
                          {review.product?.name ?? 'Ürün'}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-amber-400 font-bold">
                          <span>{'★'.repeat(review.rating)}</span>
                          <span className="text-zinc-600">{'★'.repeat(5 - review.rating)}</span>
                        </div>
                        {review.title && (
                          <div className="font-semibold text-zinc-200 mt-1 max-w-[140px] truncate">
                            {review.title}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="font-mono text-zinc-300">{authorLabel}</div>
                        {review.isVerifiedPurchase && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                            ✓ Doğrulanmış Alıcı
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 max-w-xs">
                        <p className="text-zinc-400 line-clamp-2 leading-relaxed">
                          {review.comment}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        {review.images && review.images.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            {review.images.map((img) => (
                              <div
                                key={img.id}
                                className="w-8 h-10 rounded-md overflow-hidden relative border border-zinc-700 bg-zinc-800 shrink-0"
                              >
                                <Image
                                  src={img.url}
                                  alt="Yorum görseli"
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-600 text-[11px]">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-zinc-400 font-mono text-[11px]">
                        {formattedDate}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(review.id, authorLabel)}
                          className="px-2.5 py-1 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
                        >
                          Sil
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
