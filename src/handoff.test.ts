import AsyncStorage from '@react-native-async-storage/async-storage';
import { importRoutes } from './handoff';
import { loadRoutes, saveRoutes } from './api';
import type { SavedRoute } from './types';

const route = (id: string) => ({ id, from: { id: `${id}-a` }, to: { id: `${id}-b` } }) as unknown as SavedRoute;

beforeEach(() => AsyncStorage.clear());

describe('importRoutes', () => {
  it('saves the routes on a fresh install and skips the first-run moments', async () => {
    const next = await importRoutes(JSON.stringify([route('r1')]));
    expect(next?.map((r) => r.id)).toEqual(['r1']);
    expect((await loadRoutes()).map((r) => r.id)).toEqual(['r1']);
    expect(await AsyncStorage.getItem('welcomed')).toBe('1');
    expect(await AsyncStorage.getItem('fromNudged')).toBe('1');
  });

  it('adds only the routes not saved yet, after the ones already there', async () => {
    await saveRoutes([route('mine'), route('r1')]);
    const next = await importRoutes(JSON.stringify([route('r1'), route('r2')]));
    expect(next?.map((r) => r.id)).toEqual(['mine', 'r1', 'r2']);
  });

  it('changes nothing when every route is already saved', async () => {
    await saveRoutes([route('r1')]);
    expect(await importRoutes(JSON.stringify([route('r1')]))).toBeNull();
  });

  it.each([
    ['malformed JSON', '[{"id":'],
    ['an object', '{"id":"r1"}'],
    ['routes missing their stops', '[{"id":"r1"}]'],
  ])('ignores %s', async (_, raw) => {
    expect(await importRoutes(raw)).toBeNull();
    expect(await loadRoutes()).toEqual([]);
  });
});
