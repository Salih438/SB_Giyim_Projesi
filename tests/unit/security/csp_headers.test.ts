// @vitest-environment node
import { describe, it, expect } from 'vitest';
import nextConfig from '@/../next.config';

describe('Security: CSP & HTTP Security Headers', () => {
  it('does NOT contain unsafe-eval in Content-Security-Policy header', async () => {
    if (typeof nextConfig.headers !== 'function') {
      throw new Error('nextConfig.headers is not defined as a function');
    }

    const headersConfig = await nextConfig.headers();
    const globalHeaderRule = headersConfig.find((rule) => rule.source === '/:path*');

    expect(globalHeaderRule).toBeDefined();
    const cspEntry = globalHeaderRule?.headers.find((h) => h.key === 'Content-Security-Policy');

    expect(cspEntry).toBeDefined();
    const cspValue = cspEntry?.value || '';

    // Critical Security Assertion: unsafe-eval must not be present
    expect(cspValue).not.toContain("'unsafe-eval'");

    // Verify presence of expected safe script sources
    expect(cspValue).toContain("script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.supabase.co;");

    // Verify other mandatory security headers
    const xFrameOptions = globalHeaderRule?.headers.find((h) => h.key === 'X-Frame-Options');
    expect(xFrameOptions?.value).toBe('DENY');

    const xContentType = globalHeaderRule?.headers.find((h) => h.key === 'X-Content-Type-Options');
    expect(xContentType?.value).toBe('nosniff');
  });
});
