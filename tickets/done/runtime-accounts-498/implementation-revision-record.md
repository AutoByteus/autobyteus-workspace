# Implementation Revision Record — runtime-accounts-498

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, design-review-report.md round 3 | N/A → DI-001 discovered | Initial baseline / Design Impact | SR-004, SR-005; ARCH-REV-003; CRR/API-REV/DR N/A | Blocked for design recovery |
| IR-002 | Architecture Reviewer, design-review-report.md round 4 and Solution Designer Remove addendum | DI-001 → DI-002, DI-003 discovered | Rework / Design Impact | SR-006; ARCH-REV-004; CRR/API-REV/DR N/A | Blocked for design recovery |
| IR-003 | Architecture Reviewer, design-review-report.md round 5 | DI-002 and DI-003 | Rework / Implementation Completed | SR-007; ARCH-REV-005; CRR/API-REV/DR N/A | Ready for independent code review |
| IR-004 | Code Reviewer round 1, Architecture Reviewer round 6 | CR-001–009 | Rework / Implementation Completed | SR-008; ARCH-REV-006; CRR-001; API-REV/DR N/A | Return for independent code review |
| IR-005 | Code Reviewer round 2 | CR-004 | Rework / Local Fix completed | SR-008; ARCH-REV-006; CRR-002; API-REV/DR N/A | Return for independent code review |
| IR-006 | Solution Designer resume and Architecture Reviewer rounds 8/9 | AR-014–021 | Rework / Implementation Completed | SR-009–012; ARCH-REV-007–009; prior CRR-003; API-REV/DR N/A | Ready for independent source review |
| IR-007 | Code Reviewer round 4 | CR-010–014 | Rework / Local Fix completed | SR-009–012; ARCH-REV-007–009; CRR-004; API-REV/DR N/A | Return for independent source review |
| IR-008 | Code Reviewer round 5 | CR-015 | Rework / Local Fix completed | SR-009–012; ARCH-REV-007–009; CRR-005; API-REV/DR N/A | Return for independent source review |
| IR-009 | Architecture Reviewer round 10, API-10g evidence question | AR-022 | Rework / Implementation Completed | SR-013; ARCH-REV-010; prior CRR-006; API-REV-001; DR N/A | Return for independent source review |
| IR-010 | Architecture Reviewer round 11 after API-05a and Code Reviewer rounds 7–8 | CR-016, AR-023 (text) | Rework / Implementation Completed | SR-014; ARCH-REV-011; CRR-007/008; API-REV-001; DR N/A | Return for independent source review |
| IR-011 | Architecture Reviewer round 13 after the changed Switch rule | AR-024 to AR-027 | Rework / Implementation Completed | SR-015, SR-016; ARCH-REV-012, ARCH-REV-013; prior CRR-009; API-REV-001; DR N/A | Return for independent source review |
| IR-012 | Code Reviewer CRR-013 after API-REV-004, and Solution Designer SR-018 | CR-018 | Rework / Local Fix completed | SR-017 (replaced), SR-018; ARCH-REV-013; CRR-013; API-REV-004; DR-001 (held) | Return for independent source review |

### IR-001 — First-use history retention

- Prior: N/A. Current: Design Impact to Solution Designer, Large / High unchanged.
- Approved REQ-006, REQ-008, UC-002/003/004/007, AC-005/009. The prototype's existing-entry-only rule leaves the first vendor history on a removable account. SR-005's write boundary does not authorize creating history in the Default store.
- Delta: no product code. Commit 139ad22cb5 captures the unchanged E-20 walk.mjs dependency, IMP-01-first-conversation.mjs and .txt under evidence/. Plan and detailed recovery request in implementation-handoff.md.
- IMP-01: isolated Codex 0.179.0 app-server + loopback stand-in. Empty existing Default sessions directory: resume survives Remove. Missing: not found before and after Remove, rollout lost. No real-account actions. No other runtime or product validation claimed.

### IR-002 — History recovery and account-specific presentation

- Prior IR-001 Design Impact (DI-001). Trigger: Architecture Reviewer round 4 ARCH-REV-004 Pass, SR-006, plus Solution Designer's ordering addendum. Current Design Impact DI-002/003 to Solution Designer. Large / High unchanged. CRR/API-REV/DR N/A.
- UC-001–010 checkpoint: 4e001802ed adds runtime-accounts, shared-store preparation and credential environment leaf. a2dd01a419 begins server account/status actions, launch/restore and movement, removal checks, GraphQL, failure label contracts, trace, replay and web folding. Not built, rendered or ready for review.
- IMP-02 MP-004 real agy 1.6.1 placed the database and sidecars in Default (location only). IMP-04 production manager: Codex resume after Remove now succeeds with or without prior sessions, closing the IMP-01 reproduction at that boundary (AC-014). No real-account actions.
- DI-002 (REQ-006/007, AC-007/008): IMP-03 reproduces wrong-account resets on Continue and reload; a label alone does not select the failed process's usage. DI-003 (AC-013): UXJ-009 depends on account presence while UC-010's file read is forbidden. Required decisions in implementation-handoff.md.
- Evidence 3183d9647a, 42c8efac2e. IMP-05 catalog OK, ticket comparison zero new reciprocal pairs, integrated comparison unavailable. Four cycle advisories, three size fixes, test/fixture, UI and integration work remain for rework.

