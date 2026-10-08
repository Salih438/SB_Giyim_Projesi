'use client';

import { useState, useTransition } from 'react';
import { adminCreateCouponAction } from '@/lib/actions/admin.coupon.actions';
import type { DiscountType } from '@/lib/repositories/interfaces/types';

interface CouponFormModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CouponFormModal({ isOpen, onClose }: CouponFormModalProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrderAmountTL, setMinOrderAmountTL] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [usageLimit, setUsageLimit] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const val = parseFloat(discountValue);
    if (isNaN(val) || val <= 0) {
      setError('Geçerli bir indirim değeri giriniz.');
      return;
    }

    // For FIXED_AMOUNT, convert TL to kuruş
    const finalDiscountValue = discountType === 'FIXED_AMOUNT' ? Math.round(val * 100) : Math.round(val);
    const minOrderAmountKurus = minOrderAmountTL.trim() ? Math.round(parseFloat(minOrderAmountTL) * 100) : 0;
    const parsedUsageLimit = usageLimit.trim() ? parseInt(usageLimit, 10) : undefined;
    const parsedExpiresAt = expiresAt.trim() ? new Date(expiresAt) : undefined;

    startTransition(async () => {
      const res = await adminCreateCouponAction({
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: finalDiscountValue,
        minOrderAmount: minOrderAmountKurus,
        expiresAt: parsedExpiresAt,
        usageLimit: parsedUsageLimit,
        isActive: true,
      });

      if (!res.success) {
        setError(res.error ?? 'Kupon oluşturulamadı.');
      } else {
        onClose();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl text-zinc-200 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Promosyon & İndirim
            </span>
            <h3 className="text-base font-bold text-zinc-100">Yeni Kupon Oluştur</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-100 text-base font-bold transition-colors"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-950/80 border border-red-800 rounded-xl text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
              Kupon Kodu *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Örn: YAZ20, HOSGELDIN100"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500 font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                İndirim Türü *
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500"
              >
                <option value="PERCENTAGE">% Yüzde İndirim</option>
                <option value="FIXED_AMOUNT">₺ Sabit Tutar İndirimi</option>
              </select>
            </div>

            <div>
              <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                İndirim Değeri ({discountType === 'PERCENTAGE' ? '%' : '₺'}) *
              </label>
              <input
                type="number"
                required
                min={1}
                max={discountType === 'PERCENTAGE' ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'PERCENTAGE' ? '20' : '150'}
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                Min. Sepet Tutarı (₺)
              </label>
              <input
                type="number"
                min={0}
                value={minOrderAmountTL}
                onChange={(e) => setMinOrderAmountTL(e.target.value)}
                placeholder="Örn: 500"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                Kullanım Limiti
              </label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Sınırsız ise boş bırakın"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-400 font-bold uppercase tracking-wider text-[11px] mb-1.5">
              Son Kullanma Tarihi
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500"
            />
          </div>

          <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
            >
              Vazgeç
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 shadow-md"
            >
              {isPending ? 'Oluşturuluyor...' : 'Kuponu Yayınla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
