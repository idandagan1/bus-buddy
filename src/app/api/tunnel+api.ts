// GET /api/tunnel — how long traffic is holding up the Lincoln Tunnel each way. Two TomTom requests serve everyone
// for 10 minutes; tunnel queues build and clear faster than the corridor's incidents change.
import { tunnelDelays } from '@/server/tunnel';
import type { TunnelDelays } from '@/types';

const TTL_MS = 10 * 60 * 1000;
// Also kept in the server's memory, for requests the CDN doesn't answer.
let kept: { at: number; delays: TunnelDelays } | null = null;
export const forgetTunnel = () => {
  kept = null;
};

export async function GET() {
  const key = process.env.TOMTOM_KEY;
  if (!key) return Response.json({ error: 'Tunnel traffic unavailable', source: 'tunnel' }, { status: 503 });
  try {
    if (!kept || Date.now() - kept.at >= TTL_MS) kept = { at: Date.now(), delays: await tunnelDelays(key) };
    return Response.json(kept.delays, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=600' } });
  } catch (e) {
    console.error('tunnel: tomtom failed', e);
    return Response.json({ error: 'Tunnel traffic unavailable', source: 'tunnel' }, { status: 502 });
  }
}
