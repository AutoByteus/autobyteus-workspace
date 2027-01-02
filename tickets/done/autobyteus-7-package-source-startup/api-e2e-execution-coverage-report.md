# API/E2E Execution Coverage Report — autobyteus-7

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; test-code review failed (`CRR-002`: CR-004, CR-005), a test-only `Local Fix`. Round 1's trigger was the source review pass (`CRR-001`, 9.9/10)
- Prior round reviewed: round 1 (`API-REV-001`). Round 2 reran only `API-03` and `API-05` and added `API-27` and `API-28`; every other row is round 1's result, on unchanged product code
- Base merged since the prior round: `No` (`origin/personal` is still `6db0e7a26c`)
- Deviations from the investigation's plan, and why:
  - `API-26` added: the restart brings back an agent left open, so the planned single-agent leftovers were held, not unused.
  - `API-11` added while collecting `API-07`: the live mid-run skill suite was missing from the first list.
  - Desktop journeys signed Claude in with the real `HOME` (no test vault on this host), as the live suites do; Codex used a throwaway `CODEX_HOME` holding a link to `auth.json`.
- Evidence folder: `tickets/in-progress/autobyteus-7-package-source-startup/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | code `2a91edf235` plus API/E2E test commits | Linux (Ubuntu), Node 22.23.2 | Built server from this worktree; test-owned fake Codex and fake AGY | `env -i`, own `HOME` and `TMPDIR`, umask 022 |
| ENV-2 | `3adc80df7a` without `tickets/` | `ubuntu:22.04` container | Release job's Linux x64 steps | Clean checkout, no build output |
| ENV-3 | `65124f9e7f` | Linux | Headless Chrome, production phone bundle | Paired phone 390×844 |
| ENV-4 | code `2a91edf235` | Linux | Real `claude` (haiku), `codex` (gpt-6.1-terra), `grok` (grok-4.7) | Real `HOME` for sign-ins; temp app data and workspaces |
| ENV-6 | `1fc1c9e6ce` (round 2; code `2a91edf235`) | Linux, Node 22.23.2 | Server and phone bundle rebuilt just before; headless Chrome | `env -i`, own `HOME` and `TMPDIR`, umask 022 |
| ENV-5 | AppImage from `ENV-2` (sha256 `6bd7e85f…`) and released `1.5.24-beta.7` (sha256 `8c78bab1…`) | Linux, own `Xvnc` display | Isolated desktop instances; Claude haiku 5.5; Codex gpt-6.1-terra (`API-25`) | One data root per journey, used by beta.7 then by the new build; local clone of `autobyteus-agents` and the public GitHub repository |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-003..009 | Typechecks, unit, integration, web specs, guards | `Reused`: IMP-02, 03, 05, 06, 07, 08, 09 | | `Pass` | | | No file outside tests and ticket documents changed since `2a91edf235` |
| API-02 | UC-003, REQ-006, AC-006 | Unit: shared-folder entry | `vitest run …/shared/skills/old-workspace-skill-links.test.ts` | ENV-1 | `Pass` | `API-02-unit-pass.log`, `API-02-negative-control.log` | `20 passed (20)`; with the base line `1 failed \| 19 passed (20)` | Review finding CR-001 |
| API-03 | UC-001..004, AC-001..007 | Built node, GraphQL + WebSocket | `vitest run tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts` | ENV-1; round 2: ENV-6 | `Pass` | `API-03-old-skill-links-e2e.log`, `API-03-control-without-fix.log`, `API-03-04-together.log`, `API-03-diagnostics-two-cases.log`, `API-03-round2-old-skill-links-e2e.log` | `5 passed (5)`; with cleanup and replace disabled `4 failed \| 1 passed (5)`; round 2 `5 passed (5)` | First run 3/5: two faults in my harness (a team command has no answer when accepted; a never-started run is removed at node start). Round 2 (CR-004): `killNode` removes the node's running-runs record, so no run is brought back. Round 1's pass held only because each killed run had been open too briefly to be recorded. The control log is from the round-1 file; its assertions are unchanged |
| API-04 | UC-005, AC-008 | Delegated agent, application agent | `old-skill-links-without-a-card.e2e.test.ts` with `RUN_AGY_FAILURE_E2E=1` | ENV-1 | `Pass` | `API-04-without-a-card-e2e.log` | `2 passed (2)`; lines `DELEGATOR_GOT`, `APPLICATION_GOT` | Both new files together: `7 passed (7)` |
| API-05 | UC-003, AC-004 | Paired phone | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-7-1` | ENV-3; round 2: ENV-6 | `Pass` | `API-05-phone-probe.log`, `.json`, `API-05-MSP-7-1-{card,done,answered}.png`, `API-05-round2-phone-probe.log`, `.json`, `API-05-round2-MSP-7-1-card.png`, `API-05-round2-attempt1-wrong-bundle.log` | `MSP-7-1 Pass`; round 2 `MSP-7-1 Pass` | The refused first message is not kept (FU-002). Round 2 (CR-005): counts the conversation's `.error-segment`. A first attempt stopped at setup (a later web build of mine had replaced the phone bundle in `dist/public`); the case did not run |
| API-06 | AC-009 | Unit and integration files of the groups only API/E2E picked | `vitest run` of 416 files | ENV-1 | `Pass` | `API-06-server-unit-integration.log`, `API-06-rerun-brief-studio-built.log` | `3097 passed (3120)`, then `23 passed (23)` | The 23 needed the built Brief Studio package |
| API-07 | AC-001, AC-009 | Server E2E on changed paths | `vitest run` of 13 files | ENV-1 | `Pass` | `API-07-server-e2e.log` | `108 passed (108)` | Includes the CR-003 file |
| API-08 | — | Typecheck and repository gates | See log | ENV-1 | `Pass` | `API-08-typecheck-and-gates.log` | `[typecheck] PASS`; `secret gate: PASS (no secrets found)` | The first secret scan could not find `gitleaks` on the clean `PATH`; rerun |
| API-09 | — | iPhone demo build | `autobyteus-ios/scripts/prepare-demo-web.sh --build` | ENV-1 | `Pass` | `API-09-demo-build.log` | `The demo answers all 286 compiled operations` | |
| API-10 | UC-006, AC-002, AC-009 | Real CLIs link and refuse | `workspace-skill-links-live.e2e.test.ts`, three gates | ENV-4 | `Pass` | `API-10-skill-links-live.log` | `Tests  9 passed (9)` | DeepSeek: `dsh` not installed |
| API-11 | UC-006, AC-009 | Skill added to a running agent | `live-skill-definition-changes.e2e.test.ts` | ENV-4 | `Pass` | `API-11-live-skill-definition-changes.log` | `Tests  3 passed (3)` | Claude and Codex |
| API-14 | — | Fresh-start Linux x64 release build | `probes/api-14-fresh-linux-build.sh` | ENV-2 | `Pass` | `API-14-fresh-linux-build.log`, `API-14-attempt1-apt-network.log` | `docker exit=0` | Signing steps, `go test` and desktop-package node tests not run there; attempt 1 failed on the network |
| API-21 | UC-001, UC-002, AC-002, AC-003, AC-007 | Desktop: an agent left open at a forced quit | beta.7: import local, chat, force quit. New build: Remove, add GitHub, new chat, terminate the old run, send again, continue the old chat | ENV-5 | `Pass` | `API-21-steps.log`, `API-21-1…3.png` | `Running runs after the restart: 1 brought back`; `links in the Temp workspace after Remove: 1`; `still used from its old location by Content Reviewer`; after terminating `: 0`; `link now:` leads into `agent-packages/github` | The resumed run holds its link, so removal keeps it |
| API-26 | UC-001, UC-002, AC-001..003, AC-007 | Desktop: a team, both members messaged | beta.7: team run, force quit. New build: Remove, add GitHub, continue reviewer, new team run, stop the old team, send again; second forced quit, Remove GitHub under a file watcher, add local, run again | ENV-5 | `Pass` | `API-26-steps.log`, `API-26-1…3.png` | `links after Remove:` lists only `article-writing` (held); reviewer continued with no card; `2 workspace skills folder: article-reviewer gone` before `3 package skill folder: SKILL.md gone` | Only the coordinator is brought back, so the reviewer's link was unused |
| API-22 | UC-003, AC-004 | Desktop: card on a continued and on a new chat | beta.7: chat, Remove, add GitHub, force quit. New build: send in the old chat, new chat, **Use new location**, send again | ENV-5 | `Pass` | `API-22-steps.log`, `API-22-1…4.png` | `was not brought back: This workspace still gets 1 skill from an old location`; `Done. Send your message again.`; list under `links after Use new location:` is empty; then a link into `agent-packages/github` | A first attempt started on the built-in runtime (harness error), repeated on Claude |
| API-23 | UC-003, AC-004, AC-005 | Desktop: team member card | beta.7: team, Remove, add GitHub, force quit. New build: message `article_reviewer`, **Use new location**, send again, message the coordinator | ENV-5 | `Pass` | `API-23-steps.log`, `API-23-1…3.png` | `Skills: article-reviewer, article-writing`; list under `links after one press of Use new location:` is empty; both answer | Second, button-less card seen (FU-004) |
| API-24 | UC-004, AC-007 | Desktop: agent still running on the old copy | New build: chat, Remove, add GitHub, second chat refused, first answers, terminate it, send again | ENV-5 | `Pass` | `API-24-steps.log`, `API-24-1…2.png` | `still used from its old location by Content Reviewer`; `first agent still answers:`; the link then leads into `agent-packages/github` | |
| API-25 | UC-001, UC-004, AC-003, AC-007 | Desktop: real Codex finds the leftover link | Codex chat, force quit, restart, continue, Remove while open, add GitHub, second chat, terminate first, **Use new location**, send | ENV-5 | `Pass` | `API-25-steps.log`, `API-25-1…2.png` | Link still listed under `links after removing the package while the run is open:`; second chat names Content Reviewer; after stop the card with the button | |
| API-27 | — | The old-links E2E file under delay | A scratch copy of API-03's file with a 6 s pause before each kill and after each start; control: the same pauses on the file as it was at `9e23e14a8d` | ENV-6 | `Pass` | `API-27-paused-fixed.log`, `API-27-paused-before.log`, `probes/api-27-pause.patch` | Fixed: `5 passed (5)` and no `NODE Running runs` line. Control: `2 failed \| 3 passed`, `brought back`, `EEXIST` | The control shows the pause does bring runs back |
| API-28 | — | The phone card count | `MSP-7-1` with a temporary second error card, without the button, put into the page before the count | ENV-6 | `Pass` | `API-28-control-second-card.log` | `old count: 1 \| new count: 2`, then `Fail: one card` (expected) | Temporary edit, restored with `git checkout` |

