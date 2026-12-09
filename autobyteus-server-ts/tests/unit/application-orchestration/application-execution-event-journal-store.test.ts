import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApplicationExecutionEventJournalEvent } from "../../../src/application-orchestration/domain/models.js";
import {
  ApplicationExecutionEventJournalStore,
  deleteLaunchRequestJournalEvents,
} from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import type { ApplicationPlatformStateStore } from "../../../src/application-storage/stores/application-platform-state-store.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APPLICATION_ID = "local-package::journal-delete";

const eventOf = (eventId: string, launchRequestId: string): Omit<ApplicationExecutionEventJournalEvent, "journalSequence"> => ({
  eventId,
  applicationId: APPLICATION_ID,
  family: "RUN_STARTED",
  publishedAt: "2026-12-09T09:00:00.000Z",
  binding: {
    bindingId: `binding-of-${launchRequestId}`,
    applicationId: APPLICATION_ID,
    launchRequestId,
    status: "ATTACHED",
    executionResourceRef: { source: "bundle", kind: "AGENT", localId: "researcher" },
    runtime: { subject: "AGENT_RUN", agentRunId: `run-of-${launchRequestId}`, definitionId: "researcher-definition", members: [] },
    createdAt: "2026-12-09T09:00:00.000Z",
    updatedAt: "2026-12-09T09:00:00.000Z",
    terminatedAt: null,
    lastErrorMessage: null,
  },
  producer: null,
  payload: {},
});

describe("ApplicationExecutionEventJournalStore: deleting one launch request's events (autobyteus-80 UC-002)", () => {
  let tempRoot: string;
  let platformStateStore: ApplicationPlatformStateStore;
  let journal: ApplicationExecutionEventJournalStore;
  let databasePath: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-journal-delete-"));
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: {
        getApplicationById: async (applicationId: string) => (
          applicationId === APPLICATION_ID ? { id: applicationId, localApplicationId: "journal-delete" } : null
        ),
      } as never,
    });
    platformStateStore = storage.platformStateStore;
    journal = new ApplicationExecutionEventJournalStore({ platformStateStore });
    databasePath = storage.layoutOf(APPLICATION_ID).platformDatabasePath;
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const journalRows = (): Array<{ event_id: string; launch_request_id: string }> => {
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try {
      return db.prepare("SELECT event_id, launch_request_id FROM __autobyteus_execution_event_journal ORDER BY event_id")
        .all() as Array<{ event_id: string; launch_request_id: string }>;
    } finally {
      db.close();
    }
  };

  const hasJournalTable = (): boolean => {
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try {
      return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_execution_event_journal'").get());
    } finally {
      db.close();
    }
  };

  it("does nothing, and creates no journal, before the application's first event", async () => {
    await platformStateStore.withTransaction(APPLICATION_ID, (db) => deleteLaunchRequestJournalEvents(db, "launch-1"));

    expect(hasJournalTable()).toBe(false);
  });

  it("deletes only that launch request's events, inside the caller's transaction", async () => {
    await journal.appendEventAwaitable(APPLICATION_ID, eventOf("event-1", "launch-1"));
    await journal.appendEventAwaitable(APPLICATION_ID, eventOf("event-2", "launch-1"));
    await journal.appendEventAwaitable(APPLICATION_ID, eventOf("event-3", "launch-2"));

    // The caller's transaction fails after the delete: nothing is deleted.
    await expect(platformStateStore.withTransaction(APPLICATION_ID, (db) => {
      deleteLaunchRequestJournalEvents(db, "launch-1");
      throw new Error("the binding delete failed");
    })).rejects.toThrow("the binding delete failed");
    expect(journalRows().map((row) => row.event_id)).toEqual(["event-1", "event-2", "event-3"]);

    await platformStateStore.withTransaction(APPLICATION_ID, (db) => deleteLaunchRequestJournalEvents(db, "launch-1"));
    await platformStateStore.withTransaction(APPLICATION_ID, (db) => deleteLaunchRequestJournalEvents(db, "launch-1"));

    expect(journalRows()).toEqual([{ event_id: "event-3", launch_request_id: "launch-2" }]);
  });
});
