# Code Review Report — application-configuration-follow-ups (autobyteus-39)

This report holds the latest complete result. The latest entry is **Implementation Review round 7 (CRR-012)**, directly below. It reviews IR-007: SR-007/SR-008, `config` through the devkit's engine boundary, after delivery DR-002 and the base merge `f3dc779d18`. The earlier entries follow: CRR-009 (round 6), CRR-008, CRR-007, CRR-006 and CRR-004/005.

The earlier Round B results follow it, unchanged:
- the API/E2E failure-origin review (CRR-006);
- the Round B source review (CRR-004/CRR-005).

Round A (application pages isolated from the node) passed in CRR-002 and is delivered (DR-001). Its report is in git at `578523e59c:…/code-review-report.md`.

## Implementation Review Round 7 (CRR-012)

### Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-007 refined REQ-008/AC-009 and AC-010)
- Design Spec Reviewed As Context: `design-spec.md`:
  - "Round B revision SR-007": one engine operation, the capability check, the secret's path, the merge items, tests;
  - "Round B revision SR-008": the dedicated frozen shapes, the reader rule, the engine rule for changes, `canConfigure`, the announcement on stderr.
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-006 Pass; N-B6; MP-B04 resolved; MP-B05 Unclear, no finding). The working-tree copy has uncommitted edits by another role.
- Relevant Solution / Architecture Review Revision IDs: SR-007, SR-008 / ARCH-REV-005, ARCH-REV-006
- Delivery context: DR-002, Blocked as a Design Impact. The base's devkit (autobyteus-45) no longer imports the server.
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-007; checks IMP-29…IMP-32 with the merge rerun plan)
- Relevant Implementation Revision IDs: IR-007
- Current Code Review Revision ID: `CRR-012`; Current Review Round: 7
- Review Scope: `Full Re-Audit` of what this round wrote, `git diff f3dc779d18..f9d039de28` (24 files), plus the hand-resolved hunks of the merge `f3dc779d18` (`git show --cc`) and the FU-014 addition `822638dd26`
- Review Scope Evidence: the round reshapes DS-B1. `config` now goes devkit → engine controller → runner process → server export. It adds a frozen cross-version contract (DESIGN.md rule 9), changes the engine protocol and removes the server exports the devkit used. So every structural check is redone for the delta. The Round B code this round did not touch carries its earlier evidence (CRR-004…CRR-009): the gone rule, the transition clean-up, the data-dir parts, the bounded wait, the line editor and the setup header.
- Trigger: Implementation Engineer, IR-007; merge `f3dc779d18` (origin/personal @ `76049d5fe1`), code `f9d039de28`, docs `4ac3fde592`
- Prior Review Round Reviewed: CRR-009 (Pass) and CRR-011 (test review, Pass)
- Classification: Medium / High, confirmed. The round adds a frozen cross-version contract, a secret crossing a process boundary, and a base merge.

### Review Scope

- Read in full:
  - server: `standalone-application-configuration.ts`, `index.ts`, `standalone-data-dir.ts`, and the comment change in the host;
  - devkit: `engine-protocol.ts`, `autobyteus-engine-runner.ts`, `autobyteus-engine-controller.ts`, `commands/config.ts`, the new `commands/config-format.ts`, `package.json`;
  - the DESIGN.md rule 9 text, the normative subsection in `docs/modules/applications.md`, and the README, author guide and TESTING.md lines;
  - the AC-010 `update` case in the integration test;
  - the names and key assertions of the new devkit tests: `application-config-engine`, `-export` and `-format`, plus the `--autobyteus`/`APP_ENV` changes in the command, terminal and lock-wait tests.
- Merge: the combined diffs of the hand-resolved files (`cli.ts`, `start.ts`, the dev session, devkit `package.json`/README, `design-cases.md`). Each takes the base's `resolveAutoByteusInstallation`/`startEngineHost` with Round B's `resolveStandaloneApplicationTarget`, as SR-007's merge items say. `application-catalog-transition-service.ts` merged without a conflict hunk; its `kind` union now includes the base's `update`, and the clean-up after the `try` covers it.
- Not rerun (`reusing-test-results.md`). The handoff records the merge rerun plan by the four groups (l.161-165):
  - whole-tree checks: IMP-29;
  - the resolved files' tests: IMP-30 and IMP-31;
  - this ticket's tests whose code the base changed: IMP-31 and IMP-32;
  - the incoming tests that reach this ticket's code: the base's devkit engine tests in IMP-30, server architecture in IMP-32.

  The four meeting places are covered. IMP-29 to IMP-32 ran on `f9d039de28`'s content: devkit plain gate 99/99, `test:engine-config` 32/32, server unit and architecture 207/208 (the one failure is the base's FU-013), integration 18/18, E2E 15/15.
- `git diff --name-only 76049d5fe1 HEAD | grep /dist/`: empty. The ticket commits no build output; the `dist/` files in the range belong to the base.

### Addition in the same round: FU-014 (commit `822638dd26`, HEAD `822638dd26`)

The Solution Designer took FU-014 into this ticket (`58246e1729`). Round A's web probe `tests/e2e/application-page-isolation-probe.mjs` imports `@autobyteus/application-frontend-sdk`, which `autobyteus-web` did not declare.

- **The fix:** `autobyteus-web/package.json` gains `"@autobyteus/application-frontend-sdk": "workspace:*"` in devDependencies, like the other `@autobyteus` packages there. `pnpm-lock.yaml` gains its three-line link entry.
- **Verified by IMP-33** (`evidence/IMP-33-declared-imports-fu-014.log`):
  - `pnpm install --frozen-lockfile` exits 0;
  - `check-declared-imports` reports "Imports are declared" for all four packages;
  - the two web tests that read devDependencies pass 5/5.
- **Scope:** a devDependency of a test probe, so the shipped bundle is unchanged. No finding.

### Upstream Behavior And Production-Path Basis Confirmation

- Basis `Confirmed`; no new behavior.
- **BEH-005 / REQ-008 (SR-007).** `config` resolves the project state once, then the target and the installation. `openConfigureEngine` spawns the runner with `--operation configure --server-root` and stdout to stderr. The runner loads the entry and sends `engine` with `canConfigure`. The controller announces on stderr and checks the minimum version. `config` refuses with the update line before any prompt when the engine cannot configure. Otherwise it reads the secret (hidden prompt or stdin) and calls `run(changes)` once. The runner checks the capability again and calls `configureStandaloneApplication`. The export:
  - checks every action first (unknown → the value-free update-line refusal, nothing opened);
  - validates the package;
  - opens the data dir with the host's parts;
  - reads or saves once;
  - translates the internal view into the frozen result;
  - closes.

  Its errors are translated to value-free messages, or passed through when already value-free. The command prints only its own lines through `config-format.ts`. The secret's path matches SR-007: prompt or stdin → the IPC `run` message → the export → the vault. It never goes into argv, the environment, a log or an echo. The runner's header and the protocol comment state that requests are never logged.
- **N-B6.** Only `configure` loads the entry before `engine`. `validate`, `start` and `dev` keep the base order, with the version check before the import (`main()` returns right after `engine` when `--operation` is not `configure`).
- **AC-010 (SR-007 merge item).** The base's `update` kind is a package content replacement. The new integration case shows an update that drops A removes A's entry and secret row, keeps the value row, and leaves B alone.
- **AR-B04.** The announcement goes to stderr for `configure` (`announce = console.error`).

### Candidate Finding And Mechanism Gate (this round)

| Candidate ID | Observation | Scenario / Contract | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- |
| C-B16 | `readDeclaredFieldKind` reads `configurationFields[].kind` from the package's `application.json` with an ad-hoc JSON walk, while the devkit's validator reads the same declarations through the shared `parseApplicationConfigurationFields` (sdk-contracts) | Principle 11 | `config-format.ts` l.34-51; `validation/application-root-validator.ts` l.137 | Reject (suggestion) | The engine validates the package and the value in any case. A kind the walk gets wrong only changes how text is typed, and the engine's validator then answers with the field's message. No wrong outcome is reachable. Using the shared parser would be tidier, and the implementation may do so on its next touch of this file |
| C-B17 | The refusal line is declared twice: `CANNOT_CONFIGURE` in the runner and `CANNOT_CONFIGURE_MESSAGE` in the controller | Principle 11 | runner l.67, controller l.68 | Reject (deviation, reason holds) | The runner stays plain ESM with Node built-ins only and runs inside another product's Node, so it imports no devkit runtime module; the comment says so. The engine test asserts the line from both paths |
| C-B18 | For `configure`, the entry loads before the minimum-version check, so an installation below the minimum whose entry also fails to load reports the load failure, not the update line | N-B6, MP-B05 | runner `main()`; handoff assumption | Reject | ARCH-REV-006 accepted it (MP-B05 Unclear, no finding). Either message is value-free and tells the developer to act |
| C-B19 | The host and the command share a database (and vault) only under the same `APP_ENV` (autobyteus-623) | REQ-008 | README l.75-77, author guide l.452, module doc l.265 | Reject | An operator runs both in one environment by default. A mismatch is a misconfiguration, now documented in all three places |
| C-B20 | Package-validation errors pass through the export unchanged | SR-007 errors | export: validation runs outside the translating `try` | Reject | The design lists "the package check's own messages" among the value-free errors. They name paths and declarations, never configuration values |
| C-B21 | A few comment lines were joined past the file's wrapping (runner header, controller header, DESIGN.md rule 9 line) | Readability | Diff | Reject (cosmetic) | No reader is misled. Noted under Naming and Local Readability |

