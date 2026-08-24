import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env['NEXT_PUBLIC_SITE_URL'] || 'https://sbgiyim.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/products', '/category/', '/pages/', '/login', '/register'],
        disallow: ['/admin/', '/account/', '/checkout/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
