# API/E2E Execution Coverage Report · autobyteus-163 (Round 38) · claude-shared-owner

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, code review Pass `CRR-004`
- Prior round reviewed: N/A
- Base merged since the prior round: `No`. `origin/personal` has moved since the review, to `48733a5f14` (release 1.5.24-beta.8, autobyteus-7); see Notes under the result.
- Deviations from the investigation's plan, and why: the journey adjustments listed under the planned cases in the investigation (J07, J08, J11, `claude` found on `PATH`, token counts in the stand-in's final usage event, the process watch); `API-03` also run with the account the client requires. The independent group pick was written after reading the Test Impact Plan.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/claude-shared-owner/tickets/in-progress/claude-shared-owner/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk` classification; architecture and code review also ran
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (no durable test changed by API/E2E)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `37e8695f66` (last code `b5ed60369e`) | Linux aarch64 container, root | Node v22.23.5; server `pnpm build` of this commit; Claude Agent SDK 0.3.280; `claude` 2.1.358 and the SDK's bundled CLI | `env -i`, throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `--maxWorkers=2` |
| ENV-2 | as ENV-1 | as ENV-1 | as ENV-1 | ENV-1 in a private network with loopback only; inference scripted, invented key |
| ENV-3 | base `751733192f` code | as ENV-1 | ENV-1's build with the 24 changed files compiled from base and the new file removed, mounted over `dist/` | as ENV-2. The same compile step reproduces all 24 head files exactly as built |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-001 · AC-001, AC-004 | search, cycles, typecheck, unused names | `IMP-02`, `IMP-03`, `IMP-06`, `IMP-08`, `IMP-09` | | Pass (Reused) | | | No code changed since `b5ed60369e`; no import line changed since `IMP-06`'s commit. AC-001's search repeated on the head: 0 files |
| REU-02 | UC-002, UC-003 · AC-002, AC-003 | server suites, emitted JavaScript | `IMP-04`, `IMP-10` | | Pass (Reused) | | | Both ran on the last code commit |
| REU-03 | UC-003 · AC-002, AC-003 | real SDK load; model list old against new | `IMP-11`, `IMP-16` | | Pass (Reused) | | | Nothing under `runtime-management` changed since `b202275d80`. `API-01` J12 lists the same four models on both builds |
| REPO-01 | UC-003 · AC-002, AC-003 | real SDK client, fake CLI: usage, model list, sign-in, account switches, Claude turns | `vitest run` of `tests/e2e/runtime/{runtime-availability,agent-runtimes-page,runtime-accounts}` and the `runtime-availability` unit folders | ENV-1 | Pass | `REPO-01-availability-usage-accounts.log` | `Tests  249 passed \| 15 skipped (264)`; `AAR-EVIDENCE AAR-01 claude-stdin-frames ["control_request initialize","control_request get_usage"]` | 15 skipped by their own gates (12 live agents, 3 Antigravity) |
| REPO-02 | UC-002 · AC-002 | Claude events into the web's conversation order | `pnpm test:conversation-order --maxWorkers=2` | ENV-1 | Pass | `REPO-02-conversation-order.log` | `Tests  85 passed (85)` | |
| REPO-03 | UC-002 · AC-002, AC-003 | built server, real CLI, scripted model; not signed in | the busy-message, keyed-restore and resume-check suites with their gates; `claude-agent-auth-marker-reply` `-t 'without credentials'` | ENV-2 | Pass | `REPO-03-real-cli-head.log` | `Tests  12 passed (12)`; `Tests  2 passed \| 2 skipped (4)` | The 2 skipped are the signed-in cases |
| API-01 | UC-002, UC-003 · REQ-002, AC-002, AC-003 | built server, real CLI and SDK, scripted model: new build against old | 12 journeys (J01-J12, listed in the investigation), twice on the head and once on the base | ENV-2, ENV-3 | Pass | `API-01-old-vs-new.log`, `API-01-journeys.log`, `API-01-probe.test.ts.txt`, `API-01-compare.cjs.txt`, `API-01-base-control-dist.cjs.txt` | `## head-b against base`: 12 lines `EQUAL`; each run `12 passed`, `processes left: []` | Compared: events to the client, requests to the model (system, tools, messages), stored records, token meter, model list, availability and sign-in rows, CLI arguments and environment. What varies between two head runs is set apart below |
| API-02 | UC-002 · AC-003 | the rewritten close step of the gated SDK client suite | the suite's body unchanged; live home swapped for a scripted model; process watch | ENV-2 | Pass | `API-02-sdk-client-suite-stand-in.log`, `API-02-stand-ins.txt` | `Tests  5 passed (5)`; every case `"leftAfterClose":0` with `"cliProcessesSeen"` above 0 | Includes the Stop contract on both CLIs |
| API-03 | UC-003 · AC-003 | the rewritten close step of the gated API-key scenario | the block unchanged, harness swapped for a scripted model; then with `account: defaultAccount` | ENV-2 | Pass (close step). The scenario as written fails before and after this change | `API-03-claude-api-key-scenario.log`, `API-02-stand-ins.txt` | `Claude sign-in requires a runtime account.` on head source, head build and base build; with the account `1 passed` and `"cliProcessesSeen":1,"leftAfterClose":0` | Pre-existing stale live test, out of scope: `FU-009` (urgent, sent to the Solution Designer) |

