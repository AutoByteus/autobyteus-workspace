// Contract prototype (autobyteus-961): only the section "Tools" the Computer Engine's server part gains. AutoByteus
// manages the computers (`ctx.computers`, contract version 10); these handlers check what the declaration cannot say
// and answer as the tools did when AutoByteus held them.

const answered = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value })
/** `{ error: { code, message } }` in the text too: the native runtime hands the agent only the text of a refusal. */
const refused = (code, message) => ({ ...answered({ error: { code, message } }), isError: true })

class ArgumentError extends Error { code = 'COMPUTER_ARGUMENT_INVALID' }
const must = (condition, message) => { if (!condition) throw new ArgumentError(message) }
const isText = (value) => value.trim() !== ''
const only = (input, takes, what = '') => {
  const unknown = Object.keys(input).find((name) => !takes.includes(name))
  must(unknown === undefined, `Unsupported argument '${what}${unknown}'.`)
}
const texts = (list, name) => {
  must(list.length > 0 && list.every(isText), `${name} must be a non-empty list of strings.`)
  return list.map((entry) => entry.trim())
}
/** Which computer is meant: exactly one of its ID and the user's name for it. */
const selectorOf = ({ computerId, computerName }) => {
  must((computerId === undefined) !== (computerName === undefined), 'Give exactly one of computerId and computerName.')
  const [key, value] = computerId !== undefined ? ['computerId', computerId] : ['computerName', computerName]
  must(isText(value), `${key} must be a non-empty string.`)
  return { [key]: value.trim() }
}

/**
 * One tool: the argument names it takes and what it asks of the node for the calling run. Every error of `ctx.computers`
 * has the `code` the agent reads (contract version 10), so nothing is decided here.
 */
const tool = (takes, handle) => async (ctx, { run, arguments: input }) => {
  try {
    only(input, takes)
    return answered(await handle(ctx.computers, run.id, input))
  } catch (error) {
    return refused(error.code, error.message)
  }
}

export const computerTools = Object.freeze({
  create_computer: tool(['sharedFolders', 'autobyteus', 'name'], (computers, runId, { sharedFolders = [], autobyteus, name }) => {
    for (const folder of sharedFolders) {
      only(folder, ['name', 'path'], 'sharedFolders.')
      must(isText(folder.name), 'sharedFolders must be a list of {name} or {path, name}.')
    }
    if (autobyteus) only(autobyteus, ['agentPackages'], 'autobyteus.')
    must(name === undefined || isText(name), 'name must be a non-empty string.')
    must(name === undefined || !autobyteus, 'A computer with a name is a plain one: leave out autobyteus, or leave out name '
      + 'for a temporary computer with AutoByteus.')
    return computers.create(runId, {
      name: name?.trim() ?? null,
      sharedFolders: sharedFolders.map((folder) => ({ ...folder, name: folder.name.trim() })),
      autobyteus: autobyteus ? { agentPackages: texts(autobyteus.agentPackages, 'autobyteus.agentPackages') } : null,
    })
  }),
  run_in_computer: tool(['computerId', 'computerName', 'argv', 'timeoutSeconds'], (computers, runId, input) =>
    computers.runIn(runId, selectorOf(input), texts(input.argv, 'argv'), input.timeoutSeconds ?? null)),
  stop_computer: tool(['computerId', 'computerName'], (computers, runId, input) => computers.stop(runId, selectorOf(input))),
  destroy_computer: tool(['computerId'], (computers, runId, { computerId }) => {
    must(isText(computerId), 'computerId must be a non-empty string.')
    return computers.destroy(runId, computerId.trim())
  }),
  list_computers: tool([], (computers, runId) => computers.list(runId)),
})

export default {
  install: async () => {}, status: async () => ({ ready: true, message: 'Draft' }), stop: async () => {}, actions: {}, agentTools: computerTools,
}
