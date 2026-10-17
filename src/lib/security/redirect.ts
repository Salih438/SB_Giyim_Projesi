const LOCAL_ORIGIN = 'https://sb-giyim.invalid';

/** Returns a same-origin path, rejecting protocol-relative and backslash redirects. */
export function safeRedirectPath(value: unknown, fallback: string, requiredPrefix?: string): string {
  if (typeof value !== 'string' || value.length > 2048 || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }
  try {
    const parsed = new URL(value, LOCAL_ORIGIN);
    if (parsed.origin !== LOCAL_ORIGIN) return fallback;
    if (requiredPrefix && !(parsed.pathname === requiredPrefix || parsed.pathname.startsWith(`${requiredPrefix}/`))) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
