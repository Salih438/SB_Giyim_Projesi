'use client';

import { useState, useTransition } from 'react';
import { updateSiteSettingsAction } from '@/lib/actions/admin.cms.actions';
import { toast } from 'sonner';

interface SettingsEditorProps {
  initialSettings: Record<string, string>;
}

export function SettingsEditor({ initialSettings }: SettingsEditorProps) {
  const [settings, setSettings] = useState<Record<string, string>>(initialSettings);
  const [isPending, startTransition] = useTransition();

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await updateSiteSettingsAction(settings);
      if (res.success) {
        toast.success('Site ayarları başarıyla güncellendi!');
      } else {
        toast.error(res.error ?? 'Ayarlar güncellenemedi.');
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Save Button Bar */}
      <div className="flex justify-between items-center bg-zinc-900 border border-zinc-800 p-4 rounded-2xl sticky top-4 z-10 shadow-xl backdrop-blur-md">
        <div>
          <h2 className="text-sm font-bold text-zinc-100">Genel Mağaza & CMS Ayarları</h2>
          <p className="text-xs text-zinc-400">Tüm değişiklikler anında mağaza vitrinine yansıtılır.</p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-950/40 disabled:opacity-50"
        >
          {isPending ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Announcement Bar Settings */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800 pb-3">
            <span>📢</span>
            <span>Duyuru & Kampanya Bandı</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Duyuru Metni (Header Üstü)
              </label>
              <input
                type="text"
                value={settings['announcement_text'] ?? ''}
                onChange={(e) => handleChange('announcement_text', e.target.value)}
                placeholder="🚀 500 TL ve Üzeri Alışverişlerde Ücretsiz Kargo | Yeni Sezon Yayında!"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Duyuru Linki (İsteğe bağlı)
              </label>
              <input
                type="text"
                value={settings['announcement_link'] ?? ''}
                onChange={(e) => handleChange('announcement_link', e.target.value)}
                placeholder="/products?sortBy=newest"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Hero Banner CMS */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800 pb-3">
            <span>✨</span>
            <span>Ana Sayfa Hero Banner</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Hero Başlık
              </label>
              <input
                type="text"
                value={settings['hero_title'] ?? ''}
                onChange={(e) => handleChange('hero_title', e.target.value)}
                placeholder="Tarzını Yeniden Keşfet. Zamansız & Kaliteli."
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Hero Açıklama / Slogan
              </label>
              <textarea
                rows={2}
                value={settings['hero_subtitle'] ?? ''}
                onChange={(e) => handleChange('hero_subtitle', e.target.value)}
                placeholder="Günlük şıklığı ve konforu bir arada sunan özel kumaşlar..."
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Hero Rozet (Badge)
                </label>
                <input
                  type="text"
                  value={settings['hero_badge'] ?? ''}
                  onChange={(e) => handleChange('hero_badge', e.target.value)}
                  placeholder="✨ 2026 İlkbahar / Yaz Koleksiyonu"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  CTA Buton Linki
                </label>
                <input
                  type="text"
                  value={settings['hero_cta_link'] ?? ''}
                  onChange={(e) => handleChange('hero_cta_link', e.target.value)}
                  placeholder="/category/erkek"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Store Information */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800 pb-3">
            <span>🏢</span>
            <span>İletişim & Mağaza Bilgileri</span>
          </h3>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Müşteri Hizmetleri E-posta
                </label>
                <input
                  type="email"
                  value={settings['contact_email'] ?? ''}
                  onChange={(e) => handleChange('contact_email', e.target.value)}
                  placeholder="destek@sbgiyim.com"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Müşteri Hizmetleri Telefon
                </label>
                <input
                  type="tel"
                  value={settings['contact_phone'] ?? ''}
                  onChange={(e) => handleChange('contact_phone', e.target.value)}
                  placeholder="0850 123 45 67"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Genel Merkez / Mağaza Adresi
              </label>
              <input
                type="text"
                value={settings['contact_address'] ?? ''}
                onChange={(e) => handleChange('contact_address', e.target.value)}
                placeholder="Levent Mah. Büyükdere Cad. No: 123, Beşiktaş, İstanbul"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800 pb-3">
            <span>🌐</span>
            <span>Sosyal Medya Hesapları</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Instagram URL
              </label>
              <input
                type="text"
                value={settings['social_instagram'] ?? ''}
                onChange={(e) => handleChange('social_instagram', e.target.value)}
                placeholder="https://instagram.com/sbgiyim"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Facebook URL
              </label>
              <input
                type="text"
                value={settings['social_facebook'] ?? ''}
                onChange={(e) => handleChange('social_facebook', e.target.value)}
                placeholder="https://facebook.com/sbgiyim"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                X / Twitter URL
              </label>
              <input
                type="text"
                value={settings['social_twitter'] ?? ''}
                onChange={(e) => handleChange('social_twitter', e.target.value)}
                placeholder="https://x.com/sbgiyim"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
