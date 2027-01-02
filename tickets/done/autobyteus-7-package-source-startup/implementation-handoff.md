# Implementation Handoff — autobyteus-7

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-7-package-source-startup/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium, High); `Pass`, ARCH-REV-002, 9.9/10.
- Requirements doc: `requirements-doc.md` (R3 / SR-008, approved by the user 2027-01-02)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-010)
- Supplemental task artifacts: `evidence/reproduction.test.ts`, `evidence/trial.patch`, `evidence/old-skill-links-probe.mjs` with its output
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

The design is implemented as written, with two places beyond it and one moved file (Key Files, below).

1. Removing a package removes the unused links to its skills from the saved and temporary workspaces (all four link folders).
2. A start that an old link blocks is refused with `OLD_SKILL_LINKS`: old location, new location, skills, and **Use new location** (`replaceOldSkillLinks`) on the chat's error card.
3. A start that a running agent blocks names that agent.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-008`, `SR-009`, `SR-010`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Branch `fix/autobyteus-7-package-source-startup`, base `6db0e7a26c`. Code, tests and docs: `31061675dd`, `2a91edf235` (both local, not pushed). The commit after them holds only this ticket's documents and evidence.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 40 files, about 530 changed lines of source; one new server owner, one cleanup function, one mutation, one web component. High stands: a new API operation and a new removal step both delete links in the user's workspaces, next to running agents, for four linked runtimes. No persisted data, migration, security or deployment change.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` of the design's three triggers (a start path losing the `code` or the run: checked live for a single agent and a team member; another sign of ownership; a runtime linking without `RunWorkspaceSkills`). One claim of the Design Walk does not hold: see Known Risks 1.

## Reviewed Behavior Implementation Trace

Paths are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Removing a package removes its unused links | `AgentPackageService.removePackage` (after the reload, before files go) → `agent-execution/backends/package-removal/package-skill-links.ts` → `OldWorkspaceSkillLinks.removeUnused` | Done. Used links, other links, files, folders, relative links and shared-folder workspaces stay; a failure is logged and removal goes on (IMP-05, IMP-10) |
| UC-002 | After removal, the new location starts without a question | `RunWorkspaceSkills.acquire` → materializer, unchanged path | Done by UC-001. The "way back" of AC-002 was not run live |
| UC-003 | Old links left behind: explained, and settled with one button | `run-workspace-skills.ts` → `old-workspace-skill-links.ts` (`explain`, `replace`) → `agent-run-command-coordinator.ts` / team member `readiness_failure` → `autobyteus-web/components/conversation/segments/ErrorSegment.vue` → `OldSkillLinksAction.vue` → `api/graphql/types/old-skill-links.ts` | Done. Live for a single agent and a team member (IMP-10 to IMP-12) |
| UC-004 | Another agent still uses the old copy: named | `OldWorkspaceSkillLinks.usersOf` from `begin` / `settle` / `end` | Done (IMP-05, IMP-10) |
| UC-005 | The text alone is enough where there is no card | The refusal message itself | Done; covered by unit assertions on the text, not run with an application or delegated agent |
| UC-006 | Shared folders, managed sources, `ALL_INSTALLED`, project's own links unchanged | materializer, unchanged policy | Preserved (IMP-05: existing suites pass, no assertion weakened) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New: `agent-execution/backends/shared/old-workspace-skill-links.ts` (owner of uses, offers, both texts), `agent-execution/backends/package-removal/package-skill-links.ts`, `api/graphql/types/old-skill-links.ts`, `autobyteus-web/components/conversation/segments/OldSkillLinksAction.vue`.
- Changed: `backends/shared/workspace-skill-links.ts` (typed `WorkspaceSkillCollisionError`, `workspaceSkillFolderName`, `sameFolderSync`), `workspace-skill-materializer.ts`, `shared-workspace-skill-entry.ts`, `run-workspace-skills.ts`, the Claude and Codex bootstrappers, the ACP and DeepSeek factories, `agent-package-service.ts`, `skill-service.ts` (`listPackageSkills`), the command coordinator and types, `ErrorSegment.vue`, `AIMessage.vue`, mutation, generated types, en and zh-CN texts.
- Docs: server `docs/modules/skills.md` ("Old skill links") and `agent_packages.md`; web `docs/chat.md`.

Differences from the design's file inventory:

1. **Moved:** the cleanup is `backends/package-removal/package-skill-links.ts`, not `backends/package-skill-links.ts`. In `backends/` itself, the module-cycle gate found two new reciprocal folder pairs (`backends` with `claude` and with `codex`) and failed. Its content and interface are as designed.
2. **Added:** `api/security/phone-permissions.ts` lists `replaceOldSkillLinks`. A paired phone may call only listed mutations, and the requirements say the button also appears on the phone.
3. **Added:** `autobyteus-web/demo/graphql/unreachable-operations.json` records the operation for the mobile demo (its build requires it, and `sentByPhone` must equal the phone list).

## Important Assumptions

- `found` is set only for a link whose text is an absolute path, as the design's "old skill link" requires.
- A run's uses are keyed by run id; this relies on a run's release being awaited before the same run starts again (the release promise is cached, so `end` runs once per instance).
- The command coordinator tests the error type before `isMissingRunError`, so a path that contains "not found" cannot turn the code into `RUN_NOT_FOUND`.

## Known Risks

1. **Continue shows no reason for a standalone agent (design walk claim not met).** The design says the failed-turn card's refusal line shows the reason after Continue. For a standalone agent the node answers `not_accepted` with `reason: null` and publishes no error; the card says only that it could not continue, and the button appears after the next typed message (IMP-10, part 3). No acceptance criterion names Continue and it is the same for every start failure, so I recorded it as FU-003 and did not widen the change. Please judge whether that is enough. Switch model was not run.
2. **A refused send into a stopped single-agent chat loses the typed message** from the chat, for any reason of refusal (IMP-13). The card asks the user to send it again, so he has to retype. Existing web behavior, FU-002.
3. **A team member's refusal shows two cards**: the start-failure card with the button, and the send refusal's ordinary error card, which here begins `OLD_SKILL_LINKS:` because the member path prefixes any coded error (IMP-12; `describeActivationFailure`). Two cards are existing behavior for every failed member start (same IMP-12, other failure). The text stays in the message box there.
4. The refusal's body is English like every start error; title, button and result lines are translated.
5. The architecture review's AR-003 and AR-006 are wording notes; nothing was changed for them. `point` is unchanged.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Bug Fix
- Reviewed root-cause classification: Missing Invariant (nobody owns what becomes of a link whose process or package is gone)
- Reviewed refactor decision: `No Refactor Needed` beyond the typed error
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the new owner holds the decision; the materializer got no new duty (498 → 494 non-empty lines).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the message-text comparison, `"workspace-owned entry"` as a path, and an unused `rollbackRunId` parameter found in the materializer)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes` (largest touched source files: materializer 494, skill service 416; no source file's delta is over 220, the largest being the new owner at 189 lines)
- Module-cycle review notes (3, IMP-09), disposition: the new internal edges are the design's allowed edges inside the existing cyclic group; membership at depth 1 and 2 is unchanged; at depth 3 the group grows 285 → 286 by the new folder `backends/package-removal`, which exists to avoid a reciprocal pair. New reciprocal pairs: 0.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: Persisted Data / State Transition Decision
- Follows the approved decision: `Yes`
- Deviation: `None`

## Environment Or Dependency Notes

- `autobyteus-application-sdk-contracts` and `autobyteus-application-backend-sdk` were built so that all of `tests/unit/skills` loads; their `dist/` folders are untracked and not committed.
- No new dependency.

## Test Impact Plan

Written before the first source edit, on `cc5bce5b60`, from `TEST-CATALOG.md`; one correction after the run (bootstrapper tests).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `skills` | How workspace skill links are made, refused and removed changes | — |
| `agent-packages` | Removing a package gets a new step | — |
| `agent-runs` | A start is refused with a new code | 3 |
| `conversation-view` | The error segment shows a new card with a button | 3 |
| `running-agent-updates` | `RunWorkspaceSkills` gets required inputs; mid-run adds record their link | 1 |
| `claude-runtime`, `codex-runtime`, `grok-runtime`, `deepseek-runtime`, `acp-runtime` | Bootstrapper or factory passes the agent's name and the link owner; DeepSeek's profile is exported | 1 |
| `node-access`, `remote-access`, `phone` | A new mutation a paired phone must be able to send | — |
| `build-release` | The mobile demo's operation coverage must name it | — |
| `web-shell` | New localized texts | — |
| `others` | Always run | — |

Unaffected areas:

- Nothing they read, store or show changes: every group not named above.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `RunWorkspaceSkills` | `git grep -l RunWorkspaceSkills -- '*.test.ts' autobyteus-server-ts/tests` | its fixtures, `run-workspace-skills`, `mid-run-workspace-skills`, bootstrapper/session/thread tests |
| Collision error texts | `git grep -n "path collision\|being materialized\|already points to live\|already exists as a"` | materializer, collision-policy, shared and link-regression unit tests; two e2e files |
| `buildMaterializedRootPath`, `sourceCollisionError`, `replaceOwnedLinkSync` | `git grep -l` of each | none calls them directly |
| `AgentPackageService` | `git grep -l AgentPackageService -- autobyteus-server-ts/tests` | `unit/agent-packages/*`, agent-packages e2e and integration, update-notification and personal-settings tests |
| `ACTIVATION_FAILED` | `git grep -l` in server and web tests | coordinator, lifecycle, streaming and web store specs; none asserts it for a link collision |
| `ErrorSegment`, `AIMessage` | `git grep -l` in web specs | `ErrorSegment.spec.ts`, `AIMessage.spec.ts` |
| `PHONE_MUTATIONS`, `unreachable-operations` | `git grep -l` in tests | `phone-permissions-match-phone-page`, `phone-list-surface.e2e`, `mobileBuildChecks.spec.ts` |

The search for `RunWorkspaceSkills` missed the stub materializers that the two bootstrapper tests cast into the bootstrapper (`linkPath` was missing there): 8 failures in IMP-04, fixed.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| New `backends/shared/skills/old-workspace-skill-links.test.ts` (19) | `skills` | Add | REQ-001..006, AC-003..008 | New behavior |
| New `backends/skills/package-removal-skill-links.test.ts` (5) | `skills` | Add | REQ-001, REQ-002, AC-001, AC-003 | New behavior |
| `run-workspace-skills`, `mid-run-workspace-skills`, their fixtures | `skills`, `running-agent-updates` | Needs Update | AC-009 | Two required inputs; no assertion changes |
| `claude-session-bootstrapper`, `codex-thread-bootstrapper` | `claude-runtime`, `codex-runtime` | Needs Update | AC-009 | Stubs get `linkPath`; no assertion changes |
| `agent-package-service.test.ts` (+1) | `agent-packages` | Needs Update | AC-001 | The step's place: after the reload, files present |
| `agent-run-command-coordinator.test.ts` (+1) | `agent-runs` | Needs Update | AC-004 | The refusal keeps its code |
| New `OldSkillLinksAction.spec.ts` (6) | `conversation-view` | Add | AC-004, AC-006 | Title, button, progress, done, error, read-only |
| `AIMessage.spec.ts` (+1) | `conversation-view` | Needs Update | AC-004 | It hands the run to the segment |
| materializer, collision-policy, link-regression tests; `tests/unit/skills/**` with `github/runtime-generation` | `skills` | Still Valid | AC-009 | Preserved behavior; managed sources go through the changed `replaceOwnedLinkSync` |
| `phone-permissions-match-phone-page`, `mobileBuildChecks.spec.ts` | `others`, `build-release` | Still Valid | AC-004 | Pass with the new operation listed |
| `application-update-skill-folders.e2e`, `workspace-skill-links-live.e2e` | `app-pages`, `skills` | Still Valid (for API/E2E) | AC-009 | The asserted text is unchanged |

- Selected to run: IMP-01 to IMP-12

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `skills` | 43 → 45 | Still one feature | Both new files are about a run's and a package's skill links, in the folders that already hold link tests |
| `agent-packages` | 30 → 30 | Still one feature | One case about removal |
| `agent-runs` | 128 → 128 | Still one feature | One case about the command's refusal code |
| `claude-runtime` | 62 → 62 | Still one feature | A stub member |
| `codex-runtime` | 58 → 58 | Still one feature | A stub member |
| `running-agent-updates` | 15 → 15 | Still one feature | Required inputs only |
| `conversation-view` | 56 → 57 | Still one feature | The card is a segment of the conversation |

`check:test-catalog`: OK (3844 test files in 83 groups).

## Checks Run

Environment for all: Linux (Ubuntu), Node 22, `env -i` with its own `HOME` and `TMPDIR`. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Baseline: skills and agent-packages folders plus the reproduction | `cc5bce5b60` | before the change | AC-009 | `Pass` (reproduction shows today's failure) | `IMP-01-baseline.log` | `308 passed (308)` |
| IMP-02 | `pnpm -C autobyteus-server-ts typecheck` | `2a91edf235` | server | — | `Pass` | `IMP-02-typecheck-server.log` | `production errors: 0; test-file errors: 711 in 242 files (baseline 711 in 242 files)` |
| IMP-03 | `pnpm -C autobyteus-web typecheck` | `31061675dd` (web unchanged since) | web | — | `Pass` | `IMP-03-typecheck-web.log` | `test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-04 | Server unit files of the picked groups (236) | the tree that became `31061675dd`, before two later edits | server | AC-009 | `Fail` (8 stub failures, fixed) | `IMP-04-server-unit-groups.log` | `8 failed \| 2586 passed` |
| IMP-05 | Rerun of what the fix and the two edits reach, with all of `tests/unit/skills` and `tests/architecture/others` | `2a91edf235` | links, removal, coordinator, bootstrappers | AC-001, AC-003, AC-005..007, AC-009 (AC-008 by the text assertions only) | `Pass` | `IMP-05-server-rerun.log` | `497 passed (497)`; `runtime-generation.test.ts (18 tests)` |
| IMP-06 | Server integration files of the picked groups | `2a91edf235` | server | AC-009 | `Pass` (14 files live-gated, skipped) | `IMP-06-server-integration-groups.log` | `150 passed \| 59 skipped` |
| IMP-07 | Web specs: conversation-view, web-shell, phone, agent-runs, agent-packages, skills | `31061675dd` (web unchanged since) | web | AC-004, AC-006 | `Pass` | `IMP-07-web-specs.log` | `2006 passed (2006)` |
| IMP-08 | mobileBuildChecks, web and localization guards, literal audit, `codegen:check` | `31061675dd` | web | — | `Pass` | `IMP-08-web-guards.log` | `generated/graphql.ts is current` |
| IMP-09 | licensing, hygiene, secrets, test catalog, contract dist, `check:module-cycles --ticket` | `2a91edf235` | repository | — | `Pass` | `IMP-09-repository-gates.log` | `result: no new reciprocal folder pair (exit 0)` |
| IMP-10 | `node evidence/IMP-10-live-probe.mjs <worktree>`: built server, fake Codex, real workspaces and GraphQL | `2a91edf235` | all server paths | AC-001, AC-004, AC-005, AC-007 | `Pass` | `IMP-10-live-built-server.log`, `IMP-10-live-probe.mjs` | 20 `PASS`, `done, 0 failed` |
| IMP-11 | Headless Chrome: single agent, en 1440px and zh-CN 390px | `2a91edf235` | card, mutation, resend | AC-004 | `Pass` | `IMP-11-*.png` | the card, the done and failure lines |
| IMP-12 | Headless Chrome: a team member; the same member failing for another reason | `2a91edf235` | member path | AC-004 | `Pass` | `IMP-12-*` | `cards: 1`, `after resend; links` lead to `new` |

- Base merged this round: `No`
- Not run, and why:
  - Server and web E2E suites and the phone bundle probe (`test:e2e:mobile-shell`): API/E2E owns them.
  - A real provider (Codex, Claude, Grok, DeepSeek): the live checks used the test-owned fake Codex.
  - The built desktop app, macOS and Windows.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the chat's error card for a refused start, its button, and the resend.
- References: the requirements doc's UI section (card, button, "Done. Send your message again.").
- Reused: `ErrorSegment`, `TurnFailureButton`, the failed-turn card's writability rule (`canContinueFailedTurn`) and its status-line style.
- Surface used: Nuxt dev server with the development proxy in front of the built server (own data, ports and credential); Google Chrome through `playwright-core`.
- Inspected: refused, focused and pressed by keyboard, done, failure line (that one mutation answer was stubbed in the browser), answered after resend; English desktop and Chinese at 390px; single agent and team member. No page errors.
- Found and corrected: none in the card. Observed around it: Known Risks 2 and 3.
- Not verified: the phone bundle (`/mobile`); "Replacing links…" was seen only in the component spec (the real answer is too fast to catch). At 390px the desktop layout keeps both side rails, so the column is narrow and the button's Chinese label wraps to two lines.

## Downstream Coverage Hints / Suggested Scenarios

- AC-002 both ways: remove, import from the other location, start; then back. A user who moves a package from a folder to GitHub does exactly this.
- AC-003 with a real Codex that discovered the link itself, and an `ALL_INSTALLED` agent left with an old copy.
- AC-004 on the phone bundle: the user's requirement names the phone.
- A Claude, Grok or DeepSeek run: each has its own link folder.
- An Org member and a delegated agent: same member handle as the team member, not run live.
- The GitHub package's removal (links go before the files).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation self-checks, not API/E2E sign-off. Never test on the user's own packages, links or server; the repository is public, so no home paths in committed files, logs or screenshots.

## For Delivery

The user wants a beta after the merge, and `/project_task_manager` must be told before it is cut.