## Acceptance-Criteria Proof

| ID | Critical | Proven By Case IDs | Result |
| --- | --- | --- | --- |
| AC-001 | Yes | API-03, API-26, API-01 | `Proven` |
| AC-002 | Yes | API-26 (real app, both ways), API-03 (both ways), API-10 | `Proven` |
| AC-003 | Yes | API-01 (unit: every listed kind, shared folder included), API-03, API-25 (link real Codex found), API-21, API-26 | `Proven` |
| AC-004 | Yes | API-22 (new and continued chat), API-23 (team member), API-05 (phone), API-03 | `Proven` |
| AC-005 | Yes | API-23 (one press, two links), API-03, API-01 | `Proven` |
| AC-006 | Yes | API-03 (restart, changed link, relative link), API-02, API-01 (unit and component: twice, began to use meanwhile) | `Proven` |
| AC-007 | Yes | API-24, API-21, API-25, API-26, API-03; `ALL_INSTALLED` variant by unit test (API-01) | `Proven` |
| AC-008 | No | API-04 | `Proven` |
| AC-009 | Yes | API-01, API-06, API-07, API-10, API-11 | `Proven` |

## Validation Confidence Scorecard

Post-repository: API-01 to 09 and 14. Final: after API-10, 11 and 21 to 26.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92% | 98% | All criteria above | `ALL_INSTALLED` variant by unit test only | A real `ALL_INSTALLED` run |
| Changed-boundary execution directness | 92% | 98% | API-03, 21 to 26 | Delegated and application refusals only with fakes | A real delegating model |
| Cross-boundary integration realism and mock gap | 82% | 97% | API-10, 11, 21 to 26: real CLIs, released app, real GitHub download | DeepSeek harness not installed | `dsh` |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | Leftovers made by the released app, the public package | Linux only; a few links, not 106; `SIGKILL` stands for the forced quit | The user's own computer |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 96% | API-03, 21 to 26 | A link that cannot be removed only at node level | — |
| User-surface, browser, and desktop-shell confidence | 85% | 96% | API-05, 21 to 26 | macOS and Windows not run; Chinese text only in implementation's Chrome check | Release pipeline |
| Durable regression coverage quality and relevance | 96% | 95% | API-02 to 05 and 27, 28, with controls. Round 1 gave this score without seeing CR-004 (a result that depended on timing) and CR-005 (a count that could not fail); review found both, and both are fixed | The restart-resume interplay is shown only by journeys | A node case with a resumed run |

