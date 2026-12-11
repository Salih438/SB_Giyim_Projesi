import type { PrismaClient } from '@prisma/client';

const localHost = (hostname: string) => hostname === '127.0.0.1' || hostname === 'localhost';
type TargetEnvironment = Readonly<Record<string, string | undefined>>;

function projectDatabase(url: URL, ref: string): boolean {
  return url.hostname === `db.${ref}.supabase.co` ||
    (url.hostname.endsWith('.pooler.supabase.com') && decodeURIComponent(url.username).split('.').at(-1) === ref);
}

/** Validates shared project identity before opening a database connection. */
export function expansionTarget(environment: TargetEnvironment = process.env) {
  const api = new URL(environment.NEXT_PUBLIC_SUPABASE_URL ?? '');
  const urls = [new URL(environment.DATABASE_URL ?? ''), new URL(environment.DIRECT_URL ?? '')];
  const local = api.protocol === 'http:' && localHost(api.hostname) && api.port === '54321' &&
    urls.every(({ hostname, port }) => localHost(hostname) && port === '54322');
  const ref = /^([a-z0-9]{20})\.supabase\.co$/.exec(api.hostname)?.[1];
  const cloud = api.protocol === 'https:' && !api.port && ref && urls.every((url) => projectDatabase(url, ref));
  if (api.username || api.password || api.pathname !== '/' || api.search || api.hash ||
    urls.some(({ protocol }) => !['postgres:', 'postgresql:'].includes(protocol)) || (!local && !cloud)) {
    throw new Error('Catalogue database and Storage targets do not match');
  }
  return { local, origin: api.origin };
}

/** Restricts fixture writes to the active local runtime role and healthy local Auth API. */
export async function verifyExpansionWrite(prisma: PrismaClient, target: ReturnType<typeof expansionTarget>) {
  if (!target.local) throw new Error('Catalogue changes require the isolated local Supabase target');
  const [roles, health] = await Promise.all([
    prisma.$queryRaw<{ allowed: boolean }[]>`
      SELECT pg_has_role(current_user, 'sb_giyim_runtime', 'USAGE') AND NOT rolbypassrls AND NOT rolsuper
        AND inet_server_port() = 5432 AS allowed FROM pg_roles WHERE rolname = current_user
    `,
    fetch(`${target.origin}/auth/v1/health`, { signal: AbortSignal.timeout(5000),
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '' }, redirect: 'error' }),
  ]);
  if (!roles[0]?.allowed || !health.ok) throw new Error('The local test role or Auth endpoint did not pass verification');
}
