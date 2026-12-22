# Implementation Revision Record — autobyteus-729

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer; initial implementation after ARCH-REV-005 Pass and user's resume | N/A | Initial Baseline | SR-017, ARCH-REV-005 | Ready for independent source review |
| IR-002 | Code Reviewer / CRR-001 / round 1 | CR-001…CR-012 | Local Fix | SR-017, ARCH-REV-005, CRR-001 | Ready for independent re-review |
| IR-003 | Code Reviewer / CRR-003 / failure-origin round 3, H1 | CR-013 | Local Fix | SR-016, SR-018, ARCH-REV-005, CRR-003, API-REV-001, DR N/A | Manager definition ready for independent source review |
| IR-004 | Code Reviewer / CRR-004 / round 4 | CR-014, CR-015 | Local Fix | SR-016, SR-018, ARCH-REV-005, CRR-004, API-REV-001, DR N/A | Manager skill ready for independent re-review |
| IR-005 | Code Reviewer / CRR-006 / failure-origin round 6, H2–H5 | CR-016…018 | Local Fix | SR-016, SR-018, ARCH-REV-005, CRR-006, API-REV-002, DR N/A | Manager instructions ready for independent re-review |

## Revision Entries

### IR-001 — Member stops, explicit Settings locks and delegated agent controls

- Trigger: [design](design-spec.md) and [review](design-review-report.md), initial implementation. Triggering findings and prior authoritative result: N/A. Classification: Initial Baseline.
- Current result: [implementation-handoff.md](implementation-handoff.md) and source through 1e40559254 on 37759a4616. SR-017, ARCH-REV-005; CRR, API-REV and DR: N/A.
- Why: record one complete baseline after the design revisions and rebase, including earlier steps 1–3. UC-001…014 / REQ-001…016 and UC-015…018 / REQ-017…022; AC-034's external manager definition is not in this checkout.
- Delta: status contracts and Team root; GraphQL stop and selection changes; live member fencing and stopped writer; explicit Settings/agent permissions in Team and standalone lanes; delegated ownership/status/choices, native/MCP bindings and journal. Shared Team draft, copy-by-copy confirmation, scope locks, reset, desktop/phone Settings, demo, locales and docs.
- Checks: see IMP-01…50 and [evidence](evidence/implementation/sr017/IMP-results.md). Repaired identical-save, live Idle and invalid-target regressions; scoped unit/integration, static and render checks passed. Typecheck gates pass against existing test debt; server debt reduced.
- Next: **Code Review**, Large / High confirmed. Inspect concurrent activation, shutdown and write failures, exact delegation and copy confirmation. Integrated API, browser/phone, live tools and manager checks remain downstream. No delivery action.

### IR-002 — Report interrupted work even on stop failure and correct Settings behavior

- Trigger: /code_reviewer [CRR-001](code-review-report.md), round 1 [record](code-review-revision-record.md), CR-001…CR-012. Local Fix. Prior: IR-001 source 1e40559254, evidence 7a759d4a1f, review Fail. Current: [implementation-handoff.md](implementation-handoff.md) and source through 33757900d1, ready for independent re-review. SR-017 / ARCH-REV-005 / CRR-001. API-REV and DR: N/A.
- Why and scope: no intended behavior or design change. UC-002…010, 012, 014, 017. CR-001: Team and standalone shutdown report accepted fences, not refused attempts. A failed finish or end record keeps interruption evidence. Member stops account for the interrupt before releasing. Added failure/throw, partial-fence and both-adapter tests. CR-010…012: corrected the required registration list, removed unused symbols and corrected comments.
- CR-002…009: desktop and phone share a comparison for own unsaved changes; per-subject pending stops; shared modal keyboard handling; remote Teams retain their plain badge; last-turn failures affect display only; Team notice names the Team. Reduced motion respected. Store owns confirmation and draft planning for views.
- Evidence: [IR-002](evidence/implementation/ir002/IMP-results.md) and Checks Run. Remaining risk: full architecture has the base failure FU-729-15, already sent by Solution Designer. Connected UI, real providers, integration with the latest target, AC-034 and the executable work in IR-001 remain downstream.
- Route: Large / High confirmed; Code Reviewer for CRR-001 fixes. No merge or release.

### IR-003 — Project Task Manager tools and consent to resume

