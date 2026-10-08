'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

interface BackInStockModalProps {
  productName: string;
  color?: string;
  size?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function BackInStockModal({
  productName,
  color,
  size,
  isOpen,
  onClose,
}: BackInStockModalProps) {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleClose = useCallback(() => {
    setIsSubmitted(false);
    setEmail('');
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);



  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitted(true);
    toast.success('Talebiniz kaydedildi! Ürün stoğa girdiğinde e-posta ile bilgilendirileceksiniz.');
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
    >

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="back-in-stock-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-stone-brand rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl text-neutral-900 animate-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between border-b border-stone-brand pb-4">
          <div>
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
              Stok Bildirimi
            </span>
            <h3 id="back-in-stock-title" className="font-serif text-xl font-bold text-neutral-950">
              Gelince Haber Ver
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-neutral-400 hover:text-neutral-950 text-base font-bold transition-colors"
            aria-label="Kapat"
          >
            ✕
          </button>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-cream border border-stone-brand rounded-2xl p-4 space-y-1">
              <span className="font-bold text-neutral-950 block">{productName}</span>
              <span className="text-[11px] text-neutral-500 block">
                Seçilen Varyant: <strong className="text-neutral-800">{color} / {size}</strong>
              </span>
            </div>

            <p className="text-neutral-600 leading-relaxed text-[11px]">
              Bu ürünün seçtiğiniz bedeni tekrar stoğa girdiğinde size anında e-posta ile bildirim göndereceğiz.
            </p>

            <div>
              <label htmlFor="bis-email" className="block text-neutral-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                E-Posta Adresiniz *
              </label>
              <input
                id="bis-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@domain.com"
                className="w-full px-4 py-2.5 bg-cream border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 bg-white border border-stone-brand hover:bg-sand text-neutral-800 rounded-xl text-xs font-bold transition-colors"
              >
                Vazgeç
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                Bildirim Oluştur
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center space-y-4 py-4 animate-in zoom-in duration-200">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 text-2xl flex items-center justify-center mx-auto">
              ✓
            </div>

            <div>
              <h4 className="font-serif text-lg font-bold text-neutral-950">
                Talebiniz Alındı
              </h4>
              <p className="text-xs text-neutral-500 mt-1 max-w-xs mx-auto">
                <strong className="text-neutral-800">{email}</strong> adresinize ürün stoğa girdiğinde bilgilendirme e-postası iletilecektir.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-8 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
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