- Overall post-repository confidence: 89%
- Overall final confidence: 96%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: macOS and Windows not run; DeepSeek start not run.

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation` and live CLI suites
- Gap addressed: repository runs used a fake Codex, no released-build leftovers and no desktop app.
- Browser validation needed: the phone page (API-05); the desktop renderer was driven in the packaged app.

## Desktop Application Validation

- Executed as planned, plus API-26. Web-equivalent behavior: the card, the button, Settings (API-21 to 26). Lifecycle: forced quit, restart, upgrade from beta.7 (API-21, 22, 23, 25, 26). No shell code changed.
- Effect on any already-running desktop application: `None`.
- Not directly proven: macOS and Windows.

## Persisted-Data Transition Checks

- Approved decision: `Not Affected`
- Representative existing data used: five data roots written by released beta.7, then opened by the new build.
- Followed without an unnecessary migration: `Yes`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy behavior observed: `No`
- Durable coverage only for compatibility behavior: `No`

## Durable Coverage Changed In The Codebase

- `Yes`. Commits `65124f9e7f` and `dd49e6e975`; round 2's fixes (CR-004, CR-005) in `1fc1c9e6ce`.

| Path / Test | Change | Case IDs |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts` | `Added` (5 tests) | API-03 |
| `autobyteus-server-ts/tests/e2e/skills/old-skill-links-without-a-card.e2e.test.ts` | `Added` (2 tests; delegation part gated) | API-04 |
| `autobyteus-web/tests/e2e/phone/mobile-old-skill-links-cases.mjs` | `Added` (`MSP-7-1`) | API-05 |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` (wires the case) | API-05 |
| `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/old-workspace-skill-links.test.ts` | `Updated` (1 case) | API-02 |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts` | `Updated` (header comment only) | API-07 |