### Structural / Design Checks (delta)

| Check | Result | Evidence |
| --- | --- | --- |
| Task design health preserved | Pass | `config` reaches configuration the way `validate`/`start`/`dev` reach theirs (one controller, one runner). No server import in the devkit |
| Matches approved supplements | Pass | The shapes, reader rule, engine rule, error list and examples match SR-008 and the normative subsection word for word |
| Data-flow spine clarity | Pass | DS-B1 now runs devkit → controller → runner → export → service → store and vault, with one owner per hop |
| Ownership boundaries | Pass | The engine controller is still the only owner that spawns or talks to engines. The export owns translation and value-free errors. `config-format.ts` owns the reader rule |
| Off-spine concerns | Pass | Stdout hygiene sits at the controller (stdio and announcement); value-free errors sit at the export |
| Capability reuse | Pass | Reuses `resolveAutoByteusInstallation`, `EngineProcess`, `resolveStandaloneApplicationTarget`, the data-dir parts and `HiddenLineEditor` |
| Reusable owned structures | Pass — deviation recorded, reason holds | The frozen shapes are declared twice (server and devkit) by design: the devkit does not depend on the server (F-33), the normative text is one subsection, and `test:engine-config` proves agreement. See also C-B16 (suggestion) |
| Shared-structure tightness | Pass | The frozen shapes hold only what `config` reads; open words; secret-ness carried by `secretState`; nothing of the manifest frozen |
| Repeated coordination | Pass | `waitFor` is extracted once in `EngineProcess` and serves `handshake`, `perform` and `execute` |
| Empty indirection | Pass | `openConfigureEngine` owns the two-phase lifecycle (capability before secret); `toResult`/`toInternalChanges` translate at a real boundary |
| Separation of concerns | Pass | Formatting and typing move out of `config.ts` (191 → 114 effective lines) into `config-format.ts` |
| Dependency direction | Pass | The devkit no longer depends on the server; the runner imports types only |
| Visible dependencies | Pass | No new lookup. The existing vault/app-config lookups are used as the host uses them |
| Authoritative boundary | Pass | `config` talks only to the controller; the export is the only entry to configuration from the devkit |
| File placement | Pass | `commands/config-format.ts`; `engine/*`; the export stays in `standalone-application-host/` |
| Interface clarity | Pass | One export, one input, one result; `ConfigureEngine` with `canConfigure`, `run` and `stop` |
| Naming (Principle 15) | Pass | `configure` as the operation, `StandaloneConfiguration*` for the frozen shapes, distinct from the SDK's `ApplicationConfiguration*` |
| No unjustified duplication | Pass | See the reusable-structures row, C-B16 and C-B17 |
| Patch-on-patch control | Pass | The controller's message loop is replaced by `waitFor`, not patched |
| Dead code removed | Pass | `openStandaloneApplicationConfiguration` and the `ApplicationConfigurationChangeError` export left `index.ts`; the export's `applicationId` member is removed; the server-module import and console redirect are gone from `config.ts` |
| Test scenarios and assertions | Pass | Fake-engine tests cover the capability first, the refusal before the prompt, error passthrough, the version refusal, stdout/stderr separation, the secret only over IPC and the reader rule. The real-export tests cover every field kind and an unknown action writing nothing. The command, terminal and lock-wait tests run against the real engine |
| Fixtures/helpers | Pass | `fake-autobyteus.mjs` extended, not copied |
| No stale tests | Pass | The command test's `APP_ENV` is set once in `baseEnv`; the start helper takes the same environment |
| API/E2E readiness | Pass | Two gates: the plain `test` without a server, and `test:engine-config` with a built server |

### Source File Size Audit (delta)

Effective non-empty lines on `f3dc779d18` → `f9d039de28`. All pass the `>500` and `>220`-delta checks.

| File | Before | After |
| --- | --- | --- |
| devkit `commands/config.ts`; `commands/config-format.ts` (new) | 191; 0 | 114; 92 |
| devkit `engine/autobyteus-engine-controller.ts`; `engine/autobyteus-engine-runner.ts`; `engine/engine-protocol.ts` | 265; 222; 29 | 333; 273; 69 |
| server `standalone-application-configuration.ts`; `standalone-data-dir.ts`; `index.ts` | 106; 68; 22 | 235; 69; 22 |

### Legacy / Persisted Data

- Clean cut. The unreleased `openStandaloneApplicationConfiguration` export is removed with no alias, as SR-007 decided. The devkit has no server import left.
- Persisted data `Not Affected`.

### Docs-Impact Verdict

Already done:
- DESIGN.md rule 9;
- the normative subsection, which includes "Typing a value" and the unknown-kind line;
- the README and author guide, with `config` among the installation commands, the `APP_ENV` note and the Node requirement placed where it applies;
- the TESTING.md devkit row.

### Review Scorecard

- Overall: 9.49 / 10 (simple average); every category ≥ 9.4.

| Priority | Category | Score | Why / What would improve |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | DS-B1 through the engine boundary, one owner per hop |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | The controller is the only engine owner; the export owns translation and value-free errors |
| 3 | API / Interface / Query / Command Clarity | 9.5 | Minimal frozen shapes with open words; a capability known before the secret |
| 4 | Separation of Concerns and File Placement | 9.5 | The formatter and reader rule extracted |
| 5 | Shared-Structure / Data-Model Tightness | 9.4 | Two declared copies of the frozen shapes, recorded and proven equal. C-B16: the ad-hoc manifest read could use the shared parser |
| 6 | Naming Quality and Local Readability | 9.4 | Clear names; a few over-long joined comment lines (C-B21) |
| 7 | API/E2E Readiness | 9.5 | Plain and engine-config gates; real-export tests; merge plan recorded |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | The secret's path, value-free errors, refusal before the prompt, N-B6 order, the `update` kind |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | The old export removed without an alias |
| 10 | Cleanup Completeness | 9.5 | Server exports, the console redirect and the stale comments cleaned |

### Findings

None. Suggestions only, non-blocking: C-B16 (the shared parser for the kind) and C-B21 (comment wrapping).

### Follow-ups

- None added. FU-013 (a failure that also occurs on base) is the Solution Designer's to send. FU-014 was taken into this ticket and is fixed in `822638dd26`, verified above.

### Residual Risks

- The frozen shapes are declared twice. Agreement is proven only where `test:engine-config` runs, against a built server folder. A released installation is checked by API/E2E.
- For `configure`, the entry loads before the minimum-version check (MP-B05, accepted).
- The host and the command must share `APP_ENV` (documented).

### Latest Authoritative Result

