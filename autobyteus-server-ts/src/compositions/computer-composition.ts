import { testVaultAccessKeyPath } from "autobyteus-ts/secrets/test-shared-vault.js";
import path from "node:path";
import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import type { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import type { RemoteCollaborationServices } from "../remote-collaboration/remote-collaboration-services.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import type { ComputersContext } from "../extensions/server-parts/server-part-host.js";
import { getAgentRunHistoryCatalogService } from "../run-history/services/agent-run-history-catalog-service.js";
import { ComputerDocker } from "../computers/computer-docker.js";
import { ComputerEngine } from "../computers/computer-engine.js";
import { ComputerEngineRole } from "../computers/computer-engine-role.js";
import { computerNodeImage, plainComputerImage } from "../computers/computer-images.js";
import { ComputerManager } from "../computers/computer-manager.js";
import { ComputerPairing } from "../computers/computer-pairing.js";
import { bindProcessComputerManager } from "../computers/computer-process-binding.js";
import { ComputerRefusal } from "../computers/computer-refusal.js";
import type { CreateComputerInput } from "../computers/computer-calls.js";
import { ComputerReadiness } from "../computers/computer-readiness.js";
import { ComputerRecordsStore } from "../computers/computer-records-store.js";
import type { RunLabels } from "../computers/computer-views.js";
import { SharedFolders } from "../computers/shared-folders.js";
import { SharedFoldersStore } from "../computers/shared-folders-store.js";

const ENGINE_ROLE = "computer-engine";

/** Every error of a `ctx.computers` call has a code: a refusal its own; only the node knows what a refusal is. */
const coded = async <T>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ComputerRefusal) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw Object.assign(new Error(message, { cause: error }), { code: "COMPUTER_TOOL_FAILED" });
  }
};

/**
 * `ctx.computers` of the Computer Engine's server part (contract 10): the manager's calls of an agent, for the run that
 * called the tool. The extension has checked what its declarations cannot say; the manager decides everything else.
 */
export const computersContextOf = (
  manager: Pick<ComputerManager, "create" | "runIn" | "stopIn" | "destroy" | "listUsable">,
): ComputersContext => {
  const caller = (runId: string) => ({ kind: "run" as const, runId });
  return Object.freeze<ComputersContext>({
    // The contract's input is the manager's: a computer with a name comes without `autobyteus`.
    create: (runId, input) => coded(() => manager.create(caller(runId), input as CreateComputerInput)),
    runIn: (runId, computer, argv, timeoutSeconds) => coded(() => manager.runIn(caller(runId), computer, argv, timeoutSeconds)),
    stop: (runId, computer) => coded(() => manager.stopIn(caller(runId), computer)),
    destroy: (runId, computerId) => coded(() => manager.destroy(caller(runId), computerId)),
    list: (runId) => coded(() => manager.listUsable(caller(runId))),
  });
};

/**
 * autobyteus-739: the studio's computers, composed after remote collaboration (a computer with AutoByteus pairs as a
 * peer) and bound for the computer tools before the server serves. The sweeps start with `manager.start()`, which the
 * Studio composition root calls once the application side listens (autobyteus-752, DS-009); the release unbinds the
 * tools and stops the idle sweep. autobyteus-770: computers run in the Computer Engine, the extension that provides the
 * role `computer-engine`; before its server part stops (Off, Update, Remove) the computers stop (DS-016).
 *
 * autobyteus-808: construction order is the only two-way need between the Shared folders list and the computers: the
 * engine gets the list's folders as a function, `SharedFolders` reads the engine's applied set, the manager resolves
 * through `SharedFolders`, and a folder leaving the list reaches the manager through `SharedFolders.onRemoved`. The
 * engine's successful Remove forgets the kept computers (`onRemoved`, DS-016b). The application run lookup is built
 * once by the Studio and passed in (A-13); the run catalog labels temporary computers (A-12).
 */
