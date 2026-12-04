# API/E2E Revision Record — autobyteus-22

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md` CRR-001 Pass (9.5/10), round 1 | SR-001..SR-003, ARCH-REV-003, IR-001, CRR-001 | N/A | `Fail` / 87% final |
| API-REV-002 | Code reviewer, `code-review-report.md` CRR-003 Pass (9.5/10), round 2 (IR-002) | SR-004, IR-002, CRR-003, DEC-010..DEC-013, CON-007 | `Fail` / 87% final | `Pass` / 93% final |

## Revision Entries

### API-REV-001 — Baseline: items A, B, C, D.1, D.2, E validated; Antigravity's delegated not-signed-in text fails

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-001), round 1, 2026-12-03
- Triggering finding or case IDs: none (baseline); failure found: API-07b
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-003 (design), ARCH-REV-003, IR-001, CRR-001
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: `grok-build-runtime-replay.e2e.test.ts` AC-012 updated (made untrue by B); `server-settings-graphql.e2e.test.ts` relay login-token case added; `codex-not-signed-in.e2e.test.ts` added (gated `RUN_CODEX_E2E=1`); commit `4caada6c88`
- Cases added, changed, removed, or rechecked: API-01 (Reused IMP rows), API-02..10, API-13..16 run; API-11, API-12 `Next Round`
- Commands, environment, fixture, or broader-validation delta: ENV-1..ENV-5 in the report; real `codex`, `grok`, `agy` signed out (agy and grok only in disposable containers); two paired container nodes; fresh-start Linux build in a disposable container; isolated instance of that build with the E doc's steps

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation (validated commit, deviations, reroute trigger, decision); report (all sections); progress log; `follow-ups.md` FU-005; evidence folder
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`; post-repository 73%, final 87%
- New or remaining failure IDs: API-07b (AC-B5 delegated form, AC-B6 Antigravity agent on another node)
- Recommended owner: Solution Designer (preliminary `Design Impact`), pending failure-origin review by `/code_reviewer`
- Remaining risks, blocked evidence, or untested scope: AC-D2a at this computer's Tailscale address (Only The User Can Check); same-node Antigravity delegated form read from code; API-11/API-12 wait for the fixed commit; safety deviation: one `docker image prune -f --filter dangling=true` during API-13

### API-REV-002 — SR-004 rerun: the delegated Antigravity form passes on another node; whole suites run

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-003, CR-001 resolved), round 2, 2026-12-03/04
- Triggering finding or case IDs: API-07b (round 1 failure)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004 (design), IR-002, CRR-003; requirements DEC-010, DEC-011, DEC-012, DEC-013; CON-007
- Why this baseline or coverage/execution revision was recorded: rerun on the fixed commit `e59cd3e6b5`
- Coverage decisions or durable test paths changed: none by API/E2E; the implementation renamed the expected texts in `grok-build-runtime-replay.e2e.test.ts` and `codex-not-signed-in.e2e.test.ts` to the glossary names (SR-004). API-18 added (two gated delegation suites, existing tests). The shared `remote-delegation-two-server.e2e.test.ts` not changed (CON-007)
- Cases added, changed, removed, or rechecked: rerun API-02, API-04, API-05, API-06, API-07 (07a, 07b, new 07c emulated same-node); new API-17 (live Claude without login), API-18; run API-11, API-12 (owed); API-01, 03, 08, 09, 10, 13, 14, 15, 16 reused (no change to the code they exercise)
- Commands, environment, fixture, or broader-validation delta: two disposable container nodes again (this commit's server package); `ANTIGRAVITY_CLI_COMMAND` switch for 07c; `env -i` E2E with the real signed-out `claude` on PATH for API-17/18; a disposable base worktree at `162e9680ea` for base comparisons; MSP-28..31 repeated 3× on ticket and base

#### Prior Failure Resolution

| Prior Failure ID | Upstream Fix Reference | Rerun Case IDs | Current Result | Evidence Reference |
| --- | --- | --- | --- | --- |
| API-07b | SR-004 / IR-002 (`e59cd3e6b5`): launch-check refusals use `runtimeSignedOutDetail` | API-07b | Pass: "The Agent <Agent> on node "beta" cannot run there: Antigravity CLI isn't signed in on the node the agent would run on (sign in to Antigravity CLI in Settings → Agent Runtimes for that node), and Model Routing is off on node "beta"." | `evidence/API-05-07-r2-container-probe.json`, `.log` |

- Canonical artifacts and sections updated: investigation (Meta, Round 2 Plan, Not Tested, Deviations, Reroute Triggers, Decision); report (Round, Cases, AC proof, scorecard, closing sections); progress log; `follow-ups.md` FU-007, FU-008, FU-009 (FU-006 by the Solution Designer); evidence folder
- Prior result and confidence (`N/A` for `API-REV-001`): `Fail`; post-repository 73%, final 87%
- Current result and confidence: `Pass`; post-repository 86%, final 93% (95% target not met: the limits are DEC-012 and the user-only Tailscale form)
- New or remaining failure IDs: none in scope. Out of scope and predating the ticket: FU-007 (vault E2E files), FU-008 (RC-34), FU-009 (MSP-31); environment: llm-management hook timeouts (~65 s built-server start), `sqlite3`/`ffmpeg` absent
- Recommended owner: `/code_reviewer` for proportional test-code review of the three round-1 files
- Remaining risks, blocked evidence, or untested scope: AC-B6 same-node live fallback note (Accepted Unverified Risk, DEC-012); AC-D2a at the Tailscale address (Only The User Can Check); API-07c observation (FU-006). Observation: the user's containers `autobyteus-server-0/1` were recreated at 01:15 CET on 2026-12-04 by another actor's pull of `autobyteus/autobyteus-server:beta`, not by this run (`evidence/API-r2-final-cleanup.log`)
