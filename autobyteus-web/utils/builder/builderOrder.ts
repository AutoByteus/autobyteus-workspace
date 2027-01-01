/** An agent or team of this node, as the Agent Builder's list and field name it. */
export interface BuilderSubject {
  kind: 'agent' | 'team'
  id: string
  name: string
  description?: string | null
}

/**
 * The first message of a conversation of the Agent Builder (autobyteus-927). With an agent or team in the field it is a
 * fixed order, which also says that a new version is kept only if he agrees, and below it what he wrote. Without one it
 * is what he wrote.
 */
export const builderOrder = (
  input: Readonly<{ subject: Pick<BuilderSubject, 'kind' | 'name'> | null; ownText: string }>,
  t: (key: string, params?: Record<string, string>) => string,
): string => {
  const own = input.ownText.trim()
  if (!input.subject) return own
  const order = t(input.subject.kind === 'team' ? 'agentBuilder.order.team' : 'agentBuilder.order.agent', { name: input.subject.name })
  // His words are put behind it, never through `t`, which would read them.
  return own ? `${order}${t('agentBuilder.order.ownFirst')}\n\n${own}` : order
}
