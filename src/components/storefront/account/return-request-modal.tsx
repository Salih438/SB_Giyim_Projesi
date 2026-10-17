'use client';

import { useState } from 'react';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface ReturnRequestModalProps {
  order: OrderEntity;
  onClose: () => void;
}

const RETURN_REASONS = [
  'Beden UymadÄ± (KÃ¼Ã§Ã¼k Geldi)',
  'Beden UymadÄ± (BÃ¼yÃ¼k Geldi)',
  'KumaÅŸ / Kalite Beklentimi KarÅŸÄ±lamadÄ±',
  'Kusurlu / HatalÄ± ÃœrÃ¼n Teslim Edildi',
  'FarklÄ± ÃœrÃ¼n veya Renk GÃ¶nderildi',
  'AlÄ±ÅŸveriÅŸten VazgeÃ§tim',
];

export function ReturnRequestModal({ order, onClose }: ReturnRequestModalProps) {
  const [selectedReason, setSelectedReason] = useState(RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [submissionUnavailable, setSubmissionUnavailable] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionUnavailable(true);
  };

  const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  return (
    <div role="dialog" aria-modal="true" aria-label={`Ä°ade talebi: sipariÅŸ ${order.id}`} className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-stone-brand rounded-3xl max-w-lg w-full shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-stone-brand pb-4">
          <div>
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
              Kolay Ä°ade & DeÄŸiÅŸim
            </span>
            <h2 className="font-mono text-base font-bold text-neutral-950">
              SipariÅŸ #{order.id}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-950 text-base font-bold transition-colors"
            aria-label="Kapat"
          >
            âœ•
          </button>
        </div>

        {!submissionUnavailable ? (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-cream border border-stone-brand rounded-2xl p-4 space-y-1">
              <span className="text-[10px] text-neutral-500 font-bold uppercase block">Ä°ade Edilecek Tutar</span>
              <span className="font-mono font-bold text-neutral-950 text-base">{formattedTotal}</span>
              <p className="text-[11px] text-neutral-400">
                Ä°ade onaylandÄ±ÄŸÄ±nda tutar Ã¶deme yaptÄ±ÄŸÄ±nÄ±z karta 3-7 iÅŸ gÃ¼nÃ¼ iÃ§inde aktarÄ±lÄ±r.
              </p>
            </div>

            <div>
              <label htmlFor="return-reason" className="block font-bold text-neutral-800 mb-1.5 uppercase tracking-wider text-[11px]">
                Ä°ade Nedeni
              </label>
              <select
                id="return-reason"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              >
                {RETURN_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="return-note" className="block font-bold text-neutral-800 mb-1.5 uppercase tracking-wider text-[11px]">
                AÃ§Ä±klama (Opsiyonel)
              </label>
              <textarea
                id="return-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ä°ade veya deÄŸiÅŸim ile ilgili eklemek istediÄŸiniz detaylar..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-white border border-stone-brand hover:bg-sand text-neutral-800 rounded-xl text-xs font-bold transition-colors"
              >
                VazgeÃ§
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                Ä°ade Talebini Onayla
              </button>
            </div>
          </form>
        ) : (
          <div role="alert" className="space-y-4 py-4 text-center">
            <p className="text-sm text-neutral-700">
              İade talebi şu anda gönderilemiyor. Lütfen müşteri hizmetleriyle iletişime geçin.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-3 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Kapat
            </button>
          </div>        )}
      </div>
    </div>
  );
}
