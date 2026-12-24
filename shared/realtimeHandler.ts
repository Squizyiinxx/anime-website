import { getAuthCapabilities, getRequestUser } from './auth.ts';
import { ensureDatabaseSchema } from './db.ts';
import { isRealtimeConfigured, sealWatchlistLiveQuery } from './realtime.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function handleRealtimeWatchlistRequest(request: Request): Promise<Response> {
  if (request.method.toUpperCase() !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const { mode } = getAuthCapabilities();
  if (mode !== 'neon-auth' || !isRealtimeConfigured()) {
    return jsonResponse({ error: 'Neon Realtime belum diaktifkan.' }, 503);
  }

  try {
    await ensureDatabaseSchema();
    const user = await getRequestUser(request);
    if (!user?.userId) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const sealed = await sealWatchlistLiveQuery(user.userId);
    return jsonResponse(sealed, 200);
  } catch (err) {
    console.error('Realtime seal error:', err);
    return jsonResponse({ error: 'Gagal membuat sealed live query.' }, 500);
  }
}
