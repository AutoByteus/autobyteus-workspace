import { builderPages, type BuilderPageId } from './builderPages'
import type { BuilderSubject } from './builderOrder'

type Definition = Omit<BuilderSubject, 'kind'> & { category?: string | null }

export const builderDefinitions = (agents: readonly Definition[], teams: readonly Definition[]) => [
  ...agents.map(entry => ({ ...entry, kind: 'agent' as const })),
  ...teams.map(entry => ({ ...entry, kind: 'team' as const })),
].sort((a, b) => a.name.localeCompare(b.name))

export const subjectOf = ({ id, kind, name, description }: BuilderSubject): BuilderSubject => ({ id, kind, name, description })

export const buildersOf = (page: BuilderPageId, definitions: ReturnType<typeof builderDefinitions>): BuilderSubject[] => {
  const { category, preferred } = builderPages[page]
  return definitions.filter(entry => entry.category === category).map(subjectOf)
    .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))
}
