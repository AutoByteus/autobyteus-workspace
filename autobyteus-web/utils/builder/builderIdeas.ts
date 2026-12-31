/**
 * The sample sentences below the Agent Builder's message field (autobyteus-927), in the order they stand: what to create,
 * or what to improve about the agent or team in the field. Each key has its sentence under `agentBuilder.ideas.`.
 */
const CREATE = ['video', 'research', 'email', 'weekly'] as const
const FIRST = ['feedback', 'mistakes', 'clean'] as const
const AGENT = ['questions', 'shorter', 'faster', 'teach', 'test'] as const
const TEAM = ['teamwork', 'weakest', 'twice', 'faster', 'test'] as const

export type BuilderIdeaKey = (typeof CREATE | typeof FIRST | typeof AGENT | typeof TEAM)[number]

/** `kind`: what stands in the field; null when nothing does. */
export const builderIdeasFor = (kind: 'agent' | 'team' | null): BuilderIdeaKey[] =>
  (kind ? [...FIRST, ...(kind === 'team' ? TEAM : AGENT)] : [...CREATE])
