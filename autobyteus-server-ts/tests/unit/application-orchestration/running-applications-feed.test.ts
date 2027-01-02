import type { ApplicationEngineStatus } from "@autobyteus/application-sdk-contracts";
import { describe, expect, it } from "vitest";
import {
  RunningApplicationsFeed,
  type RunningApplicationsMessage,
} from "../../../src/application-orchestration/services/running-applications-feed.js";

const status = (applicationId: string, state: ApplicationEngineStatus["state"]): ApplicationEngineStatus =>
  ({ applicationId, state, ready: state === "ready" } as ApplicationEngineStatus);

const harness = (initial: ApplicationEngineStatus[]) => {
  const statuses = new Map(initial.map((item) => [item.applicationId, item]));
  const working = new Map<string, number>();
  const stopped: string[] = [];
  let storageReady = true;
  let onStatus: () => void = () => undefined;
  let onWorking: (applicationId: string) => void = () => undefined;
  let revision = 0;
  let changed = () => {};
  const feed = new RunningApplicationsFeed({
    catalog: {
      catalogRevision: () => revision,
      onCatalogChanged: (listener) => { changed = listener; return () => {}; },
    },
    controller: {
      listStatuses: () => [...statuses.values()],
      onStatusChanged: (listener) => { onStatus = () => listener("x"); return () => undefined; },
    },
    observer: {
      countWorkingBindings: (applicationId) => working.get(applicationId) ?? 0,
      onWorkingChanged: (listener) => { onWorking = listener; return () => undefined; },
    },
    stopMarks: { list: () => [...stopped] },
    isStorageReady: () => storageReady,
  });
  return {
    feed,
    install: () => { revision++; changed(); },
    setStatus: (item: ApplicationEngineStatus) => { statuses.set(item.applicationId, item); onStatus(); },
    setWorking: (applicationId: string, count: number) => { working.set(applicationId, count); onWorking(applicationId); },
    markStopped: (applicationId: string) => { stopped.push(applicationId); onStatus(); },
    holdStorage: () => { storageReady = false; onStatus(); },
  };
};

describe("RunningApplicationsFeed (record F, autobyteus-732)", () => {
  it("publishes a catalog change even with no engines running", () => {
    const { feed, install } = harness([]);
    const revisions: number[] = [];
    feed.subscribe(message => revisions.push(message.payload.installedApplicationsRevision));
    install();
    expect(revisions).toEqual([0, 1]);
  });

  it("lists starting, running and stopping apps by id with their working agents; stopped and failed apps are not listed", () => {
    const { feed, setWorking } = harness([
      status("b-app", "ready"),
      status("a-app", "starting_worker"),
      status("c-app", "preparing_storage"),
      status("d-app", "stopping"),
      status("e-app", "stopped"),
      status("f-app", "failed"),
    ]);
    setWorking("b-app", 2);

    expect(feed.current()).toEqual({
      type: "RUNNING_APPLICATIONS",
      payload: {
        applications: [
          { applicationId: "a-app", state: "STARTING", workingAgentCount: 0, agentActivityRevision: 0 },
          { applicationId: "b-app", state: "RUNNING", workingAgentCount: 2, agentActivityRevision: 0 },
          { applicationId: "c-app", state: "STARTING", workingAgentCount: 0, agentActivityRevision: 0 },
          { applicationId: "d-app", state: "STOPPING", workingAgentCount: 0, agentActivityRevision: 0 },
        ],
        stoppedApplicationIds: [],
        installedApplicationsRevision: 0,
        nodeInstanceId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      },
    });
  });

  it("sends the current list on subscribe, then each changed one once, until unsubscribed", () => {
    const { feed, setStatus, setWorking, markStopped } = harness([status("app", "starting_worker")]);
    const received: RunningApplicationsMessage[] = [];
    const unsubscribe = feed.subscribe((message) => received.push(message));

    setStatus(status("app", "ready"));
    setStatus(status("app", "ready"));
    setWorking("app", 1);
    setWorking("app", 1);
    setStatus(status("app", "stopped"));
    markStopped("app");
    unsubscribe();
    setStatus(status("app", "ready"));

    const nodeInstanceId = received[0]!.payload.nodeInstanceId;
    expect(received.map((message) => message.payload)).toEqual([
      { applications: [{ applicationId: "app", state: "STARTING", workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId },
      { applications: [{ applicationId: "app", state: "RUNNING", workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId },
      { applications: [{ applicationId: "app", state: "RUNNING", workingAgentCount: 1, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId },
      { applications: [], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId },
      { applications: [], stoppedApplicationIds: ["app"], installedApplicationsRevision: 0, nodeInstanceId },
    ]);
  });

  it("changes an app's Agent activity revision when one of its bindings is deleted, and sends it (autobyteus-80 UC-002)", () => {
    const { feed } = harness([status("app", "ready"), status("other-app", "ready")]);
    const received: RunningApplicationsMessage[] = [];
    feed.subscribe((message) => received.push(message));

    feed.agentActivityChanged("app");
    feed.agentActivityChanged("app");

    expect(received.map((message) => message.payload.applications.map((item) => item.agentActivityRevision))).toEqual([
      [0, 0], [1, 0], [2, 0]]);
  });

  it("lists no app while application storage is held, and still sends the user's stop marks", () => {
    const { feed, markStopped, holdStorage } = harness([status("app", "ready")]);
    markStopped("other-app");
    holdStorage();

    expect(feed.current().payload).toMatchObject({ applications: [], stoppedApplicationIds: ["other-app"] });
  });

  it("keeps sending to the other connections when one listener throws", () => {
    const { feed, setStatus } = harness([status("app", "starting_worker")]);
    const received: string[] = [];
    feed.subscribe((message) => { if (message.payload.applications[0]?.state === "RUNNING") throw new Error("closed"); });
    feed.subscribe((message) => received.push(message.payload.applications[0]?.state ?? "none"));

    setStatus(status("app", "ready"));

    expect(received).toEqual(["STARTING", "RUNNING"]);
  });

  it("autobyteus-781 sends one node instance ID for the feed's life; a feed built at a later start has another", () => {
    const first = harness([status("app", "ready")]);
    const received: string[] = [];
    first.feed.subscribe((message) => received.push(message.payload.nodeInstanceId));
    first.setStatus(status("app", "stopping"));
    expect(received).toHaveLength(2);
    expect(new Set(received).size).toBe(1);
    expect(harness([]).feed.current().payload.nodeInstanceId).not.toBe(received[0]);
  });
});