### IR-003 — Account-specific readings, Settings and lifecycle completion

- Prior IR-002 Design Impact DI-002/003. Trigger: Architecture Reviewer round 5 Pass (design-review-report.md, architecture-review-revision-record.md ARCH-REV-005, SR-007). Current: Implementation Completed for Code Review. Large / High confirmed. CRR / API-REV / DR N/A.
- UC-001–010, AC-001–014. 5e44dde1c8 and 0a56b8d4cb complete server and web: identify the failed process in live/replay data, match only its reset, invalidate on Use and suppress ids in agent tool answers (DI-002, AC-007/008/011). API-key Settings reads stored labels without vendor checks; launches bypass selection (DI-003, AC-013). Includes generated contracts, GraphQL, Settings, localization and card tests.
- 6d1a138a95, c8a9778d1c, c51c13ee88: preparation races and metadata, account-aware fixtures, lease/event projection, transition dependency and background tests. d24cbfee51: demo inventory of desktop-only mutations.
- Evidence 69a9672f6f, f1a5dbb9b3: IMP-06–12. Web 111 tests; isolated server selection passed across runs including 16/16 remote delegation after four timeouts, mover selection 134/134. Both typecheck baseline gates, contracts, codegen, rendered controls, demo build, catalog and ticket comparison passed. First-use Codex resume survived removal again. Origin/personal not integrated (module gate exit 2); independent validation and ASM-001–003 outstanding. No real-account actions.

### IR-004 — Preserve the failed generation and report work remaining after Use

- Prior IR-003 ready for review, then Code Reviewer round 1 failed, `code-review-report.md` and `code-review-revision-record.md` CRR-001 CR-001–009. Trigger: Architecture Reviewer round 6 Pass `design-review-report.md` / `architecture-review-revision-record.md` ARCH-REV-006, SR-008 for CR-003/004. Current: Implementation Completed for Code Review. Large / High unchanged. API-REV / DR N/A.
- UC-001–008 and preserved UC-009/010. Delta df0a084a1e..5919333af6. 912ba682dd: stamp generation id before delivery, tolerate missing labels, isolate corrupt metadata, classify the stamped account, count working agents for Use and Remove, expose and render the note, follow Default links, repair comments and refusal. 8b9bede8b3: owner-level tests including two input paths, roots, live member and process exits. 60b7081827 and d75f6ba97c: isolate focused readings by runtime, account and scope, close the switch-back race and preserve exact fallback messages. 5919333af6: remove unused imports identified in touched modules.
- Evidence 74477a7459: IMP-13 server 361 plus 38 passed, after switch-back reproduction 183 affected tests passed. IMP-14 42 web tests, generated schema, guards, demo and rendered note at both widths. IMP-15 final import changes 57 tests passed, typecheck and production gates passed. No new reciprocal pairs. Global noUnused findings outside scope recorded in FU-005; no integrated comparison until base integration. Independent review, API/E2E and real-account assumptions still outstanding. No real-account actions.

### IR-005 — Chinese switch note punctuation

- Prior IR-004 returned for review; Code Reviewer round 2 CRR-002 Fail, Local Fix CR-004 (`code-review-report.md` / `code-review-revision-record.md`). Other eight verified resolved. Current: Implementation Completed for re-review. SR-008 / ARCH-REV-006, Large / High confirmed; API-REV / DR N/A.
- UC-003/005, REQ-006, UXJ-005, VIS-021: a54de9833e changes only the join in AgentRuntimeAccounts.vue and the exact English and zh-CN assertions in AgentRuntimesManager.spec.ts. The resolved Chinese locale joins the third sentence without an ASCII space.
- IMP-16, evidence 7ee2c79acb: new Chinese full-note test red before, 37 passing after. Browser zh-CN at 1280 and 390 px, localization guards, catalog and ticket module check passed. Base integration, independent validation and ASM-001–003 remain separate. No real-account actions.

### IR-006 — Base update and approved accounts redesign

