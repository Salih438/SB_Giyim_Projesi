import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SB Giyim Yönetim Paneli — Giriş',
  description: 'SB Giyim yönetim paneline erişmek için yetkili hesabınızla giriş yapın.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
