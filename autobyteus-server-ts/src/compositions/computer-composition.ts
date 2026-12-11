import { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import type { RemoteCollaborationServices } from "../remote-collaboration/remote-collaboration-services.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { ComputerDocker } from "../computers/computer-docker.js";
import { ComputerEngine } from "../computers/computer-engine.js";
import { ComputerEngineRole } from "../computers/computer-engine-role.js";
import { engineHostFolders } from "../computers/computer-folders.js";
import { computerNodeImage, plainComputerImage } from "../computers/computer-images.js";
import { ComputerManager } from "../computers/computer-manager.js";
import { ComputerPairing } from "../computers/computer-pairing.js";
import { bindProcessComputerManager } from "../computers/computer-process-binding.js";
import { ComputerReadiness } from "../computers/computer-readiness.js";
import { ComputerRecordsStore } from "../computers/computer-records-store.js";

/** The test vault setting a computer's folders may never contain (TESTING.md). */
const TEST_VAULT_SETTING = "AUTOBYTEUS_TEST_VAULT";

/**
 * autobyteus-739: the studio's computers, composed after remote collaboration (a computer with AutoByteus pairs as a
 * peer) and bound for the computer tools before the server serves. The sweeps start with `manager.start()`, which the
 * Studio composition root calls once the application side listens (autobyteus-752, DS-009); the release unbinds the
 * tools and stops the idle sweep. autobyteus-770: computers run in the Computer Engine, the extension that provides the
 * role `computer-engine`; before its server part stops (Off, Update, Remove) every computer goes (DS-004).
 */
export const composeComputers = (input: Readonly<{
  appDataDir: string;
  remote: Pick<RemoteCollaborationServices, "peers" | "pairing" | "discovery">;
  /** This node's relay offer for a new computer's node (the credential proxy's, DEC-109). */
  relayOffer: () => Promise<Readonly<Record<string, string>>>;
  /** The node's extensions: the Computer Engine's provider, and the notice, awaited, that its server part is about to stop. */
  extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "roleUnavailableHere" | "onStopping">;
}>): Readonly<{ manager: ComputerManager; release: () => void }> => {
  const docker = new ComputerDocker();
  const read = (key: string) => appConfigProvider.config.get(key);
  const plainImage = plainComputerImage();
  const hostNodeId = () => getNodeIdentityService().getNodeId();
  const engine = new ComputerEngine({
    role: new ComputerEngineRole(input.extensions), docker, hostFolders: () => engineHostFolders(input.appDataDir), hostNodeId,
  });
  const manager = new ComputerManager({
    docker,
    engine,
    readiness: new ComputerReadiness({ docker }),
    records: new ComputerRecordsStore(input.appDataDir),
    pairing: new ComputerPairing({
      docker, pairing: input.remote.pairing, discovery: input.remote.discovery,
      hostNodeId,
    }),
    peers: input.remote.peers,
    hostNodeId,
    relayOffer: input.relayOffer,
    images: { plain: () => plainImage, node: () => computerNodeImage(read) },
    appDataDir: input.appDataDir,
    testVault: read(TEST_VAULT_SETTING)?.trim() || null,
    // autobyteus-752 SR-005: a team member's run is activated and terminated through the same manager as an agent run
    // (its team's termination ends every member), so one check covers both.
    isRunActive: (runId) => AgentRunManager.getInstance().hasActiveRun(runId),
  });
  bindProcessComputerManager(manager);
  const stopListening = input.extensions.onStopping(({ provides }) => (provides === "computer-engine" ? manager.engineStopping() : undefined));
  return Object.freeze({
    manager,
    release: () => {
      stopListening();
      manager.close();
      bindProcessComputerManager(null);
    },
  });
};
