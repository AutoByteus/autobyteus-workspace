#!/usr/bin/env node
// API-07c (autobyteus-22 round 2) switch for ANTIGRAVITY_CLI_COMMAND on node alpha: once the flag file exists, `agy models`
// (the availability check) is answered by the image's real agy, which is signed out; every other call, and `models` before
// the flag, runs the scripted CLI in this process (same argv). So a scripted delegator can start, then meet a real
// signed-out Antigravity at delegation admission on its own node.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
const FLAG = "/tmp/ab22-agy-signed-out";
if (process.argv[2] === "models" && existsSync(FLAG)) {
  const real = spawnSync("/usr/local/bin/agy", process.argv.slice(2), { stdio: "inherit" });
  process.exit(real.status ?? 1);
} else {
  await import("./agy-failure-cli.mjs");
}
