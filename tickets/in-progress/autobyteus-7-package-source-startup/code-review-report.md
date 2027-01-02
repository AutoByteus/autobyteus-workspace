# Code Review Report — autobyteus-7

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Reviewed as context, all in this ticket folder: `requirements-doc.md` (R3), `investigation-notes.md` (with E12), `solution-revision-record.md`, `design-spec.md` (SR-010), `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`
- Supplemental Task Artifacts Reviewed As Context: `evidence/app-reproduction.md`, IMP-09 to IMP-13 and their screenshots
- Relevant revisions: `SR-008` to `SR-010`, `ARCH-REV-002`, `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-001`
- Current Review Round: `1`; Latest Authoritative Round: `1`; Prior Review Round: `N/A`
- Review Scope: `Full Review`
- Trigger: implementation complete (IR-001)
- Commits: base `6db0e7a26c`; code `31061675dd`, `2a91edf235`. Later commits hold ticket documents only. `origin/personal` is still at the base.
- Failure-origin and delivery fields: `N/A`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`. Independent source review required: `Yes`.
- Confirmed: a new API operation and a new removal step delete links beside running agents, for four runtimes.

## Review Scope

- Reviewed: all changed server and web source, docs, tests and generated files.
- Excluded: what the change does not touch. The recorded checks were read, not rerun.
- Run by this review, in a scratch checkout: a shared-folder probe (3 cases) and 18 planted faults (`evidence/code-review/`).

## Use Cases And Behavior Basis

- Requirements basis understood, design paths verified against the code, design review ARCH-REV-002 confirmed.
- Behavior-basis status: `Confirmed`. Changed or newly discovered behavior: none. Remaining ambiguity: none.

| UC ID | Status | Implementation path and lifecycle evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-package-service.ts` `removePackage` calls the cleanup after the reload and before the GitHub files go. `package-skill-links.ts` covers saved workspaces outside shares, the temporary one, and four link folders. `listPackageSkills` scans the same layout as the catalog, so names and paths match the text the materializer writes. It catches its own failures; `removeUnused` also catches per link |
| UC-002 | Confirmed | Unchanged path once the links are gone |
| UC-003 | Confirmed | `acquire` → rollback → `end` → `explain` → `OldSkillLinksError`. Single agent: the coordinator keeps the code. Member: `describeActivationFailure` passes the error's own `code` to the card. Button → `replace`: use check for all links first, then the text check and removal per link, all synchronous |
| UC-004 | Confirmed | `usersOf`: a settled run counts with the link that stands there, an unsettled one only with the source it asked for |
| UC-005 | Confirmed | Both locations and the ways out are in the text. Where a caller gets the description, it starts with the code, as for every coded error |
| UC-006 | Confirmed | The materializer's decisions are unchanged; `instanceof` replaces the text comparison. `replaceOwnedLinkSync` refuses the same states as before |

Workspace paths: runs and the saved list use the same lexical form (`canonicalizeWorkspaceRootPath`), so a workspace opened through a symbolic link still matches its own uses.

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor and goal | Entry | Shape | Path and outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to UC-004 | User | Moves a package from a folder to GitHub and goes on working | Settings, chat | Normal | As in the table above | E2, E3, E12 | Supported Normal Scenario | Use |
| SC-2 | REQ-006, MP-001 | User | A project keeps its own relative skill link, here in a shared folder | Chat | Explicit edge | `SharedWorkspaceSkillEntry.publish` → `explain` returns today's refusal | `shared-workspace-skill-entry.ts`, AR-001 | Supported Explicit Edge Scenario | Use |
| SC-3 | UC-003 | User | Presses Continue on a standalone agent's failed turn while old links block the start | Failed-turn card | Rare | Answer without a reason; the next message brings the card | IMP-10, part 3 | Supported, not named by a criterion | Follow-up FU-003 |

### Candidate Finding And Mechanism Gate

