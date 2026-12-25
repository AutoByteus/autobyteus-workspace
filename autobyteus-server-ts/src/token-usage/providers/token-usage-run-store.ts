import { isAgentOrgTokenAttributionReady } from "../domain/agent-org-token-attribution.js";
import type { TokenUsageUpdatedPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import type { TokenUsageRun } from "../projections/token-usage-run-aggregate.js";
import { SqlTokenUsageRunRepository } from "../repositories/sql/token-usage-run-repository.js";
import { TokenUsageRunAccumulator } from "../services/token-usage-run-accumulator.js";
import { TokenUsageDisplayFieldCapturer } from "./token-usage-display-field-capturer.js";
import { TokenUsageCapability } from "./token-usage-capability.js";

export class TokenUsageRunStore {
  constructor(
    private readonly repository = new SqlTokenUsageRunRepository(),
    private readonly accumulator = new TokenUsageRunAccumulator(repository),
    private readonly displayFieldCapturer = new TokenUsageDisplayFieldCapturer(),
    private readonly readiness = new TokenUsageCapability(),
  ) {}

  async assertAgentOrgRecordsReady(input: { orgRunId: string; agentRunIds: readonly string[] }): Promise<void> {
    try {
      this.readiness.assertExistingRunRestoreReady();
      const records = await this.repository.listAttributionsByRunIds(input.agentRunIds);
      for (const record of records) {
        if (!isAgentOrgTokenAttributionReady(record)) {
          throw new Error(`Agent '${record.runId}' has incompatible Team attribution.`);
        }
      }
    } catch (error) {
      throw new Error(`AGENT_ORG_TOKEN_OWNERSHIP_NOT_READY: Org '${input.orgRunId}': ${String(error)} Restart after installing a corrected version to retry the family migration; inspect its failure log.`, { cause: error });
    }
  }

  async recordObservation(payload: TokenUsageUpdatedPayload): Promise<TokenUsageUpdatedPayload> {
    this.readiness.assertCurrentSchemaReady();
    const captured = await this.displayFieldCapturer.capture(payload);
    return this.accumulator.recordObservation(captured);
  }

  /** Exactly these agents' runs; one without a record is left out. */
  async listRuns(runIds: readonly string[]): Promise<TokenUsageRun[]> {
    await this.readiness.assertHistoricalReadReady();
    return this.repository.listByRunIds(runIds);
  }

  /** Every agent of these Teams that has a record. */
  async listTeamRuns(rootTeamRunIds: readonly string[]): Promise<TokenUsageRun[]> {
    await this.readiness.assertHistoricalReadReady();
    return this.repository.listByRootTeamRunIds(rootTeamRunIds);
  }

  /** The agents that had usage on a day of the period (whole UTC days, the end day excluded). */
  async listRunIdsWithUsage(period: Readonly<{ startDay: Date; endDayExclusive: Date }>): Promise<string[]> {
    await this.readiness.assertHistoricalReadReady();
    return this.repository.listRunIdsWithUsage(period);
  }

  /** Since when this node records how usage is paid; null when it did from its first call. */
  billingRecordedFrom(): Promise<Date | null> { return this.repository.billingRecordedFrom(); }
}
