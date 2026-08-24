import Link from 'next/link';
import type { CategoryEntity, CustomPageEntity } from '@/lib/repositories/interfaces/types';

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

  return (
    <footer className="bg-zinc-950 border-t border-zinc-800 text-zinc-400 text-xs">
      {/* Brand Perks Strip */}
      <div className="border-b border-zinc-900 bg-zinc-900/40 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <span className="text-2xl">🚚</span>
            <div>
              <h4 className="font-semibold text-zinc-200">Hızlı & Güvenli Kargo</h4>
              <p className="text-[11px] text-zinc-500">500 TL üzeri tüm siparişlerde ücretsiz</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <span className="text-2xl">🔄</span>
            <div>
              <h4 className="font-semibold text-zinc-200">14 Gün Kolay İade</h4>
              <p className="text-[11px] text-zinc-500">Koşulsuz iade ve beden değişimi</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <span className="text-2xl">🔒</span>
            <div>
              <h4 className="font-semibold text-zinc-200">256-Bit SSL Güvenlik</h4>
              <p className="text-[11px] text-zinc-500">Uçtan uca şifreli güvenli ödeme</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <span className="text-2xl">✨</span>
            <div>
              <h4 className="font-semibold text-zinc-200">%100 Orijinal Kalite</h4>
              <p className="text-[11px] text-zinc-500">Birinci sınıf kumaş ve işçilik</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Brand Bio & Contact */}
        <div className="space-y-4">
          <span className="text-xl font-black bg-gradient-to-r from-amber-400 via-orange-400 to-orange-500 bg-clip-text text-transparent">
            SB GIYIM
          </span>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Modern, zamansız ve kaliteli giyim koleksiyonlarıyla tarzınızı baştan tanımlayın.
          </p>
          <div className="text-[11px] text-zinc-500 space-y-1 border-t border-zinc-900 pt-3">
            <div>📞 {phone}</div>
            <div>✉️ {email}</div>
            <div>📍 {address}</div>
          </div>
          <div className="flex items-center gap-3 text-base text-zinc-400 pt-1">
            <a href={instagram} target="_blank" rel="noreferrer" className="hover:text-orange-400 transition-colors">
              📸
            </a>
            <a href={facebook} target="_blank" rel="noreferrer" className="hover:text-orange-400 transition-colors">
              📘
            </a>
            <a href={twitter} target="_blank" rel="noreferrer" className="hover:text-orange-400 transition-colors">
              🐦
            </a>
          </div>
        </div>

        {/* Collections */}
        <div>
          <h4 className="font-semibold text-zinc-200 uppercase tracking-wider mb-3">
            Koleksiyonlar
          </h4>
          <ul className="space-y-2">
            <li>
              <Link href="/products" className="hover:text-orange-400 transition-colors">
                Tüm Ürünler
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/category/${cat.slug}`}
                  className="hover:text-orange-400 transition-colors"
                >
                  {cat.name} Koleksiyonu
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Corporate & Legal CMS Pages */}
        <div>
          <h4 className="font-semibold text-zinc-200 uppercase tracking-wider mb-3">
            Kurumsal & Yasal
          </h4>
          <ul className="space-y-2">
            {pages.length > 0 ? (
              pages.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/pages/${p.slug}`}
                    className="hover:text-orange-400 transition-colors"
                  >
                    {p.title}
                  </Link>
                </li>
              ))
            ) : (
              <>
                <li>
                  <span className="text-zinc-500">Hakkımızda</span>
                </li>
                <li>
                  <span className="text-zinc-500">Gizlilik Politikası</span>
                </li>
                <li>
                  <span className="text-zinc-500">Teslimat ve İade</span>
                </li>
              </>
            )}
          </ul>
        </div>

        {/* Customer Support & Newsletter */}
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-zinc-200 uppercase tracking-wider mb-3">
              Müşteri Hizmetleri
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/account/orders" className="hover:text-orange-400 transition-colors">
                  Sipariş Takibi
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-orange-400 transition-colors">
                  Alışveriş Sepeti
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-900">
            <h5 className="font-semibold text-zinc-300 text-xs">E-Bültene Katılın</h5>
            <p className="text-[11px] text-zinc-500">
              Yeni sezon indirimlerinden ilk siz haberdar olun.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="E-posta adresiniz"
                className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
              />
              <button className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white font-medium rounded-lg text-xs transition-colors">
                Kaydol
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900 py-6 text-center text-zinc-600 text-[11px]">
        © {new Date().getFullYear()} SB Giyim. Tüm hakları saklıdır. Modern Dynamic Fashion E-Commerce.
      </div>
    </footer>
  );
}
