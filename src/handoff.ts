// Routes handed over from the website (busbuddy://?routes=…, see AppStoreCard): the ones not saved here yet are
// added, and the first-run moments are skipped since the rider already knows the app.
import { loadRoutes, saveRoutes } from './api';
import { finishNudge, finishWelcome } from './firstRun';
import type { SavedRoute } from './types';

export async function importRoutes(raw: string): Promise<SavedRoute[] | null> {
  let incoming: SavedRoute[];
  try {
    incoming = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(incoming)) return null;
  const saved = await loadRoutes();
  const added = incoming.filter((r) => r?.id && r.from && r.to && !saved.some((s) => s.id === r.id));
  if (!added.length) return null;
  const next = [...saved, ...added];
  await saveRoutes(next);
  finishWelcome();
  finishNudge();
  return next;
}
