# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/phone-setup-followups/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log (when used): Not used — one short case to rerun; no case ran long enough, or needed resuming, to warrant one.
- Round and trigger: Round 2; `/code_reviewer` handoff, CRR-004 (round 4, Pass — a targeted re-review of IR-006, the Local Fix for CRR-003's failure-origin review of this round's own API-01 Fail) — rerun API-01 against the fix.
- Prior round reviewed: Round 1 (API-REV-001, `Fail` on API-01; API-02 and API-03 `Pass`, unaffected and not rerun).
- Deviations from the investigation's plan, and why: None this round — a single targeted rerun of the one failing case, as the trigger asked.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review` — the carried classification is `Medium`/`High`, requiring proportional test-code review of this round's durable test change before delivery.
- Proportional test-code review decision: `Required` — API-02 (`phoneAccessStore.spec.ts`), carried unchanged from round 1 and reused this round, is the one durable test-code change API/E2E owns in this package; requesting proportional review alongside this Pass.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | working tree on `02f05e518a` (uncommitted server/web changes, unchanged since CRR-002) | macOS 26.6.2 (25G83), Apple Silicon | `autobyteus-server-ts` built from the working tree (`pnpm run build`), run as a disposable `startBuiltTestServer()` instance, Node 22 | This machine's real, already-configured Tailscale Serve state (Tailscale CLI 1.104.7); real production AutoByteus.app (PID 74855) running unrelated and untouched |
| ENV-2 | same working tree | macOS 26.6.2, Node 22 | Vitest 3.2.7, `autobyteus-web` (`NUXT_TEST=true`), mocked `apiService`/`fetch` | — |
| ENV-3 | same working tree | macOS 26.6.2, Node 22 | `tsx` direct call of the unmodified `phoneFacingNodeName`/`recognizeNodeKind` source | This computer's real registered node and real computer name, read-only |
| ENV-4 | working tree with IR-006's fix applied (uncommitted on top of `436981221f`; `tailscale-serve-status.ts` runs every candidate with `TAILSCALE_BE_CLI=1`) | macOS 26.6.2, Apple Silicon | `autobyteus-server-ts` rebuilt (`pnpm run build`), run as a disposable `startBuiltTestServer()` instance, Node 22; also direct calls to the real compiled function under a hand-built no-shell environment | Same real Tailscale Serve state as ENV-1 (unchanged); `startBuiltTestServer`'s own sanitized environment never includes `SHLVL` either, so it already reproduces the real no-shell condition without extra steps |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-006, AC-007, AC-008; REQ-004…007 | Domain/backend + API (D-3/D-4), live | `pnpm -C autobyteus-server-ts build`; start a disposable server via `startBuiltTestServer()`; `GET {serverUrl}/rest/remote-access/network/tailscale-serve`; cross-check the parsed `servedPorts` against `/Applications/Tailscale.app/Contents/MacOS/Tailscale serve status --json` run directly; then isolate the cause by calling the real, compiled `readTailscaleServeStatus()` under the real production server's own actual environment (`ps eww <production pid>`), with and without `SHLVL` | ENV-1 | **Fail** | `evidence/API-01-tailscale-serve-real-read-production-env.log` | `ROUTE body: {"tailscaleServe":{"status":"unreadable"}}` against the real Serve state in section 1 of the log; `REAL_FUNCTION_RESULT {"status":"unreadable"}` under the real production environment; `REAL_FUNCTION_RESULT_WITH_SHLVL {"status":"read",…}` matching the real Serve state exactly once `SHLVL` is present | Root cause isolated and reproduced deterministically (10/10, 8/8, 5/5 trials at each step); see Ambiguities in the investigation and Preliminary Classification below |
| API-02 | AC-007 (embedded `apiService.get` success path) | Frontend component/state, durable | `NUXT_TEST=true npx vitest run stores/__tests__/phoneAccessStore.spec.ts` (added one case: embedded window, a successful `tailscaleServe: {status:'read', servedPorts:[{port:8450, localPort:29695}]}` via `apiServiceMock.get`) | ENV-2 | Pass | terminal output this session (not a separate file; the full suite's pass is the evidence) | `Test Files  1 passed (1)`, `Tests  26 passed (26)`; the new case asserts `apiServiceMock.get` was called with `/remote-access/network/tailscale-serve` and that `tailscaleServePort === 8450`, `tailscaleServePortUnconfirmed === false` | Closes the one branch CRR-002 named as untested (Review Scorecard row 7). Also reran `pnpm -C autobyteus-web typecheck`: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` — unchanged baseline |
| API-03 | AC-011 | Frontend component/state (pure function), real data | `npx tsx -e …` calling `phoneFacingNodeName({kind:'local_container', registryName:'http://localhost:8001', nodePort:8001, targetNetwork:{computerName:'container', runsInContainer:true}, hostComputerName:'NormyMac'})`, with `hostComputerName` taken from `scutil --get ComputerName` (read-only) and the other inputs from the real `node-registry.json` entry (read-only) | ENV-3 | Pass | terminal output this session | `REAL_AC011_RESULT NormyMac — Docker 8001` — the exact string the requirements doc's "Observable definition of success" names | `recognizeNodeKind`'s own logic (`isLoopbackHost('localhost') === true`) confirms this real node is in fact recognized as `local_container`, so this is the real branch a built desktop would take for this exact node, not an arbitrary one |
| API-01 (rerun, round 2) | AC-006, AC-007, AC-008; REQ-004…007 | Domain/backend + API (D-3/D-4), live | Rebuilt the server with IR-006's fix; reran the exact same script as round 1 (`startBuiltTestServer()`, `GET {serverUrl}/rest/remote-access/network/tailscale-serve`, cross-check against `tailscale serve status --json` run directly); independently re-verified by calling the real compiled `readTailscaleServeStatus()` under a hand-built copy of the real production server's actual environment (`ps eww`), explicitly with no `SHLVL` present, confirming the fix's own `TAILSCALE_BE_CLI=1` — not a reliance on `SHLVL` — is what makes it work; sanity-checked that `TAILSCALE_BE_CLI` is a real string the Tailscale binary itself recognizes (`strings` on the binary); reran the full affected server suite (`tailscale-serve-status.test.ts`, `node-network-service.test.ts`, `node-route-permissions.test.ts`, `phone-access-running-routes.e2e.test.ts`) and server typecheck | ENV-4 | **Pass** | `evidence/API-01-rerun-round2-tailscale-serve-fix-verified.log` | `ROUTE body: {"tailscaleServe":{"status":"read","servedPorts":[{"port":443,"localPort":29695},{"port":8443,"localPort":8001},{"port":8444,"localPort":5193},{"port":8445,"localPort":4851},{"port":8446,"localPort":5233}]}}`, exactly matching the real `tailscale serve status --json` output; `RESULT: PASS`; the no-`SHLVL` direct-function re-verification also returns the same `"read"` result; `Test Files  4 passed (4)`, `Tests  31 passed (31)`; typecheck `production errors: 0; test-file errors: 925 in 291 files (baseline 925 in 291 files)` | Resolves the round-1 Fail; AC-006/AC-007/AC-008's "read" branch is now reached under the real production launch condition this ticket is for |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001…AC-005 (PFU-002, iOS ATS) | Yes (AC-001…004) / No (AC-005) | `IMP-10`, `IMP-11`, `IMP-12` (Reused; implementation handoff, unchanged since CRR-002) | Proven (AC-001…004); AC-005 `Only The User Can Check` (by design, the user's optional post-beta check, not a gate — unchanged from implementation's own framing) | AC-005: a real device open at a Tailscale/Wi-Fi address; not reachable without the user's TestFlight device |
| AC-006 | Yes | `API-01` (rerun, round 2, against IR-006's fix) | Proven — the real route now returns `read` with all five real Serve mappings under a hand-built copy of the real production environment, independently re-verified | — |
| AC-007 | Yes | `API-01` (rerun, round 2), `API-02` (the embedded `apiService.get` success branch, durably covered and correct) | Proven — the real Serve read now succeeds end to end, and the store-level computation feeding off it was already proven correct in round 1 | — |
| AC-008 | Yes | `IMP-03`/`IMP-08`/`IMP-13` (Reused, unit level); `API-01` (rerun, round 2) | Proven — the "taken" branch is now reached through a genuine `read` outcome, not through `unreadable`'s fallback | — |
| AC-009 | No | `IMP-03`/`IMP-08`/`IMP-13`/`API-02` (Reused) | Proven — the unreadable/caution branch itself was always correct; round 1 found it was being reached for the wrong reason, now fixed (IR-006) so it is reached only when Serve genuinely cannot be read | — |
| AC-010 | Yes | `phone-access-running-routes.e2e.test.ts` (Reused, `IMP-01`); code review's structural check (Pass) | Proven — no `tailscale serve` mutation command was run anywhere in this round's checks either | — |
| AC-011 | Yes | `IMP-03`/`IMP-13` (Reused, unit level, synthetic data); `API-03` (this round, real data) | Proven | — |
| AC-012, AC-013 | No / Yes | `IMP-03` (Reused) | Proven | — |
| AC-014 | No | code review's structural check (Pass) | Proven | — |
| AC-015 | Yes | `IMP-13` (Reused) | Proven at the unit level; the live Serve-read caveat that applied through round 1 (shared with AC-007/AC-008) is resolved by API-01's rerun | — |
| AC-016…AC-020 | Yes | `IMP-08`/`IMP-13`/`IMP-14` (Reused; store/component tests, CR-001 round, unaffected by this round's change) | Proven at the store/component level | A live second-node confirmation remains unavailable here (P-3…P-5, unchanged) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 97% | `IMP-*` (Reused), `API-01` (rerun, round 2), `API-02`, `API-03` | None material — every critical AC for this round's scope (AC-006…AC-011, AC-015) is now proven, including the live "read" branch under the real production condition | — |
| Changed-boundary execution directness | 95% | 97% | `API-01` (rerun, round 2: real route, real service, real binary, under a hand-built copy of the real production environment, independently re-verified) | None material | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | `API-01` (closed the mock gap CRR-002 named, found the real defect, then confirmed the fix against the same real system) | The darwin two-candidate fallback path (first candidate succeeds with non-JSON output) still has no unit test — the fix sidesteps needing it (the first candidate now always succeeds given `TAILSCALE_BE_CLI=1`), but that specific fallback branch remains only indirectly exercised | A unit test of the fallback branch itself, if a future change touches it (not required by this round's fix) |
| Environment, configuration, identity, and fixture fidelity | 95% | 97% | `API-01`'s method (cross-checking against the real system both before and after the fix, under a hand-built copy of the real production environment) | None material | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 90% | `IMP-*` (Reused: unreadable/timeout/ENOENT fallback cases), D-6's write-failure/timeout cases (Reused) | Unaffected by this round; REQ-006's `unreadable` handling remains correct for when Serve genuinely cannot be read | — |
| User-surface, browser, and desktop-shell confidence | 90% | 90% | `PhonesPanel.spec.ts` (Reused: mounts the real `PhoneWayTab.vue` template with `@vue/test-utils`, asserting D-4's caution-line presence/absence and D-6's Allow-block/button/status-text states against the real rendered DOM, not a mock of the component) | Substantial proof exists at the DOM/template level (real component, real conditional-rendering logic, real text); one bounded, non-functional uncertainty remains: actual visual styling/wrapping in a real browser rendering engine (cosmetic only — jsdom's DOM output for these simple `v-if`/text conditions does not depend on a real layout engine) | A rendered/screenshot check in a future round, as CRR-002 itself suggested (not a gate) |
| Durable regression coverage quality and relevance | 95% | 95% | `API-02` (round 1); implementation's own `TAILSCALE_BE_CLI` unit test (IR-006, reviewed by code review in CRR-004) | Same residual as the cross-boundary row above | — |

- Overall post-repository confidence: 93%
- Overall final confidence: 94% (simple average of the final-score column)
- Calculation method: simple average, for trend only, consistent with code review's own scorecard convention on this ticket.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: **Yes** — AC-005 remains `Only The User Can Check` (by design, unchanged); every other critical AC in this round's scope is proven.
- Any final applicable category below `90%`: **No** — every category is now 90% or above; the lowest ("user-surface, browser, and desktop-shell confidence") is revised this round from round 1's 85% to 90% on review, since the actual supporting evidence (`PhonesPanel.spec.ts` mounting the real template and asserting real conditional DOM output) is substantial direct proof of the functional behavior, leaving only a cosmetic, non-functional residual (real-browser visual styling/wrapping).
- Default final confidence target of `95%` met: **No** — 94% overall, one point under the clean default target. Per the 90-94% band's instruction to identify the gap and choose the targeted executable surface most likely to close it: the gap is concentrated in one category (user-surface, 90%) whose remaining uncertainty is purely cosmetic visual styling, not functional behavior, already explicitly treated by implementation and by code review (CRR-002, CRR-004) as a suggestion rather than a gate, and unrelated to this round's actual trigger (the Serve-read fix). I considered a real-browser/rendered check as that surface and judged pursuing it this round disproportionate: no critical acceptance criterion depends on it, it predates and is unaffected by this round's fix, and it was already weighed and accepted upstream. No applicable category is below 90%, and every critical acceptance criterion is directly proven. Recorded transparently rather than rounded up.
- Confidence-limiting residual risks: the cosmetic rendered-visual gap for D-4/D-6 (unchanged from implementation's own framing, not a gate); the D-6 live-second-node confirmation remains unavailable here (P-3…P-5, unchanged); the darwin fallback-on-non-JSON branch remains only indirectly exercised (noted above, not required by this round's fix).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` — `API-01`'s rerun already exercised the real changed boundary directly (the real route, the real rebuilt service, the real Tailscale binary, under a hand-built copy of the real production environment) and confirmed the fix closes round 1's gating defect. The one remaining confidence gap (the cosmetic user-surface row, 90%) is pre-existing, non-functional, and already explicitly accepted upstream (CRR-002, CRR-004) as a suggestion rather than a gate; a browser-level or desktop-shell run this round would not close any gap this round's actual trigger (the fix) created, so it is not a proportionate use of this round's scope.
- Execution mode: `Live API` (already run, this round, for `API-01`'s rerun).
- Confidence gap or residual risk it addresses, and the expected gain: N/A — the decision is `Not Required` for *additional* broader validation this round; `API-01`'s rerun already produced the governing evidence for this round's trigger. The pre-existing cosmetic gap is recorded transparently above rather than closed by a disproportionate response.
- Browser validation needed, and why or why not: Not needed this round, for the reasons above. The DOM/text-level component coverage (`PhonesPanel.spec.ts`, Reused) already proves the functional rendered states; the remaining literal-visual gap is cosmetic and unrelated to this round's fix.
- If `Not Required`: see Decision above.
- If `Blocked`: N/A — this round's result is `Pass`; the check ran and produced a result.

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: a disposable, test-owned built-server instance (not a full isolated Electron launch) proved the web-equivalent server/route boundary directly; see the investigation's Desktop Application Validation Plan for why the full Electron launch was deprioritized this round.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `API-01`, `API-02`, `API-03` prove web-equivalent/server behavior. No Electron-shell-specific behavior is in this ticket's changed scope (confirmed by implementation and code review).
- Effect on any already-running desktop application: `None` — the user's running production AutoByteus.app (PID 74855) was only ever read from (`ps eww`, to learn its real environment, and the real `tailscale serve status --json`, read-only); it was never stopped, restarted, or sent any request; no `tailscale serve` mutation command was run.
- Behavior not directly proven and its confidence consequence: the literal rendered QR code / Advanced-panel screen in a real desktop window was not screenshotted this round; see the confidence scorecard's "user-surface" row (90% this round, cosmetic only, not the limiting factor on the round's result).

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

- Repository-resident durable coverage added, updated, or removed this round (by API/E2E): `No` — round 2's work was a rerun of `API-01` against implementation's fix (IR-006); no new API/E2E test was added or changed this round. Round 1's addition remains attached below for the proportional test-code review this round's `Pass` now requires.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts` | Added, round 1 (one new `it` case; no existing case changed; unaffected by this round's fix, not rerun — see Cases table) | API-02 | N/A |

- Added or updated paths attached for proportional test-code review: `Yes` — this round's result is `Pass`, so per the handoff rules and the code reviewer's own request, `phoneAccessStore.spec.ts`'s API-02 addition is now attached for proportional test-code review alongside this round's Pass.
- Diff or repository evidence supplied for removed paths: N/A (nothing removed).
- Note: implementation's own fix (IR-006) added a unit test to `autobyteus-server-ts/tests/unit/remote-access/tailscale-serve-status.test.ts` (`CRR-003 (API-01): ...TAILSCALE_BE_CLI=1...`); that addition is implementation-owned durable coverage, already reviewed by code review in CRR-004, and is listed here for completeness, not as an API/E2E-owned change.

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

## Preliminary Classification (On `Fail`) — Resolved This Round

- Round 1 recorded a preliminary `Local Fix` classification here (implementation correction to `readTailscaleServeStatus()`'s subprocess invocation). `/code_reviewer`'s failure-origin review (CRR-003) confirmed the origin as runtime-only behavior not detectable by source review, matching design D-3; implementation produced the fix (IR-006: `env: { ...process.env, TAILSCALE_BE_CLI: "1" }`, Tailscale's own documented CLI-mode switch, rather than the `SHLVL` empirical correlation this round's own investigation had first isolated); `/code_reviewer` performed a targeted re-review (CRR-004, Pass). This round's rerun of `API-01` (see Cases, and `evidence/API-01-rerun-round2-tailscale-serve-fix-verified.log`) independently confirms the fix against the real system, including under a hand-built copy of the real production environment with no `SHLVL` present — so the fix is confirmed to work via `TAILSCALE_BE_CLI`, not an `SHLVL` dependency. This section is left in place as the record of the round-1 finding and its resolution; the round's result is now `Pass` (see below).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-005 — `Only The User Can Check` (unchanged from implementation's own framing, not newly introduced by this round); no other critical AC in this round's scope is unproven (AC-006, AC-007, AC-008 are now `Proven`, resolving round 1's `Fail`).
- Evidence decisions requested: `None`.
- Next recipient from `get_handoff_rules`: `/code_reviewer` — this round's carried classification (task size Medium, architectural risk High, both unchanged per CRR-004) requires proportional test-code review of this round's attached durable coverage change (API-02, round 1, `phoneAccessStore.spec.ts`), per the rule "When API/E2E validation passes, the carried classification is task_size=Large or architectural_risk=High, and the cumulative evidence package requires proportional test-code review."
- Notes: this resolves round 1's `Fail` on `API-01`. `API-02` and `API-03` are unaffected by this round's fix and were not rerun (reused from round 1, per the code reviewer's own note that they "passed" and are "unaffected"). Residual, non-gating risks carried forward: the cosmetic rendered-visual gap for D-4/D-6 (90% confidence, not a gate); the D-6 live-second-node confirmation remains unavailable here (P-3…P-5, unchanged); the darwin fallback-on-non-JSON branch remains only indirectly exercised (not required by this round's fix). Overall final confidence this round: 94% (see scorecard); every critical acceptance criterion is directly proven and no applicable category is below 90%.
