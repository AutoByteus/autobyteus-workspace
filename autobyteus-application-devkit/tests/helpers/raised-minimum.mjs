// Test-only preload for the devkit's suites (package.json `test`).
//
// `pnpm application-sdk:version` rewrites the devkit's recorded minimum AutoByteus version at
// release time. A test that builds an installation at a fixed version and meets the recorded
// minimum passes until such a release and then fails in its dry run. So the suites run with the
// minimum already above every real release (raised-minimum-hooks.mjs): such a test fails as soon
// as it is written.
//
// In a test, build the installation with createFakeInstallation's default version, and test the
// minimum itself with an explicit `minimumAutobyteusVersion`. A CLI that a test spawns with its
// own environment keeps NODE_OPTIONS.
import { register } from 'node:module';

register('./raised-minimum-hooks.mjs', import.meta.url);

// The processes the tests spawn, such as the CLI, load it too.
const preload = `--import=${import.meta.url}`;
if (!process.env.NODE_OPTIONS?.includes(preload)) {
  process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, preload].filter(Boolean).join(' ');
}
