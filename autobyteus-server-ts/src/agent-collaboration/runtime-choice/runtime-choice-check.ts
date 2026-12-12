import type { AvailableModel, NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { explainSettingErrors } from "../../llm-management/services/model-config-schema-validation.js";
import { blockedDetail, LaunchModelCheckError, type LaunchUsabilityCheck, type LaunchUsabilityContext } from "../../launch-preferences/launch-usability-check.js";
import { RuntimeChoiceError } from "./runtime-choice.js";
import type { MatchedRequest } from "./runtime-choice-matching.js";
import type { ChosenLaunch } from "./chosen-launch-records.js";

/** Look up the node service at call time, not when the process supervisor starts. */
export type ChosenRuntimesReader = Readonly<{
  read(kinds: readonly string[]): Promise<readonly (NodeRuntimesReading | null)[] | null>;
}>;
type Request = MatchedRequest & { context: LaunchUsabilityContext };
type Offered = { model: AvailableModel; usageUnknown: boolean };
type Candidate = Request & Offered & { alternatives: string };

const settingsGuide = (model: AvailableModel) => (model.settings ?? []).map(setting => {
  const values = setting.values?.join(", ") ?? [setting.type, setting.minimum, setting.maximum].filter(v => v !== undefined).join(" ");
  return `${setting.name} (${values})`;
}).join("; ") || "none";

/** Only report entries are offered for a new run. A saved model may still validate for a restore. */
const offeredOn = (facts: NodeRuntimesReading, runtime: string): Offered[] => {
  const entry = facts.report.agentRuntimes.find(item => item.runtime === runtime);
  if (!entry) return [];
  const sources = "providers" in entry ? entry.providers : [entry];
  return sources.flatMap(source => typeof source.models === "string" ? [] :
    source.models.map(model => ({ model, usageUnknown: typeof source.limits === "string" })));
};

export class RuntimeChoiceCheck {
  constructor(private readonly dependencies: Readonly<{
    usability: Pick<LaunchUsabilityCheck, "check">;
    reader: ChosenRuntimesReader;
  }>) {}

  private async factsFor(requests: readonly Request[]): Promise<NodeRuntimesReading> {
    const kinds = new Set(requests.map(({ request }) => request.runtime));
    try {
      const readings = await this.dependencies.reader.read([...kinds]);
      if (!readings) throw new RuntimeChoiceError(["The runtime report is not available on this server; delegate without runtime_model."]);
      return {
        report: { checkedAt: new Date().toISOString(), agentRuntimes: readings.flatMap(r => r?.report.agentRuntimes ?? []) },
        signedOutRuntimes: new Set(readings.flatMap(r => [...(r?.signedOutRuntimes ?? [])])),
      };
    } catch (error) {
      if (error instanceof RuntimeChoiceError) throw error;
      throw new RuntimeChoiceError(["This node's runtimes could not be read (runtime report failed); try again or delegate without runtime_model."]);
    }
  }

  async check(input: { requests: readonly Request[]; chooser: string }) {
    const facts = await this.factsFor(input.requests);
    const launches = new Map<object, ChosenLaunch>();
    const notes = new Set<string>();
    const errors = new Set<string>();
    const groups = new Map<string, Candidate[]>();
    for (const item of input.requests) {
      const { request: { runtime, model }, field, context } = item;
      if (!facts.report.agentRuntimes.some(entry => entry.runtime === runtime)) {
        const why = facts.signedOutRuntimes.has(runtime) ? "is signed out. Sign in and try again" : "is not available on this node. Choose a listed runtime";
        errors.add(`${field}.runtime: ${runtime} ${why}.`);
        continue;
      }
      const offered = offeredOn(facts, runtime);
      const match = offered.find(entry => entry.model.id === model);
      const alternatives = "Usable models: " + (offered.filter(entry => !entry.model.blocked).map(entry => entry.model.id).join(", ") || "none reported") + ".";
      if (!match || match.model.blocked) {
        const why = match ? blockedDetail(model, match.model.blocked!) : `does not offer '${model}' for new runs on this node.`;
        errors.add(`${field}.model: ${runtime} ${why} ${alternatives}`);
        continue;
      }
      const key = JSON.stringify([context.workspaceRootPath, context.autoExecuteTools]);
      const group = groups.get(key) ?? [];
      group.push({ ...item, ...match, alternatives });
      groups.set(key, group);
    }
    for (const group of groups.values()) {
      const { verdicts } = await this.checkGroup(group, facts);
      group.forEach(({ key, field, named, model, request, alternatives, usageUnknown }, index) => {
        const verdict = verdicts[index]!;
        if (verdict.usable !== true) {
          if (verdict.usable === false && verdict.reason === "model_settings_invalid") {
            const guide = `Allowed for ${model.id}: ${settingsGuide(model)}.`;
            const issues = model.settings ? explainSettingErrors(model.settings, request.settings ?? {}) : [];
            if (issues.length) {
              for (const { path, message } of issues) errors.add(`${field}.settings.${path}: ${message} ${guide}`);
            } else {
              // The public view doesn't include every constraint (e.g. nested schemas).
              const paths = Object.keys(request.settings ?? {}).map(key => `${field}.settings.${key}`);
              errors.add(`${paths.join(", ") || field + ".settings"}: ${verdict.detail} ${guide}`);
            }
          } else {
            const detail = verdict.usable === false ? verdict.detail : "Give both runtime and model.";
            errors.add(`${field}.model: ${detail} ${alternatives}`);
          }
          return;
        }
        const dropped = Object.keys(request.settings ?? {}).filter(name => !Object.hasOwn(verdict.launch.llmConfig ?? {}, name));
        if (dropped.length) {
          errors.add(`${field}.settings.${dropped.join(", ")}: not supported by ${model.id}. Settings: ${settingsGuide(model)}.`);
          return;
        }
        if (usageUnknown) notes.add(`${field}: ${request.runtime} ${model.id}: usage not reported, not checked.`);
        launches.set(key, { launch: verdict.launch, named, chooser: input.chooser });
      });
    }
    if (errors.size) throw new RuntimeChoiceError([...errors]);
    return { launches, launchNotes: [...notes] };
  }

  private async checkGroup(group: Candidate[], facts: NodeRuntimesReading) {
    try {
      return await this.dependencies.usability.check({
        candidates: group.map(({ request }) => ({ runtimeKind: request.runtime, llmModelIdentifier: request.model, llmConfig: request.settings ?? null })),
        context: group[0]!.context, facts, inherited: null, exhaustion: null,
      });
    } catch (error) {
      if (!(error instanceof LaunchModelCheckError)) throw error;
      throw new RuntimeChoiceError(group.map(({ field }) => `${field}.model: model validation failed on this node. Check the runtime and try again.`));
    }
  }
}
