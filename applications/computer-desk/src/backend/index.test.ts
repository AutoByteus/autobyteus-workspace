import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ApplicationAgentBinding,
  ApplicationExecutionEventEnvelope,
  ApplicationHandlerContext,
} from "@autobyteus/application-backend-sdk";
import { createTestHandlerContext } from "@autobyteus/application-backend-sdk/testing";
import backend from "./index.js";

let rootPath: string;
const storageAt = (root: string): ApplicationHandlerContext["storage"] => ({
  rootPath: root,
  runtimePath: path.join(root, "runtime"),
  logsPath: path.join(root, "logs"),
  appDatabasePath: path.join(root, "app.sqlite"),
  appDatabaseUrl: `file:${path.join(root, "app.sqlite")}`,
  assetsPath: null,
});

const computerReady = (eventId: string, computerId: string): ApplicationExecutionEventEnvelope => ({
  event: {
    eventId,
    journalSequence: 1,
    applicationId: "test-application",
    family: "COMPUTER_READY",
    publishedAt: "2026-12-12T10:00:00.000Z",
    binding: {} as ApplicationAgentBinding,
    producer: null,
    payload: { computerId, kind: "plain" },
  },
  delivery: { semantics: "AT_LEAST_ONCE", attemptNumber: 1, dispatchedAt: "2026-12-12T10:00:01.000Z" },
});

beforeEach(async () => {
  rootPath = await mkdtemp(path.join(os.tmpdir(), "computer-desk-test-"));
});
afterEach(async () => {
  await rm(rootPath, { recursive: true, force: true });
});

describe("computer desk backend", () => {
  it("records a computer event once, tells the page, and lists it", async () => {
    const publishNotification = vi.fn(async () => undefined);
    const context = createTestHandlerContext({ storage: storageAt(rootPath), publishNotification });

    await backend.eventHandlers.computerReady(computerReady("event-1", "computer-1"), context);
    // Events are delivered at least once: the repeat is not recorded or announced again.
    await backend.eventHandlers.computerReady(computerReady("event-1", "computer-1"), context);

    expect(publishNotification).toHaveBeenCalledTimes(1);
    expect(publishNotification).toHaveBeenCalledWith("computers.changed", { computerId: "computer-1" });
    await expect(backend.queries.computerEvents(undefined, context)).resolves.toEqual([{
      eventId: "event-1",
      type: "ready",
      computerId: "computer-1",
      kind: "plain",
      reason: null,
      agentRunId: null,
      publishedAt: "2026-12-12T10:00:00.000Z",
    }]);
  });

  it("removes the computer the page names", async () => {
    const remove = vi.fn(async () => undefined);
    const context = createTestHandlerContext({ computers: { list: async () => [], remove } });

    await expect(backend.commands.removeComputer({ computerId: " computer-2 " }, context))
      .resolves.toEqual({ removed: true });
    expect(remove).toHaveBeenCalledWith("computer-2");
  });

  it("refuses a prompt without text before it reaches the agent", async () => {
    await expect(backend.commands.ask({ text: "  " }, createTestHandlerContext())).rejects.toThrow("text is required.");
  });
});
