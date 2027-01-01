import { describe, expect, it, vi } from "vitest";
import path from "node:path";
import { LocalApplicationInstall } from "../../../src/application-packages/services/local-application-install.js";

const request = { folder: path.resolve("built package") };
const ready = { readiness: () => ({ state: "ready" as const }) };

describe("local folder install", () => {
  it("accepts only a request for one absolute folder", async () => {
    const installOrReloadFolder = vi.fn();
    const local = new LocalApplicationInstall({ installOrReloadFolder }, ready);
    for (const bad of [null, [], {}, "app", { folder: "app" }, { ...request, replace: true }]) {
      await expect(local.install(bad)).resolves.toMatchObject({ error: "REFUSED" });
    }
    expect(installOrReloadFolder).not.toHaveBeenCalled();
  });

  it("distinguishes starting from unavailable before any change", async () => {
    const commands = { installOrReloadFolder: vi.fn() };
    const starting = new LocalApplicationInstall(commands, { readiness: () => ({ state: "starting" }) });
    const held = new LocalApplicationInstall(commands, { readiness: () => ({ state: "unavailable", reason: "Held" }) });
    await expect(starting.install(request)).resolves.toEqual({ error: "STARTING" });
    await expect(held.install(request)).resolves.toEqual({ error: "REFUSED", message: "Held" });
    expect(commands.installOrReloadFolder).not.toHaveBeenCalled();
  });

  it("distinguishes a committed problem from a refusal and reports the original failure", async () => {
    const installOrReloadFolder = vi.fn();
    const local = new LocalApplicationInstall({ installOrReloadFolder }, ready);
    for (const done of ["installed", "reloaded"]) {
      for (const problem of [null, "Unknown tool"]) {
        installOrReloadFolder.mockResolvedValueOnce({ done, problem });
        await expect(local.install(request)).resolves.toEqual({ state: done, problem });
        expect(installOrReloadFolder).toHaveBeenLastCalledWith(request.folder);
      }
    }
    for (const error of [new Error("Busy"), new AggregateError([new Error("Busy")], "Rollback failed")]) {
      installOrReloadFolder.mockRejectedValueOnce(error);
      await expect(local.install(request)).resolves.toEqual({ error: "REFUSED", message: "Busy" });
    }
  });
});
