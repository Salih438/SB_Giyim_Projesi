import Link from 'next/link';

export default function GlobalNotFound() {
  return (
    <div className="min-h-screen bg-[#FBF9F6] text-neutral-900 flex flex-col justify-between p-6 sm:p-12 selection:bg-neutral-900 selection:text-white">
      {/* Top Brand Monogram */}
      <div className="flex justify-between items-center">
        <Link href="/" className="font-serif text-xl font-bold tracking-tight text-neutral-950">
          SB GİYİM
        </Link>
        <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
          Hata 404 • Sayfa Bulunamadı
        </span>
      </div>

      {/* Main Hero Card */}
      <div className="max-w-xl mx-auto text-center space-y-6 py-16">
        <span className="font-mono text-7xl sm:text-8xl font-light text-neutral-300 block tracking-tighter">
          404
        </span>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
          Aradığınız Parça Bulunamadı
        </h1>

        <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
          Ulaşmaya çalıştığınız sayfa kaldırılmış, adı değiştirilmiş veya geçici olarak kullanım dışı kalmış olabilir. Koleksiyonlarımızı inceleyerek stilinizi keşfetmeye devam edebilirsiniz.
        </p>

        {/* Quick Links */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="px-6 py-3 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md"
          >
            Ana Sayfaya Dön
          </Link>
          <Link
            href="/products"
            className="px-6 py-3 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            Tüm Koleksiyonu İncele
          </Link>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-[11px] text-neutral-400 border-t border-[#EAE7E1] pt-6">
        © {new Date().getFullYear()} SB Giyim. Lüks Hazır Giyim & Çağdaş Tasarım.
      </div>
    </div>
  );
}
