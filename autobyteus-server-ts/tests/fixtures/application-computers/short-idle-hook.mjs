// Test-only (autobyteus-752 API/E2E): a built server started with `NODE_OPTIONS=--import <this file>` removes idle
// computers after COMPUTER_PROBE_IDLE_MINUTES (default 3) instead of 739's 30 minutes. It rewrites only the built
// `computers/computer-settings.js` as it loads; nothing else changes, and no product code reads a test setting.
import { register } from "node:module";

register(new URL("./short-idle-loader.mjs", import.meta.url));