| ID | Observation | Basis | Reality check | Consequence and evidence | Disposition | Scope |
| --- | --- | --- | --- | --- | --- | --- |
| CA-1 | The changed line for a relative link in a shared folder has no test | SC-2, AR-001 | A project's relative link works in every clone, so also in a shared folder | Behavior is right (probe, 3 of 3). With the line put back to the target, all 85 existing tests pass and the probe fails | Promote, `Low` | This ticket: CR-001 |
| CA-2 | `removeUnused` counts and returns what nobody reads | Design principle 17 | Structure | One caller, `package-skill-links.ts:44`, ignores it | Promote, `Low` | This ticket: CR-002 |
| CA-3 | An E2E file's comment quotes a refusal text that its case no longer gets | Comment follows code | Structure | `application-update-skill-folders.e2e.test.ts:4` describes live agents holding the folder; that refusal now reads "is still used from its old location by …" | Promote, `Low` | This ticket: CR-003 |
| CA-4 | Continue gives no reason for a standalone agent | SC-3 | Needs a failed turn as the last thing in the chat, a package move after it, and links the removal did not see | The same on the base for every start failure: `continueTurnResultOf` sends a reason only for a refused switch. The start can still be settled from the chat | Promote | Follow-up FU-003 |
| CA-5 | Two cards for a team member, the second without a button | UC-003 | Ordinary | Existing for every failed member start; the first card has all that UC-003 promises | Promote | Follow-up FU-004 |
| CA-6 | One workspace saved under two paths: a used link is not recognized through the other path | REQ-006 | Needs both paths saved, a running agent in one, and the removal meanwhile | As MP-003 | Reject | — |
| CA-7 | A late release of an earlier instance ends the new instance's uses | — | Starts of one run wait for the release | No path found | Reject | — |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Table above; 12 of 18 planted faults caught; of the six survivors five are harmless and one is CR-001 |
| Approved supplemental artifacts | 1 | N/A | None define behavior |
| Data contract | 2 | Pass | `code`, `message`, run id, count and error text as designed; the client sends no path |
| Persisted data | 2 | Pass | `Not Affected`; nothing stored |
| Reusable and tight structures | 2 | Pass | One folder-name function, one `sameFolderSync`; each error field has one meaning |
| Spines | 3 | Pass | DS-001 to DS-004 run in the designed order; `settle` follows the materializer without an await |
| Off-spine concerns | 3 | Pass | Where to look (`package-skill-links.ts`) is apart from the rules |
| Design health preserved | 4 | Pass | Missing invariant now has an owner |
| Ownership, reuse, coordination, duplication | 4 | Pass | The registry decides the release, `uses` what may not be taken away |
| Empty indirection | 4 | Pass | None |
| Authoritative Boundary Rule | 4 | Pass | `AgentPackageService` uses only the cleanup function; the materializer does not know the new owner |
| Dependency graph | 5 | Pass | IMP-09: no new reciprocal folder pair, the top two levels keep their members. At level 3 the existing group gains only the new folder `backends/package-removal`, whose edges are the planned ones with AR-006's two. Coordinator → `old-workspace-skill-links.ts` follows from the design's inventory |
| Visible dependencies | 5 | Pass — deviation recorded, reason holds | `getOldWorkspaceSkillLinks()` is made on first use and needs nothing (design, Dependency Rules); `oldLinks` is a required value |
| Interfaces | 6 | Pass | One subject and one explicit identity each |
| Separation of concerns, placement, layout | 7 | Pass | The moved file is right: in `backends/` it made two folder pairs depend on each other; reason recorded |
| Naming | 8 | Pass | Words the user was told |
| Patch-on-patch | 9 | Pass | None |
| Test scenarios and assertions | 11 | Pass, one gap | Real materializer and file system; CR-001 |
| Fixtures and structure | 11 | Pass | |
| Stale tests | 11 | Pass | No assertion weakened. The live E2E at `workspace-skill-links-live.e2e.test.ts:337` uses a real folder, whose text is unchanged |
| Tests outside the picked groups | 11 | Pass | `None` |
| Placement and names of added tests | 11 | Pass | Each in its group's folder |
| Catalog | 11 | Pass | No entry needed; check OK (IMP-09) |
| Group Evaluation | 11 | Pass | An answer for each group with changed tests; the files bear it out |
| API/E2E readiness | 11 | Pass | |

The two additions beyond the inventory are right: a paired phone may call only listed mutations and the requirements name the phone; the demo list must match that list.

## Source File Size And Structure Audit

Effective non-empty lines. No file is over 500 and no delta over 220. SoC, ownership and placement: `Pass` for each; no action.

