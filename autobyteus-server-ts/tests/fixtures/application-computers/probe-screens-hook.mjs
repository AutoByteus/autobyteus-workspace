// Test-only (autobyteus-986): a built server started with `NODE_OPTIONS=--import <this file>` also sees the screens of
// `probe-screens.mjs` as applications' computers. It rewrites only the built
// `application-computers/studio-application-computer-service.js` as it loads; no product code reads a test setting.
import { register } from "node:module";

register(new URL("./probe-screens-loader.mjs", import.meta.url));
