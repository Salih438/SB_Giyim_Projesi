import type { MetadataRoute } from 'next';
import { allowSearchIndexing, getSiteOrigin } from '@/lib/site-origin';

export default function robots(): MetadataRoute.Robots {
  if (!allowSearchIndexing()) return { rules: { userAgent: '*', disallow: '/' } };

  return {
    rules: {
      userAgent: '*',
      disallow: ['/admin', '/account', '/cart', '/checkout', '/favorites', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/auth', '/api'],
    },
    sitemap: `${getSiteOrigin()}/sitemap.xml`,
  };
}