### API-01: what the comparison set apart

Each of these also differs between two runs of the same head build, and none is a value the change computes:

- Random or run-specific values: ids, tokens, timestamps, ports, paths, and the millisecond counts the CLI writes into one error text.
- The order of a token-usage update against the events around it, and input-queue snapshots: usage updates are compared as their own list, the input queue by its last state.
- The CLI's own estimate of its context size (within 2 %).
- J10, first head run only: one snapshot after the restart caught the message still queued. The second head run equals the base exactly.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-01 | Proven | — |
| AC-002 | Yes | REU-02, API-01, REPO-02, REPO-03 | Proven | — |
| AC-003 | Yes | REU-02, REU-03, REPO-01, REPO-03, API-01, API-02, API-03 | Proven | — (live suites skip by their gates, as the criterion says) |
| AC-004 | No | REU-01 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 97% | REU-01 to 03, API-01 | None material | — |
| Changed-boundary execution directness | 92% | 97% | API-01, API-02, REPO-03 | No coverage measurement, so not every branch of the changed files is shown to run through the built server | — |
| Cross-boundary integration realism and mock gap | 85% | 95% | API-01, REPO-03 | The model's side is scripted: kinds of reply a real model may send and the script does not (redacted thinking, provider-run tools) are covered by the implementation's unit suites and emitted-code comparison only | A live run on the user's credits |
| Environment, configuration, identity, and fixture fidelity | 90% | 93% | ENV-1 to 3, REPO-01 | An API key and a fake CLI stand in for a signed-in subscription account; Linux only | A run on a signed-in machine |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 96% | API-01 J03, J04, J08 to J11; API-02 | — | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No web or shell code changed; what the web receives is the same on both builds (API-01) and orders the same (REPO-02) | — | — |
| Durable regression coverage quality and relevance | 92% | 92% | REU-02, REPO-01, REPO-03 | One live API-key scenario has been unable to pass since before this ticket (FU-009); the old-against-new comparison is not durable by nature | FU-009 |

- Overall post-repository confidence: 90.5%
- Overall final confidence: 95%
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no run with a real model or a signed-in account; macOS and Windows not run.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run (`API-01` to `API-03`)
- Execution mode: `Live API` and `Lifecycle` (built server, real CLI)
- Confidence gap or residual risk it addresses, and the expected gain: suites assert chosen behaviour; only the same journeys on both builds show that nothing changed. The two rewritten close steps had never run.
- Browser validation needed, and why or why not: No. No web code changed and the events the web receives are the same.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Anthropic inference | scripted Messages server on loopback (API-01 to 03, REPO-03) | live calls spend the user's credits and were not approved | a real model's replies are not exercised |
| `claude` CLI | the project's fake CLI (REPO-01) | existing suite; usage limits need a subscription account | usage limits proven on the CLI's recorded shape |
| Test vault and live relay | stand-in home and provider (API-02, API-03) | same | the relay itself, unchanged, was not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/.tmp/a163-probe`, `tests/.tmp/base-control` | Yes | removed; sources kept as `.txt` in `evidence/` | removed |
| Server runtime roots under `tests/.tmp` | Yes | removed by each suite | none left |
| `/var/tmp/a163` | Yes | removed; captures and logs first archived to `/home/autobyteus/.cache/api163/api163-captures.tgz` | removed |
| CLI and server processes of the runs | Yes | ended by their suites | none left |
| The user's node, data and agents | No | not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes:
  - `FU-009` (urgent): the gated `claude-api-key` live scenario cannot pass, on this branch and on its base. It is not part of this ticket.
  - `origin/personal` is now `48733a5f14`, no longer document files only. A trial merge is clean and no file changed on both sides, but the incoming autobyteus-7 work changes `claude-session-bootstrapper.ts` and the workspace skill materializer, which are on the path that starts a Claude session.
  - Not run: live suites that need a vault key or a signed-in CLI (they spend credits), macOS, Windows.
