import { accountForRead, usesLocalAccounts } from "../runtime-management/agent-runtimes/runtime-read-account.js";
import { getRuntimeAccounts, type RuntimeAccountEnvironment } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { modelSettingsView } from "../llm-management/services/model-config-schema-validation.js";
import os from "node:os";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { ModelInfo } from "autobyteus-ts/llm/models.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import type { ModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import type { LlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import type { ProviderCredentialSetting } from "../llm-management/llm-providers/domain/models.js";
import type { ProviderUsageReading } from "../llm-management/provider-usage/provider-usage-reader.js";
import type { ProviderUsageReaders } from "../llm-management/provider-usage/provider-usage-readers.js";
import { isDeadlineExceeded, MODEL_LIST_READ_MS, raceDeadline, timeLeft } from "../runtime-management/read-deadline.js";
import { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { AgentRuntimeSignInReader } from "../runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { AgentRuntimeStrategy } from "../runtime-management/agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind } from "../runtime-management/agent-runtimes/agent-runtime-types.js";
import type {
  AccountsReport, AutoByteusEntry, AutoByteusProviderEntry, AvailableAgentRuntimesReport, AvailableModel,
  ExternalAgentRuntimeEntry, NodeAccountsReading, NodeRuntimesReading, UnknownText,
} from "./available-agent-runtimes-report.js";
import { resolveLimitCoverage } from "./usage-limit-model-matching.js";
import type { RuntimeUsageLimit } from "../runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";
import { readAccountLimits, readAccountSignIn, type AccountReadSources } from "./runtime-account-read.js";
import { failureText, runStep, unreadableText, type StepOutcome } from "./runtime-read-steps.js";
import {
  toAccountsEntry, toRuntimeEntry, toRuntimesReading,
  type AccountLimits, type AccountReading, type NodeReading, type RuntimeReading,
} from "./runtime-reading.js";

/**
 * Each runtime's steps run within fixed caps (REQ-010): install 4 s → sign-in 6 s → models ‖ limits 8 s each, 18 s
 * at most; AutoByteus: its provider list 4 s → per provider its discovered models ‖ its usage, 8 s each, all providers
 * in parallel.
 */
export type AvailableAgentRuntimesStepCaps = Readonly<{
  installMs: number;
  signInMs: number;
  modelsMs: number;
  limitsMs: number;
  providerListMs: number;
  providerModelsMs: number;
  providerUsageMs: number;
}>;

export const AVAILABLE_AGENT_RUNTIMES_STEP_CAPS: AvailableAgentRuntimesStepCaps = Object.freeze({
  installMs: 4_000, signInMs: 6_000, modelsMs: MODEL_LIST_READ_MS, limitsMs: 8_000,
  providerListMs: 4_000, providerModelsMs: 8_000, providerUsageMs: 8_000,
});

/** Local model servers have no key: they are usable when they answer with models now. */
const LOCAL_PROVIDERS: ReadonlySet<string> = new Set([LLMProvider.OLLAMA, LLMProvider.LMSTUDIO]);

/** A discovered source whose last discovery failed (`STALE_ERROR` keeps the previous rows): it did not answer now. */
const FAILED_SOURCE_STATES: ReadonlySet<string> = new Set(["ERROR", "STALE_ERROR"]);

/** The node's read in progress and, once asked for, its by-runtime view: the callers that share it get one report. */
type SharedRead = { readonly reading: Promise<NodeReading>; byRuntime?: Promise<NodeRuntimesReading> };

/** One provider's models for this read: read now, or the REQ-007 text saying why not. */
type ProviderModels = Readonly<{ state: "read"; models: readonly ModelInfo[] }> | Readonly<{ state: "unknown"; text: UnknownText }>;

