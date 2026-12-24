import { getAuthCapabilities } from '../../shared/auth';

export function GET(): Response {
  return Response.json(getAuthCapabilities(), {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
