import { createAuthClient, type ReactBetterAuthClient } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

let cachedUrl = '';
let cachedClient: ReactBetterAuthClient | null = null;

export function getNeonAuthClient(explicitUrl?: string | null): ReactBetterAuthClient | null {
  const rawUrl = (explicitUrl || import.meta.env.VITE_NEON_AUTH_URL || '').trim();
  if (!rawUrl) return null;

  if (!cachedClient || cachedUrl !== rawUrl) {
    cachedUrl = rawUrl;
    cachedClient = createAuthClient(rawUrl, {
      adapter: BetterAuthReactAdapter(),
    });
  }
  return cachedClient;
}

export async function getNeonAuthJwt(explicitUrl?: string | null): Promise<string | null> {
  const client = getNeonAuthClient(explicitUrl);
  if (!client) return null;

  try {
    const sessionRes = await client.getSession();
    const sessionToken = sessionRes.data?.session?.token;
    if (typeof sessionToken === 'string' && sessionToken.split('.').length === 3) {
      return sessionToken;
    }

    const tokenRes = await client.token();
    const jwt = tokenRes.data?.token;
    return typeof jwt === 'string' && jwt.split('.').length === 3 ? jwt : null;
  } catch {
    return null;
  }
}
