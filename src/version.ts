import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

const day = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Which app is installed: the store version and build, and the over-the-air update it's running if any
// (the alarm code ships in those, so the build alone doesn't say which code is running).
export function versionLabel() {
  const version = Constants.expoConfig?.version ?? '?';
  const build = Constants.platform?.ios?.buildNumber;
  const app = build ? `Version ${version} (${build})` : `Version ${version}`;
  if (Updates.isEmbeddedLaunch || !Updates.updateId) return `${app} · no updates`;
  const when = Updates.createdAt ? ` from ${day(Updates.createdAt)}` : '';
  return `${app} · update ${Updates.updateId.slice(0, 8)}${when}`;
}
