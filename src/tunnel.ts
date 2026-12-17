// Lincoln Tunnel traffic on a ride to or from Port Authority: how many minutes the queue adds on the way the rider
// is going. Like the weather, a nicety: failures show nothing.
import { useEffect, useState } from 'react';
import { track } from './analytics';
import { distanceMeters, MIDTOWN } from './geo';
import type { TunnelDelays } from './types';

const TTL_MS = 10 * 60 * 1000;
// A stop this close to Midtown is Port Authority, which buses from New Jersey reach through the tunnel.
const TERMINAL_M = 800;
// Less than this is an ordinary crossing, not worth a note.
export const MIN_DELAY_MIN = 5;
// From this much on, the note shows in the warning color.
const URGENT_MIN = 15;

type Point = { latitude: number; longitude: number };
export type TunnelDelay = { toNyc: boolean; delayMin: number; minutes: number; busLane: boolean };

let cache: { at: number; delays: Promise<TunnelDelays | null> } | null = null;

export function loadTunnel(): Promise<TunnelDelays | null> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.delays;
  const failed = (reason: string, status?: number) => {
    track('load_failed', { what: 'tunnel', reason, ...(status ? { status } : {}) });
    return null;
  };
  const delays = fetch('/api/tunnel')
    .then(async (res) => {
      if (!res.ok) return failed('server', res.status);
      const body: unknown = await res.json();
      return body && typeof body === 'object' && 'toNyc' in body ? (body as TunnelDelays) : failed('bad answer');
    })
    .catch(() => failed('offline'));
  const entry = { at: Date.now(), delays };
  cache = entry;
  // A failure isn't kept, so the next look tries again.
  delays.then((d) => {
    if (!d && cache === entry) cache = null;
  });
  return delays;
}

export const clearTunnel = () => {
  cache = null;
};

export function useTunnel(enabled: boolean): TunnelDelays | null {
  const [delays, setDelays] = useState<TunnelDelays | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () => loadTunnel().then((d) => live && d && setDelays(d));
    load();
    const timer = setInterval(load, TTL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [enabled]);
  return enabled ? delays : null;
}

// The exclusive bus lane runs toward New York on weekday mornings, 6 to 10, past the Helix's car queue.
export function busLaneOpen(now: Date) {
  const day = now.getDay();
  const hour = now.getHours();
  return day >= 1 && day <= 5 && hour >= 6 && hour < 10;
}

// The tunnel's delay on a ride that ends or starts at Port Authority, when it's big enough to mention.
export function tunnelDelayFor(delays: TunnelDelays | null, from: Point, to: Point, now: Date): TunnelDelay | null {
  const intoCity = distanceMeters(to, MIDTOWN) < TERMINAL_M;
  const outOfCity = distanceMeters(from, MIDTOWN) < TERMINAL_M;
  if (!delays || intoCity === outOfCity) return null;
  const d = intoCity ? delays.toNyc : delays.toNj;
  if (!d || d.delayMin < MIN_DELAY_MIN) return null;
  return { toNyc: intoCity, ...d, busLane: intoCity && busLaneOpen(now) };
}

export const isTunnelUrgent = (t: TunnelDelay) => t.delayMin >= URGENT_MIN && !t.busLane;

// "🚦  Lincoln Tunnel traffic toward NYC · +18 min"
export const tunnelLine = (t: TunnelDelay) => `🚦  Lincoln Tunnel traffic toward ${t.toNyc ? 'NYC' : 'NJ'} · +${t.delayMin} min`;

export function tunnelDetail(t: TunnelDelay) {
  const crossing = `Crossing takes about ${t.minutes} min right now.`;
  return t.busLane ? `${crossing} That's the car queue: buses use the exclusive bus lane until 10, usually faster.` : crossing;
}
