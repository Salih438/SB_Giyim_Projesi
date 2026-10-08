import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default function VerifyEmailPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 text-neutral-900">
      <div className="w-full max-w-md bg-cream border border-stone-brand rounded-3xl p-8 sm:p-10 text-center space-y-6 shadow-xs">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center text-2xl font-bold">
          ✉️
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 bg-white border border-stone-brand rounded-full text-[10px] font-bold uppercase tracking-widest text-neutral-600">
            E-POSTA ONAYI
          </span>
          <h1 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
            E-Postanızı Kontrol Edin
          </h1>
          <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mx-auto">
            Üyeliğinizi aktifleştirmek için e-posta adresinize gönderdiğimiz doğrulama bağlantısına tıklayın.
          </p>
        </div>

        <div className="p-4 bg-white border border-stone-brand rounded-2xl text-xs text-neutral-600 text-left space-y-2">
          <p className="font-bold text-neutral-900">E-postayı göremiyor musunuz?</p>
          <ul className="list-disc list-inside space-y-1 text-[11px] text-neutral-500">
            <li>Gereksiz (Spam/Junk) klasörünüzü kontrol edin.</li>
            <li>Bağlantının gelmesi 1-2 dakika sürebilir.</li>
          </ul>
        </div>

        <div className="pt-2 space-y-3">
          <Link
            href="/login"
            className="block w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            Giriş Sayfasına Dön
          </Link>
          <Link
            href="/"
            className="block text-xs font-semibold text-neutral-500 hover:text-neutral-950 transition-colors"
          >
            ← Ana Sayfaya Git
          </Link>
        </div>
      </div>
    </div>
  );
}
