import fs from "node:fs";
import path from "node:path";
import { providerSecretId } from "autobyteus-ts/secrets/vault/provider-secret-id.js";
import {
  EvaluationInstanceRefusal, type KeyNotCopied, type LoadedDefinition, type StartedEvaluationInstance,
} from "./evaluation-instance-calls.js";
import type { EvaluationInstanceClient } from "./evaluation-instance-client.js";
import type { ModelKeys } from "./evaluation-instance-model-access.js";

/**
 * What a new evaluation instance is given (autobyteus-927): this node's keys and custom providers, and the caller's agent
 * packages, in the order that keeps every key from waiting behind a silent provider.
 */

export type InstanceApi = Pick<EvaluationInstanceClient, "addKey" | "addCustomProvider" | "importPackage" | "definitions">;

export type InstanceContents = Pick<StartedEvaluationInstance, "agents" | "teams" | "keysNotCopied">;

const QWEN_KEYRING: string = providerSecretId("QWEN", "apiKey");
const PACKAGE_FOLDERS = ["agents", "agent-teams"];

const invalidPackage = (reason: string) => new EvaluationInstanceRefusal("EVALUATION_INSTANCE_PACKAGE_INVALID", reason);

const isFolder = (target: string): boolean => {
  try { return fs.statSync(target).isDirectory(); }
  catch { return false; }
};

/** The package folders as the instance will load them; refused before anything is made. */
export const checkedPackages = (folders: readonly string[]): string[] => {
  if (!folders.length) throw invalidPackage("Give at least one agent package folder.");
  return folders.map((folder) => {
    if (!path.isAbsolute(folder)) throw invalidPackage(`'${folder}' is not an absolute path.`);
    if (!isFolder(folder)) throw invalidPackage(`'${folder}' is not a folder.`);
    if (!PACKAGE_FOLDERS.some((name) => isFolder(path.join(folder, name)))) {
      throw invalidPackage(`'${folder}' is not an agent package: it has no 'agents' or 'agent-teams' folder.`);
    }
    return path.resolve(folder);
  });
};

const newSince = (before: readonly LoadedDefinition[], after: readonly LoadedDefinition[]): LoadedDefinition[] => {
  const known = new Set(before.map((definition) => definition.id));
  return after.filter((definition) => !known.has(definition.id));
};

/** Why the instance did not take a key: its reason, or that no answer came. */
const reasonOf = (work: Promise<string | null>): Promise<string | null> => work.catch((error: unknown) =>
  (error as Error)?.name === "TimeoutError" ? "Not confirmed in time; the key may work." : "The instance did not answer.");

/**
 * Puts the keys in and loads the packages. The instance's Key Vault makes one change after another and asks Qwen inside
 * its turn, so a key that asks a provider comes after the packages and waits behind no other.
 */
export const fillInstance = async (input: Readonly<{
  api: InstanceApi;
  read: ModelKeys;
  packages: readonly string[];
  /** When the whole start has to be done (epoch ms). */
  deadline: number;
  keyAnswerMs: number;
  /** Throws once the start is given up, so nothing more is put into a removed instance. */
  assertStarting: () => void;
}>): Promise<InstanceContents> => {
  const { api, read, assertStarting } = input;
  const notCopied: KeyNotCopied[] = [...read.notCopied];
  const left = () => Math.max(1, input.deadline - Date.now());
  const keyLimit = () => Math.min(input.keyAnswerMs, left());
  const add = async (key: ModelKeys["keys"][number]) => {
    const reason = await reasonOf(api.addKey(key.keyring, {
      label: key.label, value: key.value.revealToTrustedConsumer(), baseUrl: key.baseUrl, servingConfig: key.servingConfig,
    }, keyLimit()));
    if (reason) notCopied.push({ key: key.name, reason });
  };

  for (const key of read.keys.filter(({ keyring }) => keyring !== QWEN_KEYRING)) {
    assertStarting();
    await add(key);
  }

  const before = await api.definitions(left());
  for (const folder of input.packages) {
    assertStarting();
    await api.importPackage(folder, left()).catch((error: unknown) => {
      if ((error as Error)?.name === "TimeoutError") throw error;
      throw invalidPackage(`'${folder}' can't be loaded: ${(error as Error)?.message ?? String(error)}`);
    });
  }
  const after = await api.definitions(left());

  await Promise.all([
    ...read.keys.filter(({ keyring }) => keyring === QWEN_KEYRING).map(add),
    ...read.providers.map(async (provider) => {
      const reason = await reasonOf(api.addCustomProvider(
        { name: provider.name, baseUrl: provider.baseUrl, apiKey: provider.apiKey.revealToTrustedConsumer() }, keyLimit()));
      if (reason) notCopied.push({ key: provider.name, reason });
    }),
  ]);

  return {
    agents: newSince(before.agents, after.agents),
    teams: newSince(before.teams, after.teams),
    ...(notCopied.length ? { keysNotCopied: notCopied } : {}),
  };
};
