import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';
import type { UiModelConfigSchema } from '~/utils/llmConfigSchema';

/** Only the focused runtime report carries the peer's settings. Never consult the delegating node's provider catalog. */
export const peerModelSettings = (report: AvailableAgentRuntimesReport, runtime: string) => {
  const schemas = new Map<string, UiModelConfigSchema>();
  const entry = report.agentRuntimes.find(item => item.runtime === runtime);
  if (!entry) return schemas;
  for (const pool of 'providers' in entry ? entry.providers : [entry]) {
    if (typeof pool.models === 'string') continue;
    for (const model of pool.models) {
      if (model.blocked) continue;
      schemas.set(model.id, Object.fromEntries((model.settings ?? []).map(({ name, values, ...field }) =>
        [name, values ? { ...field, enum: values } : field])));
    }
  }
  return schemas;
};