- Prior IR-005 passed source review CRR-003 (`code-review-report.md` and `code-review-revision-record.md`). API/E2E work paused at 7c0fa0c126. Trigger: Solution Designer's resume after user approval SR-010, `solution-revision-record.md` SR-009–012. `design-review-report.md` and `architecture-review-revision-record.md` ARCH-REV-007 returned AR-014–018, resolved at ARCH-REV-008; AR-019/020 incorporated in ARCH-REV-009 Pass, AR-021 Low implemented. API-REV and DR N/A.
- UC-001–012, REQ-001–011. Merge e7372ed79c (7c0fa0c126 + 4f85e08da4). 7f6c9511bf identity file and environments, baf9e418c7 PTY and transport, caeab0c9c8 login outcome and node routes, 5e886fbf00 process/turn contracts and failure readers, e1411a36ce Settings and card UI. 4bd2b0db0b identity capture for shared leases, cad9c89b11 line-scoped removal, f5b10da7b1 docs, 181ceedbda / 4996fcd8b8 member input type and cycle containment; 1eb9c3de02 unreadable-run admission and Linux hold-failure tests.
- IMP-17–20 at fe9fc6b23e: intersecting merge suites, 785 server checks plus focused reruns, terminal, 144 web, types, generated contracts, mobile demo, bilingual Nuxt preview, zero new reciprocal pairs. See implementation-handoff.md for commands, evidence, coverage decisions and residual risks. Real account actions not run. Earlier API/E2E probes need redesign updates. Result: Implementation Completed, task_size Large, architectural_risk High confirmed; Code Review required.

### IR-007 — Distinct card names and the first account reading

- Prior IR-006 ready for review, then Code Reviewer round 4 (`code-review-report.md` / `code-review-revision-record.md` CRR-004, Fail / Local Fix). No design revision. SR-009–012, ARCH-REV-007–009, API-REV/DR N/A. Large / High confirmed.
- UC-001, 006, 008–010 / REQ-002, 007, L-7, L-17; AC-001–010 contracts. Delta cab3b68065..f4c69cec85. CR-010 both card names use nameOfIdentity and middle-dot organizations. CR-011 RuntimeAccountReadings separates no reading from not applicable; AgentRuntimeStatusService includes a requested account read when the page arrives during a background pass. CR-012 refreshed execution-scope selector and guard, readiness and acquisition arguments, mover assertion, peer report assertion and import-safe fixture. CR-013 local ACP accounts follow relay.hasOwnSignIn. CR-014 VaultName restored from base.
- Evidence 61d8d05638, IMP-21/22. All 13 reported failing cases now pass. Focused server 162, extra server 157, web 132 passed. Requested 134-file run: 1,236 passed, one pre-existing NAS-83–89 failure (CRR-004 Follow-ups). Type, catalog, web guards and integrated cycles passed. Bilingual desktop and narrow browser checks confirm the two names, pending state and Switch during recheck. No real account actions; independent API/E2E and DEC-009 still pending. Current result: Local Fix complete; return to Code Reviewer.

### IR-008 — Distinguish unread accounts from an in-progress check

- Prior IR-007: Code Reviewer round 5 (`code-review-report.md` and `code-review-revision-record.md` CRR-005, Fail / Local Fix). CR-010–014 verified resolved. CR-015 High: CR-011's unread placeholder kept the page disabled and caused fast idle polling. Same SR-009–012, ARCH-REV-007–009, API-REV/DR N/A; Large / High confirmed.
- UC-001 / L-7 / TR-013; 97edd76ac2..4b11218ef1. `AgentRuntimeStatusService.list` and GraphQL project `AgentRuntime.checkInProgress: Boolean!` from the existing check scope. Regenerated the client. `useAgentRuntimes` uses this row fact, not the account or update display state, for check progress. No new reads or timers.
- Evidence 04a2dfdc40 IMP-23/24. Reproduced the stuck button and 30 polls/minute before the fix. 507 server and 105 web tests passed; type, codegen, catalog, guards and cycles passed. Nuxt preview confirmed the enabled button, keyboard recheck and refresh with synthetic restart replies. No real accounts, API/E2E or release. Current result: Local Fix complete; return to Code Reviewer.

### IR-009 — Grok identity by release line

- Prior IR-008 passed Code Reviewer round 6 (`code-review-report.md` and `code-review-revision-record.md` CRR-006, CR-015 resolved). Trigger: API-10g evidence question → E-41 and SR-013, Architecture Reviewer `design-review-report.md` and `architecture-review-revision-record.md` ARCH-REV-010 Pass with AR-022 Low. API-REV-001 (`api-e2e-revision-record.md`, `api-e2e-execution-coverage-report.md` at 882df91aea) separately reports API-05a Fail on IR-008; DR N/A. No change to Large / High.
- UC-001, REQ-002 / AC-001, DS-001. Delta 74aac57671..2dce1180f8. `grok-agent-runtime-strategy.ts` gates `whoami` on a successful raw unified version, otherwise requests `_x.ai/auth/info` over short ACP. Command and protocol share the earlier of 15 s and the caller deadline. Only `models` decides status. Revised the shared fake CLI, strategy tests and `docs/modules/agent_runtimes.md`.
- IMP-25 at 59c49af2fc: red reproduction; 244 scoped server tests passed, then 11/11 focused after expiry assertion. Type gates, catalog, licensing, artifact hygiene and integrated cycles passed. Implementation used no live vendor or account. Real 1.x gate (DEC-010) stays with API/E2E. Current result: correction complete, return for source review. No claim to resolve the parallel application-binding failure.