- Attached for proportional test-code review: `Yes`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Codex app server | Repository's fake (API-03, 04, 05) | Deterministic, free | Covered by real Codex in API-10, 11, 25 |
| AGY CLI (delegator) | Repository's failure fixture (API-04) | No sign-in needed | The delegating side is scripted |
| Application | Test probe package (API-04) | No shipped app with such a skill | None material |
| The user's forced quit | `SIGKILL` of the instance's process tree | Reproducible | A real 10 s shutdown timeout may leave other state |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup Action | Result |
| --- | --- | --- | --- |
| Desktop instances, their logs, `Xvnc :87` | Yes | Stopped and removed | 0 instances, 0 processes |
| 11 Claude and 3 Grok session folders named after my scratch path | Yes | Removed | 0 left |
| Throwaway `CODEX_HOME` logs | Yes | Shredded; the sign-in link was never replaced by a file | Done |
| Build container and the `ubuntu:22.04` image it pulled | Yes | Removed | Done |
| `dist/` of Brief Studio, devkit and frontend SDK (my build), demo build outputs | Yes | Removed | Only the two `dist/` folders that were there before remain |
| Scratch folder under `/tmp` (extracted apps, data roots, clone) | Yes | Removed; the desktop driver scripts are kept in `evidence/api-e2e/probes/desktop/` | Done |
| Round 2: two paused copies of the E2E file; the temporary edit of the phone case | Yes | Copies removed; case restored with `git checkout` | Done |
| Round 2: `autobyteus-web/dist/public` and `dist-mobile` (ignored build output) | Yes | Rebuilt as the phone bundle, left in place | — |
| Round 2: scratch folder `/tmp/ab7r2-*` | Yes | Removed | Done |
| The user's containers, app and data | No | Not touched | — |

## Observations (No Failure; For Review And For What The User Is Told)

1. **Agents left open come back after a forced quit and keep their old links** (existing restart-resume). Remove keeps those links, and the next start of the same skill is refused naming that agent, until it is stopped. On the user's second computer: stop agents shown as running, or follow the message (API-21, 26, 24).
2. If the package was already moved before the update, agents left open are not brought back; the conversation shows nothing until he sends a message, which raises the card (API-22, 23).
3. A refused start loses the typed message in a new or continued single chat, on desktop and phone; a team member keeps it (FU-002, evidence added).
4. A team member's refusal shows two cards; the one with the button is above his message (FU-004, evidence added).
5. Returning to that conversation later showed no card (API-22); it does not appear to be part of the saved history.
6. The "still used" refusal is the ordinary error card: its two location lines run together although the text has line breaks (API-24). Review: follow-up FU-005.
7. Read in code, not run: any collision with a link another run holds now says "still used from its old location", also when two agents' skills only share a name (`old-workspace-skill-links.ts`, `explain`; design DS-003 chooses "held" as the rule, UC-006 says other starts stay as today). The advice to stop that agent is right; the word "old" is not. Review (`CRR-002`): no change in this ticket, for agents a person starts there is one copy per skill name; mentioned in FU-005.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, user-only, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (it asked to check CR-004 and CR-005 only)
- Notes: for delivery: the user wants a beta after the merge, and `/project_task_manager` must be told before it is cut.
