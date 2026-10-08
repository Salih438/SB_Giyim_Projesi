'use client';

import { useState, useTransition } from 'react';
import type { ReviewEntity } from '@/lib/repositories/interfaces/types';
import { submitProductReviewAction } from '@/lib/actions/storefront.review.actions';

interface ProductReviewsProps {
  productId: string;
  initialReviews: ReviewEntity[];
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<number, number>;
  userEmail?: string | null;
}

export function ProductReviews({
  productId,
  initialReviews,
  averageRating,
  totalReviews,
  ratingDistribution,
  userEmail,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ReviewEntity[]>(initialReviews);
  const [isPending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selectedRatingFilter, setSelectedRatingFilter] = useState<number | null>(null);

  // Form State
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const filteredReviews = selectedRatingFilter !== null
    ? reviews.filter((r) => r.rating === selectedRatingFilter)
    : reviews;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!userEmail) {
      setError('Yorum yapabilmek için lütfen önce giriş yapınız.');
      return;
    }

    startTransition(async () => {
      const res = await submitProductReviewAction({
        productId,
        rating,
        title: title.trim() || null,
        comment: comment.trim(),
      });

      if (!res.success) {
        setError(res.error ?? 'Yorum gönderilemedi');
        return;
      }

      setSuccess(true);
      setShowForm(false);
      setTitle('');
      setComment('');
      if (res.data) {
        setReviews((prev) => [res.data as ReviewEntity, ...prev]);
      }
    });
  };

  return (
    <div className="space-y-10 border-t border-stone-brand pt-12 text-neutral-900">
      {/* Header & Rating Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Average Rating Card */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <div className="font-serif text-5xl font-bold text-neutral-950">
            {averageRating > 0 ? averageRating.toFixed(1) : '—'}
          </div>
          <div className="flex justify-center text-amber-500 text-lg">
            {'★'.repeat(Math.round(averageRating || 5))}
            {'☆'.repeat(5 - Math.round(averageRating || 5))}
          </div>
          <div className="text-xs text-neutral-500 font-medium">
            Toplam {totalReviews} müşteri değerlendirmesi
          </div>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-2 w-full py-3 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-xs"
            >
              Değerlendirme Yaz
            </button>
          )}
        </div>

        {/* Interactive Distribution Bars */}
        <div className="md:col-span-2 space-y-2.5 bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8">
          <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
            Puan Dağılımı (Filtrelemek için tıklayın)
          </div>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratingDistribution[star] ?? 0;
            const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
            const isFilterActive = selectedRatingFilter === star;

            return (
              <button
                key={star}
                type="button"
                onClick={() =>
                  setSelectedRatingFilter((prev) => (prev === star ? null : star))
                }
                className={`w-full flex items-center gap-3 text-xs p-1.5 rounded-xl transition-all ${
                  isFilterActive
                    ? 'bg-amber-100/70 ring-1 ring-amber-400 font-bold'
                    : 'hover:bg-white/80'
                }`}
              >
                <span className="w-8 font-bold text-neutral-700">{star} ★</span>
                <div className="flex-1 bg-white border border-stone-brand h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-16 text-right text-neutral-500 font-mono text-[11px]">
                  {count} ({pct}%)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Review Submission Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm animate-in fade-in duration-200"
        >
          <div className="flex justify-between items-center border-b border-stone-brand pb-4">
            <h3 className="font-serif text-xl font-bold text-neutral-950">
              Ürünü Değerlendir
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-neutral-400 hover:text-neutral-600"
            >
              ✕ Kapat
            </button>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs">
              {error}
            </div>
          )}

          {/* Rating selector */}
          <div>
            <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
              Puanınız *
            </label>
            <div className="flex gap-2 text-2xl cursor-pointer">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className={`transition-transform hover:scale-110 ${
                    star <= rating ? 'text-amber-500' : 'text-neutral-300'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1.5">
              Başlık (İsteğe Bağlı)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Harika bir kumaş kalitesi!"
              className="w-full px-4 py-2.5 bg-cream border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1.5">
              Yorumunuz *
            </label>
            <textarea
              rows={4}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ürünün kumaşı, kalıbı, rengi ve duruşu hakkında deneyimlerinizi paylaşın..."
              className="w-full px-4 py-2.5 bg-cream border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 bg-white hover:bg-sand text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-stone-brand"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 shadow-xs"
            >
              {isPending ? 'Gönderiliyor...' : 'Yorumu Yayınla'}
            </button>
          </div>
        </form>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
          ✓ Yorumunuz başarıyla kaydedildi ve yayınlandı. Teşekkür ederiz!
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-lg font-bold text-neutral-950">
            Müşteri Değerlendirmeleri ({filteredReviews.length})
          </h4>

          {selectedRatingFilter !== null && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-neutral-600">
                Filtre: {selectedRatingFilter} Yıldız
              </span>
              <button
                type="button"
                onClick={() => setSelectedRatingFilter(null)}
                className="text-xs text-neutral-900 hover:text-neutral-600 underline font-bold"
              >
                Filtreyi Temizle
              </button>
            </div>
          )}
        </div>

        {filteredReviews.length === 0 ? (
          <div className="bg-cream border border-stone-brand rounded-3xl p-12 text-center text-xs text-neutral-500">
            {selectedRatingFilter !== null
              ? `${selectedRatingFilter} yıldızlı bir değerlendirme bulunamadı.`
              : 'Bu ürün için henüz bir değerlendirme yapılmamış. İlk yorumu siz yapın!'}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((r) => (
              <div
                key={r.id}
                className="bg-cream border border-stone-brand rounded-2xl p-6 space-y-3 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex text-amber-500 text-sm">
                      {'★'.repeat(r.rating)}
                      {'☆'.repeat(5 - r.rating)}
                    </div>
                    {r.isVerifiedPurchase && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        ✓ Onaylı Alıcı
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-neutral-400">
                    {new Date(r.createdAt).toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {r.title && (
                  <h5 className="font-bold text-xs text-neutral-900">{r.title}</h5>
                )}

                <p className="text-xs text-neutral-700 leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
