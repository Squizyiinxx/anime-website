import { getAuthCapabilities, getRequestUser } from './auth.ts';
import {
  ensureDatabaseSchema,
  getUserProfileRecord,
  upsertUserProfileRecord,
} from './db.ts';
import {
  deleteAvatarObject,
  getSignedAvatarUrl,
  isStorageConfigured,
  uploadUserAvatar,
} from './storage.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function decodeBase64Bytes(raw: string): Uint8Array {
  const commaIdx = raw.indexOf(',');
  const cleaned = commaIdx >= 0 ? raw.slice(commaIdx + 1) : raw;
  const buf = Buffer.from(cleaned, 'base64');
  return new Uint8Array(buf);
}

export async function handleProfileRequest(request: Request): Promise<Response> {
  const { mode } = getAuthCapabilities();
  if (mode !== 'neon-auth') {
    return jsonResponse({ mode: 'local', bio: '', avatarUrl: null }, 200);
  }

  try {
    await ensureDatabaseSchema();
    const user = await getRequestUser(request);
    if (!user?.userId) {
      return jsonResponse({ error: 'Silakan login untuk mengakses profil.' }, 401);
    }

    const userId = user.userId;
    const method = request.method.toUpperCase();

    if (method === 'GET') {
      const profile = await getUserProfileRecord(userId);
      let avatarUrl: string | null = null;
      if (profile?.avatarKey && isStorageConfigured()) {
        try {
          avatarUrl = await getSignedAvatarUrl(profile.avatarKey);
        } catch {
          avatarUrl = null;
        }
      }
      return jsonResponse({
        bio: profile?.bio ?? '',
        avatarKey: profile?.avatarKey ?? null,
        avatarUrl,
        storageEnabled: isStorageConfigured(),
        updatedAt: profile?.updatedAt ?? null,
      });
    }

    if (method === 'POST') {
      const body = (await request.json()) as {
        bio?: string;
        avatarBase64?: string;
        contentType?: string;
      };

      const existing = await getUserProfileRecord(userId);
      let nextAvatarKey: string | undefined;
      let avatarUrl: string | null = null;

      if (typeof body.avatarBase64 === 'string' && body.avatarBase64.length > 0) {
        if (!isStorageConfigured()) {
          return jsonResponse({ error: 'Neon Object Storage belum aktif.' }, 503);
        }
        const bytes = decodeBase64Bytes(body.avatarBase64);
        const contentType =
          typeof body.contentType === 'string' && body.contentType.trim()
            ? body.contentType.trim()
            : 'image/png';

        const uploaded = await uploadUserAvatar(userId, bytes, contentType);
        nextAvatarKey = uploaded.key;
        avatarUrl = uploaded.url;

        if (existing?.avatarKey && existing.avatarKey !== nextAvatarKey) {
          await deleteAvatarObject(existing.avatarKey);
        }
      } else if (existing?.avatarKey && isStorageConfigured()) {
        try {
          avatarUrl = await getSignedAvatarUrl(existing.avatarKey);
        } catch {
          avatarUrl = null;
        }
      }

      const nextBio =
        typeof body.bio === 'string' ? body.bio.trim().slice(0, 280) : undefined;
      const saved = await upsertUserProfileRecord(userId, {
        ...(nextAvatarKey !== undefined ? { avatarKey: nextAvatarKey } : {}),
        ...(nextBio !== undefined ? { bio: nextBio } : {}),
      });

      return jsonResponse({
        bio: saved.bio,
        avatarKey: saved.avatarKey,
        avatarUrl,
        updatedAt: saved.updatedAt,
      });
    }

    if (method === 'DELETE') {
      const existing = await getUserProfileRecord(userId);
      if (existing?.avatarKey) {
        await deleteAvatarObject(existing.avatarKey);
      }
      const saved = await upsertUserProfileRecord(userId, { avatarKey: null });
      return jsonResponse({
        bio: saved.bio,
        avatarKey: null,
        avatarUrl: null,
        updatedAt: saved.updatedAt,
      });
    }

    return jsonResponse({ error: 'Method tidak didukung.' }, 405);
  } catch (err) {
    console.error('Profile API error:', err);
    const msg = err instanceof Error ? err.message : 'Gagal memproses profil.';
    return jsonResponse({ error: msg }, 400);
  }
}
