// Test-only (autobyteus-996): a built server started with `NODE_OPTIONS=--import <this file>` also has the computers of
// `probe-computers.mjs`. It adds a line to the built `computers/computer-manager.js` as it loads; no product code reads a
// test setting.
import { register } from "node:module";

register(new URL("./probe-computers-loader.mjs", import.meta.url));
