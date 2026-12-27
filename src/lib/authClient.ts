import type { ReactBetterAuthClient } from '@neon/auth';

let cachedUrl = '';
let cachedClient: ReactBetterAuthClient | null = null;
let loadingPromise: Promise<ReactBetterAuthClient | null> | null = null;

export async function getNeonAuthClient(
  explicitUrl?: string | null
): Promise<ReactBetterAuthClient | null> {
  const rawUrl = (explicitUrl || import.meta.env.VITE_NEON_AUTH_URL || '').trim();
  if (!rawUrl || !/^https?:\/\//.test(rawUrl)) return null;

  if (cachedClient && cachedUrl === rawUrl) {
    return cachedClient;
  }

  if (!loadingPromise || cachedUrl !== rawUrl) {
    cachedUrl = rawUrl;
    loadingPromise = Promise.all([
      import('@neon/auth'),
      import('@neon/auth/react/adapters'),
    ]).then(([authMod, adapterMod]) => {
      cachedClient = authMod.createAuthClient(rawUrl, {
        adapter: adapterMod.BetterAuthReactAdapter(),
      });
      return cachedClient;
    });
  }

  return loadingPromise;
}

export async function getNeonAuthJwt(explicitUrl?: string | null): Promise<string | null> {
  const client = await getNeonAuthClient(explicitUrl);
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
