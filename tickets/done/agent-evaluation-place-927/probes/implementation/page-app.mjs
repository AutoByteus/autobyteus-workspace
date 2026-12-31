// Shared part of the probes of the page Agent Builder (autobyteus-927) on a built desktop app: a test instance of a
// build of this branch, started with `pnpm isolated-app start`. The probes drive its window over its loopback control
// port and ask its own node with that node's launch credential (never printed). Only that instance is touched.
//   import { attach } from "./page-app.mjs"   ·   attach(<result file of `isolated-app start`>, <checkout>, <shots dir>)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const attach = async (startFile, checkout, shots) => {
  const started = JSON.parse(fs.readFileSync(startFile, "utf8")).result;
  const { chromium } = createRequire(path.join(checkout, "autobyteus-web/package.json"))("playwright-core");
  fs.mkdirSync(shots, { recursive: true });
  const t0 = Date.now();
  const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(7)}s`, ...a);
  const counts = { pass: 0, fail: 0 };
  const check = (name, ok, detail) => {
    counts[ok ? "pass" : "fail"] += 1;
    say(ok ? "PASS" : "FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 900));
  };
  const until = async (what, ms = 20_000, every = 250) => {
    const end = Date.now() + ms;
    for (;;) {
      const got = await what().catch(() => null);
      if (got || Date.now() > end) return got || null;
      await sleep(every);
    }
  };

  const port = new URL(started.backendUrl).port;
  const serverPid = Number(spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" }).stdout.trim().split("\n")[0]);
  const env = spawnSync("ps", ["-wwE", "-o", "command=", "-p", String(serverPid)], { encoding: "utf8" }).stdout;
  const credential = env.match(/(?:^|\s)AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=(\S+)/)?.[1];
  if (!credential) throw new Error("No launch credential on the test instance's server");
  const gql = async (query, variables = {}) => {
    const r = await fetch(`${started.backendUrl}/graphql`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) });
    const answer = await r.json();
    if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
    return answer.data;
  };

  const browser = await chromium.connectOverCDP(started.controlEndpoint);
  const context = browser.contexts()[0];
  const page = await until(async () => context.pages().find((p) => !p.url().startsWith("devtools")), 30_000);
  const problems = [];
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`.slice(0, 300)));
  page.on("console", (message) => { if (message.type() === "error") problems.push(message.text().slice(0, 300)); });

  const by = (id) => page.locator(`[data-test="${id}"]`);
  const size = (width, height) => page.setViewportSize({ width, height });
  const shot = async (name) => { await sleep(350); await page.screenshot({ path: path.join(shots, `${name}.png`) }); say("shot", name); };
  /** The main menu's item of this name. */
  const menu = async (name) => page.locator('[data-test="app-left-panel-primary-nav"]').getByText(name, { exact: true }).click();
  const done = async () => {
    say(`console errors seen: ${problems.length}`, problems.slice(0, 8));
    say(`checks: ${counts.pass} passed, ${counts.fail} failed`);
    await browser.close(); // Detaches; the app stays.
    process.exitCode = counts.fail ? 1 : 0;
  };
  return { started, page, gql, say, check, until, by, size, shot, menu, done, problems, credential };
};
