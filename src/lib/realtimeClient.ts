import { createRealtimeClient, type RealtimeClient } from '@neon/realtime/client';

let cachedUrl = '';
let cachedClient: RealtimeClient | null = null;

export function getNeonRealtimeClient(explicitUrl?: string | null): RealtimeClient | null {
  const url = (explicitUrl || import.meta.env.VITE_NEON_REALTIME_URL || '').trim();
  if (!url) return null;

  if (!cachedClient || cachedUrl !== url) {
    if (cachedClient) {
      cachedClient.close();
    }
    cachedUrl = url;
    cachedClient = createRealtimeClient({ url });
  }
  return cachedClient;
}