export type AvailableAgentRuntimesServiceDependencies = Readonly<{
  strategies: readonly AgentRuntimeStrategy[];
  signInReader: Pick<AgentRuntimeSignInReader, "read" | "usesApiKey">;
  modelCatalog: Pick<ModelCatalogService, "runtimeModelSelectionCatalog" | "reloadProviderModelCatalog">;
  providerCredentials: Pick<LlmProviderService, "listProviderCredentialSettings">;
  providerUsageReaders: ProviderUsageReaders;
  /** The folder runtimes read their config from (Codex); the home folder by default. */
  homeDirectory?: string;
  stepCaps?: AvailableAgentRuntimesStepCaps;
}>;

const toAvailableModel = (model: ModelInfo, withSettings: boolean): AvailableModel => ({
  ...(withSettings ? { settings: modelSettingsView(model) } : {}),
  id: model.model_identifier,
  name: model.display_name,
  ...(typeof model.max_context_tokens === "number" && model.max_context_tokens > 0 ? { contextTokens: model.max_context_tokens } : {}),
});

/**
 * A model is blocked by the exhausted limits covering it: until the latest reset (unknown → null), by that limit.
 * Coverage is resolved over all of the runtime's limits first (the most specific family wins among every limit, SR-007),
 * and only then do the exhausted ones block.
 */
const blockByLimits = (models: readonly AvailableModel[], limits: readonly RuntimeUsageLimit[]): AvailableModel[] => {
  const exhausted = limits.filter((limit) => limit.exhausted);
  if (!exhausted.length) return [...models];
  const coverage = resolveLimitCoverage(limits, models);
  return models.map((model) => {
    const blocking = exhausted.filter((limit) => coverage.get(limit)?.has(model.id));
    if (!blocking.length) return model;
    const last = blocking.reduce((latest, limit) =>
      latest.resetsAt === null || (limit.resetsAt !== null && limit.resetsAt <= latest.resetsAt) ? latest : limit);
    return { ...model, blocked: { until: last.resetsAt, by: last.name } };
  });
};

/**
 * "What can run on this node now": per agent runtime whether it is installed and not known to be signed out, its
 * offered models and its live usage limits, read with 0 tokens; per keyed AutoByteus provider its models and usage.
 * Owns the step order and caps, the available rule and the `signIn: "not checked"` mark, the failure entries (REQ-007),
 * and each model's live block.
 * Stateless: every read asks the runtimes and providers again.
 */
export class AvailableAgentRuntimesService {
  private readonly caps: AvailableAgentRuntimesStepCaps;
  private readonly homeDirectory: string;
  private readonly accountSources: AccountReadSources;
  /** The read in progress, shared by every caller until it and its client releases settle (single-flight, SR-006). */
  private inProgress: SharedRead | null = null;
  // Focused reads never join or populate the node report. Only identical process accounts can share.
  private readonly runtimeReads = new Map<string, Promise<ExternalAgentRuntimeEntry | null>>();

  constructor(private readonly dependencies: AvailableAgentRuntimesServiceDependencies) {
    this.caps = dependencies.stepCaps ?? AVAILABLE_AGENT_RUNTIMES_STEP_CAPS;
    this.homeDirectory = dependencies.homeDirectory ?? os.homedir();
    this.accountSources = {
      signInReader: dependencies.signInReader, homeDirectory: this.homeDirectory,
      signInMs: this.caps.signInMs, limitsMs: this.caps.limitsMs,
    };
  }

  /**
   * The node's report, read fresh. Concurrent callers (several agents' tool calls, the page) share the read in
   * progress, so their runtime processes never overlap. The answer resolves as soon as it is complete; the read stays
   * the one in progress until its client holds are released, so a following read never meets this read's closing
   * Codex client (CR-004).
   */
  async read(): Promise<AvailableAgentRuntimesReport> {
    return (await this.readWithSignIn()).report;
  }

  /**
   * The same read, with the runtimes it found installed but signed out (left out of the report). The launch usability
   * rule reads it for U3 "signed out" (autobyteus-32), so that fact is stated, never inferred from a runtime's absence.
   */
  readWithSignIn(): Promise<NodeRuntimesReading> {
    const shared = this.sharedRead();
    return shared.byRuntime ??= shared.reading.then(toRuntimesReading);
  }