- Trigger: /code_reviewer, [CRR-003](code-review-report.md) round 3 [record](code-review-revision-record.md), CR-013 (High), [API-REV-001](api-e2e-revision-record.md) [H1](api-e2e-execution-coverage-report.md). Local Fix. SR-016, SR-018 / ARCH-REV-005 / CRR-003 / API-REV-001 / DR N/A.
- Prior: IR-002 software passed CRR-002 (c17a77a7ed); CR-001…012 still resolved. H1 failed on the missing four registrations at baa75f0, CRR-003 Fail. REQ-021 was approved but the definition was not implemented. Step 5d and DEC-020 specify the separate worktree and isolated test; intended behavior unchanged.
- Current: [implementation-handoff.md](implementation-handoff.md) and `autobyteus-agents` branch `codex/autobyteus-729-manager-tools`, `/Users/normy/autobyteus_org/autobyteus-agents-worktrees/manager-tools-729`, main baa75f0 → ba35b54. No software source or test change.
- Delta: REQ-021 / AC-034, UC-015…018. Under `agents/project-task-manager/`, `agent-config.json` gains only four tool entries. `skills/project-task-management/SKILL.md` covers user-requested changes, wait or stop, messages to interrupted workers even after failed saves, and each member's runtime/model/effort plus a yes before resuming a stopped team. Dispatch, follow-up, release, closed-Task and scenario instructions apply that rule.
- Checks: IMP-68 reproduced four missing entries; IMP-69 exact config delta, package resolution and links passed; IMP-70 consent and scenario checks passed. These checks do not prove live model behavior.
- Route: Large / High confirmed; Code Reviewer for CR-013. H1 rerun, isolated AC-034 chat and open API/E2E cases remain downstream. No merge before the founder's yes; no launch against the main checkout.

### IR-004 — Distinguish unreadable status from a stopped team

- Trigger: /code_reviewer, [CRR-004](code-review-report.md) round 4 [record](code-review-revision-record.md), CR-014 and CR-015. Local Fix. SR-016, SR-018 / ARCH-REV-005 / CRR-004 / API-REV-001 / DR N/A.
- Prior: IR-003 ba35b54, CRR-004 Fail (CR-001…013 resolved). Current: [implementation-handoff.md](implementation-handoff.md), `autobyteus-agents` d1c91f2 on the same branch and worktree as IR-003. Only `agents/project-task-manager/skills/project-task-management/SKILL.md` changed.
- REQ-019/021: the status tool refuses peer teams (SC-08) and earlier chats' teams (SC-09). Step 2 preserves ordinary messages in both cases; for a new Task or continuation of a closed Task, disclose that settings are unavailable and ask whether to proceed. A known stopped team still requires the full member list and the user's yes. Step 7 and the transfer scenario point to this rule.
- Checks: IMP-71 reproduced missing instructions, IMP-72 text checks passed, IMP-73 delta, links and unchanged config passed. Not live model evidence. Large / High confirmed; Code Reviewer next. H1, live AC-034 and remaining API/E2E cases still pending. No merge or push.

### IR-005 — Make settings, restart consent and continuation explicit at the decision point

- Trigger: /code_reviewer, [CRR-006](code-review-report.md) round 6 [record](code-review-revision-record.md), CR-016…018 (High). Local Fix. SR-016, SR-018 (DEC-014, DEC-020) / ARCH-REV-005 / CRR-006 / [API-REV-002](api-e2e-revision-record.md) / DR N/A.
- Prior: IR-004 d1c91f2 passed CRR-005 (a99da8ce6a) and H1. Live [H2–H5](api-e2e-execution-coverage-report.md) failed REQ-021 / AC-034, CRR-006 Fail. CR-001…015 remain resolved. Current: [implementation-handoff.md](implementation-handoff.md) and `autobyteus-agents` ae70cd6 on the same worktree and branch.
- Delta under `agents/project-task-manager/`: `agent.md` directs an immediate skill read, identifies settings requests and requires preview and consent before resuming. `skills/project-task-management/SKILL.md` adds the settings scope to its description, checks status before messaging a team in step 3 and the scenario table, and makes continuation of each interrupted worker part of every update outcome in step 2. Status refusals still follow CR-014. No config, software source or test change.
- Validation: IMP-74/75 native catalog and agent text went from five checks false to five true. IMP-76 wording order, config, preserved behavior text and links passed. Large / High confirmed; Code Reviewer next, then isolated H2–H5 rerun. No claim that prompting alone resolves the live failures. FU-729-16 remains separate. No merge or push.
