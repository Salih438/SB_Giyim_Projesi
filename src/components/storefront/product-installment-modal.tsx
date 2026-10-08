'use client';

import { useState, useEffect } from 'react';

interface ProductInstallmentModalProps {
  basePrice: number; // in kuruş
  isOpen: boolean;
  onClose: () => void;
}

const BANK_CARDS = [
  { name: 'World (Yapı Kredi)', code: 'world', icon: '💳' },
  { name: 'Bonus (Garanti BBVA)', code: 'bonus', icon: '💳' },
  { name: 'Maximum (İş Bankası)', code: 'maximum', icon: '💳' },
  { name: 'Axess (Akbank)', code: 'axess', icon: '💳' },
  { name: 'CardFinans (QNB)', code: 'cardfinans', icon: '💳' },
  { name: 'Paraf (Halkbank)', code: 'paraf', icon: '💳' },
];

export function ProductInstallmentModal({
  basePrice,
  isOpen,
  onClose,
}: ProductInstallmentModalProps) {
  const [selectedBank, setSelectedBank] = useState(BANK_CARDS[0]!.code);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatTL = (kurus: number) =>
    (kurus / 100).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

  const installmentOptions = [
    { count: 1, label: 'Tek Çekim (Peşin)', monthly: basePrice, total: basePrice, isNoFee: true },
    { count: 2, label: '2 Taksit', monthly: Math.round(basePrice / 2), total: basePrice, isNoFee: true },
    { count: 3, label: '3 Taksit', monthly: Math.round(basePrice / 3), total: basePrice, isNoFee: true },
    { count: 6, label: '6 Taksit', monthly: Math.round((basePrice * 1.05) / 6), total: Math.round(basePrice * 1.05), isNoFee: false },
    { count: 9, label: '9 Taksit', monthly: Math.round((basePrice * 1.09) / 9), total: Math.round(basePrice * 1.09), isNoFee: false },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="installment-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-stone-brand rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-brand pb-4">
          <div>
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
              Ödeme Kolaylığı
            </span>
            <h3 id="installment-title" className="font-serif text-xl font-bold text-neutral-950">
              Taksit Seçenekleri
            </h3>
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

        {/* Promo Incentive Badge */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-emerald-800">
          <span className="text-xl">✨</span>
          <div>
            <span className="font-bold block">Tüm Kredi Kartlarına Vade Farksız 3 Taksit!</span>
            <span className="text-[11px] text-emerald-700">
              Sepetinizde vade farkı olmadan 3 taksite kadar alışveriş yapabilirsiniz.
            </span>
          </div>
        </div>

        {/* Bank Card Selector Tabs */}
        <div className="space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
            Kredi Kartı Programı
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BANK_CARDS.map((card) => (
              <button
                key={card.code}
                type="button"
                onClick={() => setSelectedBank(card.code)}
                className={`p-2.5 rounded-xl text-xs font-semibold text-left border transition-all flex items-center gap-2 ${
                  selectedBank === card.code
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-cream text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                <span>{card.icon}</span>
                <span className="truncate">{card.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Installment Rates Table */}
        <div className="border border-stone-brand rounded-2xl overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream text-neutral-500 font-bold uppercase tracking-wider border-b border-stone-brand">
              <tr>
                <th className="p-3.5">Taksit</th>
                <th className="p-3.5">Aylık Tutar</th>
                <th className="p-3.5 text-right">Toplam Tutar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE7E1]">
              {installmentOptions.map((opt) => (
                <tr key={opt.count} className="hover:bg-[#FBF9F6]/60 transition-colors">
                  <td className="p-3.5 font-semibold text-neutral-900 flex items-center gap-2">
                    <span>{opt.label}</span>
                    {opt.isNoFee && opt.count > 1 && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800">
                        Vade Farksız
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 font-mono font-bold text-neutral-950">
                    {formatTL(opt.monthly)}
                  </td>
                  <td className="p-3.5 text-right font-mono font-semibold text-neutral-900">
                    {formatTL(opt.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modal Footer */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
