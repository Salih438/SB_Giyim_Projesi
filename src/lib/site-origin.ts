const DEFAULT_SITE_ORIGIN = 'https://sbgiyim.com';
const LOCAL_ORIGIN = 'http://localhost:3000';

function readOrigin(value?: string): string | undefined {
  if (!value) return;
  const candidate = value.includes('://') ? value : `https://${value}`;
  if (!URL.canParse(candidate)) return;
  const parsed = new URL(candidate);
  if (parsed.username || parsed.password) return;
  if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))) {
    return parsed.origin;
  }
}

/** Resolves the canonical site independently of the current deployment. */
export function getSiteOrigin(): string {
  return readOrigin(process.env.NEXT_PUBLIC_SITE_URL)
    ?? readOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)
    ?? DEFAULT_SITE_ORIGIN;
}

/** Auth links return to the deployment that issued them, including its PKCE cookie. */
export function getAuthOrigin(requestHost?: string): string | undefined {
  if (process.env.VERCEL_ENV === 'preview') {
    const deployment = readOrigin(process.env.VERCEL_URL);
    const branch = readOrigin(process.env.VERCEL_BRANCH_URL);
    if (branch && new URL(branch).host === requestHost) return branch;
    return deployment ?? branch;
  }
  return readOrigin(process.env.NEXT_PUBLIC_APP_URL)
    ?? (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production' ? getSiteOrigin() : LOCAL_ORIGIN);
}

/** Restricts indexing to the production build, excluding preview deployments. */
export function allowSearchIndexing(): boolean {
  return process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : process.env.NODE_ENV === 'production';
}
