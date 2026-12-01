# API/E2E Execution Coverage Report — org-view-live-684 (autobyteus-684)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`. Revision record: `api-e2e-revision-record.md` (`API-REV-001`). Progress log: `api-e2e-test-progress.md`.
- Round 1. Trigger: the implementation engineer's IR-001 on the direct route (fix `49f35eda9a`).
- Deviations from the plan: none. The handoff's suggested durable desktop case is added as **MSP-684-1**. It differs from the implementation's temporary case (IMP-04) in two ways:
  - the first turn ends by itself, so Send must come back without the person pressing Stop;
  - a second message from the same composer must run and end (Stop, then Send), checked from the button's sampled states.
- Evidence folder: `tickets/in-progress/org-view-live-684/evidence/API/`. Test nodes' IDs are shortened (`srv_abcd…`).

## Routing Classification

- As carried: direct route (task_size `Small`, architectural_risk `Low`). Test-code review: not required by policy. Next: delivery.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform | Runtime / Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | fix `49f35eda9a`; test `90add8bdb7` (the case files were final before the runs) | macOS 26 (Darwin 25.5.0), arm64; shared machine, load 30–110 | Node 22. Phone bundle rebuilt after the fix (`build:mobile-web`). Server `dist` from the worktree (no server change). The desktop runs on the probe's Nuxt dev server from source | the phone probe's own nodes (alpha, beta, …), scripted AGY, test-owned data roots; no model, no keys; the user's AutoByteus untouched |

## Cases

| Case ID | Criteria | Boundary | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 (REQ-001, REQ-004) | web spec: real store, stream service over a fake socket, mounted composer | `pnpm exec vitest run services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` | ENV-1 | Pass | `API-01-spec.log` | `Tests 26 passed (26)` | It fails on the base: `expected 'live' to be 'read_only'` (IMP-01) |
| API-02 | AC-003 (REQ-003) | desktop browser on the probe's stack; a never-started Org opened in its own view | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-684-1 --output-dir=<dir>`; control: the same with `stores/agentOrgContextsStore.ts` from `49f35eda9a^` (restored after) | ENV-1 | Pass; control Fail as intended | `API-02-msp-684-1.log`, `API-02-msp-684-1/`, `API-02-msp-684-1-base-control.log`, `API-02-msp-684-1-base-control/` | Fix, in ms: `sentAt 4491`, `stopEnabledAt 4690`, `whileRunning ["Stop generation", true]`, `endedAt 6767`, `sendBackAt 7082`, `secondSent true`, `answered true`. Button changes: Send true → Stop true → (turn ended) Send → Stop → Send. Base: `[5425, "Stop generation", false]` for 62 s, then `[67700, "Send message", false]`, `sendBackAt null`: "Stop offered and enabled while the member runs its first turn" fails | New durable case. On the base, Send never comes back after the turn either |
| API-03 | AC-002 (REQ-002), AC-003 again | the whole phone probe (its desktop pages included) | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<dir>` | ENV-1 | Pass, 121/121 | `API-03-whole-phone-probe.log`, `API-03-whole-phone-probe/` (the probe JSON, MSP-82/87/684-1 screenshots), `API-03-build-mobile-web.log` | `mobile-shell probe: Pass`; `121 cases, 121 Pass`. MSP-82 `Pass` (55.9 s; the member and the Org's Team member: Stop accepted, Send back). MSP-87 `Pass` (the lost message's notice, the draft back, Send again). MSP-684-1 `Pass` (Stop enabled at 3539 ms; Send back at 5924) | 07:20–08:15 UTC. The whole probe is green: REQ-002's first option |
| API-04 | — | the probe's case-ID spec; web typecheck; guards; artifact hygiene | `vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts`; `pnpm typecheck`; `guard:web-boundary`, `guard:localization-boundary`; `python3 scripts/check_repository_artifact_hygiene.py` | ENV-1 | Pass | `API-04-typecheck-guards.log` | `Tests 4 passed`; `test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS`; `Passed` ×2; "Repository artifact hygiene check passed." | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01 (and IMP-01's base failure) | Proven | — |
| AC-002 | Yes | API-03 | Proven | MSP-82 and MSP-87 pass; the whole probe is green (121/121) |
| AC-003 | Yes | API-02 (durable, with a base control), API-03 | Proven | — |

## Observations For Review

- On the base, the desktop's Send never comes back even after the turn ends (`sendBackAt null` for the 62 s case). The composer stays read-only until the view is reopened, not only while the member runs. The fix covers both.

## Validation Confidence Scorecard (Mandatory)

| Category | Post-Repository | Final | Supports | Residual |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 97% | API-01 … API-03 | — |
| Changed-boundary execution directness | 85% | 97% | the store through a real node's in-band snapshot, on both clients | — |
| Cross-boundary integration realism and mock gap | 80% | 94% | real nodes, real browsers | runtimes scripted |
| Environment, configuration, identity, fixture fidelity | 85% | 95% | the probe's own nodes, a rebuilt bundle | — |
| Failure, edge-case, lifecycle, recovery | 85% | 95% | lost message (MSP-87), double-tap and refused Stops (MSP-82), a turn ending by itself, base control | — |
| User-surface / browser | 85% | 97% | phone and desktop | Electron's packaged window not run (same renderer) |
| Durable regression coverage | 80% | 97% | spec + MSP-684-1 | — |

- Overall final confidence: 96%. Every acceptance criterion is proven at its real boundary, and the desktop case has a failing base control.
- Residual risks: none specific. The scripted runtime stands in for real agents.

## Broader Validation Decision (Mandatory)

- Decision: `Required`. Executed: the whole phone probe (phone and desktop pages) on probe-owned nodes. Blocked: none.

## Persisted-Data Transition Checks

- None (no stored data or contract changes).

## Compatibility / Legacy Scope Check

- None introduced or observed.

## Durable Coverage Changed In The Codebase

| Path | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-web/tests/e2e/desktop-org-composer-cases.mjs` | New: MSP-684-1 | API-02, API-03 |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Imports and runs it (after 540's cases); the case list names it | API-02, API-03 |

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| Agent runtime | scripted AGY CLI (`CALL_TOOLS` with `untilFile` / `delayMs`; the held call is `send_message_to` to a non-existent address, which is answered as refused) | deterministic turn length; no model | — |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup | Result |
| --- | --- | --- | --- |
| The base-store control (`agentOrgContextsStore.ts` from `49f35eda9a^`) | Yes | restored from a copy right after the run; `git status` clean for `stores/` | done |
| Probe data roots and `/tmp/api684` | Yes | the probe removes its stack; my folder removed after the handoff | done |

## Latest Authoritative Result

- Result: `Pass` (96%). AC-001, AC-002 and AC-003 are proven, and the whole phone probe is green (121/121).
- Evidence decisions requested: `None`.
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct route, Small/Low).
