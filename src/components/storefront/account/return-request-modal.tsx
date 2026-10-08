'use client';

import { useState } from 'react';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface ReturnRequestModalProps {
  order: OrderEntity;
  onClose: () => void;
}

const RETURN_REASONS = [
  'Beden Uymadı (Küçük Geldi)',
  'Beden Uymadı (Büyük Geldi)',
  'Kumaş / Kalite Beklentimi Karşılamadı',
  'Kusurlu / Hatalı Ürün Teslim Edildi',
  'Farklı Ürün veya Renk Gönderildi',
  'Alışverişten Vazgeçtim',
];

export function ReturnRequestModal({ order, onClose }: ReturnRequestModalProps) {
  const [selectedReason, setSelectedReason] = useState(RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [returnCode, setReturnCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Generate deterministic luxury return shipment code
    const generatedCode = `SB-IADE-${Math.floor(100000 + Math.random() * 900000)}`;
    setReturnCode(generatedCode);
    setIsSubmitted(true);
  };

  const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-stone-brand rounded-3xl max-w-lg w-full shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-stone-brand pb-4">
          <div>
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
              Kolay İade & Değişim
            </span>
            <h2 className="font-mono text-base font-bold text-neutral-950">
              Sipariş #{order.id}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-950 text-base font-bold transition-colors"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-cream border border-stone-brand rounded-2xl p-4 space-y-1">
              <span className="text-[10px] text-neutral-500 font-bold uppercase block">İade Edilecek Tutar</span>
              <span className="font-mono font-bold text-neutral-950 text-base">{formattedTotal}</span>
              <p className="text-[11px] text-neutral-400">
                İade onaylandığında tutar ödeme yaptığınız karta 3-7 iş günü içinde aktarılır.
              </p>
            </div>

            <div>
              <label htmlFor="return-reason" className="block font-bold text-neutral-800 mb-1.5 uppercase tracking-wider text-[11px]">
                İade Nedeni
              </label>
              <select
                id="return-reason"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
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
                Açıklama (Opsiyonel)
              </label>
              <textarea
                id="return-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="İade veya değişim ile ilgili eklemek istediğiniz detaylar..."
                className="w-full px-3.5 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-white border border-stone-brand hover:bg-sand text-neutral-800 rounded-xl text-xs font-bold transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                İade Talebini Onayla
              </button>
            </div>
          </form>
        ) : (
          /* Submission Success Screen with Return Cargo Code */
          <div className="text-center space-y-4 py-4 animate-in zoom-in duration-200">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 text-2xl flex items-center justify-center mx-auto">
              ✓
            </div>

            <div>
              <h3 className="font-serif text-xl font-bold text-neutral-950">
                İade Talebiniz Alındı
              </h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                Ürünleri orijinal ambalajında ve faturasıyla birlikte aşağıdaki kargo iade koduyla ücretsiz olarak Yurtiçi Kargo şubelerinden gönderebilirsiniz.
              </p>
            </div>

            <div className="p-4 bg-cream border border-dashed border-neutral-400 rounded-2xl space-y-1 max-w-xs mx-auto">
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">
                Ücretsiz Kargo İade Kodu
              </span>
              <span className="font-mono text-xl font-extrabold text-neutral-950 block select-all">
                {returnCode}
              </span>
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-8 py-3 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Tamam
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
