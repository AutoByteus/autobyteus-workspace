# Implementation Handoff · refused-definition-saves (autobyteus-158)

In progress: the test impact plan is written; the rest follows the implementation.

## Test Impact Plan

Written on `a4f1268f31`, before changing source. S = `autobyteus-server-ts`. Base `origin/personal` `1afe212b18` (fetched 2026-12-29; no newer commit). The reproduction (SD-01) is already placed and fails 8 of 10 (IMP-01).

**Change.** A refused AgentOrg or Team file write removes its staging folder, and names the definition's broken file instead of a revision conflict (design SR-001).

Picked groups (`TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `team-org-definitions` | changes in `agent-team-definition`, `agent-org-definition`, `collaboration-definition-admission`; new test | 3 (a refusal and its code change) |
| `agent-packages` | new source file in `agent-package-definitions` | — |
| `others` | every ticket | — |

Unaffected areas: the groups not picked.

- No code, stored shape, schema or API of theirs changes: only what happens after a definition's file write fails or is refused. All runtime, run, conversation, page, node, app, phone, desktop, `ts-*` and build groups.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command (`git grep` outside `tickets/`) | Tests Found |
| --- | --- | --- |
| Old behavior: the conflict code and text | `DEFINITION_REVISION_CONFLICT\|changed after this draft` | 5 server files; each changes readable files or passes a stale revision, none breaks a file |
| Changed owners: the two services' `updateDefinition` | `\.updateDefinition\(\|updateAgentTeamDefinition\|updateAgentOrgDefinition` | 16 server files (1 live-gated), 6 web specs/probes that stub or call the server |
| `DefinitionPackageTransaction`, its removed `read`, the conflict error's export and fields | the names | `registered-package-definition-writes.test.ts` (uses `commit` only) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `S/tests/unit/collaboration-definition-admission/refused-definition-saves.test.ts` | `team-org-definitions` | `Add` | AC-001, 002, 004, 005, 006 | SD-01, plus a package definition's personal-only and refused saves, and a missing file |
| `…/registered-package-definition-writes.test.ts` | `team-org-definitions` | `Still Valid` | REQ-003 | the writer's links, the registered Team save and its conflict |
| `S/tests/unit/personal-settings/personal-settings-write-forms.test.ts` | `agent-definitions` | `Still Valid` | AC-006 | successful and personal-only saves through both services |
| Server e2e the search found (successful saves and readable conflicts) | several | `Still Valid` | UC-004, UC-005 | the write's order for a successful save is unchanged; run the ones that need no live model |
| The rest of the picked groups' server files | the 3 picked | `Still Valid` | REQ-003 | no assertion depends on a leftover or on a conflict for broken files |
| Web specs and probes of the picked groups | picked | `Still Valid`, not run | — | no web file, GraphQL document or schema changes |

- Selected to run: the three groups' server files, the search's server hits, `others`, both harnesses, the cheap gates.

### Group Evaluation

To fill when the tests are in place.
