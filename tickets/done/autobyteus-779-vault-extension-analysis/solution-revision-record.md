# Solution Revision Record — autobyteus-779

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial analysis for the founder (Task autobyteus-779, 2026-12-11) | F-01…F-07 | N/A | Ready for Approval | UC-001…UC-007, REQ-001…REQ-005, DEC-001, DEC-002 | Recommendation: only the smaller step; founder decides DEC-001 |
| SR-002 | Requirements | Founder's answer in conversation, 2026-12-11 | Q-1, DEC-001 | Ready for Approval | Ready for Approval (DEC-002 open) | DEC-001, DEC-003, REQ-003 | No extension/service; test keys = production keys; update from a test instance's Settings (T) |
| SR-003 | Requirements | Founder asked whether the file import stays, 2026-12-11 | — | Ready for Approval | Ready for Approval (DEC-002 open) | REQ-001 dropped; file import preserved | Two ways: file import (first setup, many keys) and test-instance Settings (one key) |
| SR-004 | Requirements | Founder's approval, 2026-12-11 | DEC-002 | Ready for Approval | Approved | REQ-002…REQ-005, UC-001…UC-007 | Build the smaller step in this ticket |
| SR-005 | Design (+ one requirement question) | Architecture design, 2026-12-11 | S-19…S-31, P-1, DEC-004 | Approved (requirements) | Design Ready; DEC-004 waits for the founder | UC-001…UC-005, REQ-002 (proposed drop), REQ-003, REQ-004 | `--edit-test-vault` test instance writes provider keys into the test vault; refusal message names the key; Medium / High |
| SR-006 | Requirements (approval) | Founder, conversation 2026-12-11 | DEC-004 | Approved SR-004 + design Ready (DEC-004 open) | Approved SR-006; design Ready | REQ-002, AC-002 dropped | Edit setting kept (founder: useful, keep it); route to architecture review |
| SR-007 | Requirements + Design | ARCH-REV-001 (Fail, Requirement Gap) | AR-001…AR-004 | Approved SR-006; design Ready | UC-002 Ready for Approval (DEC-005); design revised | UC-002, UC-005 lifecycle | AR-002…AR-004 fixed in the design; AR-001 put to the founder (recommend narrow UC-002) |
| SR-008 | Requirements | Founder's answer to DEC-005, 2026-12-11 | AR-001 | UC-002 Ready for Approval | Approved SR-008; design Ready | UC-002 | (N): the test instance updates what the product's Settings can; the rest stays on the file import; back to architecture review |
| SR-009 | Design | IR-001 DI-001 (implementation) | DI-001 | Design approved (ARCH-REV-002) | Design revised; re-review | UC-005, UC-003 (invariant enforcement) | Launch intake captures the edit setting before AppConfig loads `.env` (option A) |

## Revision Entries

### SR-001 — Vault as an extension: analysis and recommendation

