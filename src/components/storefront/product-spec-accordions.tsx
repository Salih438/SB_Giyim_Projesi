'use client';

import { useState } from 'react';

interface ProductSpecAccordionsProps {
  categoryName?: string;
  isDemo?: boolean;
}

export function ProductSpecAccordions({ categoryName, isDemo }: ProductSpecAccordionsProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    fabric: true, // open by default
    care: false,
    delivery: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const isAccessory =
    categoryName?.toLowerCase().includes('aksesuar') ||
    categoryName?.toLowerCase().includes('kravat') ||
    categoryName?.toLowerCase().includes('çanta') ||
    categoryName?.toLowerCase().includes('cüzdan');

  return (
    <div className="border-t border-stone-brand pt-6 space-y-3 text-xs text-neutral-900">
      {/* 1. Kumaş & Kalıp Accordion */}
      <div className="border border-stone-brand rounded-2xl overflow-hidden bg-cream transition-colors">
        <button
          type="button"
          onClick={() => toggleSection('fabric')}
          className="w-full p-4 text-left font-bold text-neutral-950 flex items-center justify-between hover:bg-sand transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <span>🧵</span>
            <span className="uppercase tracking-wider text-[11px]">Kumaş, Materyal & Kalıp Bilgisi</span>
          </div>
          <span className="text-sm font-mono text-neutral-400">
            {openSections['fabric'] ? '−' : '+'}
          </span>
        </button>

        {openSections['fabric'] && (
          <div className="p-4 pt-0 text-neutral-600 border-t border-[#EAE7E1]/60 space-y-2 animate-in fade-in duration-200">
            <div className="grid grid-cols-2 gap-3 pt-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Materyal</span>
                <span className="font-semibold text-neutral-900">
                  {isAccessory ? '%100 Hakiki Deri / İpek Dokuma' : '%100 Premium Pamuk & Keten Lifleri'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Kalıp / Kesim</span>
                <span className="font-semibold text-neutral-900">
                  {isAccessory ? 'Standart Ölçü' : 'Modern Regular Fit (Tam Beden)'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Koleksiyon</span>
                <span className="font-semibold text-neutral-900">SB Sartorial Ready-to-Wear</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Üretim Yeri</span>
                <span className="font-semibold text-neutral-900">Türkiye (Yerli Üretim)</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Yıkama & Bakım Accordion */}
      <div className="border border-stone-brand rounded-2xl overflow-hidden bg-cream transition-colors">
        <button
          type="button"
          onClick={() => toggleSection('care')}
          className="w-full p-4 text-left font-bold text-neutral-950 flex items-center justify-between hover:bg-sand transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <span>🧼</span>
            <span className="uppercase tracking-wider text-[11px]">Yıkama & Bakım Talimatları</span>
          </div>
          <span className="text-sm font-mono text-neutral-400">
            {openSections['care'] ? '−' : '+'}
          </span>
        </button>

        {openSections['care'] && (
          <div className="p-4 pt-0 text-neutral-600 border-t border-[#EAE7E1]/60 space-y-2 animate-in fade-in duration-200">
            <ul className="space-y-1.5 pt-3 list-disc list-inside text-[11px]">
              <li>Maksimum 30°C sıcaklıkta hassas veya elde yıkama programında yıkayınız.</li>
              <li>Ağartıcı veya klor içeren kimyasallar kullanmayınız.</li>
              <li>Düşük ısıda (maksimum 110°C) tersten ütüleyiniz.</li>
              <li>Tamburlu kurutma makinesinde kurutulması önerilmez; sererek kurutunuz.</li>
              <li>Gerektiğinde hassas kuru temizleme yapılabilir.</li>
            </ul>
          </div>
        )}
      </div>

      {/* 3. Teslimat & İade Accordion */}
      <div className="border border-stone-brand rounded-2xl overflow-hidden bg-cream transition-colors">
        <button
          type="button"
          onClick={() => toggleSection('delivery')}
          className="w-full p-4 text-left font-bold text-neutral-950 flex items-center justify-between hover:bg-sand transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <span>🚚</span>
            <span className="uppercase tracking-wider text-[11px]">Teslimat, Değişim ve İade</span>
          </div>
          <span className="text-sm font-mono text-neutral-400">
            {openSections['delivery'] ? '−' : '+'}
          </span>
        </button>

        {openSections['delivery'] && (
          <div className="p-4 pt-0 text-neutral-600 border-t border-[#EAE7E1]/60 space-y-2 animate-in fade-in duration-200">
            <div className="space-y-2 pt-3 text-[11px]">
              {isDemo ? (
                <p>Teslimat ve iade seçenekleri simüle edilir. Fiziksel gönderim ve para iadesi yapılmaz.</p>
              ) : <>
              <p>
                <strong className="text-neutral-900">Hızlı Kargo:</strong> Saat 14:00&apos;a kadar verilen siparişler aynı iş günü içinde özenle hazırlanarak kargoya teslim edilir.
              </p>
              <p>
                <strong className="text-neutral-900">14 Gün Kolay İade:</strong> Ürünü teslim aldığınız tarihten itibaren 14 gün içerisinde anlaşmalı Yurtiçi Kargo iade kodunuzla ücretsiz olarak geri gönderebilirsiniz.
              </p>
              </>}
              <p>
                <strong className="text-neutral-900">Orijinal Ambalaj:</strong> İade edilecek parçaların kullanılmamış, etiketleri sökülmemiş ve faturalı olması gerekmektedir.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
