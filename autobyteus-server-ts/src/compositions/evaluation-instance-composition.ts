import os from "node:os";
import { fileURLToPath } from "node:url";
import { createAgentOrgRootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { OrgContainerPort } from "../agent-collaboration/domain/org-container-port.js";
import type { RunningAgents } from "../agent-collaboration/running/running-agents.js";
import type { AppConfig } from "../config/app-config.js";
import { relayedNodeSettings } from "../credential-proxy/provider-relays/provider-relay-settings.js";
import { EvaluationInstanceCaller } from "../evaluation-instances/evaluation-instance-caller.js";
import { EvaluationInstanceModelAccess } from "../evaluation-instances/evaluation-instance-model-access.js";
import { EvaluationInstanceRunRecords } from "../evaluation-instances/evaluation-instance-run-records.js";
import { EvaluationInstanceSandbox } from "../evaluation-instances/evaluation-instance-sandbox.js";
import {
  EvaluationInstances, findEvaluationInstances, setEvaluationInstances,
} from "../evaluation-instances/evaluation-instances.js";
import { getCustomLlmProviderStore } from "../llm-management/llm-providers/stores/custom-llm-provider-store.js";
import { embeddedServerVersionFromEnvironment } from "../node-update/node-update-routes.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import type { RootHistory } from "../restart-resume/root-history.js";
import { getRuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import type { WorkspaceManager } from "../workspaces/workspace-manager.js";

/**
 * Composes the node's evaluation instances (autobyteus-927) before any run can start, and removes what an earlier run
 * of this server left. An instance runs the same program and server file as this node.
 */
export const composeEvaluationInstances = async (input: Readonly<{
  appConfig: Pick<AppConfig, "getConfigData" | "getAppDataDir">;
  workspaces: Pick<WorkspaceManager, "listRegisteredWorkspaceRootPaths">;
  running: Pick<RunningAgents, "rootOf" | "isOutsideCollaboration">;
  containers: Pick<OrgContainerPort, "containedInOf">;
  history: Pick<RootHistory, "stateOf">;
}>): Promise<void> => {
  const nodeId = await getNodeIdentityService().getNodeId();
  const vault = getSecretVaultRuntime();
  const program = {
    execPath: process.execPath,
    serverFile: fileURLToPath(new URL("../app.js", import.meta.url)),
    electron: Boolean(process.versions.electron),
  };
  const instances = new EvaluationInstances({
    nodeId: async () => nodeId,
    isRelayed: () => relayedNodeSettings() !== null,
    caller: new EvaluationInstanceCaller({
      liveRootOf: (runId) => input.running.rootOf(runId)?.root ?? null,
      isApplicationAgent: (runId) => input.running.isOutsideCollaboration(runId),
      orgHolding: async (root) => {
        const containedIn = await input.containers.containedInOf(root);
        return containedIn ? createAgentOrgRootExecutionIdentity(containedIn.orgRunId) : null;
      },
      isPresent: async (root) => await input.history.stateOf(root) === "present",
    }),
    modelAccess: new EvaluationInstanceModelAccess({
      keyrings: () => vault.requireOwners().keyrings,
      customProviders: () => getCustomLlmProviderStore().listProviders(),
      customProviderKey: (providerId) =>
        vault.requireService().resolveForUse({ kind: "llmMetadata", providerId, credentialSlot: "apiKey" }),
      accounts: getRuntimeAccounts,
      settings: () => input.appConfig.getConfigData(),
      environment: () => process.env,
    }),
    runRecords: new EvaluationInstanceRunRecords(),
    program,
    appVersion: embeddedServerVersionFromEnvironment(),
    sandbox: new EvaluationInstanceSandbox({
      home: os.homedir(),
      dataFolder: input.appConfig.getAppDataDir(),
      workspaces: () => input.workspaces.listRegisteredWorkspaceRootPaths(),
      program,
    }),
  });
  setEvaluationInstances(instances);
  void instances.sweepAtStart().catch((error: unknown) =>
    console.warn("EVALUATION_INSTANCE_SWEEP_FAILED", { reason: String(error) }));
};

/** The app closes; settles also when an instance does not end, and when none were composed. */
export const closeEvaluationInstances = async (): Promise<void> => {
  const instances = findEvaluationInstances();
  setEvaluationInstances(null);
  await instances?.close();
};
