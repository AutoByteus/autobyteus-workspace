# Contract 10: the Computer Engine's agent tools and `ctx.computers`

**Released packages look like this. Do not edit these files to make a test pass.**

From contract version 10 the Computer Engine gives agents the computer tools, and its handlers ask the node through
`ctx.computers` (`docs/modules/extensions.md`, part 1), which is frozen (DESIGN.md rule 9). The form of `agentTools`
and of a handler's answers is contract 8's (`../contract-8/`).

| File | Holds |
| --- | --- |
| `description.json` | The description of Computer Engine 2.0.0, as packaged |
| `description-read.json` | What a node reads from it |
| `arguments.json` | Arguments of each tool that a node's declared-schema check accepts and refuses |
| `computers.json` | The calls a handler makes on `ctx.computers`, and the manager call each one is |

A call a released engine makes keeps its method name and argument positions. A handler reads `code` and `message` of an
error: a refusal keeps its own code; any other error has `COMPUTER_TOOL_FAILED`.