- Review Decision: `Pass` (CRR-012)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass` (MP-B04 resolved, MP-B05 accepted)
- Score Summary: 9.49 average; every category ≥ 9.4
- Recommended Recipient: `/api_e2e_engineer`; `/implementation_engineer` gets the informational pass note

---

## Implementation Review Round 6 (CRR-009)

- Review Entry Point: `Implementation Review`
- Current Code Review Revision ID: `CRR-009`; Current Review Round: 6
- Review Scope: `Targeted Delta Review` of `git diff 5186cf903c..421cc837a6`
- Review Scope Evidence: the delta is two files, both in the CR-007 area: `autobyteus-application-devkit/src/commands/hidden-line-editor.ts` (+5/−2) and its unit test. No other code changed since `171048d178` (CRR-007), so the round-5 evidence carries forward for everything else.
- Trigger: Implementation Engineer, IR-006, code `421cc837a6`, docs `75dc09874c`
- Relevant revision IDs: SR-006, ARCH-REV-004, IR-006, API-REV-003
- Classification: Medium / High, unchanged

### Prior Finding Recheck

| Finding | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| CR-007 (a bare Escape changes the secret) | Open (CRR-008) | Resolved | `feed` now ends each write with `if (this.escape === 'escape') this.escape = 'none'`. An ESC that ends its write is dropped, so the next write's text and Enter read as typed. `csi`/`ss3` states still carry across writes, so a sequence split after `ESC [` or `ESC O` is dropped whole (case 21). ESC plus one character in the same write stays one dropped key. `readHiddenLine` calls `feed` once per data event, so a write is one terminal write, and ESC is a single byte, so the `StringDecoder` never holds it back. Unit tests cover one case per rule, including case 21's exact shape (10/10). IMP-28: devkit 68/68, 0 skipped, with terminal cases 22-26 now green (`ok 28`…`ok 32`) and the others still green |

### Candidate Gate (this round)

| Candidate | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-B15 | A link that delivers an ESC alone and its `[`/`O` in a later write now reads as a bare Escape plus printable text (`[D` would be kept) | Reject | The handoff records this limit. Terminals send a key's whole sequence in one write: the pseudo-terminal cases send arrows, Delete, Home/End and F1 that way, and all pass. The Solution Designer's intended behavior names only "split after `ESC [`" (case 21), which still holds. A split right after the ESC alone has no supported source |

### Scores

Runtime Correctness goes back from 9.0 to 9.5. Every other category is unchanged from CRR-007. Average 9.53; every category ≥ 9.4.

### Latest Authoritative Result

- Review Decision: `Pass` (CRR-009)
- Findings: none open. CR-005, CR-006 and CR-007 are resolved.
- Recommended Recipient: `/api_e2e_engineer` (rerun API-B10); `/implementation_engineer` gets the informational pass note

---

## API/E2E Failure-Origin Review of API-REV-003 (CRR-008)

### Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-008`
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Engineer, API-REV-003 `Fail` (overall confidence 91%), failure package `4d90554c67`, code under test `171048d178` (CRR-007 Pass)
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record Reviewed: the Round B rerun parts of `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md` and `api-e2e-revision-record.md` (API-REV-003)
- Failing Scenario IDs: API-B10, terminal cases 22-26 (F-3)
- Exact Failing Command / Execution Mode: `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs`. It runs in a real pseudo-terminal against a running built host, with the Escape key alone in its write and the next key about a second later.
- Failure Evidence Paths: `evidence/B-rerun-10-terminal-tests-bare-escape.log` (28 cases: 23 pass, 5 fail), `evidence/B-rerun-10-lone-escape-exploration.log` (the same inputs fed straight to the built editor)
- Testing guideline applied: `TESTING.md`; no conflict.

### Scenario basis

- SCN-006, the REQ-008 hidden prompt. The Solution Designer ruled F-3 this ticket's: it is new code of this change, with the same consequence as CR-005, and the requirements do not change. FU-012 records it as "taken into this ticket" (`follow-ups.md`; execution report l.16).
- Intended behavior, as the Solution Designer stated it:
  - a bare Escape key has no effect on what is typed before or after it;
  - the line still ends at Enter;
  - a sequence split across writes is still dropped whole. The existing case 21 (`ab`, ESC `[` in one write, then `3~c` 0.4 s later, saves `abc`) must stay green.
- The test is valid. Cases 22-26 send Escape alone in its write and then pause, which is how a terminal delivers a real Escape keypress. Each case expects the printable text exactly: `abc`, `abcde`, `abOcd`, `ab[x`, and the line ending at the first Enter. The expectations agree with case 21: an Escape that is the last character of its write is a bare key, and an Escape followed in the same write by `[` or `O` starts a sequence.

### Classification

| ID | Failure | Origin | Evidence | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-007 (F-3) | After a bare Escape, the next character is dropped, or a CSI/SS3 sequence starts. Then `abc`, Esc, `de` saves `abce`; Esc, `abc` saves `bc`; `ab`, Esc, `Ocd` saves `abd`; `ab`, Esc, `[x` saves `ab`; and `abc`, Esc, Enter does not end the line. The command still prints `Set` | **Implementation defect, and an earlier review gap (mine).** `HiddenLineEditor.take` (`hidden-line-editor.ts` l.43-58) enters `escape` state at every ESC. The pending state survives the end of the write, so the first character of the next write is read as part of a sequence. Nothing distinguishes a bare Escape (ESC as the last character of its write) from the start of a sequence | Cases 22-26 red, 1-21 and 27-28 green; exploration log, direct editor feed | `Local Fix`, `/implementation_engineer` |

### Was it detectable in source review?

**Yes. It is my second review gap on this prompt.** In CRR-007 I recorded exactly this behavior as candidate C-B10 ("a lone Esc press followed by a character drops that character") and rejected it, on the grounds that Esc is not a correction key people use at a password prompt. That reasoning repeated the CRR-006 mistake. The consequence was a secret silently changed and reported as `Set`, and my own lesson after CRR-006 was to promote such a candidate. A stray Escape keypress is ordinary; the bar is whether its consequence is a wrong secret, not whether people press it often. C-B10 is reclassified `Promote` (CR-007). Runtime Correctness drops from 9.5 to 9.0.

### Required response (CR-007)

- A bare Escape must not change what was typed before or after it, and the line must end at Enter.
- One shape that meets both this and case 21: when a write ends while the editor is in the `escape` state (an ESC with nothing after it in that write), drop the pending ESC and return to `none`. Keep a `csi`/`ss3` state that a write started across the write boundary, so a sequence started in one write and finished in the next is still dropped whole. ESC plus one character in the same write (Alt-key) may stay dropped. The exact rule is the implementation's choice.
- Cases 22-26 must turn green, and cases 1-21 and 27-28 must stay green. Add a unit case per rule to `tests/hidden-line-editor.test.mjs`. The pseudo-terminal cases are the end-to-end proof.

### Everything else in API-REV-003 (not reviewed further)

- F-1 and F-2 are verified fixed by API/E2E: 23 key cases pass, the load probe gave 0 of 163 busy answers, the host-side holds were confirmed, and the Electron 42 shell's Node 24.19 honours the wait. AC-013 / DEC-009 was rendered.
- FU-009, FU-010 and FU-011 fail on base `9cd1281f13` with the same error. FU-010 and FU-011 are urgent and were already sent by the Solution Designer.
- The durable test changes (the terminal test grown from 8 to 28 cases, `application-config-lock-wait.test.mjs`, the extended header probe) wait for the test-code review after a passing rerun.

### Latest result of this entry point

- Result: `Fail` (CRR-008); superseded by CRR-009 (`Pass`, CR-007 resolved) at the top of this report
- Classification and owner: CR-007 `Local Fix` → `/implementation_engineer`
- After the fix: source review (Targeted Delta Review), then API/E2E reruns API-B10. A later passing rerun goes to test-code review.

---

## Implementation Review Round 5 (CRR-007)

### Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-006). REQ-010/AC-013 were widened to the card pill and entry gate (DEC-009), and AC-009 gained its load condition.
- Investigation Notes Reviewed As Context: `investigation-notes.md`. F-28…F-32 cover the measurement, Prisma's bound, the 15 open sites and the setup kind; F-29 was corrected for AR-B02.
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md`, section "Round B revision SR-006" (Decision, Residual risk, DEC-009, Change Inventory, Verification)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004 Pass: AR-B02 Low, N-B4). The working-tree copy is the latest; it has uncommitted edits by another role.
- Relevant Solution / Architecture Review Revision IDs: SR-006 / ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-005; checks IMP-23…IMP-27)
- Relevant Implementation Revision IDs: IR-005
- Current Code Review Revision ID: `CRR-007`
- Current Review Round: 5
- Review Scope: `Full Re-Audit` of the round's code delta `git diff 8dee7f3fd2..171048d178`
- Review Scope Evidence: the delta goes beyond the prior findings' files. It touches shared storage (all 15 application-storage SQLite opens in 7 files, plus a new owner), the shell and the setup panel's interface (a new `setup-kind-change` event), and the devkit prompt. So every structural check is redone for the delta. The Round B code this delta does not touch carries round 3-4 evidence, its code unchanged: the gone-versus-invalid rule, the transition clean-up, the data-dir parts, the command flow and the target resolver.
- Trigger: Implementation Engineer, IR-005, code `171048d178`, ticket docs `5273ade0da`, on `342ab60d39` (SR-006 / ARCH-REV-004 Pass)
- Prior Review Round Reviewed: CRR-006 (failure-origin, Fail: CR-005, CR-006)
- Latest Authoritative Round: 5

### Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`, independent review required `Yes`. No correction: shared storage locking changes in the host and the command, a new component event, and secret input handling.

### Review Scope

- Read in full:
  - server `open-application-database.ts` and the 7 changed store/service files (all 15 sites);
  - `tests/architecture/application-database-opens.test.ts`;
  - `tests/unit/application-storage/open-application-database.test.ts`, its names and assertions;
  - devkit `hidden-line-editor.ts`, the `config.ts` change and `tests/hidden-line-editor.test.mjs`;
  - web `applicationSetupHeader.ts`, the `ApplicationLaunchSetupPanel.vue` and `ApplicationShell.vue` changes, and both catalogs;
  - the devkit README Requirements and busy lines, and the server module doc.
- Also read, because the paths reach them:
  - `ApplicationImmersiveControlPanel.vue`: the Configure slot mounts lazily (`hasMountedConfigureSection`);
  - `applicationSetupGate.ts`: loading always carries a `blockingReason`;
  - the shell's `enterApplication`/`reloadApplication`/`resetSetupGateState` flow.
- Run by the reviewer: `git diff --name-only 8dee7f3fd2..171048d178 | grep /dist/`, which is empty. Nothing else needed rerunning (skill `reusing-test-results.md`). IMP-23…IMP-27 ran on `171048d178`'s content, and the code has not changed since. IMP-27 has architecture at 15/75 after the commit, with `tracked-imports` green.
- Explicit exclusions: the B-11 rerun under agent write load, the real-terminal prompt and the rendered DEC-009 wording. These are API/E2E's.

### Prior Finding Recheck

| Finding | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| CR-005 (hidden prompt control keys) | Open (CRR-006) | Resolved | `HiddenLineEditor` keeps only printable characters. It drops CSI (`ESC [ … final 0x40-0x7E`), SS3 (`ESC O x`) and `ESC x` as whole sequences, including when split across chunks, and ignores other C0/DEL/C1. Enter ends the line; Ctrl-C cancels; Ctrl-D cancels only on empty input; Backspace pops; Ctrl-U clears. `readHiddenLine` decodes with `StringDecoder('utf8')`, so multi-byte characters split across chunks stay whole. The piped path is unchanged. The unit tests cover each rule, and IMP-25 shows the terminal tests: 1-4 stay green and 5-8 now pass (41/41, 0 skipped) |
| CR-006 (busy under load) | Open, Design Impact (CRR-006) | Resolved in the design (SR-006, ARCH-REV-004) and implemented as designed | `openApplicationDatabase(filePath, { readOnly })` = `new DatabaseSync(path, { readOnly, timeout: 5000 })`, with the exact designed signature. All 15 F-31 sites call it (platform-state 4, global 2, lifecycle 4, migration 2, journal 1, run-binding 1, engine health 1). The design text says 16, but F-31 lists 15, and the guard proves none remain. The migrator, memory-search and embeddings keep bare opens, as designed. The wait test uses real timing: a 1 s hold is waited out, a stuck lock is refused at ≈5 s, and read-only waits too. The load proof (B-11 rerun, 0 busy expected) is API/E2E's, with SR-006's escalation trigger |

### Upstream Behavior And Production-Path Basis Confirmation

- Basis status `Confirmed`. No new behavior.
- BEH-005 (REQ-008, AC-009 with load): both processes open `platform.sqlite` and the other application stores through one owner that waits up to 5 s. So the command's reads and writes and the host's writes wait instead of failing. `StandaloneDataDirBusyError` remains the answer only beyond the bound.
- BEH-007 (REQ-010 widened):
  - The panel decides the kind once (`buildApplicationSetupHeader().kind`) and emits it from an immediate watch.
  - The shell stores it (`setupKind`), resets it to `loading` with the gate state, and takes the card pill, gate title, gate description and starting-canvas description from `applicationSetupGateTexts(kind)`. A waiting reason still replaces the gate description.
  - The page panel exists only in the setup phase, and the Configure panel mounts only when opened. So after Enter the starting canvas shows the kind the page panel last reported, never a stray `loading`.
  - The texts match the requirements' DEC-009 table in en and zh-CN.
- AR-B02: the devkit README states "Node.js ≥ 22.16" under a new Requirements heading, and F-29 now names the operator's Node.
- N-B4: `application-database-opens.test.ts` asserts that the three application-storage roots contain no bare `new DatabaseSync(` except the owner file. It also asserts that every other bare open in `src` is one of three named exclusions, each with its reason.

### Candidate Finding And Mechanism Gate (this round)

| Candidate ID | Observation | Scenario / Contract | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- |
| C-B10 | A lone Esc press followed by a character drops that character (the editor reads `ESC x` as one Alt-key) | SCN-006 hidden prompt | `hidden-line-editor.ts` l.44-46 | Rejected in CRR-007; **reclassified `Promote` in CRR-008 (CR-007)**. Original reason, now withdrawn: | I applied the CRR-006 lesson and judged it by habit. Esc is not a correction key at a password prompt: in canonical-mode prompts (sudo, ssh) Esc is inserted into the password, so nobody relies on it there. Arrow keys, Delete, Backspace and Ctrl-U are the habits, and they are handled. Treating `ESC x` as Alt-x is the standard terminal reading |
| C-B11 | A host call that meets a held lock blocks the host's event loop for up to 5 s (`node:sqlite` is synchronous) | SR-006 Residual risk | Design spec | Reject (deviation recorded, reason holds) | The command holds only short single transactions. Measured waits were 0.14–0.34 s (F-29). Before this change the same moment was a failed host write |
| C-B12 | The design text says "16 sites"; there are 15 | SR-006 Change Inventory | F-31 lists 15; the guard finds no other | Reject | The count in the design text is off by one; the code and the guard are complete. The Solution Designer may correct the number (non-blocking) |
| C-B13 | `ApplicationShell.vue` keeps its 528 raw lines by putting two small declarations on one line each | Size rule | Effective lines 473 → 473 (below 500) | Reject | Not over the limit; packed one-liners already exist in the file |
| C-B14 | With kind `loading` and no waiting reason, the gate description falls back to the slots text | DEC-009 table ("still loading: the existing waiting reason") | `applicationSetupGate.ts` l.47 always gives a `blockingReason` while loading; the starting canvas appears only after Enter, which needs a loaded setup | Reject | Not reachable |

### Structural / Design Checks (delta)

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | SR-006: a missing invariant at 15 sites gets one owner; one fact (kind) with one owner | — |
| Matches approved behavior-defining supplements | Pass | DEC-009 texts match the requirements table in en and zh-CN | — |
| Data-flow spine clarity | Pass | DS-B1: every storage open waits. DS-B3: panel decides kind → event → shell renders texts | — |
| Ownership boundary preservation | Pass | The wait is owned by `openApplicationDatabase`; the kind by `buildApplicationSetupHeader`; the shell only renders. The line editing is owned by `HiddenLineEditor` | — |
| Off-spine concern clarity | Pass | Busy mapping stays at the configuration access boundary; the wait sits in the storage owner | — |
| Existing capability reuse | Pass | Reuses Prisma's bound (5 s) and the existing panel → shell event pattern (`setup-state-change`) | — |
| Reusable owned structures | Pass | One opener instead of 15 copies of an option; `applicationSetupGateTexts` sits beside the header rule | — |
| Shared-structure tightness | Pass | `ApplicationSetupKind` is one union; the header gains `kind`; the gate texts are a small three-key record | — |
| Repeated coordination ownership | Pass | The wait is no longer repeated per site | — |
| Empty indirection check | Pass | `openApplicationDatabase` owns an invariant (the wait and its bound), not a forwarder (design, Principle 13). `HiddenLineEditor` owns the editing state machine | — |
| Separation of concerns / file responsibility | Pass | The editor is extracted from `config.ts` into its own file and tested directly | — |
| Ownership-driven dependency | Pass | `application-orchestration`/`application-engine` → `application-storage/utils` (the storage owner); the guard pins the direction of use | — |
| Visible dependencies | Pass | No lookup added; the bound is a constant | — |
| Authoritative Boundary Rule | Pass | No caller opens application storage around the owner (guard) | — |
| File placement | Pass | `application-storage/utils/`; `devkit/src/commands/`; `web/utils/application/` | — |
| Flat-vs-over-split | Pass | — | — |
| Interface clarity | Pass | `openApplicationDatabase(filePath, { readOnly })` has the designed signature and no test-only parameter; `setup-kind-change` carries one typed value | — |
| Naming (Principle 15) | Pass | "setup kind" is consistent; the new localization keys follow the `ApplicationShell.preEntryGate*` pattern | — |
| No unjustified duplication | Pass | — | — |
| Patch-on-patch control | Pass | CR-005 replaced the editing loop instead of patching it | — |
| Dead code removed (Principle 7) | Pass | No leftover in the touched files: the shell's fixed gate keys are replaced, the old inline editing loop in `config.ts` is gone, and `DatabaseSync` imports became `import type` where only the type remains | — |
| Test scenarios and assertions | Pass | Real-timing wait test (hold, stuck, read-only); a guard with named exclusions; editor rules one by one including split sequences and non-ASCII; panel emit for every kind; shell texts for every kind in both locales | — |
| Fixtures/helpers coherent | Pass | — | — |
| No stale tests | Pass | The busy-lock CLI test comment was updated for the wait | — |
| API/E2E readiness | Pass | B-11 rerun and the terminal test ready; the escalation trigger is named in SR-006 | — |

### Source File Size Audit (delta)

Effective non-empty lines on `8dee7f3fd2` → `171048d178` (raw in parentheses). All `>500` and `>220`-delta checks pass.

| File | Before | After |
| --- | --- | --- |
| server `open-application-database.ts` (new) | 0 | 20 (22) |
| server the 7 store/service files | 28 / 291 / 240 / 115 / 253 / 61 / 196 | 28 / 292 / 241 / 115 / 254 / 62 / 197 |
| devkit `hidden-line-editor.ts` (new); `config.ts` | 0; 188 | 66 (73); 191 (210) |
| web `applicationSetupHeader.ts` | 26 | 53 (58) |
| web `ApplicationLaunchSetupPanel.vue`; `ApplicationShell.vue` | 490; 473 | 487 (524); 473 (528) |
| web en / zh-CN catalogs | 231 / 230 | 235 / 234 |

### Legacy / Persisted Data

- No compatibility path. The fixed gate keys were replaced, not aliased.
- Persisted-data decision `Not Affected`, as designed: no WAL, no file-mode change. The wait is a connection option only.

### Docs-Impact Verdict

- Yes, and already done:
  - the devkit README has the Requirements line and the busy wording with the 5 s wait;
  - the server module doc describes the owner, the bound and the guard.
- Delivery syncs any user-facing docs for DEC-009.

### Review Scorecard

- Overall: 9.53 / 10 (simple average); every category ≥ 9.4.

| Priority | Category | Score | Why / What would improve |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | DS-B1 and DS-B3 as designed, both directions of the wait covered |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | One owner each: the wait, the kind, the line editing; the guard enforces the first |
| 3 | API / Interface / Query / Command Clarity | 9.5 | Designed signature, typed event |
| 4 | Separation of Concerns and File Placement | 9.5 | The editor is extracted and tested directly |
| 5 | Shared-Structure / Data-Model Tightness | 9.5 | One union, one opener |
| 6 | Naming Quality and Local Readability | 9.5 | Consistent; two packed one-liners in the shell are a minor readability cost (C-B13) |
| 7 | API/E2E Readiness | 9.5 | Real-timing wait test, the guard, terminal tests green; the load rerun is ready |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 (was 9.0 in CRR-006) | CR-005 resolved; CR-006 implemented as designed; the DEC-009 flow is correct across phases |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | — |
| 10 | Cleanup Completeness | 9.6 | `import type` where only the type remains; stale test comment updated |

### Findings

None new. CR-005 resolved; CR-006 resolved by SR-006 and implemented as designed.

### Follow-ups

- None added.

### Residual Risks

- The B-11 load rerun decides SR-006's escalation trigger. Any busy answer under agent write load goes back to the Solution Designer as a Design Impact.
- A host call can block the event loop up to 5 s on a lock held that long (accepted by SR-006).
- The `timeout` option needs Node ≥ 22.16 (AR-B02, now documented). An earlier 22.x silently ignores it.

### Latest Authoritative Result

- Review Decision: `Pass` (CRR-007); superseded by the failure-origin result CRR-008 (`Fail`: CR-007 Local Fix) at the top of this report
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.53 average; every category ≥ 9.4
- Recommended Recipient: `/api_e2e_engineer`; `/implementation_engineer` gets the informational pass note

---

## API/E2E Failure-Origin Review (CRR-006)

### Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-006`
- Review Scope: `N/A` (failure-origin round; no full audit or new scorecard)
- Trigger: API/E2E Engineer, API-REV-002 `Fail`, evidence commit `231faa4c7b`, product code `c68b3b2a75` (reviewed Pass in CRR-005)
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md` (Round B part)
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (Round B part)
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-002
- Failing Scenario IDs: API-B10 tests 5-8 (F-1); API-B11 (F-2)
- Exact Failing Commands / Execution Mode:
  - F-1: `cd autobyteus-application-devkit && node --test tests/application-config-terminal.test.mjs`. The command runs as the child of a real pseudo-terminal (`python3` `pty.fork`) against a running built host.
  - F-2: `probes/API-B-config-load-probe.mjs`. The built CLI runs one process per command against `startStandaloneApplicationHost`, while agents stream from a fake LM Studio model back to back. Three samples.
- Failure Evidence Paths: `evidence/B-10-terminal-test.log`, `evidence/B-11-config-under-write-load.log`
- Testing guideline applied: `TESTING.md` as recorded in the coverage investigation; no conflict.

### Scenario basis

- **F-1.** Scenario SCN-006 (Supported Normal Scenario). REQ-008 approves "a hidden prompt on a terminal". A person typing a secret that they cannot see corrects a typo with the keys a terminal offers: Backspace, the arrow keys, Delete, Ctrl-U (clear line), and Ctrl-D (end of input). Every canonical-mode password prompt handles Ctrl-U and Ctrl-D in the terminal itself. The command reads in raw mode, so it handles every key itself and owns this behavior. The test enters through the real trigger: a real pseudo-terminal running the built CLI against a running host.
- **F-2.** Scenario SCN-006 with the design's own governing contract. The design's escalation trigger says "Return a `Design Impact` if a second process cannot safely write a data dir a running host uses (SQLite busy failures in normal use …)". REQ-008 says the command works whether or not the host is running. A standalone app's host normally runs agents, so a host whose agents are working is normal use.

### Classification

| ID | Failure | Origin | Evidence | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-005 (F-1) | Arrow keys, Delete, Ctrl-D and Ctrl-U at the hidden prompt are saved inside the secret. The command prints `Set` (exit 0), and the backend then cannot use the secret (`fetch failed`: an HTTP header cannot hold ESC or C0 characters) | **Implementation defect, and an earlier review gap.** `readHiddenLine` (`autobyteus-application-devkit/src/commands/config.ts` l.98-105) handles only `\r`/`\n`, `\u0003` and `\u007f`/`\b`, and appends every other character, including ESC sequences (`ESC [ D`, `ESC [ 3 ~`), 0x04 and 0x15. The design asked only for "hidden prompt (no echo)". The raw-mode line editor is the implementation's own choice, and with it the implementation owns standard line editing. The test is valid and not over-prescriptive: it accepts ignoring the key or a refusal that changes nothing. It requires only that the saved secret holds no control character | B-10 tests 5-8 red, tests 1-4 green; code above | `Local Fix`, `/implementation_engineer` |
| CR-006 (F-2) | Under agent write load, 8 of 146 commands (5.5%) answer `The standalone data dir is busy; run the command again.`. That is 7 of 110 with a person's pauses, 0 of 24 back to back and 1 of 12 four at once; 0 of 17 on an idle host. The busy answers include reads (`list`) as well as `set` and `set-secret` | **Design impact: the design's escalation trigger fired.** The implementation does what the design specifies: no wait, a fixed line. The design's premise "short transactions make collisions unlikely" was not measured, and the measurement now contradicts it. The cause sits in shared storage: `ApplicationPlatformStateStore` opens `platform.sqlite` per call with `new DatabaseSync(path)`, which has no busy timeout (node:sqlite's default is 0). It uses no WAL (only the memory-search and embedding stores set `journal_mode = WAL`), and it writes with `BEGIN IMMEDIATE`. So a read during a host commit fails at once as well. This is a two-way property: the host's writes have no wait either when the command holds the lock. The probe saw 0 host busy lines, but nothing in the store prevents them. The safety properties held: nothing changed on a refusal, no orphan vault entry (`orphanEntries: 0`), no secret in any output, and the last write is the one the host reads | B-11 log; store code above | `Design Impact`, `/solution_designer` |

### Was it detectable in source review?

- **CR-005: yes, and it is my review gap.** In CRR-004 I recorded this exact observation as candidate C-B7 ("the hidden prompt adds control characters … to the value") and rejected it as a suggestion. My reason was "the supported action is typing or pasting a key and pressing Enter". That was wrong. Correcting a typo at a hidden prompt is part of the approved "hidden prompt" behavior, and the consequence is material: a secret that is silently wrong and reported as `Set`, which the typist cannot see. C-B7 is reclassified `Promote` (CR-005). Lesson recorded: a rejected candidate whose consequence is silent data corruption needs the scenario judged on the user's habits, not on the narrowest "supported action".
- **CR-006: not reasonably detectable in source review.** The design delegated it to measurement (escalation trigger, AC-009 under load). Source review confirmed the specified behavior (busy mapping, fixed line, no retry). The rate is a runtime property.

### Affected score rationale (source review CRR-005, updated)

- `Runtime Correctness And Behavioral Fidelity`: 9.5 → 9.0 (CR-005: a secret with control characters is saved and reported `Set`).
- `API/E2E Readiness`: unchanged; the failures were found by the intended layer.
- CR-006 does not change an implementation score: the implementation matches the design. Its consequence belongs to the design's revision.

### Required responses

- **CR-005 (implementation).** At the hidden prompt, no control character may reach the saved secret.
  - The suggested shape: ignore escape sequences (an ESC and the bytes of its CSI/SS3 sequence) and other C0/DEL characters that are not handled, or refuse with one fixed, value-free line and change nothing.
  - Conventional meanings are a choice, not a requirement: Ctrl-U clears what was typed; Ctrl-D on empty input cancels.
  - Keep B-10 tests 1-4 green and make tests 5-8 green.
  - Pasted text is printable and stays as pasted. The piped-stdin path is out of scope: it keeps "the whole input less one trailing newline".
- **CR-006 (Solution Designer).** Decide what normal use allows, then revise the design if needed. API/E2E listed two options: accept and document the rate, or add a bounded wait on a locked database to the command's data-dir access and to the host stores that share the files. If a wait is chosen, the decision covers:
  - which stores get it: `platform.sqlite` through `ApplicationPlatformStateStore`, and possibly the vault and operational database;
  - the bound;
  - whether the host's own writes get the same wait, since the property is two-way;
  - whether WAL is in scope. WAL is a persisted-file mode change on existing data dirs, so it needs a Principle 5 decision.

  CR-005 is independent of this decision and can be fixed now. The Solution Designer may fold the two into one implementation round so API/E2E reruns once.

### Ticket scope of the other items API/E2E reported (not reviewed further; outside this entry point)

- B-05's two root-permission E2E failures and the gated-shutdown zombie (FU-009) are pre-existing or fixture issues outside this change, as API/E2E recorded.
- FU-008 (the card pill and the pre-entry gate wording) is API/E2E's follow-up for the Solution Designer. Whether it belongs in REQ-010's scope is the Solution Designer's call. I did not widen this review to it.

### Latest result of this entry point

- Result: `Fail` (CRR-006); superseded by CRR-007 (`Pass`) at the top of this report: CR-005 resolved, CR-006 resolved by SR-006
- Classification and owners: CR-005 `Local Fix` → `/implementation_engineer`; CR-006 `Design Impact` → `/solution_designer`
- After the fixes: CR-005 returns through source review (Targeted Delta Review) and API/E2E. CR-006 goes through the Solution Designer's decision; if the design changes, architecture review follows when the risk requires it, then implementation, source review and API/E2E.

---

# Source review of Round B (CRR-004, CRR-005)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004; REQ-008…REQ-011, AC-009…AC-014)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (where the design cites F-12…F-16)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-004, SR-005)
- Design Spec Reviewed As Context: `design-spec.md`, part "Design Spec — Round B" (SR-005, Ready); design case 37 in `docs/design-cases.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-006, FU-007)
- Relevant Solution Revision IDs: SR-004, SR-005
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003 Pass; notes N-B1, N-B2, N-B3; MP-B01, MP-B02). The working-tree copy has uncommitted edits by another role; I read it as context only.
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003, IR-004; checks IMP-15…IMP-22)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003, IR-004
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 4 (second round of Round B)
- Review Scope: round 3 `Full Review` of the Round B code (`git diff 9cd1281f13..c675225437`); round 4 `Targeted Delta Review` of `git diff 55d78eb765..c68b3b2a75`
- Review Scope Evidence (round 4): the delta touches only the two findings' files. CR-003: `src/index.ts`, 2 export lines removed. CR-004: devkit `standalone-application-target.ts`, `start.ts`, `standalone-development-session.ts`, `config.ts`, plus the devkit test's read-count assertions. No spine, rule, server behavior or shared interface outside the devkit resolver changes. Round-3 evidence for every other check carries forward.
- Trigger: round 3: Implementation Engineer, IR-003, code `c675225437`. Round 4: IR-004 Local Fix, code `c68b3b2a75`, HEAD `3d37407b2e`. Round B base `9cd1281f13`
- Prior Review Round Reviewed: 3 (CRR-004, Fail)
- Latest Authoritative Round: 4
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 17 changed source files in three packages (server, devkit, web). Committed transitions now delete vault entries, and a second process writes a running host's data dir and handles secret input. Confirmed.

## Review Scope

- Changed implementation and behavior reviewed, in full:
  - Server: `standalone-data-dir.ts`, `standalone-application-configuration.ts`, `start-standalone-application-host.ts`, `startup/migrations.ts`, `application-catalog-transition-plan.ts`, `application-catalog-transition-service.ts`, `application-configuration-service.ts`, `src/index.ts`.
  - Devkit: `commands/config.ts`, `standalone/standalone-application-target.ts`, `commands/start.ts`, `development/standalone-development-session.ts`, `cli.ts`, `package.json`.
  - Web: `applicationSetupHeader.ts`, `ApplicationLaunchSetupPanel.vue`, both localization catalogs.
  - Docs: GLOSSARY, `docs/modules/applications.md`, devkit README, `docs/custom-application-development.md`.
- Also read, because the paths reach them: `application-development-project-state.ts`, `load-application-devkit-config.ts` (the config import with `?mtime=`), the devkit's `cli.ts` error path, the server `package.json` (`"private": true`), the base `src/index.ts`.
- Tests read proportionately:
  - `tests/application-config-command.test.mjs` (in full);
  - the names and key assertions of the plan unit test, the transition unit test, the real-vault transition integration test, the host order test and the panel and header specs.
- Run by the reviewer:
  - `git diff --name-only 9cd1281f13..c675225437 | grep /dist/`: empty.
  - `pnpm exec vitest run tests/architecture --testTimeout=180000` on HEAD: `Test Files 14 passed (14)`, `Tests 73 passed (73)`. The implementation's whole-suite run (IMP-16) had architecture timeouts under load.
- Round 4: read the whole delta and the new test assertions. `git grep` finds no use of the two removed exports. Each action resolves the project state once: `start.ts` l.20, `config.ts` l.177 and the dev session l.44. The resolver is now synchronous and only takes `state`; its import in `config.ts` is type-only for the project state, so it loads no server module. I accepted IMP-21 (typechecks at baseline) and IMP-22 (devkit 28/28 including the read counts; server architecture plus standalone-host units 17/93); their code has not changed since.
- Explicit exclusions: a real terminal for the hidden prompt, the rendered header, the whole integration and E2E suites, and a host under write load. These are API/E2E's, as the handoff says. I accepted IMP-15…IMP-20 without rerunning them; the code they exercise has not changed since.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes.
  - REQ-008: an operator command for one standalone app's data dir, working with the host running or stopped. Secrets come from a hidden prompt or stdin, never argv or output. Validation follows Studio's rules, and a running host sees the change on its next read.
  - REQ-009: after every committed transition, really-gone apps lose their secrets. Invalid apps keep theirs, removal includes invalid apps, and a rollback removes nothing.
  - REQ-010: the DEC-006 header texts.
  - REQ-011: closed by decision (FU-006).
- Design-spec behavior map verified against the implementation: Yes (table below).
- Design review confirmed: ARCH-REV-003 Pass.
  - N-B1: the old invalid ids are passed to both commits; the restoring commit's plan is not used; both rollback shapes are tested.
  - N-B2: fixed busy line.
  - N-B3: stdout carries only the command's lines, and a test asserts it.
  - MP-B01 and MP-B02: the doc line is present.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-005 | Confirmed | The CLI parses arguments and resolves the target (`resolveStandaloneApplicationTarget`; `--dev` refused with overrides). It reads the secret before the data dir opens: piped stdin less one trailing newline, or a raw-mode hidden prompt on a TTY. Then `openStandaloneApplicationConfiguration`: validate the package, resolve the host config with the host's defaults, Part 1, Part 2 (Prisma CLI output to stderr), `initializePrisma`, vault, then compose `ApplicationConfigurationService` with the store and secrets. One `getView`, then one `saveChanges`, each mapped to `StandaloneDataDirBusyError` on `SQLITE_BUSY`. The changed field's line goes to stdout, and `close()` runs in `finally`. The whole command runs with `console.log`/`console.info` on stderr. Refusals become `<key>: <message>` lines, and `cli.ts` prints the message to stderr with exit 1. The host calls Parts 1 and 2 at their old positions (host order test, design case 37). Running host: IMP-18 test 2 reads the new value and resolves the new secret without a restart | — |
| BEH-006 | Confirmed | The plan computes `goneApplicationIds` = (old valid ∪ old invalid) − (candidate valid ∪ candidate diagnostics). `runPackageTransitionExclusive` reads the package's live diagnostics and passes them to both commits; clean-up runs after the `try`, for every kind, before `finalizeAfterCommit`. `reloadAndReenter` reads the app's live diagnostic and cleans up directly after `commitAndRecover` inside the `try`, so a failure goes to quarantine and removes nothing. `removeSecretsOfGoneApplications` never throws and uses the `withExisting…` methods | — |
| BEH-007 | Confirmed | `buildApplicationSetupHeader({ loaded, slotCount, hasSettings })`, where `loaded` = neither load is pending or failed. Pill only while loading; settings only; both; otherwise today's texts. DEC-006 en and zh-CN texts match the requirements | — |
| BEH-008 | Confirmed | Nothing built; FU-006 records it | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-006 | BEH-005 | Operational | Standalone operator / app developer | Configure a standalone app | `autobyteus-app config …`, and `start`/`dev` resolving the same target | Normal | as BEH-005; `start` and the `dev` session resolve their package and data dir through the same resolver on every run or rebuild | Values and secrets stored; host reads them | Requirements SCN-006, AC-009 | Supported Normal Scenario | Use |
| SCN-007 | BEH-006 | System | Package reload, single-app reload, removal | Clean up secrets of gone apps only | Studio reload/remove, devkit reload | Normal | as BEH-006 | Gone apps lose secrets; invalid keep them; rollback removes nothing | Requirements SCN-007, AC-010…AC-012 | Supported Normal Scenario | Use |
| SCN-008 | BEH-007 | User | Studio user | Understand the setup page | Setup page, Configure panel | Normal | as BEH-007 | DEC-006 texts | Requirements SCN-008, AC-013 | Supported Normal Scenario | Use |
| CON-P7 | Principle 7 | Contract | — | No dead code in touched files | `autobyteus-server-ts/src/index.ts` (a private workspace package) | — | Its exports are consumed only inside the repository | Every export has a consumer | `"private": true` in `autobyteus-server-ts/package.json` | Governing contract | Use |
| CON-P11 | Principle 11; design Ownership Map ("the only place these paths exist") | Contract | — | One owner derives each fact | devkit `start`, `dev`, `config` | — | Project state (config + manifest) → target | Derived once per action | Design spec Round B, Ownership Map and Interface table | Governing contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-B1 | `src/index.ts` exports `StandaloneDataDirBusyError` and `ApplicationConfigurationVaultError`, which nothing outside the server imports | CON-P7 | This change added them | The devkit relies on the messages, not the classes (`config.ts` uses only `ApplicationConfigurationChangeError` from the server module). No test imports them through the package. The server package is private, so there is no consumer outside the repository | `grep -rn "ApplicationConfigurationVaultError\|StandaloneDataDirBusyError"` over devkit `src`/`tests` and server `src`/`tests`: only their own definitions, internal uses and `index.ts` | Promote | This ticket | Dead exports added by the change: remove both from `index.ts`. The classes stay where they are used. **CR-003** |
| C-B2 | `start.ts` and `standalone-development-session.ts` resolve the project state, and then `resolveStandaloneApplicationTarget` resolves it again | CON-P11; SCN-006 | Every `autobyteus-app start` and every `dev` rebuild (each saved source file) | `start.ts` l.19 `loadApplicationDevkitConfig(projectRoot)`, then the resolver's `resolveApplicationDevelopmentProjectState` loads the config and reads the manifest again. `buildAndStart` l.42 `resolveApplicationDevelopmentProjectState`, then the resolver (l.53) repeats it. `loadApplicationDevkitConfig` imports the user's `autobyteus-app.config.mjs` with `?mtime=${Date.now()}`, so each load evaluates it as a new module, which stays in the module cache for the life of the process. The command evaluates the user's config twice per action and keeps one more module instance per `dev` rebuild. Within one rebuild the caller's `state` (port, `standalone.enabled`) and the target's manifest id come from two separate reads | Code above; `load-application-devkit-config.ts` l.27 | Promote | This ticket | Principle 11 ("each fact is derived by one owner; others read the returned result"); the design names the resolver the one owner of these facts. Response: the resolver takes the already resolved project state (or returns it with the target), so each action reads the config and manifest once. **CR-004** |
| C-B3 | `runMigrations` gains `output: "inherit" \| "stderr"`, used only by the command | N-B3 | — | Default unchanged for every existing caller; the host test asserts the host passes none | Diff; handoff "Important Assumptions" | Reject (deviation recorded, reason holds) | — | The smallest change that keeps Prisma's report off the command's stdout |
| C-B4 | The server module is imported dynamically inside the console-redirect window | N-B3 | — | `autobyteus-ts` prints on load; the redirect must surround the load | `config.ts` l.169-172 | Reject (deviation recorded, reason holds) | — | Needed for the stdout contract; the CLI already loads commands dynamically |
| C-B5 | A failed single-app reload quarantines and removes nothing | REQ-009 | — | Existing behavior; clean-up sits after the commit inside the `try` | Integration test "single-application reload … whose readiness fails is quarantined and removes no secret" | Reject | — | As designed (N-B1) |
| C-B6 | The busy mapping does not see a busy error from the Prisma CLI step (its output goes to stderr, not into the error) | N-B2 | Host running | The command runs `migrate deploy` on `db/production.db`. The collisions the design names are short `BEGIN IMMEDIATE` transactions on each app's `platform.sqlite` (ARCH-REV-003), which `getView`/`saveChanges` map. IMP-18 test 2 ran the command against a running host without a busy failure | Code; IMP-18 | Reject | — | No supported scenario shows the migration step meeting a lock; a failure there is still value-free |
| C-B7 | The hidden prompt adds control characters other than Enter, Backspace and Ctrl-C (for example Ctrl-D, arrow keys) to the value | SCN-006 | A person corrects a typo at the hidden prompt | A pasted or typed key with stray control bytes would be saved as typed | `config.ts` l.98-105 | Rejected in CRR-004 as a suggestion; **reclassified `Promote` in CRR-006** (B-10 tests 5-8) | This ticket | My CRR-004 rejection was wrong. See CR-005 in the failure-origin section |
| C-B8 | Two processes initialize a fresh data dir's vault at the same moment | — | — | Requires a first `start` and a first `config` at the same instant | — | Reject | — | Contrived timing |
| C-B9 | `ApplicationLaunchSetupPanel.vue` stays above 500 raw lines | Size rule | — | Effective lines 492 → 490; raw lines 529 → 527 | Size audit | Reject | — | Not over the limit and not grown |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved | Pass | Missing invariant (gone vs invalid) fixed by an explicit rule in the plan; duplicated data-dir steps shared as named parts; literal paths moved to one resolver | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | DEC-006 texts match en and zh-CN catalogs character for character | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-B1, DS-B2 and DS-B3 traced in code in the designed order. Host order unchanged, asserted step by step | — |
| Ownership boundary preservation and clarity | Pass | The command owns typing, input and output only; validation, storage and vault belong to the configuration service. The plan owns the gone rule, the service owns removal | — |
| Off-spine concern clarity | Pass | Busy mapping at the configuration access boundary; console redirect in the command; Prisma output choice in the migration owner | — |
| Existing capability/subsystem reuse check | Pass | Reuses the host's resolver, validator and data-dir parts, the configuration service, the shared validator and `removeSecretsOfGoneApplications` | — |
| Reusable owned structures check | Pass | Round 4: the resolver owns the target paths and reads nothing; each action resolves the project state once and passes it in (C-B2 resolved). The devkit test counts one evaluation of the project config per `config` run and per `start` | — |
| Shared-structure/data-model tightness check | Pass | `goneApplicationIds` is added to the plan, with a doc comment that clarifies `removedApplicationIds`; no overlap | — |
| Repeated coordination ownership check | Pass | One clean-up rule for every kind, in two call positions that differ for a stated reason | — |
| Empty indirection check | Pass | `openStandaloneApplicationConfiguration` composes several owners across a process boundary; the data-dir parts are steps called by two roots; `buildApplicationSetupHeader` owns the variant rule | — |
| Scope-appropriate separation of concerns and file responsibility | Pass | One concern per new file | — |
| Ownership-driven dependency check | Pass | Devkit → server only through `src/index.ts`; transition plan pure | — |
| Visible dependencies check | Pass | Everything is passed in by the command's composition. It reuses the existing `getSecretVaultRuntime()`/`appConfigProvider` lookups exactly as the host does: initialized before use, and `requireService()` fails loudly | — |
| Authoritative Boundary Rule check | Pass | The command never touches the store or the vault directly | — |
| File placement check | Pass | `standalone-application-host/` for the data dir and the access; `devkit/src/standalone/` for the target | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API boundary clarity | Pass | Explicit identity shapes (package root + local id + data dir; mode `start`/`dev`) | — |
| Naming quality (Principle 15) | Pass | "Gone application" and "standalone data dir" are in the glossary; the rename has no alias | — |
| No unjustified duplication in changed scope | Pass | Round 4: C-B2 resolved | — |
| Patch-on-patch complexity control | Pass | — | — |
| Dead code removed in the touched files (Principle 7) | Pass | Round 4: both exports removed (C-B1 resolved). Also removed correctly: `closeRepositoryResources` (moved), the unused host imports and `readApplicationSourceManifest` in `start.ts` | CR-003 |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Plan unit tests one per Data Contract row. Real-vault integration tests cover AC-010…AC-012 and both rollback shapes. CLI tests use real data dirs (stopped, running host, `--dev`, read-only vault, busy lock), with no secret in argv, stdout or stderr and exact stdout lines. Header specs cover both locales | — |
| Test fixtures/helpers reusable, structure coherent | Pass | Reuses `buildConfigurationProbePackage` and the project's `test-vault setup` | — |
| No stale, duplicated, or compatibility-only tests | Pass | Rename followed in journal-recovery and configuration-service tests | — |
| API/E2E readiness for the next workflow stage | Pass | Handoff lists the real-terminal, load, Studio and rendered checks | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines (`grep -cv '^\s*$'`) on `9cd1281f13` and on HEAD (raw in parentheses).

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| devkit `src/commands/config.ts` | 0 | 185 (204) | Pass | Pass | Pass | Pass | — | — |
| devkit `src/standalone/standalone-application-target.ts` | 0 | 37 (39) | Pass | Pass | Pass | Pass | — | CR-004 |
| devkit `src/commands/start.ts`, `development/standalone-development-session.ts`, `cli.ts` | 49 / 85 / 51 | 47 / 85 / 56 | Pass | Pass | Pass | Pass | — | CR-004 |
| server `standalone-application-configuration.ts` | 0 | 106 (112) | Pass | Pass | Pass | Pass | — | — |
| server `standalone-data-dir.ts` | 0 | 68 (72) | Pass | Pass | Pass | Pass | — | — |
| server `start-standalone-application-host.ts` | 428 | 401 (408) | Pass | Pass | Pass | Pass | — | — |
| server `startup/migrations.ts` | 243 | 255 (287) | Pass | Pass | Pass | Pass | — | — |
| server `application-catalog-transition-service.ts` | 187 | 209 (223) | Pass | Pass | Pass | Pass | — | — |
| server `application-catalog-transition-plan.ts` | 26 | 40 (42) | Pass | Pass | Pass | Pass | — | — |
| server `application-configuration-service.ts` | 237 | 238 (256) | Pass | Pass | Pass | Pass | — | — |
| server `src/index.ts` | 17 | 24 (24) | Pass | Pass | Pass | Pass | — | CR-003 |
| web `ApplicationLaunchSetupPanel.vue` | 492 | 490 (527) | Pass | Pass | Pass | Pass | — | — |
| web `applicationSetupHeader.ts`; en / zh-CN catalogs | 0; 226 / 225 | 26; 231 / 230 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Rename without alias; no dual clean-up path |
| No legacy old-behavior retention in changed scope | Pass | `kind === "remove"` removed; literal standalone paths gone from `start.ts` and the dev session |
| Dead code removed in the touched files and modules | Pass | Round 4: CR-003 resolved |
| Approved persisted-data transition decision followed | Pass | `Not Affected`; no schema change |
| No version-specific dual reads/writes or old-shape fallback | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

Round 4: none remain. The two items below were removed in IR-004 (`c68b3b2a75`).

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/index.ts`: `StandaloneDataDirBusyError` export | DeadCode | No importer through the package (devkit `src`/`tests` grep empty); the server package is private | An export added by this change that nothing uses | Remove the export (the class stays, used in `standalone-application-configuration.ts`) |
| `autobyteus-server-ts/src/index.ts`: `ApplicationConfigurationVaultError` export | DeadCode | Same | Same | Remove the export (the class stays, used by the secrets owner and `application-route-error.ts`) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new operator command, a changed clean-up rule, new glossary terms, new header texts.
- Files or areas likely affected: already updated (devkit README, `docs/custom-application-development.md`, `docs/modules/applications.md`, GLOSSARY). If CR-003 removes the exports, the module doc's mention of `StandaloneDataDirBusyError` still holds, because it names the class, not an export.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-B01 | Confirmed | The implementation reads a deleted package root as gone, as approved; the doc line is present |
| MP-B02 | Confirmed | A missing `application.json` with the folder kept reads as gone (E2E API-29); a present invalid manifest reads as invalid (AC-011 tests) |

No new or reclassified premise.

## Review Scorecard (Mandatory)

- Overall score: 9.50 / 10 (simple average; not the decision rule)
- Pass bar applied: every category ≥ 9.4.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.5 | DS-B1…B3 in the designed order; host order unchanged and asserted | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.5 | Command, configuration service, plan and data-dir parts each own their part; no boundary bypass | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Explicit identity shapes; the command's operator contract matches the design; the server package exports only what the devkit uses; the resolver's interface takes the resolved state | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.5 | One concern per new file, in the owning folders | — | — |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | `goneApplicationIds` is clean; one resolver owns the target paths, and each action derives the project state once (CR-004 resolved, read count tested) | — | — |
| `6` | `Naming Quality and Local Readability` | 9.5 | "Gone application" defined and used consistently; the rename covers the log line and doc comments | — | — |
| `7` | `API/E2E Readiness` | 9.5 | Real-data-dir CLI tests, real-vault transitions, both rollback shapes, built-server API-29; architecture tests pass on HEAD | — | — |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.5 | The gone rule, clean-up positions, secret input order (read before open; Prisma cannot read stdin first), busy mapping and the stdout contract are correct | — | — |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Rename without alias; old condition removed | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Host helper moved, imports removed, literal paths replaced, unused exports removed (CR-003 resolved) | — | — |

## Findings

### CR-003 — Two exports of the server package that nothing uses (Local Fix, implementation) — Resolved in IR-004, verified in CRR-005

- Contract: Principle 7 (no dead code in touched files). `autobyteus-server-ts` is a private workspace package, so only in-repository consumers count.
- Evidence: `src/index.ts` l.18-24 adds `StandaloneDataDirBusyError` and `ApplicationConfigurationVaultError`. No file in the devkit (`src`, `tests`) or anywhere else imports either through the package. The command relies on the errors' messages, which `cli.ts` prints.
- Required action: remove both exports. The classes stay where they are used.

### CR-004 — The project state is derived twice per `start` and per `dev` rebuild (Local Fix, implementation) — Resolved in IR-004, verified in CRR-005

- Contract: Principle 11 ("each fact is derived by one owner; other parts read the returned result"). The design names `standalone-application-target.ts` the one owner of these facts.
- Scenario: SCN-006, any `autobyteus-app start` and every `dev` rebuild.
- Evidence:
  - `start.ts` calls `loadApplicationDevkitConfig(projectRoot)` and then `resolveStandaloneApplicationTarget`, which calls `resolveApplicationDevelopmentProjectState` (config + manifest) again.
  - `standalone-development-session.ts` `buildAndStart` calls `resolveApplicationDevelopmentProjectState` and then the resolver, which repeats it.
  - `loadApplicationDevkitConfig` imports the user's `autobyteus-app.config.mjs` with `?mtime=${Date.now()}`, so each call evaluates the config again as a new module, retained by the module cache.
- Consequence:
  - The user's config is evaluated twice per action, and one more module instance is kept per `dev` rebuild.
  - Within one rebuild, the port and `standalone.enabled` come from one read and the application id from another.
- Required action: let the resolver take the already resolved `ApplicationDevelopmentProjectState`, or return it together with the target, so each action reads the config and the manifest once. `config.ts` resolves once either way.

## Follow-ups

- Follow-ups this review added: None.
- FU-006 and FU-007 (design) checked. FU-007 (apps dropped while the server is stopped) leaves the delivered rule as good as specified: REQ-009 is about committed transitions. FU-006 is closed by decision.

## Classification

- Round 4: none (Pass). Round 3 was `Local Fix` (implementation) for CR-003 and CR-004; both are resolved.
- Non-blocking note: the comments in `standalone-development-session.ts` and the resolver say the config is read once per `dev` rebuild. That holds for the project state. `packApplicationProjectAtomically` → `package-assembler.ts` l.68 reads the config again for packing, as it already did on the base branch, so the comments could say "the project state" rather than "the config". No behavior impact.

## Recommended Recipient

- `/api_e2e_engineer` (implementation review passed); `/implementation_engineer` gets the informational pass note.

## Residual Risks

- A host under write load could meet the command's write more often than the tests show; the fixed busy line answers it, as the design accepts. The handoff asks API/E2E to watch for it.
- The hidden prompt at a real terminal (raw mode, Backspace, Ctrl-C) is untested here.
- MP-B01: an unreadable package root at reload removes the package's secrets (approved; unmounted drives are out of scope).

## Latest Authoritative Result

- Review Decision: `Pass` (CRR-005); superseded by the failure-origin result CRR-006 (`Fail`: CR-005 Local Fix, CR-006 Design Impact) at the top of this report
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (MP-B01, MP-B02 Confirmed)
- Score Summary: 9.50 average; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Classification Medium / High confirmed. The behavior is correct and well tested: the gone-versus-invalid rule, the clean-up positions with both rollback shapes, the host's unchanged order, the secret input path, the busy line and the stdout contract. Round 4 verified both cleanup fixes (CR-003, CR-004).
