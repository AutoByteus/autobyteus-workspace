# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/runtime-switch-delegated-restore/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `tickets/in-progress/runtime-switch-delegated-restore/api-e2e-test-progress.md`
- Round and trigger: Round 1 — triggered by the Implementation Engineer's handoff (direct route, `task_size=Medium`/`architectural_risk=Low`, no Code Review).
- Prior round reviewed: `N/A` (first API/E2E round)
- Deviations from the investigation's plan, and why: `None`
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus-org/autobyteus-task-worktrees/runtime-switch-delegated-restore/tickets/in-progress/runtime-switch-delegated-restore/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `f7e8523de0` (HEAD; no code change since implementation's `0f12e06d1a`) | macOS, Node 22.23.3 | Server unit/integration/E2E via Vitest; built server (`dist/app.js`) for E2E/built-server cases | `PATH` prepended with `/opt/homebrew/Cellar/node@22/22.23.3_3/bin`, `corepack enable` for the `pnpm` shim (as implementation-handoff.md's Environment Or Dependency Notes records) |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | Cheap gate | Server typecheck | Reused: IMP-01 | ENV-1 | Pass | implementation-handoff.md Checks Run IMP-01; evidence/IMP-01-server-typecheck.log | `[typecheck] production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)` / `[typecheck] PASS` | Still valid: no code change since the commit it ran on |
| API-02 | Cheap gate | Web typecheck | Reused: IMP-02 | ENV-1 | Pass | evidence/IMP-02-web-typecheck.log | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` / `[typecheck] PASS` | Same |
| API-03 | BEH-001…005, AC-001, AC-002, AC-006 | Whole server unit suite (TESTING.md "server source" row) | Reused: IMP-03 | ENV-1 | Pass (1 pre-existing, unrelated failure, FU-001) | evidence/IMP-03-server-unit-suite-full.log | `Test Files  1 failed \| 1162 passed \| 5 skipped (1168)` / `Tests  1 failed \| 9702 passed \| 10 skipped (9713)` | Includes `runtime-handover-notice-builder.test.ts` (unmodified, AC-006) and `delegated-run-restorability.test.ts`/`task-delegation.test.ts` (confirmed unaffected, API-10). FU-001 is pre-existing and unrelated (see Preliminary Classification / follow-ups.md) |
| API-04 | BEH-001…005 | Whole server `test:integration` | Reused: IMP-04 | ENV-1 | Pass | evidence/IMP-04-server-test-integration.log | `Test Files  96 passed \| 21 skipped (117)` / `Tests  553 passed \| 72 skipped (625)` | Still valid |
| API-05 | Whole-suite gate | Web guards (boundary/localization) | Reused: IMP-05 | ENV-1 | Pass | evidence/IMP-05-web-guards.log | `[guard:web-boundary] Passed.` / `[guard:localization-boundary] Passed.` / `[audit:localization-literals] Passed with zero unresolved findings.` | Still valid |
| API-06 | AC-003, AC-005, AC-006 (hand-over text), AC-007 (shape) | Built-server E2E RS-01…RS-10 | Reused: IMP-06 | ENV-1 | Pass | evidence/IMP-06-rs10-built-server-e2e-full-file.log | `RS-10 (runtime-switch-delegated-restore, AC-003, AC-005, AC-007): a delegated copy whose first turn fails before any reply continues with its Task, on its own runtime and after a switch  17733ms` / `Test Files  1 passed (1)` / `Tests  10 passed (10)` | This round's own read of the RS-10 diff (not just the implementation's self-report) confirms it drives the real `delegate_task` path, a real process restart, and asserts the real hand-over text and the real journal file content, not mocks |
| API-07 | AC-001, AC-002, AC-004, AC-006 (indirectly), QR-002, D-1, D-2, D-3 | The 5 unit/journal test files this ticket changed directly | Reused: IMP-07 | ENV-1 | Pass | evidence/IMP-07-touched-unit-tests-reconfirm.log | `Test Files  5 passed (5)` / `Tests  73 passed (73)` | This round's own diff read (not just implementation's self-report) confirms every added assertion matches the design's D-1…D-3 exactly |
| API-08 | AC-007, REQ-007 | Real-copy probe: production inspector + refusal builder against read-only copies of the user's two real affected run folders | `TEST_PROBE_RUN_DIR=<dir> TEST_PROBE_RUN_ID=<id> pnpm -C autobyteus-server-ts exec vitest run tests/unit/api-e2e-ac007-real-copy.probe.test.ts --no-watch`, run once per affected run, probe deleted from `tests/unit/` after | ENV-1 | Pass | evidence/API-08-ac007-real-copy-c79da3.log, evidence/API-08-ac007-real-copy-a490c7.log; probe source kept at `probes/api-e2e-ac007-real-copy.probe.test.ts` (evidence only, not committed as a suite test) | `Test Files  1 passed (1)` / `Tests  1 passed (1)` for each run; source file's `mtime` unchanged before/after (`stat -f "%Sm"`) | Direct proof on the exact two real runs named in requirements-doc.md's Observable Definition Of Success, not only a shaped fixture |
| API-09 | Whole-suite gate (TESTING.md "server source" row, API/E2E-owned) | Whole server E2E suite (327 files) | `pnpm -C autobyteus-server-ts build` then `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm --filter autobyteus-server-ts test --run tests/e2e` | ENV-1 | Pass | evidence/API-09-whole-server-e2e-suite.log | `Test Files  140 passed \| 187 skipped (327)` / `Tests  646 passed \| 892 skipped (1538)` | No case touches this ticket's changed files besides RS-10 (already covered by API-06); run to discharge the role-ownership obligation implementation explicitly left to API/E2E. Zero failures, zero regressions. **Attempt 1** (`pnpm test:e2e` from the interactive shell, missing TESTING.md's "Clean environment elsewhere" `env -i` isolation) produced 3 failures, all in one unrelated file (`agent-runtime-update-notifications.e2e.test.ts`); Rule 9 diagnosis (rerunning that file alone under its own documented clean-environment command, evidence/API-09-isolated-failure-rerun-clean-env.log) found the cause: the missing `env -i` isolation in my own invocation, not a product defect or anything touching this ticket. Attempt 1's log kept for transparency at evidence/API-09-whole-server-e2e-suite-ATTEMPT1-superseded.log |
| API-10 | TESTING.md "A behavior removed or replaced" | Regression search across every layer | `rg -n 'renderer_revision": 5\|RENDERER_REVISION\|Notice:\|system.task_delegation\|no saved conversation' autobyteus-server-ts/tests autobyteus-web` | ENV-1 | Pass | evidence/API-10-stale-search-review.log | Conclusion paragraph at the top of the file: "no stale assertion of the old behavior remains anywhere in the repository outside what implementation already updated" | Independent cross-check of implementation's self-reported step 4; not a test run, a code-level review of every matching line |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-07 (a, b, c, d, QR-002 all proven directly on fixtures with the real inspector; byte-unchanged asserted in each case) | Proven | — |
| AC-002 | Yes | API-07 (real inspector + real refusal builder: packet-only Agent run not refused, packet-only Team coordinator not refused, nothing-saved refused with unchanged text) | Proven | — |
| AC-003 | Yes | API-06 (RS-10 switch phase: accepted, fresh native session, archive behind marker, pending cleared, hand-over carried in the first native input before "Continue") | Proven | — |
| AC-004 | Yes | API-07 (planner cases a/b/c: switch with marker, restore of saved session not a new one, binding-missing error preserved without a binding) | Proven | — |
| AC-005 | Yes | API-06 (RS-10 same-runtime phase: no refusal, saved session resumed, Task in context) + API-07 (planner case b) | Proven | — |
| AC-006 | Yes | API-03 (existing `runtime-handover-notice-builder.test.ts`, unmodified, `workEntryCount`-parametrized) + API-07 (`work-journal-reading.test.ts`: `workEntryCount` 1 for a packet-only file) + API-06 (RS-10 asserts the real hand-over text naming the real closed journal file with the read instruction) | Proven | — |
| AC-007 | Yes | API-06 (RS-10 proves the shape: a run whose only saved record is its work packet, present/not-refused, on a scripted fixture) + API-08 (direct proof on read-only copies of the user's own two real affected runs, `data_engineer_c79da3…` and `data_engineer_a490c7…`: present, not refused, byte-unchanged) | Proven | — |

Every critical acceptance criterion is directly proven. No part of this ticket's behavior is left to the user or
to an accepted unverified risk.

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 98% | 98% | API-01…API-10; every AC-001…007 directly proven (table above) | None material; only the non-required real-provider variant of AC-003/AC-005 remains unexercised, by the design's own explicit decision (not a gap) | A real-provider run on a test-vault-gated live suite, which the design spec explicitly treats as a `Design Impact` escalation signal rather than required proof |
| Changed-boundary execution directness | 98% | 98% | API-07 (direct unit calls to the real `AgentConversationActivityInspector`, the real `DelegatedRunRestorability`, the real `ConfiguredAgentActivationPlanner`, the real `WorkJournalService`); API-06/RS-10 (the full production spine DS-001…DS-004 through a real server, real `delegate_task`, a real process restart); API-08 (the real inspector and refusal builder on real data) | None material | — |
| Cross-boundary integration realism and mock gap | 97% | 97% | API-06 (RS-10: no mocks at the boundary that matters — real server, real journal file on disk, real hand-over text assembled by the real service, a real process restart across the switch); API-08 (real data, zero synthesis) | The scripted CLI fixture stands in for a real provider's quota-error shape (accepted by design, not a gap); the Claude/Codex-specific session-resume mechanics for an external runtime are proven at the unit layer (planner) but not end-to-end on a live external provider | A live-provider confirmation, if ever warranted, would close this fully; not required by the approved design |
| Environment, configuration, identity, and fixture fidelity | 98% | 98% | API-08 (the exact two real run folders named in the requirements doc, read-only, byte-unchanged before/after); API-06/RS-10 (real `delegate_task`, a real worker run, a real journal file, Node 22, built server) | None material | — |
| Failure, edge-case, lifecycle, and recovery evidence | 97% | 97% | API-07 (QR-002 legacy-notice-without-sender case; AC-001c "only setup and other notices"; AC-004c binding-missing without a binding); API-06/RS-10 (a real process restart between the failed first turn and the continuation, Rule 10's "there and back" spirit applied to the one hop this change needs: fail → restore/switch) | RS-10 covers one switch hop (external → native) per Rule 10's intent for this ticket's scope (a delegated copy's first switch after a stall), not a full A→B→A round trip; the design spec's own Target Mapping did not ask for a second hop, and REQ-003/AC-003 do not require one | A second switch-back hop on the same scripted fixture, if a later ticket's scope needs it |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | — | Requirements-doc.md "UI, Interaction, And Experience Requirements": `Applicable: No`; no rendered frontend, browser, or desktop-shell surface is affected | — |
| Durable regression coverage quality and relevance | 97% | 97% | API-03, API-04, API-09 (whole unit, integration, and E2E suites green beyond the one pre-existing, unrelated FU-001 failure); API-10 (independent confirmation no stale assertion of the old behavior survives anywhere in the repository) | FU-001 (pre-existing, unrelated, already classified and routed as a follow-up by implementation; this round's own read of `follow-ups.md` and the IMP-03 evidence agrees with that classification, see Preliminary Classification below for why it is not this ticket's to fix) | FU-001's own fix (out of this ticket's scope) |

- Overall post-repository confidence: 97.5% (simple average of the six applicable categories: (98+98+97+98+97+97)/6 = 97.5%)
- Overall final confidence: 97.5% (unchanged: the full suite run, API-09, and the real-copy probe, API-08, are this round's "broader validation" in substance — see Broader Validation Decision below — so the post-repository and final scores are the same completed round)
- Calculation method: simple average of the six applicable mandatory categories (the seventh, user-surface/browser/desktop-shell, is `N/A` and excluded, per the project's default when no project-specific method is defined)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the real-provider (non-scripted) proof of AC-003/AC-005 remains unexercised by explicit, approved design decision (design-spec.md's escalation trigger treats a test layer that needs a real provider for these as a `Design Impact` signal, not required proof); FU-001, a pre-existing and unrelated unit-test failure, already classified and routed.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): `None` beyond what repository-resident coverage already runs
- Confidence gap or residual risk it addresses, and the expected gain: `N/A`
- Browser validation needed, and why or why not: Not needed. Requirements-doc.md UI Applicable: `No`; the change is backend-only (inspector predicate, Work Journal renderer/reader kind) and creates no browser-specific or live-integration risk that repository coverage does not already directly exercise.
- If `Not Required`: the cases that already exercise the real changed boundary: API-06 (RS-10, the project's own realistic-system validation surface for this exact kind of change — a real server, a real process restart, a real journal file, no provider calls) and API-08 (the real-copy probe, which is more realistic than RS-10 in its data but narrower in scope). Together with the comprehensive unit coverage (API-07) and the whole-suite regression runs (API-03, API-04, API-09), the real changed boundary is already exercised at the highest realism this change's scope and the project's testing guideline call for; a browser or desktop-shell surface would add nothing (there is none to exercise) and a live-provider run would only prove provider-specific timing/error text that Model Routing (explicitly out of scope) owns elsewhere.
- If `Blocked`: `N/A`

## Desktop Application Validation (When Applicable)

`Not Applicable` — requirements-doc.md UI Applicable: `No`.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: raw traces `Not Affected`; Work Journal files and memory-search cards `Discard or Rebuild` (existing renderer-revision rebuild mechanism, revision 5→6).
- Representative existing data used: API-08's two real run folders (raw traces, confirming `Not Affected` directly on real data); API-07's journal fixtures (packet-only file, file with work entries) exercising the `Discard or Rebuild` path through the real `WorkJournalService`.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: API-07 (`work-journal-reading.test.ts`: `workEntryCount` 1, "New task:" in the rendered text, revision bump exercised through `ensureCurrent`), API-08 (raw traces read-only, unchanged).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: the rebuild pass's timing/cost (R-1) is a documented, accepted cost from an earlier ticket's measurement, not independently re-measured this round (same position implementation took); immaterial to this ticket's correctness.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

| Path / Test | Change | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| None this round (all durable coverage was added by implementation and reused unchanged) | — | — | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route; no durable coverage changed this round in any case)
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity CLI provider (RS-10) | Scripted fixture CLI (`tests/fixtures/agy-failure-cli.mjs`, `AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER`) | A real provider usage-limit failure is non-deterministic and costs the user's credits; the design spec's own escalation trigger treats needing a real provider for AC-003/AC-005 as a `Design Impact` signal, not a requirement | Provider-specific error-text/timing shape is not proven; the production code paths (inspector, planner, lifecycle, journal, hand-over) are identical and fully exercised |
| LM Studio / Ollama local model discovery (incidental, seen during API-09) | Server's own graceful "could not connect" handling when those services are not running on this machine | Not installed/running on this test machine; unrelated to this ticket | None: unrelated to this ticket's boundary, and the server's existing graceful-failure behavior for absent local model servers is itself the proven behavior |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/api-e2e-ac007-real-copy.probe.test.ts` (temporary copy to make the probe collectible by vitest) | Yes | Deleted after both real-copy runs (API-08) | Removed; `git status` confirms it is not tracked/staged |
| Temp memory roots created by the real-copy probe (`os.tmpdir()/rsdr-api-e2e-ac007-probe-*`) | Yes | Removed by the probe's own `afterAll` | Removed |
| `pnpm test:e2e` background process and its temp test DB/data roots | Yes | The suite's own per-file cleanup; no process left running after completion (`ps aux \| grep vitest` confirms none of this run's processes remain) | Clean |
| Real run folders (`~/.autobyteus/server-data/memory/agents/data_engineer_{c79da3…,a490c7…}`) | No (the user's own data; read-only source) | Not touched: only read via `COPYFILE_EXCL` into a disposable temp root; `stat` mtime check before/after confirms no write | Unchanged |

## Preliminary Classification (On `Fail`)

`N/A` — overall result is `Pass`. FU-001 (the one failing test in the whole unit suite) is a pre-existing,
unrelated defect, already found, classified, and routed to `follow-ups.md` by the Implementation Engineer; this
round's own re-read of `follow-ups.md` and of `evidence/IMP-03-server-unit-suite-full.log` /
`evidence/FU-001-pre-existing-failure.log` independently confirms: the failing assertion
(`work-journal-run-updater.test.ts > N1`) is caused by an unrelated, earlier-merged commit (`4ee91427f6`,
autobyteus-695) that tightened `TURN_STARTED`'s `origin` requirement before this ticket's test helper (last
touched 2026-11-17) was updated to match; none of this ticket's four changed production files are in that failure's
call path; the failure reproduces identically with this ticket's changes stashed out. This round does not reclassify
or re-route it again (TESTING.md: "every later report that runs it names it with that item, so a new failure is not
hidden behind it" — named above; not re-sent, since it is already in `follow-ups.md`, "not yet sent", owned by
delivery/the ticket's forwarding path, not by this role to resend).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules` (`Blocked`: none): see handoff
- Notes: Coverage paths — none added, updated, or removed this round; the durable coverage implementation added
  (6 test files, listed in implementation-handoff.md's Key Files Or Areas) is reused unchanged, confirmed valid by
  this round's own independent diff review, repeat of the stale-assertion search (API-10), and the real-data
  probe (API-08). Test-review decision: `Not Required — direct low-risk route`.