export const composeComputers = (input: Readonly<{
  appDataDir: string;
  remote: Pick<RemoteCollaborationServices, "peers" | "pairing" | "discovery">;
  /** This node's relay offer for a new computer's node (the credential proxy's, DEC-109). */
  relayOffer: () => Promise<Readonly<Record<string, string>>>;
  /** The node's extensions: the Computer Engine's provider, the notice that its server part is about to stop, and its Remove. */
  extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "roleUnavailableHere" | "onStopping" | "onRemoved">;
  /** Which application's binding owns a run (the Studio's one lookup). */
  runLookup: Pick<ApplicationRunLookupStore, "getLookupByRunId">;
  /** An application's name, or `null` when it is not installed. */
  applicationName: (applicationId: string) => Promise<string | null>;
}>): Readonly<{ manager: ComputerManager; context: ComputersContext; sharedFolders: SharedFolders; release: () => void }> => {
  const docker = new ComputerDocker();
  const read = (key: string) => appConfigProvider.config.get(key);
  const plainImage = plainComputerImage();
  const hostNodeId = () => getNodeIdentityService().getNodeId();
  const testCredentialsDir = path.dirname(testVaultAccessKeyPath());
  const places = Object.freeze({ appDataDir: input.appDataDir, testCredentialsDir });
  let sharedFolders: SharedFolders | null = null;
  const engine = new ComputerEngine({
    role: new ComputerEngineRole(input.extensions), docker, hostNodeId,
    hostFolders: () => sharedFolders!.hostFolders(),
  });
  sharedFolders = new SharedFolders({
    store: new SharedFoldersStore(input.appDataDir), engine, places,
    sharedRootFromHost: process.env.AUTOBYTEUS_SHARED_ROOT_FROM_HOST === "1",
  });
  const runLabelsOf = async (runId: string): Promise<RunLabels> => {
    const row = await getAgentRunHistoryCatalogService().getCatalogRow(runId).catch(() => null);
    const lookup = input.runLookup.getLookupByRunId(runId);
    const name = lookup ? await input.applicationName(lookup.applicationId).catch(() => null) : null;
    return Object.freeze({
      agentName: row?.agentName ?? null,
      conversation: row?.summary || null,
      application: lookup ? Object.freeze({ applicationId: lookup.applicationId, name: name ?? lookup.applicationId }) : null,
    });
  };
  const manager = new ComputerManager({
    docker,
    engine,
    readiness: new ComputerReadiness({ docker }),
    records: new ComputerRecordsStore(input.appDataDir),
    pairing: new ComputerPairing({ docker, pairing: input.remote.pairing, discovery: input.remote.discovery, hostNodeId }),
    peers: input.remote.peers,
    sharedFolders,
    hostNodeId,
    relayOffer: input.relayOffer,
    images: { plain: () => plainImage, node: () => computerNodeImage(read) },
    appDataDir: input.appDataDir,
    testCredentialsDir,
    // autobyteus-752 SR-005: a team member's run is activated and terminated through the same manager as an agent run
    // (its team's termination ends every member), so one check covers both.
    isRunActive: (runId) => AgentRunManager.getInstance().hasActiveRun(runId),
    isApplicationRun: (runId) => input.runLookup.getLookupByRunId(runId) !== null,
    runLabelsOf,
  });
  bindProcessComputerManager(manager);
  const stopForgetting = sharedFolders.onRemoved(manager.forgetFolder);
  const stopListening = input.extensions.onStopping(({ provides }) => (provides === ENGINE_ROLE ? manager.engineStopping() : undefined));
  const stopRemoved = input.extensions.onRemoved(({ description }) => {
    if (description.provides === ENGINE_ROLE) void manager.engineRemoved();
  });
  return Object.freeze({
    manager,
    context: computersContextOf(manager),
    sharedFolders,
    release: () => {
      stopRemoved();
      stopListening();
      stopForgetting();
      manager.close();
      bindProcessComputerManager(null);
    },
  });
};
