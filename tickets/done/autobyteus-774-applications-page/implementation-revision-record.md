# Implementation Revision Record — autobyteus-774

The current code and `implementation-handoff.md` remain authoritative. This record only locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md` round 2 (ARCH-REV-002, Pass) | N/A | `Initial Baseline` | SR-006, ARCH-REV-002 | Implemented; to code review |
| IR-003 | API/E2E Engineer, round 2 message (application-listing-probe P08; founder's request to send it directly) | F-1, F-2 | `Local Fix` | API/E2E round 2, CRR-003 | Implemented; to API/E2E (API-02 rerun), then code review with the round |
| IR-002 | Architecture Reviewer, `design-review-report.md` (ARCH-REV-004, Pass on SR-009), after CRR-002 (CR-005) | CR-005; CR-001..CR-004 | `Design Impact` rework (CR-005) + `Local Fix` (CR-001..CR-004) | SR-008, SR-009, ARCH-REV-004, CRR-001, CRR-002, API-REV-001 | Implemented; to code review |

## Revision Entries

### IR-001 — The Applications page, Applications always on, the Configure panel on the run settings card

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`, round 2 (ARCH-REV-002 Pass on SR-006).
- Triggering finding IDs: N/A (AR-005, a minor note of the Pass, was fixed in passing: the standalone validator resolves the resource with its own resolver, and a resolver failure is `PACKAGE_RESOURCE_UNAVAILABLE` with `resourceName` = the ref's `localId`).
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete on branch `codex/autobyteus-774-applications-page`; the commits, checks and the rendered self-check are listed in `implementation-handoff.md`.
- Related solution revision IDs: SR-006 (requirements at SR-004)
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: CRR-001 Pass (informational to implementation; Low findings CR-001..CR-004 open, see `code-review-report.md`)
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001..REQ-016 (REQ-012 superseded by REQ-016), UC-001..UC-014, AC-001..AC-018.
- Implementation delta: the design spec's Change / Refactor Sequence in full:
  1. SDK contracts: slot `{ slotKey, defaultExecutionResourceRef }`; override without a resource ref; slot view with `resourceName`, `packageBaseline`, `savedOverride { slotKey, launchOverride }`; issue codes cut to the used set.
  2. Server: capability removed and `ENABLE_APPLICATIONS` retired; tolerant entry reader; launch configuration service, normalizer (`realignSavedMembers`), baseline builder, stored-override reader and REST routes on the new contract; the preview and available-resources routes and their transport contract removed; AR-005 fix.
  3. Apps, devkit, docs: the three in-repo `application.json` files, devkit tests and READMEs.
  4. Web: capability store, middleware and cards removed; the Applications page with its store, cards, menu and dialogs; Settings without the Applications section, `ApplicationRunsCard` in Basics.
  5. Web Configure panel: the slot, agent and team editors on `RunSettingsCard` / `RunMembersSection` with `ApplicationFolderRow`; `applicationRunSettings.ts` (W1–W6); the two run-settings additions in `RunMemberRow.vue`; the chooser, previews and member override item removed.
  6. Specs, probes (capability stubs), localization (unused keys removed), web docs, GLOSSARY, RELEASE wording, design cases 46–47.
  7. From the self-checks: AC-011 texts and comments that still named Settings → Applications; the architecture inventory test (26 → 31 application Vue files); the agent Configure card no longer shows the run settings card's run wording for an unavailable model (found in the rendered check); two probes lose the removed `setApplicationsEnabled` setup call.
- Changed files or areas: see `implementation-handoff.md` › Key Files Or Areas.
- Local validation and result: see `implementation-handoff.md` › Checks Run.
- Next recipient or routing: Code Reviewer (Large / High route).
- Remaining limitations or risks: see `implementation-handoff.md` › Known Risks; two browser probes still drive the old surfaces and are left to API/E2E.

### IR-002 — Launch readiness reads Antigravity and Grok sign-in; the four Low review findings

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/autobyteus-774-applications-page/design-review-report.md` (ARCH-REV-004 Pass on SR-009), which carries the design built for CRR-002 CR-005 (`code-review-report.md` › Failure-Origin Review); the API/E2E failure behind it is API-REV-001 API-06.
- Triggering finding IDs: CR-005 (High, Design Impact, resolved by SR-008 and SR-009); CR-001..CR-004 (Low, Local Fix, from CRR-001) fixed in the same round.
- Classification: `Design Impact` rework for CR-005; `Local Fix` for CR-001..CR-004.
- Prior authoritative result: IR-001, code review Pass (CRR-001), then API/E2E Fail (API-06) and CRR-002 Design Impact.
- Current authoritative result: CR-005 built as designed; CR-001..CR-004 fixed; implementation-scoped checks pass (IMP-14..IMP-18).
- Related solution revision IDs: SR-008, SR-009 (requirements SR-004 with the QR-003 addendum)
- Related architecture-review revision IDs: ARCH-REV-004 (ARCH-REV-003 AR-006 resolved upstream)
- Related code-review revision IDs: CRR-001 (CR-001..CR-004), CRR-002 (CR-005); CRR-003 Pass on IR-002 (informational to implementation)
- Related API/E2E revision IDs: API-REV-001 (API-06)
- Related delivery revision IDs: N/A
- Why this change is recorded: every app agent or team on Antigravity CLI or Grok Build was refused at launch readiness, even when signed in.
- Approved behavior or requirement IDs affected: REQ-013, REQ-014, UC-014, AC-013; REQ-002 (CR-002); design R-005 (CR-003); UC-009/AC-008 doc (CR-004).
- Implementation delta:
  1. `030d00ebc7`: `application-provider-credential-readiness-adapter.ts` — authority `claude_process` → `runtime_sign_in { runtimeKind: CLAUDE_AGENT_SDK | ANTIGRAVITY_CLI | GROK_BUILD }`, read by `signInReader.read(runtimeKind, { cwd: process.cwd() })`, cache key `[kind, runtimeKind]`; `unsupported` only for an AutoByteus model without a credential owner. `application-launch-host-capability-validator.ts` — availability `signedOut` → `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `{ kind: "SIGN_IN_REQUIRED", runtimeKind }`, then `continue`. Unit tests for signed in, signed out, unknown and relayed (adapter) and for signed out vs other disabled (validator); the Grok registration test's old `unsupported` expectation rewritten. `docs/modules/agent_runtimes.md`, `grok_build_runtime.md` (the "not yet runnable" limit removed).
  2. `a8db055ba1`: CR-001 `file-application-bundle-provider.ts` dead parameter and map removed. CR-002 three localized keys (en, zh-CN) used by `applicationsPageStore.ts` and `ApplicationTeamLaunchProfileEditor.vue`. CR-003 `narrowFullWidth` prop on `RunMemberRow.vue` and `RunMembersSection.vue` (default off: base classes), set only by the application team editor. CR-004 `docs/modules/applications.md`.
- Changed files or areas: as above; see `implementation-handoff.md` › Commits and Reviewed Behavior Implementation Trace (UC-014 / REQ-013 IR-002 row).
- Local validation and result: IMP-14..IMP-18 pass (`implementation-handoff.md` › Checks Run, with the IR-002 reuse note). With the two readiness source files set back, 13 of the 56 cases in the changed server test files fail.
- Next recipient or routing: Code Reviewer (Large / High route).
- Remaining limitations or risks: R-006 and R-007 as accepted by the design; the E2E fixtures' scripted Antigravity must answer `agy models` as signed in under QR-003's clean HOME (API/E2E).

### IR-003 — Replace marks its card; Esc still closes the install dialog after a swap

- Triggering role, report path, and round: API/E2E Engineer, round 2, by message (evidence `/private/tmp/api774/ev-r2/API-02/result.json`, `P08-after-replace-mark.png`, `P08-file-refused.png`), found by `autobyteus-web/tests/e2e/application-listing-probe.mjs` case P08 on a built node. Sent straight to implementation at the founder's request.
- Triggering finding IDs: F-1, F-2 (Low).
- Classification: `Local Fix`.
- Prior authoritative result: IR-002, code review Pass (CRR-003).
- Current authoritative result: both fixed; the two spec files pass (IMP-19).
- Related solution revision IDs: SR-009 (unchanged)
- Related architecture-review revision IDs: ARCH-REV-004 (unchanged)
- Related code-review revision IDs: CRR-003; CRR-004 Pass on IR-003 (informational to implementation; the package went to delivery)
- Related API/E2E revision IDs: API/E2E round 2 (F-1, F-2)
- Related delivery revision IDs: N/A
- Why this change is recorded: after a file Replace the card showed "Installed" instead of "Replaced" (UI spec TR-007 / UXJ-003, AC-005); after a refused file, Esc did not close the dialog (UI spec: Dialogs).
- Approved behavior or requirement IDs affected: AC-005, UC-005; the UI spec's dialog rule.
- Implementation delta (`2183723713`):
  1. F-1: `applicationsPageStore.markNewInstalls(before, mark, replacedPackageId)` marks the row whose `packageId` the node's install answer names (`InstalledApplicationFile.packageId`); `ApplicationInstallDialog.vue` passes it. A file install's `displayName` is its folder's base name, never the application's name, so the old name match could not hit.
  2. F-2: `ApplicationInstallDialog.vue` watches the file part's state (`chosen`, `replaceFor`) after render; when focus is no longer inside the dialog, it focuses the panel, which holds the Esc handler. Covers the refusal, the Replace question and Cancel.
  3. Specs: fixtures use an application name ("File Probe") that differs from the display name ("file-probe"); the refusal and Replace cases press a focused button and send Esc where the focus is.
- Changed files or areas: `autobyteus-web/components/applications/ApplicationInstallDialog.vue`, `autobyteus-web/stores/applicationsPageStore.ts` and their two spec files.
- Local validation and result: IMP-19 pass 19/19; with the two source files set back, the 4 new or changed cases fail.
- Next recipient or routing: API/E2E (reruns API-02 on `2183723713`), who sends the round's result with this fix to code review.
- Remaining limitations or risks: none new.