  private sharedRead(): SharedRead {
    if (this.inProgress) return this.inProgress;
    const releases: Promise<void>[] = [];
    const shared: SharedRead = { reading: this.readOnce(releases) };
    this.inProgress = shared;
    void shared.reading.catch(() => undefined)
      .then(() => Promise.allSettled(releases))
      .finally(() => { if (this.inProgress === shared) this.inProgress = null; });
    return shared;
  }

  /**
   * One agent runtime's entry, read fresh with the same steps and caps (autobyteus-646: whether a failed turn's model is
   * now blocked by a used-up limit); null when the runtime is unknown, not installed or signed out.
   */
  async readRuntime(kind: string, options?: { accountId: string; identityId: string | null }): Promise<ExternalAgentRuntimeEntry | null> {
    const strategy = this.dependencies.strategies.find((candidate) => candidate.runtimeKind === kind);
    if (!strategy) return null;
    const target = this.readTarget(strategy.runtimeKind, options?.accountId);
    if (!target) return null;
    // A turn may still be under classification when the user selects its account again.
    const scope = options?.accountId != null ? "failure" : "active";
    const key = JSON.stringify([scope, kind, target.accountId, target.account.signInRevision, options?.identityId]);
    const pending = this.runtimeReads.get(key);
    if (pending) return pending;
    const releases: Promise<void>[] = [];
    const answer = this.readExternalRuntime(strategy, releases, new Set(), false, target).then(reading => {
      const entry = reading && toRuntimeEntry(reading);
      if (!entry || !options) return entry;
      if (options.identityId) return entry.accountIdentityId === options.identityId ? entry : null;
      return getRuntimeAccounts().list(kind).length === 1 ? entry : null;
    });
    this.runtimeReads.set(key, answer);
    void answer.catch(() => undefined)
      .then(() => Promise.allSettled(releases))
      .finally(() => this.runtimeReads.delete(key));
    return answer;
  }

  private readTarget(kind: AgentRuntimeKind, requestedId?: string | null) {
    const local = usesLocalAccounts(kind);
    if (requestedId != null && !local) return null;
    try {
      const account = accountForRead(kind, requestedId);
      return { account, accountId: local ? account.accountId : null };
    } catch { return null; } // Removed account or unreadable metadata: omit only this runtime.
  }

  /** The whole report with every model's settings, for a model picker (autobyteus-844); read fresh, not shared. */
  async readWithSettings(): Promise<AvailableAgentRuntimesReport> {
    const releases: Promise<void>[] = [];
    try {
      return toRuntimesReading(await this.readOnce(releases, undefined, true)).report;
    } finally {
      void Promise.allSettled(releases);
    }
  }

  knownRuntimes(): readonly string[] {
    return [...this.dependencies.strategies.map(strategy => strategy.runtimeKind), RuntimeKind.AUTOBYTEUS];
  }

  /** A focused read includes model settings. An installed but signed-out runtime leaves its sign-in fact. */
  async readOne(kind: string): Promise<NodeRuntimesReading | null> {
    const reading = await this.readFocused(kind);
    return reading && toRuntimesReading(reading);
  }

  /**
   * The same reading by account, for an agent that can switch accounts (autobyteus-979): each runtime that runs on an
   * account names every one of its accounts with its own limits. Without `kind` it is the node's shared read, as
   * `read()`; with it the focused one, as `readOne()`. The other accounts are read after it, for this caller only.
   */
  async readAccounts(kind?: string): Promise<NodeAccountsReading | null> {
    const reading = kind === undefined ? await this.sharedRead().reading : await this.readFocused(kind);
    if (!reading) return null;
    const releases: Promise<void>[] = [];
    try {
      const agentRuntimes = await Promise.all(reading.entries.map((entry) => this.withAccounts(entry, releases)));
      return { report: { checkedAt: reading.checkedAt, agentRuntimes }, signedOutRuntimes: reading.signedOutRuntimes };
    } finally {
      void Promise.allSettled(releases);
    }
  }

