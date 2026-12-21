# Handoff: Architecture Design Complete, autobyteus-779 part 2 (Key Vault)

- Package: `autobyteus-779-vault-server`; solution revision `SR-027`; result: `Architecture Design Complete`
- Route: independent architecture review (`/architecture_reviewer`): `task_size` `Large`, `architectural_risk` `High` (rationale in `design-spec.md`, "Task Size And Architectural Risk")
- Request: the founder wants one place in Settings to see and manage keys; several labelled keys per provider with "Use"; one node sharing its vault with others by address and access key; Claude, Codex, Grok and Antigravity by API key; tests that use a vault address instead of the test vault; Settings usable on a phone
- Approval: requirements by the founder, 2026-12-19, changes since with his words (`requirements-doc.md`, Document Status and Decisions); data model accepted 2026-12-20; UI revision 20 accepted 2026-12-20 ("wonderful i tested pass. now you can continue your job"). DEC-038 and DEC-039 decided by the Solution Designer, the founder informed
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion`, branch `codex/autobyteus-779-vault-provider-discussion`, base and finalization target `origin/personal` at `160544bea6` (no newer commits on 2026-12-20); no code and no commits yet. Two untracked `dist/` folders are build output, not part of the ticket

## Documents

| File | Content |
| --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/requirements-doc.md` | approved behavior |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/design-spec.md` | the design under review |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/data-contract.md` | every record and message, C1 to C13, with validation |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/investigation-notes.md` | evidence F-1 to F-40 |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/solution-revision-record.md` | history |
| `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/follow-ups.md` | FU-001 to FU-003 |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/vault-settings-779/ui-ux-spec.md`, `ui-copy.md` | screens, rules, texts; "Findings For Engineering" |

## What deserves the closest look

1. The exception to the network check for `/rest/vault/shared` over the node's own `https` (changes rule NA-3; DEC-029, contract C6)
2. `RunKeys`, `NodeKeyrings` and `SharedVaultClient`: three holders around one key, judged separate in the overlap check
3. A Codex conversation with another key starts a fresh session (DEC-039)
4. The migration and what happens when it fails (no second reader of the old form)
5. The standalone application host composing the credential proxy

## Open risks

- Antigravity with a tool call is not proved: Google answered 429 for the test key. Docker's published port and the certificate on Windows are not tried. Continuing one conversation after a change between sign-in and key is tried for Codex only, with a local recorder
- Overlap with the held ticket autobyteus-219; the Project Task Manager is informed
- Release hold: no beta or stable from `personal` until the Grok 2.x startup fix of autobyteus-882 is merged and confirmed by its coordinator. No release of this ticket without the founder's word

## Next

Review the design against the requirements and the project's `DESIGN.md`. On Pass, the build follows in the two steps of "Change / Refactor Sequence".
