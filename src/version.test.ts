import { versionLabel } from './version';

const mockUpdates: { isEmbeddedLaunch: boolean; updateId: string | null; createdAt: Date | null } = {
  isEmbeddedLaunch: true,
  updateId: null,
  createdAt: null,
};
const mockConstants: { expoConfig?: { version: string }; platform?: { ios?: { buildNumber: string | null } } } = {};

// Getters, since the mocks are built before these consts are.
jest.mock('expo-updates', () => ({
  get isEmbeddedLaunch() { return mockUpdates.isEmbeddedLaunch; },
  get updateId() { return mockUpdates.updateId; },
  get createdAt() { return mockUpdates.createdAt; },
}));
jest.mock('expo-constants', () => ({ __esModule: true, get default() { return mockConstants; } }));

beforeEach(() => {
  Object.assign(mockUpdates, { isEmbeddedLaunch: true, updateId: null, createdAt: null });
  mockConstants.expoConfig = { version: '1.0.0' };
  mockConstants.platform = { ios: { buildNumber: '14' } };
});

describe('versionLabel', () => {
  it('shows the version and build of an app running its built-in code', () => {
    expect(versionLabel()).toBe('Version 1.0.0 (14) · no updates');
  });

  it('names the over-the-air update and when it was published', () => {
    Object.assign(mockUpdates, { isEmbeddedLaunch: false, updateId: 'abcdef12-3456-7890', createdAt: new Date(2026, 11, 20, 12) });
    expect(versionLabel()).toBe('Version 1.0.0 (14) · update abcdef12 from Dec 20, 2026');
  });

  it('leaves out what it does not know', () => {
    Object.assign(mockUpdates, { isEmbeddedLaunch: false, updateId: 'abcdef12-3456-7890' });
    mockConstants.platform = {};
    mockConstants.expoConfig = undefined;
    expect(versionLabel()).toBe('Version ? · update abcdef12');
  });
});