  private async readFocused(kind: string): Promise<NodeReading | null> {
    if (!this.knownRuntimes().includes(kind)) return null;
    const releases: Promise<void>[] = [];
    try {
      return await this.readOnce(releases, kind);
    } finally {
      void Promise.allSettled(releases);
    }
  }

  private async withAccounts(
    entry: NodeReading["entries"][number], releases: Promise<void>[],
  ): Promise<AccountsReport["agentRuntimes"][number]> {
    if (!("inUse" in entry)) return entry;
    const { accountId } = entry.inUse;
    if (accountId === null) return toRuntimeEntry(entry);
    const strategy = this.dependencies.strategies.find((candidate) => candidate.runtimeKind === entry.runtime)!;
    const accounts = getRuntimeAccounts();
    const others = await Promise.all(accounts.list(entry.runtime).filter(({ id }) => id !== accountId)
      .map(({ id }) => this.readOtherAccount(strategy, id, releases)));
    // Listed again after the reads: a reading can record who is signed in.
    return toAccountsEntry(
      { ...entry, inUse: { ...entry.inUse, accountId } },
      others.filter((other): other is AccountReading => other !== null),
      accounts.list(entry.runtime),
    );
  }

  /** An account that is not in use: its sign-in, then its limits. Null when it was removed meanwhile. */
  private async readOtherAccount(
    strategy: AgentRuntimeStrategy, accountId: string, releases: Promise<void>[],
  ): Promise<AccountReading | null> {
    const kind = strategy.runtimeKind;
    const target = this.readTarget(kind, accountId);
    if (!target) return null;
    const { account } = target;
    const executable = strategy.resolveExecutable();
    const hold = strategy.holdClient?.(this.homeDirectory, account);
    try {
      const signIn = await readAccountSignIn(this.accountSources, kind, account);
      // Removed, or signed in again while it was read: what was read is not this sign-in's.
      if (!signIn) return { accountId, signedOut: false, limits: failureText(`${agentRuntimeName(kind)} usage limits`, null) };
      if (signIn.signedOut) return signIn;
      return { ...signIn, ...await readAccountLimits(this.accountSources, strategy, executable, account) };
    } finally {
      if (hold) releases.push(hold.release().catch(() => undefined));
    }
  }

  private async readOnce(releases: Promise<void>[], only?: string, withSettings = !!only): Promise<NodeReading> {
    const checkedAt = new Date().toISOString();
    const signedOut = new Set<AgentRuntimeKind>();
    const entries = await Promise.all([
      ...this.dependencies.strategies.filter(strategy => !only || strategy.runtimeKind === only)
        .map(strategy => this.readExternalRuntime(strategy, releases, signedOut, withSettings)),
      !only || only === RuntimeKind.AUTOBYTEUS ? this.readAutoByteus(withSettings) : null,
    ]);
    return {
      checkedAt,
      entries: entries.filter((entry): entry is RuntimeReading | AutoByteusEntry => entry !== null),
      signedOutRuntimes: signedOut,
    };
  }