### IR-010 — Preserve an application's binding and event stream across replacement

- Prior IR-009: Code Reviewer `code-review-report.md` and `code-review-revision-record.md`, CRR-007 failure-origin review and CRR-008 Fail for CR-016 High (API-05a, API-REV-001 in `api-e2e-execution-coverage-report.md` and `api-e2e-revision-record.md`). No new Grok finding. E-42 / SR-014 design revision, Architecture Reviewer `design-review-report.md` and `architecture-review-revision-record.md` ARCH-REV-011 Pass, AR-023 text clarified. DR N/A. Large / High confirmed.
- REQ-006, UC-004/006/007, AC-005; DS-005 and DS-007. Delta f762d9aa61..08b4565549. Lifecycle and stream follow the id at publication; verify a real end after the lane settles. Remove restores an idle application run immediately. Owner Stop is serialized, idle shutdown and stream opening wait. Adjusted fixtures and added run, stream and transition regressions.
- IMP-26 at 9420e80834: reproduced both symptoms on prior source. 377 server and 85 conversation-order checks passed, including all affected stand-ins, plus build, type, catalog, licensing, hygiene and cycles (no new pair; extracted observer disposition in SR-014). No live account work. Current result: implementation complete, return for source review. API-05a revalidation, API-05b and independent verdict still pending.

### IR-011 — Switch stops every agent, and each continues from its work journal

- Prior IR-010: passed Code Reviewer round 9 (`code-review-report.md`, `code-review-revision-record.md` CRR-009). Trigger: the user's change of the rule, SR-015 (E-43, E-44), and SR-016 (E-45) after ARCH-REV-012 Fail; Architecture Reviewer `design-review-report.md` / `architecture-review-revision-record.md` ARCH-REV-013 Pass with AR-026 and AR-027 (Low, design text only). API-REV-001 unchanged, DR N/A. Large / High confirmed.
- UC-002 to 007, UC-011; REQ-005, REQ-006; AC-005, 006, 014. Delta `15e135ac89..35d8507f31`: source and tests `e3f06aca87`, page probe `35d8507f31`.
  - Added: the outdated rule, the run stopper, the conversation account of a run, the stop with a 10-second limit, the repeated start in both start owners, and inputs that wait for a stop.
  - Removed: quiet ends, the move at a message, shared conversations and their refusals.
- Evidence `09343558fd`, IMP-27 to IMP-31. 4,639 server tests, 66 end-to-end cases, 85 conversation-order cases and 327 web tests passed; types, catalog, guards and cycles passed (0 new pairs). Two architecture tests stay red for reasons outside this ticket (NAS-83 to 89, FU-006). A member's message during a stop was refused; reproduced, fixed and covered.
- Not run: Grok, Antigravity and an Org's units end to end on this path, Linux, real accounts. Current result: implementation complete, return for source review.

### IR-012 — A stopped Claude call reads "interrupted", and every hand-over says that nobody refused it

- Prior IR-011: passed Code Reviewer (`code-review-report.md`, `code-review-revision-record.md` CRR-010). Trigger: CRR-013 Fail, CR-018 (High), from the check on real accounts (API-REV-004, API-13k); then the user's feedback as SR-017 and SR-018 (`solution-revision-record.md`). Large / High confirmed.
- UC-004, UC-005; REQ-006; AC-005, AC-006. Delta `7520383ca2..8ea9e3270e`.
  - `36049fb2f2`: the journal reads Claude's texts for a stopped call, an approval that a stop ended and the recorder's interruption as interrupted; outcome `rejected` removed; renderer revision 7.
  - `8ea9e3270e`: the hand-over text ends with one sentence about interrupted steps.
  - `ef1ae92db1` (SR-017) was replaced by the user's decision and reverted in `4500ca4def`; nothing of it remains.
- Evidence `365421ca7b`, IMP-32 to IMP-34. 4,550 unit and architecture tests and 91 end-to-end cases passed; types, catalog, guards and cycles passed (0 new pairs). The two architecture tests that were red before stay red (NAS-83 to 89, FU-006).
- Remaining: the real Claude and the stand-in Claude's own wording are API/E2E's. Current result: return for source review.
