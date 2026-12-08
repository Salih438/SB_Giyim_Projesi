import type { Metadata, Viewport } from 'next';
import { Playfair_Display } from 'next/font/google';
import { allowSearchIndexing, getSiteOrigin } from '@/lib/site-origin';
import './globals.css';

/** Luxury editorial serif — used for all product headings, brand logotype, and hero titles. */
const playfairDisplay = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
});


export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};


export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  robots: allowSearchIndexing() ? undefined : { index: false, follow: false },
  title: {
    default: 'SB Giyim — Modern, Zamansız & Kaliteli Giyim Koleksiyonları',
    template: '%s | SB Giyim',
  },
  description:
    'Erkek, kadın ve çocuk giyiminde en kaliteli kumaşlar, zamansız tasarımlar ve modern şıklık SB Giyim güvencesiyle.',
  keywords: [
    'giyim',
    'moda',
    'erkek giyim',
    'kadın giyim',
    'çocuk giyim',
    'gömlek',
    'sweatshirt',
    'elbise',
    'online alışveriş',
  ],
  authors: [{ name: 'SB Giyim' }],
  creator: 'SB Giyim',
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    url: getSiteOrigin(),
    siteName: 'SB Giyim',
    title: 'SB Giyim — Zamansız Moda & Kaliteli Giyim',
    description: 'Modern, zamansız ve kaliteli giyim koleksiyonlarını hemen keşfedin.',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=1200&auto=format&fit=crop&q=80',
        width: 1200,
        height: 630,
        alt: 'SB Giyim Koleksiyonu',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SB Giyim — Zamansız Moda & Kaliteli Giyim',
    description: 'Modern, zamansız ve kaliteli giyim koleksiyonlarını hemen keşfedin.',
    images: ['https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=1200&auto=format&fit=crop&q=80'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="tr"
      className={`${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-neutral-900">{children}</body>
    </html>
  );
}
