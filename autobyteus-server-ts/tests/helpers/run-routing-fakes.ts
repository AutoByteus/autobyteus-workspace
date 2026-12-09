import type { PeerRunOf } from "../../src/agent-collaboration/execution/remote/peer-runs.js";
import type { ApplicationRunOf } from "../../src/runtime-management/domain/application-owned-run.js";
import type { StandaloneRunCommandPort, StandaloneRunLifecyclePort } from "../../src/agent-execution/services/standalone-run-ports.js";
import { ApplicationRunVisibility } from "../../src/run-history/services/application-run-visibility.js";

/** A test with no peer nodes: no run is a peer's (autobyteus-80 SR-006: the run services require the port). */
export const NO_PEER_RUNS: PeerRunOf = () => null;

/** A test with no installed applications: no run is an application's (autobyteus-80 SR-006). */
export const NO_APPLICATION_RUNS: ApplicationRunOf = async () => null;

/** The routing ports of a run service in a test with no peers and no applications. */
export const NO_ROUTED_RUNS = Object.freeze({ peerRunOf: NO_PEER_RUNS, applicationRunOf: NO_APPLICATION_RUNS });

/** The run list's application visibility in a test with no installed applications: every run is listed, none refused. */
export const NO_APPLICATION_RUN_VISIBILITY = new ApplicationRunVisibility({
  owners: { ownersOfRuns: async () => new Map(), folderOwner: async () => null },
});

/** The standalone runs of a test with no eligible runs: every answer is "not eligible". */
export const NO_ELIGIBLE_STANDALONE_RUNS: StandaloneRunLifecyclePort & StandaloneRunCommandPort = Object.freeze({
  resolveRootAndEnsureAgent: async () => null,
  stopRoot: async () => null,
  stopRootForTaskClosure: async () => null,
  refreshInheritedLaunch: async () => undefined,
  inputRefusal: async () => null,
  postUserMessage: async () => null,
});

/** A host's late application host before any application is installed (autobyteus-80 AR-013). */
export const NO_APPLICATION_HOST = Object.freeze({ applicationRunOf: NO_APPLICATION_RUNS, runVisibility: NO_APPLICATION_RUN_VISIBILITY });

/** `RunningAgents`' collaboration rule in a test with no applications: no live run is an application's (autobyteus-80 UC-017). */
export const NO_APPLICATION_RUNS_RUNNING = Object.freeze({ isOutsideCollaboration: (_agentRunId: string) => false });

/** The run history's removal of an application's runs, in a test where no application deletes one (autobyteus-80 UC-002). */
export const NO_APPLICATION_RUN_REMOVAL = Object.freeze({
  deleteApplicationRun: async (runId: string): Promise<never> => { throw new Error(`No application deletes run '${runId}' in this test.`); },
  deleteApplicationTeamRun: async (teamRunId: string): Promise<never> => {
    throw new Error(`No application deletes team run '${teamRunId}' in this test.`);
  },
});
