// Diagnostic preload for the NAS-08 cause check: makes fs.existsSync("/.dockerenv") answer false (nothing else changes), so the container detection (src/server-addressing/runs-in-container.ts) reads "not a container".
const fs = require("node:fs");
const real = fs.existsSync;
fs.existsSync = (p, ...rest) => (p === "/.dockerenv" ? false : real.call(fs, p, ...rest));
