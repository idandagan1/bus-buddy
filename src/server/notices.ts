// Service changes riders learn about at the terminal but that never reach the carrier's website: posted by hand
// at Port Authority, passed on by a dispatcher. They live in site/notices.json on getbusbuddy.com, so adding one is
// an edit to that file (GitHub Pages publishes it on push) with no app update or server deploy. Each shows beside
// its carriers' own alerts, for its dates only.
import type { Advisory } from '@/types';

export const NOTICES_URL = 'https://getbusbuddy.com/notices.json';
const TTL_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 3000;
const SEVERITIES = new Set<Advisory['severity']>(['high', 'low', 'info']);

export type Notice = Advisory & { carriers: string[]; from: number; until: number };

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

// The file's notices that have everything they need; one with a missing or bad field is left out, not the lot.
export function toNotices(body: unknown): Notice[] {
  const list = (body as { notices?: unknown } | null)?.notices;
  if (!Array.isArray(list)) return [];
  return list.flatMap((raw: Record<string, unknown>) => {
    const from = Date.parse(String(raw?.from));
    const until = Date.parse(String(raw?.until));
    const { id, heading, severity, carriers, paragraphs } = raw ?? {};
    const ok =
      isText(id) &&
      isText(heading) &&
      SEVERITIES.has(severity as Advisory['severity']) &&
      Array.isArray(carriers) &&
      carriers.every(isText) &&
      Array.isArray(paragraphs) &&
      paragraphs.every((p) => typeof p === 'string') &&
      from < until;
    if (!ok) return [];
    return [{ id, heading, severity, carriers, paragraphs, from, until, updated: new Date(from).toISOString() } as Notice];
  });
}

// The last copy read; kept when getbusbuddy.com can't be reached, so a blip doesn't hide a notice.
let kept: { at: number; notices: Notice[] } | null = null;
export const forgetNotices = () => {
  kept = null;
};

async function loadNotices(): Promise<Notice[]> {
  if (kept && Date.now() - kept.at < TTL_MS) return kept.notices;
  // Every alerts request waits on this, so a slow site gives up rather than holding the route cards back.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(NOTICES_URL, { signal: abort.signal });
    if (!res.ok) throw new Error(`notices → ${res.status}`);
    kept = { at: Date.now(), notices: toNotices(await res.json()) };
  } catch (e) {
    console.error('notices: could not read', e);
    // Try again in a minute rather than on every request.
    kept = { at: Date.now() - TTL_MS + 60 * 1000, notices: kept?.notices ?? [] };
  } finally {
    clearTimeout(timer);
  }
  return kept.notices;
}

// A carrier's notices in effect now, as alerts.
export async function noticesFor(carrier: string, now = Date.now()): Promise<Advisory[]> {
  return (await loadNotices())
    .filter((n) => n.carriers.includes(carrier) && n.from <= now && now < n.until)
    .map(({ id, heading, severity, paragraphs, updated }) => ({ id, heading, severity, paragraphs, updated }));
}
