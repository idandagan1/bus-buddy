// Which rides get a Lincoln Tunnel note, and what it says.
import { busLaneOpen, isTunnelUrgent, tunnelDelayFor, tunnelDetail, tunnelLine } from './tunnel';

jest.mock('./analytics', () => ({ track: jest.fn() }));

const tenafly = { latitude: 40.925, longitude: -73.963 };
const pabt = { latitude: 40.7569, longitude: -73.9903 };
const delays = { toNyc: { delayMin: 18, minutes: 25 }, toNj: { delayMin: 6, minutes: 13 } };
// Local times: a Thursday morning, the same afternoon, a Saturday morning.
const thuMorning = new Date(2026, 11, 17, 8, 0);
const thuAfternoon = new Date(2026, 11, 17, 17, 30);
const satMorning = new Date(2026, 11, 19, 8, 0);

describe('tunnelDelayFor', () => {
  it('gives the way into the city on a ride to Port Authority, and the way out on a ride from it', () => {
    expect(tunnelDelayFor(delays, tenafly, pabt, thuAfternoon)).toEqual({ toNyc: true, delayMin: 18, minutes: 25, busLane: false });
    expect(tunnelDelayFor(delays, pabt, tenafly, thuAfternoon)).toEqual({ toNyc: false, delayMin: 6, minutes: 13, busLane: false });
  });

  it('is nothing on a ride that doesn’t touch Port Authority', () => {
    expect(tunnelDelayFor(delays, tenafly, { latitude: 40.851, longitude: -73.97 }, thuAfternoon)).toBeNull();
  });

  it('is nothing for an ordinary crossing or when the delay is unknown', () => {
    expect(tunnelDelayFor({ toNyc: { delayMin: 4, minutes: 11 }, toNj: null }, tenafly, pabt, thuAfternoon)).toBeNull();
    expect(tunnelDelayFor({ toNyc: { delayMin: 30, minutes: 37 }, toNj: null }, pabt, tenafly, thuAfternoon)).toBeNull();
    expect(tunnelDelayFor(null, tenafly, pabt, thuAfternoon)).toBeNull();
  });

  it('notes the bus lane on weekday mornings into the city', () => {
    expect(tunnelDelayFor(delays, tenafly, pabt, thuMorning)?.busLane).toBe(true);
    expect(tunnelDelayFor(delays, tenafly, pabt, satMorning)?.busLane).toBe(false);
    expect(tunnelDelayFor(delays, pabt, tenafly, thuMorning)?.busLane).toBe(false);
  });
});

describe('busLaneOpen', () => {
  it('is open 6 to 10 on weekdays', () => {
    expect(busLaneOpen(new Date(2026, 11, 17, 5, 59))).toBe(false);
    expect(busLaneOpen(new Date(2026, 11, 17, 6, 0))).toBe(true);
    expect(busLaneOpen(new Date(2026, 11, 17, 9, 59))).toBe(true);
    expect(busLaneOpen(new Date(2026, 11, 17, 10, 0))).toBe(false);
    expect(busLaneOpen(satMorning)).toBe(false);
  });
});

describe('describing it', () => {
  it('says which way and how much it adds', () => {
    expect(tunnelLine({ toNyc: true, delayMin: 18, minutes: 25, busLane: false })).toBe('🚦  Lincoln Tunnel traffic toward NYC · +18 min');
    expect(tunnelLine({ toNyc: false, delayMin: 6, minutes: 13, busLane: false })).toBe('🚦  Lincoln Tunnel traffic toward NJ · +6 min');
  });

  it('warns from 15 minutes on, unless the bus lane skips the queue', () => {
    expect(isTunnelUrgent({ toNyc: true, delayMin: 15, minutes: 22, busLane: false })).toBe(true);
    expect(isTunnelUrgent({ toNyc: true, delayMin: 14, minutes: 21, busLane: false })).toBe(false);
    expect(isTunnelUrgent({ toNyc: true, delayMin: 25, minutes: 32, busLane: true })).toBe(false);
  });

  it('gives the crossing time, and says the bus lane is usually faster while it runs', () => {
    expect(tunnelDetail({ toNyc: false, delayMin: 6, minutes: 13, busLane: false })).toBe('Crossing takes about 13 min right now.');
    expect(tunnelDetail({ toNyc: true, delayMin: 25, minutes: 32, busLane: true })).toContain('exclusive bus lane');
  });
});
