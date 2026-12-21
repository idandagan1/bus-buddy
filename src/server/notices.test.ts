// Hand-posted notices from getbusbuddy.com/notices.json: what counts as a notice, which carrier, which dates.
import { forgetNotices, NOTICES_URL, noticesFor, toNotices } from './notices';

const at = (iso: string) => Date.parse(iso);
const file = require('../../site/notices.json');
const notice = (extra: Record<string, unknown> = {}) => ({
  id: 'n1',
  carriers: ['RCK'],
  from: '2026-12-21T00:00:00-05:00',
  until: '2026-12-28T00:00:00-05:00',
  severity: 'high',
  heading: 'Holiday schedule',
  paragraphs: ['Only a few buses run.'],
  ...extra,
});

const fetchMock = jest.fn();
beforeEach(() => {
  forgetNotices();
  globalThis.fetch = fetchMock.mockReset() as unknown as typeof fetch;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('site/notices.json', () => {
  it('has only notices the server accepts', () => {
    expect(toNotices(file)).toHaveLength(file.notices.length);
  });
});

describe('toNotices', () => {
  it('skips a notice with a missing or bad field, keeping the rest', () => {
    const list = [
      notice(),
      notice({ id: '' }),
      notice({ severity: 'urgent' }),
      notice({ carriers: 'RCK' }),
      notice({ paragraphs: [1] }),
      notice({ from: 'soon' }),
      notice({ until: '2026-12-20T00:00:00-05:00' }),
      null,
    ];
    expect(toNotices({ notices: list }).map((n) => n.id)).toEqual(['n1']);
  });

  it('is empty for a file without a list', () => {
    expect(toNotices(null)).toEqual([]);
    expect(toNotices({ notices: 'x' })).toEqual([]);
  });
});

describe('noticesFor', () => {
  const serve = (body: unknown) => fetchMock.mockResolvedValue({ ok: true, json: async () => body });

  it('gives a carrier’s notices during their dates, as alerts', async () => {
    serve({ notices: [notice()] });
    expect(await noticesFor('RCK', at('2026-12-22T07:00:00-05:00'))).toEqual([
      { id: 'n1', heading: 'Holiday schedule', severity: 'high', paragraphs: ['Only a few buses run.'], updated: '2026-12-21T05:00:00.000Z' },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(NOTICES_URL, { signal: expect.any(AbortSignal) });
  });

  it('shows nothing before or after the dates, or for another carrier', async () => {
    serve({ notices: [notice()] });
    expect(await noticesFor('RCK', at('2026-12-20T23:59:00-05:00'))).toEqual([]);
    expect(await noticesFor('RCK', at('2026-12-28T00:00:00-05:00'))).toEqual([]);
    expect(await noticesFor('COM', at('2026-12-22T07:00:00-05:00'))).toEqual([]);
  });

  it('reads the file once every 5 minutes', async () => {
    jest.useFakeTimers({ now: at('2026-12-22T07:00:00-05:00') });
    serve({ notices: [notice()] });
    await noticesFor('RCK');
    jest.setSystemTime(at('2026-12-22T07:04:00-05:00'));
    await noticesFor('RCK');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    jest.setSystemTime(at('2026-12-22T07:06:00-05:00'));
    await noticesFor('RCK');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('keeps the last notices when the site can’t be read, and tries again a minute later', async () => {
    jest.useFakeTimers({ now: at('2026-12-22T07:00:00-05:00') });
    serve({ notices: [notice()] });
    await noticesFor('RCK');
    jest.setSystemTime(at('2026-12-22T07:06:00-05:00'));
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    expect(await noticesFor('RCK')).toHaveLength(1);
    await noticesFor('RCK');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    jest.setSystemTime(at('2026-12-22T07:07:01-05:00'));
    await noticesFor('RCK');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    jest.useRealTimers();
  });

  it('gives up on a site that doesn’t answer within 3 seconds', async () => {
    jest.useFakeTimers({ now: at('2026-12-22T07:00:00-05:00') });
    fetchMock.mockImplementation(
      (_url: string, { signal }: { signal: AbortSignal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    const pending = noticesFor('RCK');
    jest.advanceTimersByTime(3000);
    expect(await pending).toEqual([]);
    jest.useRealTimers();
  });

  it('is empty when the site has never been read', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    expect(await noticesFor('RCK')).toEqual([]);
  });
});
