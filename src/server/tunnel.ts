// How long traffic is holding up the Lincoln Tunnel each way: TomTom routes a car through it with live traffic and
// without, and the difference is the delay. Inbound starts on Route 495 at Kennedy Boulevard, above the Helix,
// where the morning queue builds; outbound starts at the Dyer Avenue entrance by Port Authority.
import type { TunnelDelays } from '@/types';

type LatLon = [number, number];

// Each way's start, a point mid-river that keeps the route in the tunnel, and its end.
export const WAYS: Record<keyof TunnelDelays, LatLon[]> = {
  toNyc: [
    [40.7671, -74.0327],
    [40.7618, -74.0105],
    [40.7579, -73.9967],
  ],
  toNj: [
    [40.7594, -73.9966],
    [40.7618, -74.0105],
    [40.7671, -74.0327],
  ],
};

type Summary = { travelTimeInSeconds?: number; noTrafficTravelTimeInSeconds?: number };

// Minutes the traffic adds and the whole crossing's minutes, or null when TomTom's answer doesn't say.
export function toDelay(body: { routes?: { summary?: Summary }[] } | null): TunnelDelays['toNyc'] {
  const s = body?.routes?.[0]?.summary;
  const now = s?.travelTimeInSeconds;
  const free = s?.noTrafficTravelTimeInSeconds;
  if (typeof now !== 'number' || typeof free !== 'number' || now <= 0) return null;
  return { delayMin: Math.max(0, Math.round((now - free) / 60)), minutes: Math.round(now / 60) };
}

async function delayOf(key: string, way: LatLon[]) {
  const points = way.map(([lat, lon]) => `${lat},${lon}`).join(':');
  const qs = new URLSearchParams({ key, traffic: 'true', computeTravelTimeFor: 'all', travelMode: 'car', routeType: 'fastest' });
  const res = await fetch(`https://api.tomtom.com/routing/1/calculateRoute/${points}/json?${qs}`, { headers: { 'Accept-Encoding': 'gzip' } });
  if (!res.ok) throw new Error(`tomtom routing → ${res.status}`);
  return toDelay(await res.json());
}

// Both ways; one that fails is null, so the other still shows.
export async function tunnelDelays(key: string): Promise<TunnelDelays> {
  const [toNyc, toNj] = await Promise.allSettled([delayOf(key, WAYS.toNyc), delayOf(key, WAYS.toNj)]);
  if (toNyc.status === 'rejected' && toNj.status === 'rejected') throw toNyc.reason;
  return { toNyc: toNyc.status === 'fulfilled' ? toNyc.value : null, toNj: toNj.status === 'fulfilled' ? toNj.value : null };
}
