// GET /api/tunnel with TomTom faked: the key, the shared 10-minute copy, and failures.
import { tunnelDelays } from '@/server/tunnel';
import { forgetTunnel, GET } from '@/app/api/tunnel+api';

jest.mock('@/server/tunnel', () => ({ tunnelDelays: jest.fn() }));
const delays = tunnelDelays as jest.MockedFunction<typeof tunnelDelays>;
const answer = { toNyc: { delayMin: 18, minutes: 25 }, toNj: null };

beforeEach(() => {
  forgetTunnel();
  delays.mockReset().mockResolvedValue(answer);
  process.env.TOMTOM_KEY = 'k123';
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => {
  delete process.env.TOMTOM_KEY;
});

describe('GET /api/tunnel', () => {
  it('gives both ways’ delays, cached for the CDN', async () => {
    const res = await GET();
    expect(delays).toHaveBeenCalledWith('k123');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=600');
    expect(await res.json()).toEqual(answer);
  });

  it('asks TomTom again only after 10 minutes', async () => {
    jest.useFakeTimers({ now: Date.parse('2026-12-17T13:00:00Z') });
    await GET();
    jest.setSystemTime(Date.parse('2026-12-17T13:09:00Z'));
    await GET();
    expect(delays).toHaveBeenCalledTimes(1);
    jest.setSystemTime(Date.parse('2026-12-17T13:11:00Z'));
    await GET();
    expect(delays).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('says tunnel traffic is unavailable without a key', async () => {
    delete process.env.TOMTOM_KEY;
    expect((await GET()).status).toBe(503);
    expect(delays).not.toHaveBeenCalled();
  });

  it('says so when TomTom fails, and tries again next time', async () => {
    delays.mockRejectedValueOnce(new Error('tomtom routing → 429'));
    expect((await GET()).status).toBe(502);
    expect((await GET()).status).toBe(200);
  });
});
