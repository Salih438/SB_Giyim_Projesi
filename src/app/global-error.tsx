'use client';

import Link from 'next/link';

// global-error.tsx must include its own <html> and <body> tags — it replaces
// the root layout entirely when an unrecoverable error reaches the top boundary.

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, background: '#09090b', color: '#f4f4f5', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '0.5rem' }}>
            Beklenmeyen Bir Hata Oluştu
          </h1>
          <p style={{ color: '#a1a1aa', fontSize: '0.875rem', maxWidth: '28rem', marginBottom: '2rem' }}>
            Sayfa yüklenirken bir sorun meydana geldi. Lütfen tekrar deneyin.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={() => retry()}
              style={{ padding: '0.625rem 1.5rem', background: '#ea580c', color: '#fff', border: 'none', borderRadius: '0.75rem', fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Tekrar Dene
            </button>
            <Link
              href="/"
              style={{ padding: '0.625rem 1.5rem', background: '#27272a', color: '#d4d4d8', borderRadius: '0.75rem', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', display: 'inline-block' }}
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
