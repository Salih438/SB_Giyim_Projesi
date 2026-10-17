import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/lib/security/redirect';

describe('safeRedirectPath', () => {
  it('preserves same-origin paths, queries, and fragments', () => {
    expect(safeRedirectPath('/account/orders?page=2#latest', '/')).toBe('/account/orders?page=2#latest');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/administer'])('rejects unsafe destination %s', (value) => {
    expect(safeRedirectPath(value, '/safe', '/admin')).toBe('/safe');
  });

  it('enforces an admin route boundary', () => {
    expect(safeRedirectPath('/admin/orders', '/admin', '/admin')).toBe('/admin/orders');
    expect(safeRedirectPath('/account', '/admin', '/admin')).toBe('/admin');
  });
});