  /**
   * install → sign-in → models ‖ limits; null when not installed or signed out. After the install step the runtime's
   * shared client (Codex) is held for the rest of this runtime's steps, so they start it once; the hold's release is
   * added to `releases`.
   */
  private async readExternalRuntime(
    strategy: AgentRuntimeStrategy,
    releases: Promise<void>[],
    signedOut: Set<AgentRuntimeKind>,
    withSettings: boolean,
    selected?: { account: RuntimeAccountEnvironment; accountId: string | null },
  ): Promise<RuntimeReading | null> {
    let executable: string;
    try {
      executable = strategy.resolveExecutable();
    } catch {
      return null;
    }
    // Installed: the Agent Runtimes page's rule; a failed or timed-out check counts as not installed (REQ-007).
    const install = await runStep(this.caps.installMs, (deadline) => strategy.readVersion(executable, { deadline }));
    if (!install.ok || install.value === null) return null;
    const target = selected ?? this.readTarget(strategy.runtimeKind);
    if (!target) return null;
    const { account } = target;
    const hold = strategy.holdClient?.(this.homeDirectory, account);
    try {
      return await this.readInstalledRuntime(strategy, executable, signedOut, withSettings, account);
    } finally {
      if (hold) releases.push(hold.release().catch(() => undefined));
    }
  }

  private async readInstalledRuntime(
    strategy: AgentRuntimeStrategy,
    executable: string,
    signedOut: Set<AgentRuntimeKind>,
    withSettings: boolean,
    account: RuntimeAccountEnvironment,
  ): Promise<RuntimeReading | null> {
    const kind = strategy.runtimeKind;
    const name = agentRuntimeName(kind);
    const signIn = await readAccountSignIn(this.accountSources, kind, account);
    if (!signIn) return null;
    if (signIn.signedOut) {
      signedOut.add(kind);
      return null;
    }
    const [models, limits] = await Promise.all([
      runStep(this.caps.modelsMs, (deadline) =>
        this.dependencies.modelCatalog.runtimeModelSelectionCatalog(kind, this.homeDirectory, { deadline })),
      readAccountLimits(this.accountSources, strategy, executable, account),
    ]);
    return { runtime: kind, name, models: this.modelsEntry(name, models, limits.limits, withSettings), inUse: { ...signIn, ...limits } };
  }

  private modelsEntry(
    name: string,
    models: StepOutcome<Awaited<ReturnType<ModelCatalogService["runtimeModelSelectionCatalog"]>>>,
    limits: AccountLimits,
    withSettings: boolean,
  ): ExternalAgentRuntimeEntry["models"] {
    // An empty external list arrives as a failed read (`ModelListUnavailableError`, the catalog's rule).
    if (!models.ok) return failureText(`${name} model list`, models.error);
    const available = models.value.offeredModels.map(model => toAvailableModel(model, withSettings));
    return typeof limits === "string" ? available : blockByLimits(available, limits);
  }

  /**
   * Providers with a key, and local providers that answer with models, each with its models and usage; null when the
   * providers cannot be listed. Discovered providers (local servers, custom endpoints) are asked afresh (CR-003).
   */
  private async readAutoByteus(withSettings: boolean): Promise<AutoByteusEntry | null> {
    const listing = await runStep(this.caps.providerListMs, () => Promise.all([
      this.dependencies.providerCredentials.listProviderCredentialSettings(RuntimeKind.AUTOBYTEUS),
      this.dependencies.modelCatalog.runtimeModelSelectionCatalog(RuntimeKind.AUTOBYTEUS),
    ]));
    if (!listing.ok) {
      console.warn(`Available agent runtimes: AutoByteus providers could not be listed (${isDeadlineExceeded(listing.error) ? "timed out" : "failed"}).`);
      return null;
    }
    const [settings, catalog] = listing.value;
    const providers = await Promise.all(settings.map((setting) => this.readProvider(setting, catalog.offeredModels, withSettings)));
    return {
      runtime: "autobyteus",
      name: "AutoByteus",
      providers: providers.filter((provider): provider is AutoByteusProviderEntry => provider !== null),
    };
  }