| Source File | Before | After |
| --- | --- | --- |
| `backends/shared/old-workspace-skill-links.ts` | 0 | 169 |
| `backends/package-removal/package-skill-links.ts` | 0 | 47 |
| `backends/shared/run-workspace-skills.ts` | 161 | 192 |
| `backends/shared/workspace-skill-links.ts` | 227 | 262 |
| `backends/shared/workspace-skill-materializer.ts` | 498 | 494 |
| `backends/shared/shared-workspace-skill-entry.ts` | 213 | 213 |
| `claude-session-bootstrapper.ts` / `codex-thread-bootstrapper.ts` | 144 / 313 | 148 / 317 |
| `acp-agent-run-backend-factory.ts` / `deepseek-harness-agent-run-backend-factory.ts` | 224 / 50 | 229 / 51 |
| `agent-run-command-coordinator.ts` / `agent-run-command-types.ts` | 345 / 80 | 347 / 81 |
| `agent-package-service.ts` / `skill-service.ts` | 378 / 411 | 384 / 416 |
| `api/graphql/types/old-skill-links.ts` / `schema.ts` / `phone-permissions.ts` | 0 / 125 / 160 | 13 / 127 / 161 |
| `OldSkillLinksAction.vue` / `ErrorSegment.vue` / `AIMessage.vue` | 0 / 25 / 127 | 51 / 32 / 128 |

Generated types, texts and the web's mutation and code lists: small additions only.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | |
| No legacy old-behavior retention | Pass | Text comparison and false source path are gone |
| Dead code removed in touched files | Pass, one small rest | Unused `rollbackRunId` removed; CR-002 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
| The count in `removeUnused` | Unread value | CR-002 | No reader | Return nothing |

## Docs-Impact Verdict

- Docs impact: `Yes`, done: server `skills.md`, `agent_packages.md`, web `chat.md`; they match the code.

## Additional Material Premise Validation

MP-001, MP-002, MP-003: `Confirmed`. New or reclassified: `None`.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | |
| 2 | Data Contract And Data-Model Tightness | 10 | |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | |
| 5 | Dependency Graph And Direction | 10 | |
| 6 | API / Interface / Query / Command Clarity | 10 | |
| 7 | Separation Of Concerns And File Placement | 10 | |
| 8 | Naming Quality And Local Readability | 10 | |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | |
| 10 | Cleanup Completeness | 9.2 | CR-002, CR-003 |
| 11 | Tests And API/E2E Readiness | 9.5 | CR-001 |

Overall: 9.9.

## Findings

None blocks. All three: `Local Fix`, `Low`.

### CR-001 — No test holds the shared-folder half of "a relative link is never offered"

- Category 11. Protects REQ-006, UC-003 and the architecture finding AR-001. Candidate CA-1.
- `shared-workspace-skill-entry.ts:84-86` now passes the link's own text, so that `explain` knows a relative link. The behavior is right, but putting the old value back fails no test.
- Why `Low`: the behavior is verified here and AC-006 is proven for an ordinary workspace; only the regression guard is missing.
- Action: one case in the `skills` group. `evidence/code-review/CRR-001-shared-folder-probe.test.ts.txt` has it ready (first case). API/E2E can add it with its own coverage.

### CR-002 — `removeUnused` returns a count nobody reads

- Category 10. Engineering contract: no value without a reader. Candidate CA-2.
- `old-workspace-skill-links.ts:144-156`; its one caller ignores the result.
- Action: return nothing and drop the counter, when the file is next touched. Not worth a round of its own.

### CR-003 — A test comment quotes a refusal that changed

- Category 10. Candidate CA-3.
- `tests/e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts:4`. Comment only; no assertion depends on it.
- Action: drop the quoted words. API/E2E can do it while it runs the file.

## Answers To The Implementation's Questions

1. **Continue (FU-003): a follow-up is enough.** No criterion names it, AC-004 starts from a sent message, it is no regression, and the next message brings the card and its button. A Team or Org member gets its card on that path too by the code (`startForInput` publishes the same start failure event); not run live. The row in the design's Design Walk ("the card's refusal line shows the reason") is wrong for a standalone agent; the Solution Designer may correct it in passing.
2. The two additions are right.
3. The move is right.
4. The lost typed message (FU-002) is existing behavior, shown with an unrelated failure. The two cards are existing too and had no row yet: now FU-004.

## Follow-ups

- Added by this review: `FU-004`, not urgent. Confirmed: FU-002, FU-003.

## Classification

`N/A` — pass.

## Recommended Recipient

- `/api_e2e_engineer`; then `/implementation_engineer` for information.

## Residual Risks

- Claude, Grok and DeepSeek share the changed code but were not started with it; E12 gives the before picture for Claude.
- The first message of a new chat is the most ordinary way to meet the card. The screenshots show a continued chat.
- AC-002 both ways, the phone page and a real provider were not run.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: 9.9/10; below 10: category 10 = 9.2 (CR-002, CR-003), category 11 = 9.5 (CR-001)
- Recommended Recipient: `/api_e2e_engineer`
