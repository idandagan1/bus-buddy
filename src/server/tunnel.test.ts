// Reading TomTom's routes through the Lincoln Tunnel: the delay each way.
import { toDelay, tunnelDelays, WAYS } from './tunnel';

const route = (travelTimeInSeconds: number, noTrafficTravelTimeInSeconds: number) => ({ routes: [{ summary: { travelTimeInSeconds, noTrafficTravelTimeInSeconds } }] });

describe('toDelay', () => {
  it('gives the minutes traffic adds and the whole crossing', () => {
    expect(toDelay(route(1500, 420))).toEqual({ delayMin: 18, minutes: 25 });
  });

  it('never gives a negative delay when traffic is lighter than TomTom’s empty road', () => {
    expect(toDelay(route(400, 430))).toEqual({ delayMin: 0, minutes: 7 });
  });

  it('is null when TomTom’s answer has no times', () => {
    expect(toDelay(null)).toBeNull();
    expect(toDelay({ routes: [] })).toBeNull();
    expect(toDelay({ routes: [{ summary: { travelTimeInSeconds: 600 } }] })).toBeNull();
  });
});

describe('tunnelDelays', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    globalThis.fetch = fetchMock.mockReset() as unknown as typeof fetch;
  });

  it('routes each way through the tunnel, with live traffic and without', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => route(1500, 420) })
      .mockResolvedValueOnce({ ok: true, json: async () => route(480, 420) });
    expect(await tunnelDelays('k1')).toEqual({ toNyc: { delayMin: 18, minutes: 25 }, toNj: { delayMin: 1, minutes: 8 } });
    const [first, second] = fetchMock.mock.calls.map(([url]) => String(url));
    expect(first).toContain(`calculateRoute/${WAYS.toNyc.map((p) => p.join(',')).join(':')}/json?`);
    expect(first).toContain('traffic=true');
    expect(first).toContain('computeTravelTimeFor=all');
    expect(first).toContain('key=k1');
    expect(second).toContain(`calculateRoute/${WAYS.toNj.map((p) => p.join(',')).join(':')}/json?`);
  });

  it('still gives one way when the other fails', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true, json: async () => route(600, 420) });
    expect(await tunnelDelays('k1')).toEqual({ toNyc: null, toNj: { delayMin: 3, minutes: 10 } });
  });

  it('fails when both ways fail', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429 });
    await expect(tunnelDelays('k1')).rejects.toThrow('tomtom routing → 429');
  });
});
