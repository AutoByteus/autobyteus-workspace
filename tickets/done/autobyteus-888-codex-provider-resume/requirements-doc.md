# Requirements — autobyteus-888: the runtimes always use their own sign-in

## Document Status

- Status: `Approved`. Current solution revision: `SR-006`. It replaces SR-001 and SR-003; their use cases, requirements and criteria (UC-001 to 010, REQ-001 to 008, AC-001 to 014, DEC-001 to 006) are withdrawn and their text is in the git history (`09b03bdbb9`).
- Package: `autobyteus-888-codex-provider-resume`. Task autobyteus-888, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Owner: Solution Designer. Date: 2026-12-21
- Approved by: the founder, 2026-12-21, in the conversation: "Okay, let's completely remove that feature. Yeah, we don't support it. Switch to API key for that runtime. It's always just like earlier … remove that feature completely. It's just checking whether you're [signed in] or not." He answered a message that named what is lost (see Who Loses Something).
- Behavior-defining supplement: the UI/UX specification `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md`, `personal` `fd5fbcb0333ed5ac5a2c8dd5d8e9c12708024862` (DC-05), checked by the Solution Designer against the founder's words.

## Problem And Desired Outcome

- **Problem.** v1.5.20-beta.5 (autobyteus-779) let the user switch Codex, Claude, Antigravity and Grok between their own sign-in and an API key of the Key Vault. One click moved the billing to the key at once (E-3). Codex conversations then repeated an error at every message (E-7, E-8), open Claude conversations kept billing the key after the change back (E-10 to E-12), and a signed-in Grok never used the key although the page said so (E-22).
- **Desired outcome:** the choice does not exist. These four runtimes always use their own sign-in, and the page shows only whether they are signed in. API keys are for AutoByteus's own runtime, to which Model Routing can move work at a usage limit.

## Use Cases

"The four runtimes" are Codex, Claude Agent SDK, Antigravity and Grok Build, on a node that is not relayed.

