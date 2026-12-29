# Contract 8: the form of an extension's agent tools

**Released packages look like this. Do not edit these files to make a test pass.**

An extension's `agentTools` and its handlers' answers are part of the extension contract
(`docs/modules/extensions.md`, part 1), which is frozen (DESIGN.md rule 9). Applications declare agent tools in the
same form today, so both use the same reader and checks (`src/declared-agent-tools/`). When a change to that shared
code makes `tests/unit/extensions/extension-contract-8.test.ts` fail, the extensions get their own copy of the changed
part.

| File | Holds |
| --- | --- |
| `description.json` | A description with every type and keyword a tool may use, and a tool field no node knows |
| `description-read.json` | What a node reads from it |
| `refused-descriptions.json` | `agentTools` values that make a description invalid |
| `arguments.json` | Arguments of `use_every_type` that a node accepts and refuses |
| `handler-answers.json` | Answers of a handler that a node accepts and refuses |

A new type or keyword is a new contract version: a node that ignored a limit would let through calls the extension
thinks are refused.
