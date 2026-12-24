import { functionBaseUrl, parseEnv } from '@neon/env';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import neonConfig from '../neon.ts';
import { isDatabaseConfigured } from './db.ts';
import { isStorageConfigured } from './storage.ts';

export interface AuthCapabilities {
  mode: 'neon-auth' | 'local';
  authUrl: string | null;
  realtimeUrl: string | null;
  functionUrls: {
    userhub: string | null;
  };
  storageEnabled: boolean;
  providers: {
    google: boolean;
    github: boolean;
  };
}

export interface VerifiedAuthUser {
  userId: string;
  email?: string;
  name?: string;
}

let _jwksUrlCached: string | null = null;
let _jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export function isNeonAuthConfigured(): boolean {
  const base = process.env.NEON_AUTH_BASE_URL?.trim();
  const jwks = process.env.NEON_AUTH_JWKS_URL?.trim();
  return Boolean(base && jwks && isDatabaseConfigured());
}

export function getAuthCapabilities(): AuthCapabilities {
  const neonAuth = isNeonAuthConfigured();
  let authUrl: string | null = null;
  let realtimeUrl: string | null = null;
  let userhubUrl: string | null;

  if (neonAuth) {
    try {
      const parsed = parseEnv(neonConfig, [
        'NEON_AUTH_BASE_URL',
        'NEON_AUTH_JWKS_URL',
        'DATABASE_URL',
      ]);
      authUrl = parsed.auth.baseUrl;
    } catch {
      authUrl = process.env.NEON_AUTH_BASE_URL?.trim() ?? null;
    }
  }

  if (process.env.NEON_REALTIME_URL?.trim()) {
    realtimeUrl = process.env.NEON_REALTIME_URL.trim();
  }

  try {
    userhubUrl = functionBaseUrl('userhub');
  } catch {
    userhubUrl = null;
  }

  return {
    mode: neonAuth ? 'neon-auth' : 'local',
    authUrl,
    realtimeUrl,
    functionUrls: {
      userhub: userhubUrl,
    },
    storageEnabled: isStorageConfigured(),
    providers: {
      // Shared Google OAuth is enabled by default on Neon Auth; GitHub requires custom OAuth app credentials
      google: neonAuth,
      github: Boolean(neonAuth && process.env.GITHUB_CLIENT_ID?.trim()),
    },
  };
}

function getJwksResolver(jwksUrl: string): ReturnType<typeof createRemoteJWKSet> {
  if (!_jwks || _jwksUrlCached !== jwksUrl) {
    _jwksUrlCached = jwksUrl;
    _jwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  return _jwks;
}

export async function getRequestUser(request: Request): Promise<VerifiedAuthUser | null> {
  if (!isNeonAuthConfigured()) return null;

  const header = request.headers.get('authorization');
  if (!header?.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  try {
    const parsed = parseEnv(neonConfig, ['NEON_AUTH_BASE_URL', 'NEON_AUTH_JWKS_URL']);
    const authOrigin = new URL(parsed.auth.baseUrl).origin;
    const jwks = getJwksResolver(parsed.auth.jwksUrl);
    const { payload } = await jwtVerify(token, jwks, {
      issuer: [authOrigin, parsed.auth.baseUrl],
    });
    if (!payload.sub || typeof payload.sub !== 'string') return null;

    return {
      userId: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