- Phase and classification: Requirements, Initial Baseline
- Trigger: Task autobyteus-779 from `/project_task_manager`, founder's spoken request of 2026-12-11
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: `Ready for Approval`; no design (investigation-only ticket)
- IDs affected: UC-001…UC-007, REQ-001…REQ-005 (proposed), DEC-001, DEC-002
- Scenario-basis changes: rejected scenarios recorded (default vault extension, vault service, relay to the founder's node, CI live tests)
- Why recorded: first coherent baseline for the founder's decision
- Sections: all of requirements-doc.md; investigation-notes.md; analysis-report.md (new)
- Supplements: analysis-report.md (new)
- Intended behavior changed: No (nothing approved yet)
- Approval impact: none yet; DEC-001 waits for the founder
- Design/review basis: N/A
- Classification: N/A (no design)
- Handoff: see handoff.md
- Remaining gaps: Q-1 (are the test keys the same as the desktop node's), not needed for the recommendation
- Next action: the founder decides DEC-001 (and DEC-002)

### SR-002 — Founder's answer: same keys, update from a UI

- Trigger: founder, 2026-12-11 (conversation): test keys are the production keys; wants a UI instead of a file; "If for a test instance, I can update my test vault, that's also fine."
- Decided: DEC-001 (smaller step, no extension/service); DEC-003 = T, by the Solution Designer within his direction, founder informed. REQ-003 becomes the core requirement; REQ-001 (hidden prompt) stays as the terminal path.
- New evidence: `~/.autobyteus/server-data/db/production.db` is 875 MB, has a live `-wal`/`-shm` (written 2026-12-11 05:48), key file mode 600 (names and sizes only; nothing opened).
- Open: DEC-002 (build in 330 or here).

### SR-003 — Keep the file import, drop the hidden prompt

- Trigger: founder, 2026-12-11: "we're also able to ... import test vault from a secret file, right? ... your idea."
- Decided (Solution Designer, within his direction): `pnpm test-vault setup --source <file>` stays unchanged (first setup on a machine, many keys at once, scripted setups). REQ-001 (hidden-prompt CLI) is dropped: it duplicates the Settings path. REQ-002 (no build before the test-vault commands) stays, because the file import keeps using the command.

### SR-004 — Approved by the founder; built in this ticket

- Trigger: founder, 2026-12-11: "Yes, let's keep it in the scope of this ticket. … it will make my job for updating the test vault so much easier. … you can send a message to notify project task manager."
- Requirements status: Approved by the user (baseline SR-004). DEC-002 = this ticket. autobyteus-330 is covered by this ticket (the PM is notified).
- Next action: architecture design (design-spec.md), classification, route by the handoff rules.

### SR-005 — Architecture design; REQ-002 proposed for removal

- Phase: Design (and a requirement question)
- Trigger: architecture design of the SR-004 scope
- Evidence: S-19…S-31 and prototype P-1 (write while read-only readers are open: works) in investigation-notes.md
- Design: [design-spec.md](design-spec.md).
  - `pnpm isolated-app start --edit-test-vault` sets `AUTOBYTEUS_EDIT_TEST_VAULT=true`. The selector is required, and so is app launch contract 2.
  - The server's `selectSecretVaultSource` returns `access: "editable"`. `openEditableTestVault` adds one writer connection.
  - Writes are limited to `isKnownSecretId`; all other writes keep `SECRET_VAULT_READ_ONLY`.
  - The live refusal message names the test-vault key and both replace steps.
- Requirement question: DEC-004, drop REQ-002/AC-002 (recommended). Waits for the founder; requirements stay Approved at SR-004 until he answers.
- Classification: task_size Medium, architectural_risk High
- Next action: the founder answers DEC-004; then route by the handoff rules (expected: architecture review)

### SR-006 — REQ-002 dropped; edit setting confirmed

- Trigger: founder, 2026-12-11. He asked what `AUTOBYTEUS_EDIT_TEST_VAULT` is for, and was told it carries the launch option from the launcher through the app to the server, the way the selector already travels. His answer: "If it's useful, then keep it. I mean, you're the solution designer. I trust you can have reasonable solution design."
- Decided: the edit setting is kept. DEC-004 = drop REQ-002 and AC-002, the recommendation put to him twice. The Solution Designer takes his delegation as the approval and has told him so; he can reverse it.
- Requirements: Approved, baseline SR-006 (REQ-003…REQ-005). Design: no change besides the status, which is Ready.
- Classification: Medium / High (unchanged). Next action: route by the handoff rules.

### SR-007 — ARCH-REV-001 findings

- Trigger: [design-review-report.md](design-review-report.md), ARCH-REV-001: Fail, Requirement Gap, score 9.6/10.
- AR-001 (High): UC-002's named secrets, the Claude login token and the GitHub test token, have no Settings writer (confirmed, S-33). Put to the founder as DEC-005, with a recommendation to narrow UC-002 so they stay on the file import. Requirements: UC-002 is `Ready for Approval`; the rest remain Approved at SR-006.
- AR-002 (Low): fixed. The real `removeEntry` triggers (custom-provider delete, save rollbacks) and their effect on the shared vault are named.
- AR-003 (Low): fixed. The inventory gains `secret-vault-types.ts` (error-code union) and `secret-vault-store.ts` (comment); the dependency row is completed.
- AR-004 (Low): fixed.
  - The order of checks is stated (real data first).
  - `server-runtime.ts` wraps the source selection in place.
  - The Docker-node claim is split out as residual risk R-1.
- Implementation notes from the review were copied into the design spec's Guidance. The investigation-notes Supplement Inventory status line was updated.
- Next action: the founder answers DEC-005, then the Solution Designer aligns UC-002 in the requirements and the design's UC table and returns the package to `/architecture_reviewer`.

### SR-008 — UC-002 narrowed (founder)

- Trigger: founder, 2026-12-11. He asked which two secrets were meant (the Claude login token, the GitHub test token) and said: "whatever our real product supports … I think our test vault can support that"; for the rest, "we have to do it like the normal way".
- Decided: DEC-005 = (N). UC-002 is narrowed: the test instance writes what the product's Settings writes, and secrets without a product Settings screen stay on the file import. Requirements: Approved, SR-008.
- Design: UC table row aligned. ARCH-REV-001's Low findings were already fixed in SR-007. No structural change.
- Next action: back to `/architecture_reviewer` for the next round.

### Review note — ARCH-REV-002 Pass (2026-12-11)

- `/architecture_reviewer`: Pass on SR-007/SR-008, Medium / High, 9.9/10; AR-001…AR-004 resolved. Two Low findings (AR-005 Design Walk, AR-006 Use Cases) are left for implementation to fix in passing; see design-review-report.md. The Pass counts as design approval (founder rule). The reviewer routes the package to `/implementation_engineer`; there is no Solution Designer forward.
- AR-005 and AR-006 (written Lows) were fixed by the Solution Designer in its own documents the same day, so implementation need not touch them. There is no structural change.

### SR-009 — DI-001: edit setting taken by a launch intake

- Trigger: implementation IR-001 DI-001, with a probe (S-34). Reading `AUTOBYTEUS_EDIT_TEST_VAULT` from `process.env` did not keep a data-folder `.env` out: `AppConfig.initialize` copies the `.env` into `process.env` before server-runtime runs.
- Consequence as built:
  - a Settings write of the name makes a selector-only instance editable;
  - a non-real-data node without a selector fails startup and cannot be fixed from Settings.
- Decision (Solution Designer, Design Impact; intended behavior unchanged): option A.
  - New `test-vault/test-vault-edit-intake.ts`, imported second in `app.ts`. It captures and deletes the launch value; server-runtime uses `launchTestVaultEditSetting()`.
  - A `.env` line is ignored. B (forbid the generic setting) is not needed once the `.env` is ignored. C (accept) was rejected because it breaks the invariant.
- Also confirmed: implementation's narrowing of the live-test module-graph guard (exactly the import-free naming leaves, plus no `node:sqlite`) matches the design's Dependency Rules and is now written there.
- Classification: Medium / High (unchanged). Route: Architecture Design Complete → `/architecture_reviewer` (a High-risk design revision before dependent implementation).
- Design case: docs/design-cases.md Case 46 added (the number is final at merge, per that file's rule).

### Review note — ARCH-REV-003 Pass (SR-009), 2026-12-11

- Pass, 9.9/10. The reviewer routes to `/implementation_engineer`. AR-007 (data-contract reader row), AR-008 (DI-001 regression tests in the Guidance) and AR-009 (inventory line) were fixed by the Solution Designer in its own documents. The code-comment part of AR-007 and the two tests are implementation's, and are named in the Guidance.
