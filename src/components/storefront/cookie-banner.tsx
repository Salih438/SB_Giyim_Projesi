'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getSnapshot() {
  return localStorage.getItem('sb_cookie_consent');
}

function getServerSnapshot() {
  return 'dismissed'; // Server-side rendering default to prevent hydration layout shift
}

export function CookieBanner() {
  const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [dismissed, setDismissed] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);

  const [analyticsAllowed, setAnalyticsAllowed] = useState(true);
  const [marketingAllowed, setMarketingAllowed] = useState(false);

  const isVisible = !consent && !dismissed;

  const handleAcceptAll = () => {
    localStorage.setItem(
      'sb_cookie_consent',
      JSON.stringify({ necessary: true, analytics: true, marketing: true, timestamp: Date.now() }),
    );
    setDismissed(true);
  };

  const handleAcceptNecessary = () => {
    localStorage.setItem(
      'sb_cookie_consent',
      JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now() }),
    );
    setDismissed(true);
  };

  const handleSavePreferences = () => {
    localStorage.setItem(
      'sb_cookie_consent',
      JSON.stringify({
        necessary: true,
        analytics: analyticsAllowed,
        marketing: marketingAllowed,
        timestamp: Date.now(),
      }),
    );
    setDismissed(true);
    setShowPreferences(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="bg-white/95 backdrop-blur-md border border-[#EAE7E1] rounded-3xl p-6 shadow-2xl space-y-4 text-neutral-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🍪</span>
            <h4 className="font-serif text-sm font-bold text-neutral-950">Çerez ve Gizlilik Tercihleri</h4>
          </div>
          <button
            onClick={handleAcceptNecessary}
            className="text-neutral-400 hover:text-neutral-600 text-xs"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          Size en iyi alışveriş deneyimini sunabilmek, site trafiğini analiz etmek ve kişiselleştirilmiş içerik sağlamak için çerezler kullanıyoruz. Detaylı bilgi için{' '}
          <Link
            href="/pages/gizlilik-ve-cerez-politikasi"
            className="font-bold underline text-neutral-900"
          >
            Gizlilik ve Çerez Politikamızı
          </Link>{' '}
          inceleyebilirsiniz.
        </p>

        {showPreferences && (
          <div className="space-y-3 pt-3 border-t border-[#EAE7E1] text-xs">
            <div className="flex items-center justify-between p-2 bg-[#FBF9F6] rounded-xl border border-[#EAE7E1]">
              <div>
                <span className="font-bold block text-neutral-900">Zorunlu Çerezler</span>
                <span className="text-[10px] text-neutral-500">Site güvenliği ve sepet işlemleri için gereklidir.</span>
              </div>
              <input type="checkbox" checked disabled className="accent-neutral-950 cursor-not-allowed" />
            </div>

            <div className="flex items-center justify-between p-2 bg-[#FBF9F6] rounded-xl border border-[#EAE7E1]">
              <div>
                <span className="font-bold block text-neutral-900">Analitik Çerezler</span>
                <span className="text-[10px] text-neutral-500">Site performansını ve kullanıcı akışını ölçer.</span>
              </div>
              <input
                type="checkbox"
                checked={analyticsAllowed}
                onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                className="accent-neutral-950 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-2 bg-[#FBF9F6] rounded-xl border border-[#EAE7E1]">
              <div>
                <span className="font-bold block text-neutral-900">Pazarlama & Reklam</span>
                <span className="text-[10px] text-neutral-500">İlgi alanlarınıza uygun teklifler sunar.</span>
              </div>
              <input
                type="checkbox"
                checked={marketingAllowed}
                onChange={(e) => setMarketingAllowed(e.target.checked)}
                className="accent-neutral-950 cursor-pointer"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
          {showPreferences ? (
            <button
              onClick={handleSavePreferences}
              className="w-full py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase rounded-xl transition-all shadow-xs"
            >
              Tercihlerimi Kaydet
            </button>
          ) : (
            <>
              <button
                onClick={handleAcceptAll}
                className="w-full sm:flex-1 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase rounded-xl transition-all shadow-xs"
              >
                Tümünü Kabul Et
              </button>
              <button
                onClick={() => setShowPreferences(true)}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#FBF9F6] hover:bg-[#F0EBE1] border border-[#EAE7E1] text-neutral-800 font-bold text-xs uppercase rounded-xl transition-colors"
              >
                Ayarlar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
