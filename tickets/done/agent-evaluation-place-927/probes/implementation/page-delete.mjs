// UC-011: deleting a conversation of the Agent Builder, the open one while it works. It is stopped, leaves the list,
// the page returns to the main page, and (AC-023) the evaluation instances it held are gone with it.
//   node page-delete.mjs <start.json> <checkout> <shots dir> <row title>
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, title] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, gql, check, by, shot, say, until, started } = app;

/** This node's ID, read from a path its builder was answered, so other nodes' instances on this Mac are not counted. */
const memory = path.join(started.dataRoot, "server-data", "memory");
const nodeId = spawnSync("grep", ["-rhoE", "autobyteus-evaluation-srv_[A-Za-z0-9_-]+-ei_", memory], { encoding: "utf8", maxBuffer: 1 << 26 })
  .stdout.split("\n")[0]?.replace(/^autobyteus-evaluation-/, "").replace(/-ei_$/, "");
const folders = () => fs.readdirSync(os.tmpdir()).filter((n) => nodeId && n.startsWith(`autobyteus-evaluation-${nodeId}-`)).length;
const servers = () => spawnSync("ps", ["-axww", "-o", "command="], { encoding: "utf8", maxBuffer: 1 << 26 })
  .stdout.split("\n").filter((line) => nodeId && line.includes(`autobyteus-evaluation-${nodeId}-`) && line.includes("app.js")).length;
const teamRuns = async () => (await gql("{listWorkspaceRunHistory{teamDefinitions{runs{teamRunId summary}}}}"))
  .listWorkspaceRunHistory.flatMap((w) => w.teamDefinitions.flatMap((t) => t.runs));

const row = by("builder-work").filter({ hasText: title }).first();
const runId = await row.getAttribute("data-run-id");
const before = { folders: folders(), servers: servers(), rows: await by("builder-work").count() };
say("before:", before, "run", runId);
check("there is something to remove: this node holds evaluation instances", before.folders > 0, before);

await row.locator('[data-test="builder-work-row"]').click();
await sleep(1500);
await row.hover();
await row.locator('[data-test="builder-work-delete"]').click();
await until(async () => by("builder-delete-confirm").count(), 5000);
const confirm = await by("builder-delete-confirm").innerText();
check("it works, so the question offers to stop and delete", confirm.trim() === "Stop and delete", confirm);
await shot("uc-011-delete-question");
await by("builder-delete-confirm").click();
const gone = await until(async () => (await by("builder-work").filter({ hasText: title }).count()) === 0, 60_000);
check("the conversation leaves the list", Boolean(gone), { rows: await by("builder-work").count() });
check("the page is the Agent Builder's main page again", Boolean(await until(async () => by("chat-message-input").count(), 15_000))
  && (await page.evaluate(() => document.body.innerText)).includes("by Agent Package Creator Team"));
check("the node no longer lists the run", !(await teamRuns()).some((r) => r.teamRunId === runId));
const emptied = await until(async () => folders() === 0 && servers() === 0, 60_000, 2000);
check("AC-023: its evaluation instances are gone, folders and servers", Boolean(emptied), { folders: folders(), servers: servers() });
await shot("uc-011-after-delete");
await app.done();