| UC ID | Actor And Trigger | Expected Outcome | Errors | Status | Current Behavior |
| --- | --- | --- | --- | --- | --- |
| UC-011 | The user opens Settings → Agent Runtimes | The Account cell shows the sign-in state only: Checking…, Signed in, Not signed in, Sign-in unknown, or "–". Sign in works as today | As today | Changed | A switch "Sign-in / API key" above it |
| UC-012 | A run of the four runtimes starts, new or saved | It uses the runtime's own sign-in, also when a saved setting still says `api-key` | Not signed in: the runtime's own message as today | Changed | The setting decides |
| UC-013 | The user continues a Codex conversation that was started on a key | One handover: a new session continues from the work journal, with the existing marker line, and the message is answered on the sign-in | – | Changed (the setting no longer brings it back to the key) | On "sign-in" the handover already works |
| UC-014 | The user continues a Claude, Antigravity or Grok conversation that was started on a key | The same session continues on the sign-in. If the sign-in does not offer the saved model (Argon and Gemini 3.x in Antigravity, E-21), today's refusal; the user picks another model | As UC-012 | Changed | As UC-013 |
| UC-015 | A user updates from a stable version in which Claude used an API key (`CLAUDE_AGENT_SDK_AUTH_MODE=api-key`) | Claude uses its sign-in. The old setting is removed | Not signed in: the page and the run say so | Changed | The setting becomes `AUTOBYTEUS_CLAUDE_AUTH=api-key` |
| UC-016 | DeepSeek Harness, page and runs | Always the key in use, named on the page. Without one: the reason and "Open Key Vault"; the reason now also says when the vault cannot be reached, refuses the access key or has sharing off (DEC-011) | – | Changed in that text only | "No DeepSeek key in use" in every case |
| UC-017 | A relayed node; AutoByteus's own runtime; the Key Vault page | Same as current | – | Passing through | Same |
| UC-018 | A Codex conversation started on the sign-in is continued after its node became relayed (its calls go through the relay node's API key) | One handover, then the answer | Any other Codex error stays an error | Changed | The incident's error at every message (E-8) |

## Who Loses Something

Told to the founder before his decision:

- Someone with only an API key and no sign-in cannot use these four runtimes; they use AutoByteus's own runtime.
- Claude's API-key mode was in stable releases (E-18); its users have to sign in.

## Scope Guardrail (Mandatory)

- **In scope:** UC-011 to UC-015, UC-018, and the reason text of UC-016.
- **Out of scope:** Model Routing; several accounts per runtime (autobyteus-498); the live runs of 2026-12-21.
- **Preserved:** UC-016, UC-017; the saved keys and their labels; history, workspace, files and Tasks of every run; the user's own settings of the runtimes.
- **Prerequisites:** none.
- Reviewers may question evidence and gaps; a new behavior needs the founder.

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-009 | The page offers no choice of account, no key and no billing line for the four runtimes | UC-011 |
| REQ-010 | Unless the node is relayed, no call of the four runtimes goes to a key of the Key Vault, whatever is saved | UC-012, 015 |
| REQ-011 | Conversations started on a key go on, on the sign-in, without lost history | UC-013, 014 |
| REQ-012 | The four settings, their texts and the code that only served them are gone | UC-011, 012 |
| REQ-013 | Codex's real refusals to change a conversation's provider lead to a handover; other Codex errors stay errors | UC-013, 018 |
| REQ-014 | DeepSeek, relayed nodes and the own runtime work as before | UC-016, 017 |

## Acceptance Criteria

| ID | Criterion | REQ |
| --- | --- | --- |
| AC-015 | Signed in, not signed in, unknown and not installed: the cell shows only that state, in both languages, wide and stacked; no switch, no key, no "billed" | REQ-009 |
| AC-016 | With `AUTOBYTEUS_<runtime>_AUTH=api-key` left in the settings, each of the four is started directly, with no relay address or pass, and its sign-in state comes from the runtime | REQ-010 |
| AC-017 | A Codex conversation saved with a provider `autobyteus_key_…`: its next message leads to exactly one handover with the marker line and is answered; the conversation is not started on the key | REQ-011, 013 |
| AC-018 | A Claude conversation started on a key resumes with the same session ID on the sign-in route, without a marker line | REQ-011 |
| AC-019 | The exact Codex answers of P-1 are recognized, the "failed to load configuration: " prefix included; an auth or network failure is not | REQ-013 |
| AC-020 | An update from data with `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`: the setting is gone, no `AUTOBYTEUS_CLAUDE_AUTH` is written, the keys are labelled as before | REQ-010, 012 |
| AC-021 | The advanced server settings no longer describe the four settings; no code reads them | REQ-012 |
| AC-022 | DeepSeek's row names its key, or the reason and "Open Key Vault"; on a relayed node it shows the state as today | REQ-014 |
| AC-023 | On a relayed node the four runtimes still go through the relay (login token or API key) | REQ-014 |
| AC-024 | The live Claude tests still run on a test-owned Claude, without the user's sign-in and without a key in that home | – |

## Verification Intent

All of it can be proved without a paid call: local stand-ins, unit tests and the page in the simulator. AC-024 with a real answer needs quota on Anthropic's test key, which is used up now (E-19); until then the request that leaves the helper is the evidence.

## Decisions

| ID | Decision | Owner |
| --- | --- | --- |
| DEC-007 | The choice is removed for all four runtimes, not only hidden | Founder |
| DEC-008 | Settings left over from the beta are ignored, not migrated. Nothing reads them; they are not secret and can be removed in the advanced server settings | Solution Designer |
| DEC-009 | A conversation that was on a key uses the existing handover (Codex) or its own session (the others). No new text | Solution Designer |
| DEC-010 | The fix of Codex's refusal stays, because a node that becomes relayed meets the same refusal (UC-018) | Solution Designer |
| DEC-011 | DeepSeek's row gives the real reason when the vault cannot give a key (the spec's VIS-011). The server now sends it anyway, and "No DeepSeek key in use" would send the user to the wrong place | Solution Designer |

## Release

No release without the founder's explicit word. The release text says that the choice is gone, who has to sign in, and that Codex conversations started on a key hand over once.
