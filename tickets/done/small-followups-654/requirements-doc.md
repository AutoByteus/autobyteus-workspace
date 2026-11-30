# Requirements Document — autobyteus-654 Small follow-ups (web, phone and cleanup round)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-004`
- Package identifier: `small-followups-654`
- Request: autobyteus-654 (description and comments up to 2026-11-30)
- Requested by: `/project_task_manager` (for the founder)
- Requirements owner: Solution Designer
- Date: 2026-11-30
- Approved by: Solution Designer within the direction (the Task lists each item with its expected outcome; the founder's rule "small follow-ups should be merged into one"). Items F and G are excluded by the Task ("DO NOT START"). Item P is gated on a founder choice (see P). The founder is informed with this baseline.
- Worktree: `autobyteus-worktrees/small-followups-654`, branch `codex/small-followups-654`, base `origin/personal` `0fdf69b620`
- Evidence: [investigation-notes.md](investigation-notes.md) (each item checked against the base on 2026-11-30)

## Problem And Desired Outcome

Many small defects and cleanups from the November deliveries are carried as one Task, in one worktree, by one team. Each still-valid item is fixed with a test or check. Items already fixed or no longer true are dropped with evidence. The report gives proof lines: verified already fixed, fixed, left.

## Item verdicts (verified against base 0fdf69b620)

| Item | Verdict | Evidence (notes §) |
| --- | --- | --- |
| A Blank Font Awesome icons | **Holds** | 3 `<i class="fas …">` in `ContextFilePathInputArea.vue:97,136,173` |
| B English literals in zh-CN (Memory page) | **Holds** | `AgentMemoryPage.vue:46-48`, `CollaborationMemoryDetail.vue:65-67`, `RawTracesTab.vue:52,66,69-71` |
| C Voice store split | **Holds** (496 non-empty lines; 562 physical) | `stores/voiceInputStore.ts` |
| D Flaky probe PT-E2E-017 | **Holds** (wait is now 10 s) | `projects-feature-probe.mjs:757` |
| E Dead name in the literal audit | **Holds** | `localizationLiteralAudit.mjs:14` names `settings/VoiceInputExtensionCard` |
| F Settings on narrow widths | **Not started** (Task: founder approval of the final design) | — |
| G Phone vocabulary | **Not started** (Task: founder decision) | — |
| H1 Font audit NodeRow | **Done elsewhere** (autobyteus-670, 7c43abb1b3) | Task comment 2026-11-28 |
| H2 Team link during recovery | **Holds** (code path exists) | `TeamStreamingService.ts` |
| H3 Invalid in-band snapshot | **Holds** | `TeamStreamingService.ts:310-315` phases |
| H4 Recovery wait counted as failure | **Holds** | `TEAM_STREAM_RECOVERY_WAIT` handling |
| I1 Native hand-over preface as a second row | **Holds** | native ingest records `system.runtime_handover` preface as a notice; 646 UL-01 row 4 |
| I2 MRD-04 stale address | **Holds** | `model-routing-decisions-probe.mjs` MRD-04 `pickAgent(/\/studio\/writer$/)` |
| I3 Teardown race | **Holds** | `search-files-through-gate.e2e.test.ts:51-55` removes the data dir after `fastify.close()` only |
| J1 Weak ETag | **Holds** | `user-file-reply.ts` `versionOf` (size + whole-second mtime) |
| J2 Definition forms over 500 | **Dropped: not over the limit** | `AgentDefinitionForm.vue` 495, `AgentTeamDefinitionForm.vue` 499 non-empty lines (the team's measure; 535/542 physical) |
| K1 `read_file` reads whole files | **Holds** | `autobyteus-ts/src/tools/file/read-file.ts:104` `fs.readFile` of the whole file |
| K2 Setting descriptions English only | **Holds** | `ServerSettingsManager.vue:86` shows `setting.description` |
| K3 Full disk unnamed | **Holds** | `project-task-context-store.ts:158` "could not be copied." |
| L1 One status-icon owner | **Holds, partly done** | `ToolCallIndicator.vue:15-22`: only the stopped icon comes from `toolActivityStatusPresentation` |
| L2 Stale running tasks after a stop | **Partly done** (995b8ff6c2 ends them when the panel watches the stop); **holds** when the panel is not mounted at the stop | `useBackgroundTaskPanelView.ts:101-108` |
| L3 Phone relative links | **Holds** | `MarkdownPreviewer.vue:51`, no `useMobileNavigation` |
| L4 MSP-61 Loading wait | **Holds** | `mobile-run-settings-cases.mjs` |
| L5 Snapshot skips sockets | **Holds** | `skill-improvement-data-fixtures.ts` has no socket/special-file skip |
| L6 Dead Claude projection provider | **Holds** | `claude-run-view-projection-provider.ts` is reached only by its own unit test and `run_history.md` |
| L7 Interrupted tool call as an error | **Holds** (to confirm on screen) | Task evidence |
| L8 Typographer rewrites text | **Holds** | `useMarkdownSegments.ts:95,126` `typographer: true` |
| L9 Phone probe red on the base | **Holds** (to re-run) | 647 and 628 evidence |
| L10 Reference viewer flashes "not available" | **Holds** (to confirm in the phone viewer) | Task evidence |
| L11 Wrong comment | **Holds** | `CollaborationMessageReferenceViewer.vue:200-202` says "the desktop" |
| M Fixed-pixel text classes on the desktop | **Holds** | 28 desktop components; `text-[11px]` ×25, `text-[10px]` ×11, `text-[13px]` ×9 |
| N Files over 500 lines | **Dropped: none is over the limit** | the named files are 365–420 non-empty lines; no source file in `autobyteus-server-ts/src` or the web stores, services, components, composables and pages is over 500 (max 499; notes §2) |
| O Stale settings doc | **Dropped: already fixed** | `autobyteus-web/docs/settings.md` holds real Settings sections (Overview, Provider credentials, Server settings…, Nodes), not a copy of `agent_execution_architecture.md` |
| P Nodes page layout | **Holds; gated on the founder's choice** (two runnable options) | `components/settings/nodes/NodeRow.vue`; autobyteus-661 not built |
| Q "copy" wording in server comments | **Holds** | 112 comment lines with "copy/copies" in `agent-collaboration`, `agent-team-execution`, `standalone-agent-run-root` |

## Requirements (one per remaining item; the outcome the Task states)

| ID | Item | Requirement | Verification |
| --- | --- | --- | --- |
| REQ-A | A | No `<i class="fa…">` icon remains in the web; the upload spinner and the Clear icon render; a check fails on any new one | component spec + a grep guard in the web boundary checks |
| REQ-B | B | The Memory page paging and raw-trace labels are localized (en, zh-CN); the literal audit flags such literals | spec + `audit:localization-literals` extended |
| REQ-C | C | `voiceInputStore.ts` split by concern (recording vs this computer's Voice Input), one public store, no behavior change | existing voice specs green; each file under 500 |
| REQ-D | D | PT-E2E-017's cause found (late live update or too short a wait) and fixed | the probe passes repeatedly under load (stated runs) |
| REQ-E | E | The dead name removed; `ExtensionCard.vue`, `ExtensionDialogs.vue`, `VoiceMicrophonePanel.vue` covered by the script-literal check | audit run |
| REQ-H2 | H2 | An in-app execution link clicked while a Team's recovery commits focuses the linked member (the inspection retried on the new context) | spec |
| REQ-H3 | H3 | An invalid in-band snapshot enters `reopen_required` like a gap | spec |
| REQ-H4 | H4 | `TEAM_STREAM_RECOVERY_WAIT` counts as waiting, not failure; no "could not recover" while the Team is only working | long-turn spec |
| REQ-I1 | I1 | After a runtime switch to native AutoByteus, the reloaded conversation shows one "Runtime changed" row (the marker), as on external runtimes | native ingest test + projection test with an existing stored run |
| REQ-I2 | I2 | MRD-04 uses the tree's current member address | the probe passes |
| REQ-I3 | I3 | The test stops the node and waits for its writes before removing its folders | passes under load |
| REQ-J1 | J1 | A user file replaced by one of the same size within the same second gets a new ETag on every file route | route test |
| REQ-K1 | K1 | `read_file` checks the size first and refuses a too-large file with a clear message; line ranges of big files are read without loading them whole | tool tests |
| REQ-K2 | K2 | Server setting descriptions are localized (en, zh-CN), the server text as the fallback | spec + audit |
| REQ-K3 | K3 | A Project Task tool's copy on a full disk names the full disk | test with ENOSPC |
| REQ-L1 | L1 | `ToolCallIndicator` takes every status icon and tone from `toolActivityStatusPresentation` | spec |
| REQ-L2 | L2 | A run's running background tasks end when its live status goes Offline, whether or not the Activity panel is open | spec |
| REQ-L3 | L3 | On the phone, a markdown relative link opens through `useMobileNavigation().openFile`; MSP-44's phone part asserted | spec + probe |
| REQ-L4 | L4 | MSP-61 waits for the Grok model row to load | probe |
| REQ-L5 | L5 | The fixture snapshot skips sockets and special files | RRB-1, SID-2 pass |
| REQ-L6 | L6 | The dead provider, its test and doc mention removed, with search evidence | build + search |
| REQ-L7 | L7 | A user-stopped tool call's "Tool execution interrupted." shows as a neutral note on the phone detail and the desktop card, live and read back | spec + probe |
| REQ-L8 | L8 | Text an agent or person wrote reads exactly as written: the markdown typographer is switched off (DEC-001) | spec with (c), (r), (tm), "--", quotes |
| REQ-L9 | L9 | The whole phone probe is green on the branch; each of MSP-17, -58, -61, -65, -82, -87 has a stated cause (product or stale case) and fix | probe run |
| REQ-L10 | L10 | The reference viewer shows its loading state from the first render; MSP-92 records texts with a MutationObserver | spec + probe |
| REQ-L11 | L11 | The comment says only the dev window's http:// origin cannot read Content-Range | review |
| REQ-M | M | Desktop small fixed-pixel text classes become rem-based; the default size is pixel-identical; Large and Extra large look right on the main screens | screenshots at three sizes (invented data) |
| REQ-P | P | The Nodes page row uses the width (identity left, details middle, actions right, or a compact grid; stacked when narrow); no behavior change | two runnable options shown to the founder first (DEC-002); screenshots at sizes, fonts, zh-CN |
| REQ-Q | Q | Server comments name a delegated run a "delegated run" or "task agent", not a "copy"; "copy" remains only for real copies | grep evidence; no behavior change |

## Decisions

| ID | Question | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | L8: keep the markdown typographer? | It changes what agents and people wrote: "(C)" becomes ©, "--" an en dash, straight quotes become curly. Messages, code-like text and file previews must read exactly as written; nothing in the product relies on smart punctuation (the heading anchor code already works around the rewrite, `useMarkdownSegments.ts:52`). **Switch it off** | Solution Designer | Decided |
| DEC-002 | P: which arrangement of a node row? | Only the look of the rows; the same functions and texts. Two runnable options were shown (IMP-22 screenshots) | (a) three columns; (b) compact | The founder, 2026-11-30: "If it's UI, I would definitely choose that that looks better layout"; he left the choice to the Solution Designer. **(b) compact**: the collaboration switch and delete sit together at the right end, so the switches line up with the "Add node" and "Remote collaboration" rows, and the rows are shorter | Founder (delegated to the Solution Designer) | Decided (b), 2026-11-30 |
| DEC-003 | J2, N: split files that are not over 500? | The team's measure is non-empty lines (code-reviewer skill; the deliveries quote it). None of these files is over it today. Splitting without a limit crossed or a concern boundary that hurts adds churn. **Drop**; C stays because the Task asks it before the next voice change crosses | Solution Designer | Decided |

## Rounds (smallest and safest first)

1. **Round 1, web and test fixes:** A, B, E, I2, I3, J1, K3, L1, L2, L3, L4, L5, L6, L8, L10, L11, D.
2. **Round 2, larger or cross-cutting:** C, H2, H3, H4, I1, K1, K2, L7, L9, M, Q.
3. **Round 3, the founder's choice:** P.

Out: F, G (the Task's DO NOT START); H1 (done in 670); O, J2, N (dropped, above).

## Scope Guardrail

- **In:** the requirements above.
- **Out:**
  - F and G;
  - any stored-name change;
  - a release (the next beta can carry it);
  - autobyteus-656, 547's visible wording, 661.
- **Preserved:** every behavior not named, with no behavior change in C and Q.
