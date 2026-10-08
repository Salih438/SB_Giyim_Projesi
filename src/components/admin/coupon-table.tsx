'use client';

import { useState, useTransition } from 'react';
import type { CouponEntity } from '@/lib/repositories/interfaces/types';
import {
  adminToggleCouponActiveAction,
  adminDeleteCouponAction,
} from '@/lib/actions/admin.coupon.actions';
import { CouponFormModal } from './coupon-form-modal';

interface CouponTableProps {
  coupons: CouponEntity[];
}

export function CouponTable({ coupons }: CouponTableProps) {
  const [isPending, startTransition] = useTransition();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = coupons.filter((c) => {
    if (searchQuery.trim()) {
      return c.code.toLowerCase().includes(searchQuery.toLowerCase().trim());
    }
    return true;
  });

  const handleToggleActive = (id: string, currentStatus: boolean) => {
    startTransition(async () => {
      const res = await adminToggleCouponActiveAction(id, !currentStatus);
      if (!res.success) {
        alert(res.error ?? 'Kupon durumu güncellenemedi');
      }
    });
  };

  const handleDelete = (id: string, code: string) => {
    if (!confirm(`"${code}" kuponunu silmek istediğinizden emin misiniz?`)) {
      return;
    }

    startTransition(async () => {
      const res = await adminDeleteCouponAction(id);
      if (!res.success) {
        alert(res.error ?? 'Kupon silinemedi');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Kupon Kodu Ara..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-600"
          />
          <span className="absolute left-3 top-2.5 text-zinc-500 text-xs">🔍</span>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <span>➕</span>
          <span>Yeni Kupon Tanımla</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-zinc-300">
            <thead className="bg-zinc-950/60 uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Kupon Kodu</th>
                <th className="px-6 py-3.5">İndirim Oranı / Tutarı</th>
                <th className="px-6 py-3.5">Min. Sepet Tutarı</th>
                <th className="px-6 py-3.5">Kullanım / Limit</th>
                <th className="px-6 py-3.5">Bitiş Tarihi</th>
                <th className="px-6 py-3.5">Durum</th>
                <th className="px-6 py-3.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-zinc-500">
                    Kupon bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((coupon) => {
                  const discountFormatted =
                    coupon.discountType === 'PERCENTAGE'
                      ? `%${coupon.discountValue}`
                      : (coupon.discountValue / 100).toLocaleString('tr-TR', {
                          style: 'currency',
                          currency: 'TRY',
                        });

                  const minOrderFormatted =
                    coupon.minOrderAmount > 0
                      ? (coupon.minOrderAmount / 100).toLocaleString('tr-TR', {
                          style: 'currency',
                          currency: 'TRY',
                        })
                      : 'Limitsiz';

                  const expiryFormatted = coupon.expiresAt
                    ? new Date(coupon.expiresAt).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Süresiz';

                  const isExpired = coupon.expiresAt && new Date() > new Date(coupon.expiresAt);

                  return (
                    <tr key={coupon.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-mono text-sm font-bold text-zinc-100 tracking-wider">
                          {coupon.code}
                        </div>
                      </td>

                      <td className="px-6 py-4 font-bold text-orange-400 font-mono text-xs">
                        {discountFormatted}
                      </td>

                      <td className="px-6 py-4 font-mono text-zinc-300">
                        {minOrderFormatted}
                      </td>

                      <td className="px-6 py-4 font-mono text-zinc-300">
                        {coupon.usedCount} / {coupon.usageLimit ?? '∞'}
                      </td>

                      <td className="px-6 py-4">
                        <span className={isExpired ? 'text-red-400 font-semibold' : 'text-zinc-400'}>
                          {expiryFormatted}
                        </span>
                        {isExpired && (
                          <span className="block text-[10px] text-red-500">Süresi Doldu</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleActive(coupon.id, coupon.isActive)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                            coupon.isActive
                              ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800 hover:bg-emerald-900'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700'
                          }`}
                        >
                          {coupon.isActive ? '✓ Aktif' : '✕ Pasif'}
                        </button>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(coupon.id, coupon.code)}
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

      {/* Create Modal */}
      <CouponFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
}
