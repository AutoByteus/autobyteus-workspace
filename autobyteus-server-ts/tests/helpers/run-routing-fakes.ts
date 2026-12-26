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

/** A test where no Stop is noted against a failed turn (autobyteus-959): the Team and Org run services require the owner. */
export const NO_TURN_FAILURE_STOPS = Object.freeze({ record: async (): Promise<void> => undefined });

/** The run list's application visibility in a test with no installed applications: every run is listed, none refused. */
export const NO_APPLICATION_RUN_VISIBILITY = new ApplicationRunVisibility({
  owners: { ownersOfRuns: async () => new Map(), folderOwner: async () => null },
});

/** The agent stream's Continue (autobyteus-83) in a test that sends no `CONTINUE_TURN`: a click would be a defect of the test. */
export const NO_CONTINUE_TURN = Object.freeze({
  run: async (agentRunId: string): Promise<never> => { throw new Error(`No test continues a failed turn of run '${agentRunId}'.`); },
});

/** The Team and Org streams' continuation (autobyteus-83) in a test that sends no `CONTINUE_TURN`. */
export const NO_FAILED_TURN_CONTINUATION = Object.freeze({
  continueTurn: async (input: Readonly<{ target: Readonly<{ agentRunId: string }> }>): Promise<never> => { throw new Error(`No test continues a failed turn of run '${input.target.agentRunId}'.`); },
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
