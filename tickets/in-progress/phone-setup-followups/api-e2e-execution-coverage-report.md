# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/phone-setup-followups/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): Not used — three short, independent cases; no case ran long enough, or needed resuming, to warrant one.
- Round and trigger: Round 1; `/code_reviewer` handoff, CRR-002 (round 2, Pass) — the whole PFU-001…PFU-005 package ready for API/E2E.
- Prior round reviewed: N/A (first API/E2E round)
- Deviations from the investigation's plan, and why: a full isolated Electron desktop launch (planned as a candidate for AC-011's literal QR render and a live D-6 refusal flow) was deprioritized once API-01 found a material, gating defect — see the investigation's Desktop Application Validation Plan.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: N/A this round — the result is `Fail`
- Proportional test-code review decision: `N/A` this round (the round's result is `Fail`; the one durable test change, API-02, is attached for the failure-origin reviewer's context, not as a successful-output test-code review)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | working tree on `02f05e518a` (uncommitted server/web changes, unchanged since CRR-002) | macOS 26.6.2 (25G83), Apple Silicon | `autobyteus-server-ts` built from the working tree (`pnpm run build`), run as a disposable `startBuiltTestServer()` instance, Node 22 | This machine's real, already-configured Tailscale Serve state (Tailscale CLI 1.104.7); real production AutoByteus.app (PID 74855) running unrelated and untouched |
| ENV-2 | same working tree | macOS 26.6.2, Node 22 | Vitest 3.2.7, `autobyteus-web` (`NUXT_TEST=true`), mocked `apiService`/`fetch` | — |
| ENV-3 | same working tree | macOS 26.6.2, Node 22 | `tsx` direct call of the unmodified `phoneFacingNodeName`/`recognizeNodeKind` source | This computer's real registered node and real computer name, read-only |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006, AC-007, AC-008; REQ-004…007 | Domain/backend + API (D-3/D-4), live | `pnpm -C autobyteus-server-ts build`; start a disposable server via `startBuiltTestServer()`; `GET {serverUrl}/rest/remote-access/network/tailscale-serve`; cross-check the parsed `servedPorts` against `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve status --json` run directly; then isolate the cause by calling the real, compiled `readTailscaleServeStatus()` under the real production server's own actual environment (`ps eww <production pid>`), with and without `SHLVL` | ENV-1 | **Fail** | `evidence/API-01-tailscale-serve-real-read-production-env.log` | `ROUTE body: {"tailscaleServe":{"status":"unreadable"}}` against the real Serve state in section 1 of the log; `REAL_FUNCTION_RESULT {"status":"unreadable"}` under the real production environment; `REAL_FUNCTION_RESULT_WITH_SHLVL {"status":"read",…}` matching the real Serve state exactly once `SHLVL` is present | Root cause isolated and reproduced deterministically (10/10, 8/8, 5/5 trials at each step); see Ambiguities in the investigation and Preliminary Classification below |
| API-02 | AC-007 (embedded `apiService.get` success path) | Frontend component/state, durable | `NUXT_TEST=true npx vitest run stores/__tests__/phoneAccessStore.spec.ts` (added one case: embedded window, a successful `tailscaleServe: {status:'read', servedPorts:[{port:8450, localPort:29695}]}` via `apiServiceMock.get`) | ENV-2 | Pass | terminal output this session (not a separate file; the full suite's pass is the evidence) | `Test Files  1 passed (1)`, `Tests  26 passed (26)`; the new case asserts `apiServiceMock.get` was called with `/remote-access/network/tailscale-serve` and that `tailscaleServePort === 8450`, `tailscaleServePortUnconfirmed === false` | Closes the one branch CRR-002 named as untested (Review Scorecard row 7). Also reran `pnpm -C autobyteus-web typecheck`: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` — unchanged baseline |
| API-03 | AC-011 | Frontend component/state (pure function), real data | `npx tsx -e …` calling `phoneFacingNodeName({kind:'local_container', registryName:'http://localhost:8001', nodePort:8001, targetNetwork:{computerName:'container', runsInContainer:true}, hostComputerName:'NormyMac'})`, with `hostComputerName` taken from `scutil --get ComputerName` (read-only) and the other inputs from the real `node-registry.json` entry (read-only) | ENV-3 | Pass | terminal output this session | `REAL_AC011_RESULT NormyMac — Docker 8001` — the exact string the requirements doc's "Observable definition of success" names | `recognizeNodeKind`'s own logic (`isLoopbackHost('localhost') === true`) confirms this real node is in fact recognized as `local_container`, so this is the real branch a built desktop would take for this exact node, not an arbitrary one |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001…AC-005 (PFU-002, iOS ATS) | Yes (AC-001…004) / No (AC-005) | `IMP-10`, `IMP-11`, `IMP-12` (Reused; implementation handoff, unchanged since CRR-002) | Proven (AC-001…004); AC-005 `Only The User Can Check` (by design, the user's optional post-beta check, not a gate — unchanged from implementation's own framing) | AC-005: a real device open at a Tailscale/Wi-Fi address; not reachable without the user's TestFlight device |
| AC-006 | Yes | `API-01` | **Not Proven** — the live check found that on a real, representative Mac, the "read" branch this criterion needs is not reached in the actual production environment (see API-01) | — |
| AC-007 | Yes | `API-01` (live, found the gap), `API-02` (the embedded `apiService.get` success branch itself is now durably covered and correct once the Serve read succeeds) | **Not Proven** for the live/real-environment part — the store-level logic is correct (API-02), but `API-01` shows the real Serve read that would feed it does not succeed in the real production environment | — |
| AC-008 | Yes | `IMP-03`/`IMP-08`/`IMP-13` (Reused, unit level); `API-01` (live, found that the "taken" branch is reached for the wrong reason — always, via `unreadable`'s fallback, not via a genuine "no port forwards to the node" read) | Proven at the unit level; **Not Proven** as a live, real-environment outcome of the "read" branch (same root cause as AC-006/AC-007) | — |
| AC-009 | No | `IMP-03`/`IMP-08`/`IMP-13`/`API-02` (Reused + this round) | Proven — and, per API-01, this is in fact the branch a real production launch always takes today, so its correctness matters even more than REQ-006 anticipated | — |
| AC-010 | Yes | `phone-access-running-routes.e2e.test.ts` (Reused, `IMP-01`); code review's structural check (Pass) | Proven — no `tailscale serve` mutation command was run anywhere in this round's checks either | — |
| AC-011 | Yes | `IMP-03`/`IMP-13` (Reused, unit level, synthetic data); `API-03` (this round, real data) | Proven | — |
| AC-012, AC-013 | No / Yes | `IMP-03` (Reused) | Proven | — |
| AC-014 | No | code review's structural check (Pass) | Proven | — |
| AC-015 | Yes | `IMP-13` (Reused) | Proven at the unit level; same live caveat as AC-007/AC-008 for a non-loopback `local_container` node in real use | — |
| AC-016…AC-020 | Yes | `IMP-08`/`IMP-13`/`IMP-14` (Reused; store/component tests, CR-001 round, unaffected by this round's change) | Proven at the store/component level | A live second-node confirmation remains unavailable here (P-3…P-5, unchanged) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 50% | `IMP-*` (Reused), `API-02`, `API-03` | AC-006/AC-007/AC-008's "read" branch — the core value of REQ-004/REQ-005 — is not reached in the real production environment found by `API-01`; the surrounding logic is correct, but the critical outcome is not achieved in real use | A production-code fix that reliably reads the real Serve state in a real GUI-launched process's environment, then a rerun of `API-01` against it |
| Changed-boundary execution directness | 90% | 60% | `API-01` (real route, real service, real binary), `API-02` (real embedded-window call path) | The one execution directness that matters most (the real binary's answer under the real launch environment) is exactly what fails | Same as above |
| Cross-boundary integration realism and mock gap | 70% | 55% | `API-01` closed the specific mock gap CRR-002 named, and in doing so found a defect no mock could have found | The finding itself is evidence that mocked coverage alone was insufficient here; the same class of gap could exist elsewhere this ticket did not probe as deeply | A durable regression test added alongside the fix (see Preliminary Classification) that reproduces the real non-JSON response, so the mock gap does not reopen |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | `API-01`'s own method (cross-checking against the real system, then isolating the cause against the real production process's own real environment) | None material | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 90% | `IMP-*` (Reused: unreadable/timeout/ENOENT fallback cases), D-6's write-failure/timeout cases (Reused) | Unaffected by this round's finding (REQ-006's `unreadable` handling itself is correct and now known to be the commonly-taken path) | — |
| User-surface, browser, and desktop-shell confidence | 85% | 85% | `PhonesPanel.spec.ts` (Reused, DOM/text level) | Actual visual rendering not inspected live this round (cosmetic, already an accepted limitation; see investigation's Not Tested table) | A rendered/screenshot check in a future round, as CRR-002 itself suggested (not a gate) |
| Durable regression coverage quality and relevance | 90% | 90% | `API-02` added; everything else Reused and still valid | The darwin two-candidate fallback path (first candidate succeeds with non-JSON output) still has no unit test; deliberately not added this round (see Preliminary Classification: the right fix, and so the right regression test, is not mine to prescribe) | A fix-paired regression test, added with the Local Fix |

- Overall post-repository confidence: 85%
- Overall final confidence: 75% (simple average of the final-score column; the two lowest categories — requirement/AC proof and changed-boundary directness — are the ones `API-01`'s finding actually lowers)
- Calculation method: simple average, for trend only, consistent with code review's own scorecard convention on this ticket.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: **No** — AC-006, AC-007 and AC-008's live "read" outcome is not proven; see above.
- Any final applicable category below `90%`: **Yes** — requirement/AC proof (50%), changed-boundary directness (60%), cross-boundary integration realism (55%), user-surface confidence (85%).
- Default final confidence target of `95%` met: **No**.
- Confidence-limiting residual risks: the API-01 finding (below); the D-6 live-second-node gap carried unchanged from the architecture investigation (P-3…P-5); the cosmetic rendered-visual gap (unchanged from implementation's own framing, not a gate).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` for this round's remaining scope — `API-01` already exercised the real changed boundary directly and found the gating defect; further broader validation (a full isolated Electron instance, a live second node) would mostly be re-done once the fix lands, since the fix is very likely to change what a next round's "read" branch actually returns on this real machine.
- Execution mode: `Live API` (already run, this round).
- Confidence gap or residual risk it addresses, and the expected gain: N/A — the decision is `Not Required` for *additional* broader validation this round; the existing `API-01` already produced the governing evidence.
- Browser validation needed, and why or why not: Not needed this round. The DOM/text-level component coverage (`PhonesPanel.spec.ts`, Reused) already proves the rendered states that do not depend on the fix; a literal visual/QR render would need to be redone after the fix regardless, so it is deferred to the next round rather than spent now.
- If `Not Required`: N/A (see Decision).
- If `Blocked`: N/A — this is a `Fail`, not a `Blocked` round; the check ran and produced a result.

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: a disposable, test-owned built-server instance (not a full isolated Electron launch) proved the web-equivalent server/route boundary directly; see the investigation's Desktop Application Validation Plan for why the full Electron launch was deprioritized this round.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `API-01`, `API-02`, `API-03` prove web-equivalent/server behavior. No Electron-shell-specific behavior is in this ticket's changed scope (confirmed by implementation and code review).
- Effect on any already-running desktop application: `None` — the user's running production AutoByteus.app (PID 74855) was only ever read from (`ps eww`, to learn its real environment, and the real `tailscale serve status --json`, read-only); it was never stopped, restarted, or sent any request; no `tailscale serve` mutation command was run.
- Behavior not directly proven and its confidence consequence: the literal rendered QR code / Advanced-panel screen in a real desktop window was not screenshotted this round; see the confidence scorecard's "user-surface" row (85%, not the limiting factor this round).

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`.
- Representative existing data used: N/A.
- Approved transition followed without an unnecessary migration: `Yes` (nothing to migrate).
- Cases proving the direct-use, discard/rebuild, or migration outcome: N/A.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`.
- Residual untested persisted-data risk: None.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`.
- Compatibility-only or legacy-retention behavior observed in implementation: `No`.
- Durable coverage added or retained only for compatibility-only behavior: `No`.
- If compatibility-related invalid scope was observed, reroute classification used: N/A.
- Upstream recipient notified: N/A.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` | Added (one new `it` case; no existing case changed) | API-02 | N/A |

- Added or updated paths attached for proportional test-code review: `Yes` — attached with this round's handoff for the failure-origin reviewer's context (the round's result is `Fail`, so this is not a successful-output test-code-review request, but the reviewer will want to see the one test change alongside the finding).
- Diff or repository evidence supplied for removed paths: N/A (nothing removed).

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| `apiService`/`fetch` (API-02) | Vitest mocks (`apiServiceMock`, `fetchMock`), consistent with every existing case in this spec file | Store-level unit test; the real HTTP/route boundary is proven separately by API-01 | None additional — API-01 covers exactly the boundary API-02's mock replaces |

Nothing else was mocked or emulated this round: API-01 used the real built server, the real route, the real `NodeNetworkService`, and the real `tailscale` binary; API-03 used the real pure functions and real input data.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Disposable `startBuiltTestServer()` instance (API-01) | Yes | `server.stop()`, called after every check (success path) | Stopped; confirmed no lingering process |
| One-off Node/`tsx` scripts used to isolate the `SHLVL` cause and to call `phoneFacingNodeName` directly | Yes | Written to `/tmp/api-e2e-phone-setup-followups-live-check/` (outside the repository and outside any ticket or user data); not committed; left in `/tmp` for this session only | No repository or ticket-folder trace; the ticket folder keeps only the evidence log, not the scratch scripts |
| `autobyteus-server-ts/dist/` (build output from `pnpm run build`) | Yes | Untracked, not staged, not committed (per `TESTING.md`'s "Build outputs" rule); left on disk as ordinary local build output | N/A |

No data, fixture, or state belonging to the user's running application was created, altered, or removed.

## Preliminary Classification (On `Fail`)

- `Local Fix` (implementation) — the main issue is a bounded implementation correction to how `readTailscaleServeStatus()` invokes and interprets the macOS app-bundle Tailscale CLI subprocess (an environment/execution-handling gap), not a weakness in the reviewed design's port-choice table or a missing/ambiguous requirement. Two candidate directions (not a mandate — implementation and the failure-origin reviewer should choose): (a) ensure the subprocess always receives a complete-enough environment (the isolated cause found here is specifically an `SHLVL` variable, but the robust fix is "give the child process what it needs to actually run," not "special-case one named variable"); and/or (b) do not give up without trying the remaining candidate program when the first one "succeeds" (exit 0) with output that is not valid Serve JSON, not only on `ENOENT`. Either direction is bounded to `tailscale-serve-status.ts`; neither touches D-3/D-4's port-choice logic itself, which this round's evidence shows is correct once given a genuine read.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-006, AC-007, AC-008 — `Not Proven` (live, real-environment outcome); AC-005 — `Only The User Can Check` (unchanged from implementation's own framing, not newly introduced by this round).
- Evidence decisions requested: `None` — this is a Fail from a check that ran and produced a result, not a check that could not run.
- Preliminary classification and recommended owner (on `Fail`): `Local Fix`; recommended owner `/implementation_engineer`, after `/code_reviewer`'s failure-origin review confirms the origin.
- Next recipient from `get_handoff_rules`: `/code_reviewer` ("When API/E2E validation fails and the complete failure package requires focused failure-origin review by the code reviewer.")
- Notes: AC-009…AC-020 and AC-010…AC-014 are otherwise proven; the finding is narrowly scoped to D-3's Serve-read subprocess invocation on macOS. Once fixed, this round's cases (API-01 in particular) should be rerun against the fix on this same real machine, which already has a representative, genuine Tailscale Serve configuration to validate against.