  /**
   * One provider, by kind: static keyed → its catalog models; discovered local (Ollama, LM Studio) → listed only when its
   * reload answers with models now; discovered keyed (custom endpoint) → listed, its models read now or `unknown`.
   * Its models and its usage are read in parallel.
   */
  private async readProvider(
    setting: ProviderCredentialSetting,
    staticModels: readonly ModelInfo[],
    withSettings: boolean,
  ): Promise<AutoByteusProviderEntry | null> {
    const provider = setting.provider;
    const local = LOCAL_PROVIDERS.has(provider.id);
    if (!local && !setting.apiKeyConfigured) return null;
    const discovered = provider.catalogMode === "DISCOVERED";
    const catalogModels = staticModels.filter((model) => model.provider_id === provider.id);
    const reader = this.dependencies.providerUsageReaders.readerFor(provider.id);
    const [modelsRead, usage] = await Promise.all([
      discovered
        ? this.readDiscoveredModels(provider.name, provider.id)
        : Promise.resolve<ProviderModels>({ state: "read", models: catalogModels }),
      reader
        ? runStep(this.caps.providerUsageMs, (deadline) =>
          reader.read(provider, catalogModels, { signal: AbortSignal.timeout(Math.max(1, timeLeft(deadline))) }))
        : Promise.resolve(null),
    ]);
    // A local server that does not answer with models now cannot run anything: left out, like a missing runtime.
    if (local && (modelsRead.state !== "read" || !modelsRead.models.length)) return null;
    const reading: ProviderUsageReading | null = !usage ? { state: "not_reported" } : usage.ok ? usage.value : null;
    const blocked = reading?.state === "read" ? reading.blockedReason : null;
    return {
      provider: provider.name,
      ...(reading?.state === "read" && reading.balance ? { balance: `${reading.balance.amount} ${reading.balance.currency}` } : {}),
      ...(blocked ? { blocked } : {}),
      ...(usage && !usage.ok ? { limits: failureText(`${provider.name} usage`, usage.error) }
        : reading?.state === "not_reported" ? { limits: "not reported" as const } : {}),
      models: providerModelsEntry(modelsRead, blocked, withSettings),
    };
  }

  /**
   * A discovered provider's models now, through the catalog's own reload (which also refreshes the shared catalog).
   * A reload that failed now (source `ERROR` / `STALE_ERROR`) gives the source's safe message; one that answered with
   * no model is a failed read, never "no models" (REQ-007).
   */
  private async readDiscoveredModels(providerName: string, providerId: string): Promise<ProviderModels> {
    const subject = `${providerName} model list`;
    const reload = await runStep(this.caps.providerModelsMs, (deadline) => raceDeadline(
      this.dependencies.modelCatalog.reloadProviderModelCatalog(providerId, RuntimeKind.AUTOBYTEUS), deadline));
    if (!reload.ok) return { state: "unknown", text: failureText(subject, reload.error) };
    const failed = reload.value.sources.find((source) => FAILED_SOURCE_STATES.has(source.state));
    if (failed) return { state: "unknown", text: unreadableText(subject, failed.safeMessage ?? "discovery failed") };
    if (!reload.value.llmModels.length) return { state: "unknown", text: unreadableText(subject, "the endpoint listed no models") };
    return { state: "read", models: reload.value.llmModels };
  }
}

/** A provider entry's models, blocked with the provider's reason when it cannot run. */
const providerModelsEntry = (read: ProviderModels, blocked: string | null, withSettings: boolean): AutoByteusProviderEntry["models"] =>
  read.state === "unknown" ? read.text
    : read.models.map(model => toAvailableModel(model, withSettings)).map((model) => blocked ? { ...model, blocked: { until: null, by: blocked } } : model);

let configuredService: AvailableAgentRuntimesService | null = null;

/** Binds the node's service for the tool and GraphQL until `close()` (the server composition). */
export const configureAvailableAgentRuntimesService = (
  service: AvailableAgentRuntimesService,
): Readonly<{ close(): void }> => {
  if (configuredService) throw new Error("The available agent runtimes service is already configured.");
  configuredService = service;
  return Object.freeze({ close: () => { if (configuredService === service) configuredService = null; } });
};

/** The bound service; null on a server that does not compose it. */
export const findAvailableAgentRuntimesService = (): AvailableAgentRuntimesService | null => configuredService;
