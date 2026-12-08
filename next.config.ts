import type { NextConfig } from 'next';
import { allowSearchIndexing } from './src/lib/site-origin';

const isDev = process.env.NODE_ENV === 'development';
const noIndex = { key: 'X-Robots-Tag', value: 'noindex, nofollow' };
const localStorageOrigin = process.env.VERCEL !== '1' && /^http:\/\/(localhost|127\.0\.0\.1):54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin
  : '';

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval'" : ''} https://js.stripe.com https://*.supabase.co;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob: https://images.unsplash.com https://*.supabase.co https://res.cloudinary.com https://*.stripe.com ${localStorageOrigin};
  font-src 'self' data:;
  connect-src 'self' https://*.supabase.co https://api.stripe.com wss://*.supabase.co;
  frame-src 'self' https://js.stripe.com https://hooks.stripe.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
`.replace(/\s{2,}/g, ' ').trim();

const nextConfig: NextConfig = {
  ...(isDev && process.env.E2E_LOCAL_DB === '1' && process.env.E2E_PORT ? { distDir: '.next/playwright-dev' } : {}),
  ...(isDev ? { allowedDevOrigins: ['127.0.0.1'] } : {}),
  logging: { serverFunctions: false, incomingRequests: { ignore: [/\/(?:auth\/callback|register|login|forgot-password|reset-password)(?:[/?]|$)/] } },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // Remote image optimization patterns
  images: {
    dangerouslyAllowLocalIP: Boolean(localStorageOrigin),
    deviceSizes: [360, 384, 480, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    remotePatterns: [
      ...(localStorageOrigin ? [new URL('/storage/v1/object/public/product-images/**', localStorageOrigin)] : []),
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },

  // HTTP Security Headers
  async headers() {
    return [
      ...(allowSearchIndexing() ? [
        {
          source: '/:privatePath(admin|account|cart|checkout|favorites|login|register|forgot-password|reset-password|verify-email|auth|api)/:path*',
          headers: [noIndex],
        },
      ] : []),
      {
        source: '/:path*',
        headers: [
          ...(allowSearchIndexing() ? [] : [noIndex]),
          {
            key: 'Content-Security-Policy',
            value: cspHeader,
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
