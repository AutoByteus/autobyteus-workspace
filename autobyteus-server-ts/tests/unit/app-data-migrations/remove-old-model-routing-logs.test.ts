import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { RemoveOldModelRoutingLogsMigration } from "../../../src/app-data-migrations/migrations/remove-old-model-routing-logs/remove-old-model-routing-logs-migration.js";

it("removes only obsolete logs, records failures for retry, preserves unrelated data and is idempotent", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "remove-logs-"));
  const events = path.join(root, "run-events");
  const routing = path.join(root, "model-routing");
  try {
    await fs.mkdir(events);
    await fs.mkdir(routing);
    await fs.writeFile(path.join(events, "events_active.jsonl"), "");
    const keep = ["router-requests_active.jsonl", "model-router-agent.json", "decisions.jsonl", "other"];
    for (const name of [...keep, "decisions_active.jsonl", "proposals_1.jsonl", "switches_2.jsonl"]) {
      await fs.writeFile(path.join(routing, name), "");
    }
    const migration = new RemoveOldModelRoutingLogsMigration(root);
    const unlink = vi.spyOn(fs, "unlink").mockRejectedValueOnce(new Error("locked"));
    expect(await migration.execute()).toMatchObject({ status: "FAILED", summary: { failedCount: 1, migratedCount: 3 } });
    unlink.mockRestore();
    expect(await migration.execute()).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 2 } });
    expect(await fs.readdir(root)).toEqual(["model-routing"]);
    expect((await fs.readdir(routing)).sort()).toEqual(keep.sort());
    expect((await migration.execute()).summary.scannedCount).toBe(0);
  } finally {
    vi.restoreAllMocks();
    await fs.rm(root, { force: true, recursive: true });
  }
});
