import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import type { ExistingAgentRunSelection } from '~/types/agent/ExistingRunModelConfigDraft'

type Mark = Readonly<{ key: string; name: string | null; launch: ExistingAgentRunSelection }>

/** Both callers provide tree order. Only the standalone run's own launch omits the name. */
export const switchedUnderEditNote = (
  own: readonly Mark[], delegated: readonly Mark[], shownKey: string | null,
  modelLabel: (runtime: string, model: string) => string,
): string[] => [...own, ...delegated]
  .sort((a, b) => Number(b.key === shownKey) - Number(a.key === shownKey))
  .map(({ name, launch }) => {
    const model = modelLabel(launch.runtimeKind, launch.llmModelIdentifier)
    const runtime = agentRuntimeName(launch.runtimeKind)
    return name === null
      ? localizationRuntime.translate('runSettings.existing.runSwitched', { model, runtime })
      : localizationRuntime.translate('runSettings.existing.memberSwitched', { name, model, runtime })
  })
