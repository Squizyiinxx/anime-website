import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';
import { randomUUID } from 'node:crypto';

const BUCKET_NAME = 'uploads';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

let _files: Files | null = null;

function getS3AccessKeyId(): string | undefined {
  return (
    process.env.NEON_S3_ACCESS_KEY_ID?.trim() ||
    process.env.AWS_ACCESS_KEY_ID?.trim() ||
    undefined
  );
}

function getS3SecretAccessKey(): string | undefined {
  return (
    process.env.NEON_S3_SECRET_ACCESS_KEY?.trim() ||
    process.env.AWS_SECRET_ACCESS_KEY?.trim() ||
    undefined
  );
}

function getS3Endpoint(): string | undefined {
  return (
    process.env.NEON_S3_ENDPOINT?.trim() ||
    process.env.AWS_ENDPOINT_URL_S3?.trim() ||
    undefined
  );
}

function getS3Region(): string {
  return (
    process.env.NEON_S3_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    'ap-southeast-1'
  );
}

export function isStorageConfigured(): boolean {
  return Boolean(getS3AccessKeyId() && getS3SecretAccessKey() && getS3Endpoint());
}

export function getUploadsClient(): Files {
  if (!isStorageConfigured()) {
    throw new Error('Neon Object Storage belum dikonfigurasi.');
  }
  if (!_files) {
    _files = new Files({
      adapter: neon({
        bucket: BUCKET_NAME,
        endpoint: getS3Endpoint(),
        region: getS3Region(),
        accessKeyId: getS3AccessKeyId(),
        secretAccessKey: getS3SecretAccessKey(),
      }),
    });
  }
  return _files;
}

export async function uploadUserAvatar(
  userId: string,
  bytes: Uint8Array,
  contentType: string
): Promise<{ key: string; url: string }> {
  const ext = ALLOWED_MIME_EXT[contentType.toLowerCase()];
  if (!ext) {
    throw new Error('Format gambar harus JPG, PNG, WebP, atau GIF.');
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_AVATAR_BYTES) {
    throw new Error('Ukuran gambar harus antara 1 byte hingga 2 MB.');
  }

  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const key = `avatars/${safeUser}/${randomUUID()}.${ext}`;
  const files = getUploadsClient();

  await files.upload(key, bytes, {
    contentType,
    cacheControl: 'private, max-age=3600',
  });

  const url = await files.url(key, { expiresIn: 3600 });
  return { key, url };
}

export async function getSignedAvatarUrl(key: string): Promise<string> {
  const files = getUploadsClient();
  return files.url(key, { expiresIn: 3600 });
}

export async function deleteAvatarObject(key: string): Promise<void> {
  if (!isStorageConfigured() || !key) return;
  const files = getUploadsClient();
  try {
    await files.delete(key);
  } catch {
    // Ignore already-deleted objects
  }
}
