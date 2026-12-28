/**
 * `ctx.computers` of the Computer Engine's server part (contract 10, autobyteus-961), over the real `ComputerManager`: each
 * call is the manager's, for the run that called the tool; its answers go back as they are; every error has a code.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { computersContextOf } from "../../../src/compositions/computer-composition.js";
import { APP_RUN, CALLER, OTHER, harness as harnessIn, plain } from "./computer-manager-harness.js";

let root = "";
const harness = () => harnessIn(fs.realpathSync(root));
const codeAndMessage = async (call: Promise<unknown>): Promise<unknown[]> => {
  const error = await call.then(() => null, (caught: unknown) => caught) as { code?: unknown; message?: unknown } | null;
  return [error?.code, error?.message];
};

beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-context-")); });
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

describe("computersContextOf", () => {
  it("creates, lists, runs and destroys a temporary computer for the run that called", async () => {
    const h = harness();
    const computers = computersContextOf(h.manager);
    const created = await computers.create(CALLER.runId, plain()) as { computerId: string };
    expect(created).toEqual({ computerId: created.computerId, name: null, workspaceFolder: expect.any(String), sharedFolders: [], node: null });
    expect(await computers.runIn(CALLER.runId, { computerId: created.computerId }, ["echo", "hi"], null))
      .toMatchObject({ exitCode: 0, stdout: "ok\n", timedOut: false });
    expect(await computers.list(CALLER.runId)).toMatchObject({ computers: [{ computerId: created.computerId }] });
    expect(await computers.list(OTHER.runId)).toEqual({ computers: [] });
    expect(await computers.destroy(CALLER.runId, created.computerId)).toEqual({ removed: true, foldersKept: true });
    expect(h.removed).toEqual([created.computerId]);
  });

  it("keeps a named computer, stops it by its name and leaves its deletion to the user", async () => {
    const h = harness();
    const computers = computersContextOf(h.manager);
    const created = await computers.create(CALLER.runId, { name: "Books", sharedFolders: [], autobyteus: null }) as { computerId: string };
    expect(await computers.runIn(CALLER.runId, { computerName: "Books" }, ["true"], 5)).toMatchObject({ exitCode: 0 });
    expect(await computers.stop(CALLER.runId, { computerName: "Books" })).toMatchObject({ computerId: created.computerId, name: "Books" });
    expect(await codeAndMessage(computers.destroy(CALLER.runId, created.computerId)))
      .toEqual(["COMPUTER_NOT_YOURS", "Books is the user's computer: only the user deletes it."]);
    expect(await h.recordOf(created.computerId)).toMatchObject({ owner: { kind: "user", name: "Books" } });
  });

  it("keeps a refusal's code and message: another run's computer, and an application's run", async () => {
    const h = harness();
    const computers = computersContextOf(h.manager);
    const created = await computers.create(CALLER.runId, plain()) as { computerId: string };
    expect(await codeAndMessage(computers.runIn(OTHER.runId, { computerId: created.computerId }, ["true"], null)))
      .toEqual(["COMPUTER_NOT_YOURS", `Computer ${created.computerId} was created by another run.`]);
    expect(await codeAndMessage(computers.create(APP_RUN.runId, { name: "Books", sharedFolders: [], autobyteus: null })))
      .toEqual(["COMPUTER_NOT_YOURS", "An application's agents create only temporary computers: leave out name."]);
    await computers.create(CALLER.runId, { name: "Books", sharedFolders: [], autobyteus: null });
    expect(await codeAndMessage(computers.runIn(APP_RUN.runId, { computerName: "Books" }, ["true"], null)))
      .toEqual(["COMPUTER_NOT_YOURS", "Books is the user's computer: an application's agents do not use it."]);
  });

  it("names every other error COMPUTER_TOOL_FAILED, with its message", async () => {
    const failure = new Error("The engine's disk is full.");
    const fail = async (): Promise<never> => { throw failure; };
    const computers = computersContextOf({
      create: fail, runIn: fail, stopIn: fail, destroy: fail, listUsable: async () => { throw "not an Error"; },
    });
    for (const call of [
      computers.create("run-1", plain()), computers.runIn("run-1", { computerId: "cmp_1" }, ["true"], null),
      computers.stop("run-1", { computerId: "cmp_1" }), computers.destroy("run-1", "cmp_1"),
    ]) {
      expect(await codeAndMessage(call)).toEqual(["COMPUTER_TOOL_FAILED", "The engine's disk is full."]);
    }
    expect(await codeAndMessage(computers.list("run-1"))).toEqual(["COMPUTER_TOOL_FAILED", "not an Error"]);
    // The manager's own error stays as it was; the coded one carries it as its cause.
    expect(failure).not.toHaveProperty("code");
  });
});
