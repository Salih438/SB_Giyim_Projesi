'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { CategoryEntity, CustomPageEntity } from '@/lib/repositories/interfaces/types';
import {
  TruckIcon,
  ArrowPathRoundedIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@/components/ui/icons';


interface StorefrontFooterProps {
  categories: CategoryEntity[];
  pages?: CustomPageEntity[];
  settings?: Record<string, string>;
}

export function StorefrontFooter({
  categories,
  pages = [],
  settings = {},
}: StorefrontFooterProps) {
  const email = settings['contact_email'] || 'destek@sbgiyim.com';
  const phone = settings['contact_phone'] || '0850 123 45 67';
  const address = settings['contact_address'] || 'Levent Mah. Büyükdere Cad. No: 123, Beşiktaş, İstanbul';

  const instagram = settings['social_instagram'] || 'https://instagram.com';
  const facebook = settings['social_facebook'] || 'https://facebook.com';
  const twitter = settings['social_twitter'] || 'https://x.com';

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

  /** Handles newsletter subscription form submit. Backend integration pending — shows confirmation for now. */
  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubmitted(true);
  };

  return (
    <footer className="bg-[#F9F8F6] border-t border-stone-brand text-neutral-600 text-xs mt-20">
      {/* Brand Perks Strip */}
      <div className="border-b border-stone-brand py-8 bg-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900/5 flex items-center justify-center text-neutral-900 shrink-0">
              <TruckIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-neutral-900 text-xs uppercase tracking-wider">Hızlı & Ücretsiz Kargo</h4>
              <p className="text-[11px] text-neutral-500">500 TL üzeri tüm siparişlerde ücretsiz teslimat</p>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900/5 flex items-center justify-center text-neutral-900 shrink-0">
              <ArrowPathRoundedIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-neutral-900 text-xs uppercase tracking-wider">14 Gün Kolay İade</h4>
              <p className="text-[11px] text-neutral-500">Koşulsuz iade ve hızlı değişim garantisi</p>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900/5 flex items-center justify-center text-neutral-900 shrink-0">
              <ShieldCheckIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-neutral-900 text-xs uppercase tracking-wider">Güvenli Ödeme</h4>
              <p className="text-[11px] text-neutral-500">256-bit SSL şifreleme ve 3D Secure güvencesi</p>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-neutral-900/5 flex items-center justify-center text-neutral-900 shrink-0">
              <SparklesIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-neutral-900 text-xs uppercase tracking-wider">Premium İşçilik</h4>
              <p className="text-[11px] text-neutral-500">Doğal kumaşlar ve zamansız tasarımlar</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column & Newsletter */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex flex-col">
              <span className="font-serif text-2xl font-black tracking-[0.2em] text-neutral-950 uppercase">
                SB GİYİM
              </span>
              <span className="text-[9px] tracking-[0.35em] text-neutral-500 uppercase font-sans -mt-1">
                ISTANBUL • ATELIER
              </span>
            </Link>
            <p className="text-xs text-neutral-500 max-w-sm leading-relaxed">
              Modern erkeğin ve kadının gardırobuna zamansız, rafine ve kaliteli dokunuşlar sunan lüks giyim koleksiyonları.
            </p>

            {/* Newsletter Subscription */}
            <div className="pt-2">
              <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider block mb-2">
                Bültene Katılın
              </span>
              <p className="text-[11px] text-neutral-500 mb-3">
                Yeni sezon koleksiyonları ve özel davetlerden ilk siz haberdar olun.
              </p>
              {newsletterSubmitted ? (
                <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 max-w-sm">
                  <span>✓</span>
                  <span className="font-semibold">Kaydınız alındı! En kısa sürede bültenimize dahil edileceksiniz.</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex items-center gap-2 max-w-sm">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="E-posta adresinizi giriniz"
                    required
                    className="flex-1 px-3 py-2 bg-white border border-stone-brand rounded-lg text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors"
                  >
                    Kaydol
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-3">
            <h4 className="font-bold text-neutral-950 text-xs uppercase tracking-wider border-b border-stone-brand pb-2">
              Koleksiyonlar
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/products?sort=newest" className="hover:text-neutral-950 transition-colors">
                  Yeni Gelenler
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="hover:text-neutral-950 transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/products" className="hover:text-neutral-950 transition-colors">
                  Tüm Ürünler
                </Link>
              </li>
            </ul>
          </div>

          {/* Institutional / Pages */}
          <div className="space-y-3">
            <h4 className="font-bold text-neutral-950 text-xs uppercase tracking-wider border-b border-stone-brand pb-2">
              Kurumsal
            </h4>
            <ul className="space-y-2">
              {pages.map((p) => (
                <li key={p.id}>
                  <Link href={`/pages/${p.slug}`} className="hover:text-neutral-950 transition-colors">
                    {p.title}
                  </Link>
                </li>
              ))}
              {pages.length === 0 && (
                <>
                  <li>
                    <Link href="/pages/hakkimizda" className="hover:text-neutral-950 transition-colors">
                      Hakkımızda
                    </Link>
                  </li>
                  <li>
                    <Link href="/pages/gizlilik-politikasi" className="hover:text-neutral-950 transition-colors">
                      Gizlilik ve Güvenlik
                    </Link>
                  </li>
                  <li>
                    <Link href="/pages/iade-ve-degisim" className="hover:text-neutral-950 transition-colors">
                      İade & Değişim Koşulları
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Customer Service & Contact */}
          <div className="space-y-3">
            <h4 className="font-bold text-neutral-950 text-xs uppercase tracking-wider border-b border-stone-brand pb-2">
              Müşteri Hizmetleri
            </h4>
            <div className="space-y-2 text-[11px] text-neutral-500">
              <p>
                <strong className="text-neutral-900 block">Müşteri Destek Hattı:</strong>
                {phone}
              </p>
              <p>
                <strong className="text-neutral-900 block">E-Posta:</strong>
                {email}
              </p>
              <p>
                <strong className="text-neutral-900 block">Genel Merkez:</strong>
                {address}
              </p>
              <p className="text-neutral-400 pt-1">Hafta içi 09:00 - 18:00</p>
            </div>
          </div>
        </div>

        {/* Social and Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-stone-brand flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-400">
          <p>© {new Date().getFullYear()} SB GİYİM A.Ş. Tüm hakları saklıdır.</p>

          <div className="flex items-center gap-4">
            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-600 hover:text-neutral-950 transition-colors font-medium"
            >
              Instagram
            </a>
            <span>•</span>
            <a
              href={facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-600 hover:text-neutral-950 transition-colors font-medium"
            >
              Facebook
            </a>
            <span>•</span>
            <a
              href={twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-600 hover:text-neutral-950 transition-colors font-medium"
            >
              X / Twitter
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
