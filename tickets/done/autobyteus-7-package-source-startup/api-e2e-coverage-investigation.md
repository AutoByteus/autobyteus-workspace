# API/E2E Coverage Investigation — autobyteus-7

## Investigation Meta

All upstream documents are in this ticket folder.

- Requirements Doc: `requirements-doc.md` (R3 / `SR-008`, approved by the user 2027-01-02)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (`SR-010`)
- Design Spec: `design-spec.md` (`SR-010`)
- Supplemental Task Artifacts: `evidence/app-reproduction.md`, `evidence/code-review/`
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, `architecture-review-revision-record.md` (`ARCH-REV-002`)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (`IR-001`)
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (`CRR-001`, Pass); test-code review `api-e2e-test-review-report.md` (`CRR-002`, Fail: CR-004, CR-005)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: `CRR-002`, a test-only `Local Fix` in two durable tests (CR-004 in API-03's file, CR-005 in API-05's case); round 1's trigger was the source review pass (`CRR-001`)
- Prior Investigation Reviewed: round 1 of this file
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Three behaviors, all approved: removing a package removes its unused skill links (UC-001, REQ-001/002); a start that
old links block is refused with old and new location and one confirmation, **Use new location** (UC-003, REQ-003/004);
a start that a running agent blocks names that agent (UC-004, REQ-005). The same text reaches callers without a card
(UC-005, REQ-007). Everything else about skill links stays (UC-006, REQ-006). The user is about to move a package from
a folder to GitHub on a second computer, with leftover links made by the released app.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added: the upgrade over leftovers of the released app on both of the user's computers (API-21,
  API-22); the first message of a new chat (API-22) and of a new run on the phone (API-05).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: two agents using the old and new copy at once; a hand-made twin of
  AutoByteus's own link; another program changing links between check and removal.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 removal cleans links | Changed | E1 | Prove through the real removal, over leftovers of the released app |
| UC-002 new location starts | Changed | E1, E2, E12 | Real start, both ways |
| UC-003 old links: card and button | Changed | E1 | Real app: first message of a new chat, team member; phone |
| UC-004 agent still uses the old copy | Changed | E1 | Real run; the running agent unaffected |
| UC-005 no card: text only | Changed | Same path | Through a real delegation and a real application start |
| UC-006 every other start | Passing through | E1 | Existing suites, live skill-link suite |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Link ownership, use tracking, cleanup | Unit tests on a real file system | Real runtimes' own link behavior | Live suite, real app |
| API / transport / contract | Yes | `replaceOldSkillLinks`, code `OLD_SKILL_LINKS` | Coordinator unit test | GraphQL + WebSocket on a real node | Server E2E |
| Frontend component / state | Yes | Error card, button | Component specs | A card on a brand-new chat; real store state | Real app |
| Browser integration / user journey | Yes | Refused send → card → mutation → resend | Implementation's live checks (fake Codex, continued chat) | First message; real provider | Real app, phone probe |
| Authentication / session / permissions | Yes | Phone may call the new mutation | Phone-list architecture test | A paired phone pressing the button | Phone probe |
| Desktop renderer / web-equivalent UI | Yes | Same renderer | — | — | Isolated desktop instance |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | Uses and offers live in memory; leftovers after a killed process | Unit | Restart, forced quit, upgrade | E2E, real app |
| Persisted-data transition | No | Nothing stored | — | — | — |
| Worker / queue / distributed coordination | Yes | Application engine and delegation carry the refusal text | — | Text cut or lost on the way | Server E2E |
| External integration | Yes | Claude, Codex, Grok link folders; GitHub package import | — | Real CLIs | Live suite, real app |

## Project Execution Discovery

- Assigned task worktree: `autobyteus-worktrees/autobyteus-7-package-source-startup`, branch `fix/autobyteus-7-package-source-startup`, code `2a91edf235`, HEAD `3adc80df7a`.
- Project type: pnpm monorepo; Node 22 server (GraphQL, WebSocket), Nuxt web in an Electron desktop app, phone bundle served by the node.
- Testing guideline: `TESTING.md`, `TEST-CATALOG.md` (repository root).
- Conflicting or unclear instructions: TESTING.md prefers the test vault for real providers and a test-owned Claude home; this host has no vault. Used instead, as TESTING.md allows for signed-in live suites: the signed-in CLIs with the real `HOME`, test-owned data roots.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts` → fresh-start build, case API-14.
- Required environment variables or secrets available: `N/A` (signed-in CLIs only).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, isolation, fresh start, phone case rule | E2E under `env -i`; phone behavior needs a phone probe case; a real start on each affected CLI |
| `docs/isolated-app-instances.md` | Isolated desktop instance | `isolated-app start --app <AppRun> --data-root <dir>`; Linux sandbox helper |
| `.github/workflows/release-desktop.yml` | Fresh-start steps | Linux x64 job |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | worktree | `pnpm -C autobyteus-server-ts build` | Node 22 | exit 0 | — |
| Desktop instance | worktree | `pnpm -s isolated-app start --app … --data-root …` | Own `Xvnc` display | `start` JSON | `isolated-app stop` |
| Fresh build | container | `evidence/api-e2e/probes/api-14-fresh-linux-build.sh` | `--cpus 6` | AppImage in the output folder | `docker rm` of my container |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A local agent package | Fresh clone of the public `autobyteus-agents` in a temp folder | Not the user's installed package | Removed with the scratch folder |
| Leftover links | Made by the released 1.5.24-beta.7 app, then a killed process | Only in test-owned workspaces | Same |
| Real runtimes | Host sign-ins of `claude`, `codex`, `grok` | Short turns, cheapest models | Sessions stay in the CLIs' histories |

## Independent Group Pick

Written from `TEST-CATALOG.md`, the requirements, the design and the diff `6db0e7a26c..2a91edf235`, before
reading the implementation handoff's Test Impact Plan (read up to that heading only).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `skills` | Link code, the new link owner and the removal cleanup are skill linking | — |
| `agent-packages` | Package removal gains a step; `AgentPackageService` gains a dependency | 1 |
| `claude-runtime` | Claude bootstrapper passes the new owner | — |
| `codex-runtime` | Codex bootstrapper passes it; a Codex-found copy is a UC-004 user | — |
| `acp-runtime` | ACP factory passes it | — |
| `grok-runtime` | Built on the ACP factory, links workspace skills | — |
| `deepseek-runtime` | Factory profile became an exported constant | — |
| `running-agent-updates` | Mid-run skill add (`addOne`) reports to the new owner; tests build Codex threads | 1 |
| `agent-runs` | The command coordinator answers a new code | 3, 4 |
| `streaming` | What a refused start reports to the window | 4 |
| `conversation-view` | The error card | 4 |
| `teams` | Member start failure carries the code to its card | 4 |
| `orgs` | Same path for an Org member | 4 |
| `collaboration` | Delegated agent gets the text (UC-005); shared-folder skill entry changed | 4 |
| `restart-resume` | Shared-folder skill entry changed (catalog, `file-shares`) | — |
| `run-history`, `run-list` | Named for changes to what a failed start reports | 4 |
| `app-runtime` | An application's agent gets the text (UC-005) | 4 |
| `app-pages` | A file there asserts the skill-folder refusal (CR-003) | 3 |
| `phone` | The button must work on the phone page | 4 |
| `node-access` | The paired phone's mutation list gained an entry | — |
| `build-release` | The demo build's operation list gained an entry | 5 |
| `web-shell` | New texts in English and Chinese | — |
| `others` | Always run | — |

Not picked: `workspaces`, `file-shares` (existing methods only read), `desktop-shell` (no Electron change),
`migrations`, `server-lifecycle` (nothing stored, no start-up change), the remaining groups (no shared code path).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `skills`, `agent-packages`, `agent-runs`, `conversation-view`, `running-agent-updates` | Both | Reuse IMP-04/05/07; add API-02, API-03, API-04 |
| `claude-runtime`, `codex-runtime`, `grok-runtime`, `deepseek-runtime`, `acp-runtime` | Both | Reuse unit runs; live start API-10; DeepSeek has no CLI here |
| `node-access`, `phone`, `build-release`, `web-shell`, `others` | Both | Reuse; API-05 (phone), API-07, API-09 |
| `remote-access` | Implementation only | Its phone-route E2E is in API-07 |
| `teams`, `orgs`, `collaboration`, `restart-resume`, `run-history`, `run-list`, `app-runtime`, `app-pages`, `streaming` | API/E2E only | Their unit and integration files the implementation did not run (API-06); `app-pages` file with CR-003 (API-07) |

### Group Evaluation

Judged from the files of each group and from running them, after the cases. No test moved; `check:test-catalog` is OK (API-08).

| Group | Who Added Or Changed | Answer | Reason | Implementation's Answer | Difference |
| --- | --- | --- | --- | --- | --- |
| `skills` | Implementation (2 unit files, fixtures); API/E2E (1 unit case, 2 server E2E) | Still one feature | All are about the workspace skill links of a run or a package. The two E2E files reach teams, delegation and applications only to see a link refusal arrive there, and removal of a package only to see its links go; both are named for that | Still one feature | None |
| `agent-packages` | Implementation (1 case) | Still one feature | The case fixes where link cleanup sits inside package removal | Still one feature | None |
| `agent-runs` | Implementation (1 case) | Still one feature | A run command's refusal keeps its code | Still one feature | None |
| `claude-runtime`, `codex-runtime` | Implementation (stub members) | Still one feature | No assertion changed | Still one feature | None |
| `running-agent-updates` | Implementation (required inputs) | Still one feature | No assertion changed | Still one feature | None |
| `conversation-view` | Implementation (1 new spec, 1 case) | Still one feature | The card and its button are a segment of the conversation | Still one feature | None |
| `app-pages` | API/E2E (one header comment) | Still one feature | Comment only | Not evaluated (not touched by implementation) | None |
| `phone` | API/E2E (cases file `mobile-old-skill-links-cases.mjs`, wired into the shell probe) | Still one feature | One phone flow, in the probe's one-file-per-feature form | Not evaluated (not touched by implementation) | None |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `unit/.../shared/skills/old-workspace-skill-links.test.ts` (19) | Ownership, offers, texts | REQ-001..007 | Still Valid | IMP-05 | Add CR-001 case (API-02) |
| `unit/.../backends/skills/package-removal-skill-links.test.ts` (5) | Cleanup on removal | AC-001, AC-003 | Still Valid | IMP-05 | Reuse |
| Materializer, collision-policy, shared, link-regression unit tests | Existing link behavior | AC-009 | Still Valid | IMP-05 | Reuse |
| `OldSkillLinksAction.spec.ts`, `AIMessage.spec.ts` | Card and button | AC-004, AC-006 | Still Valid | IMP-07 | Reuse |
| `runtime/skills/workspace-skill-links-live.e2e.test.ts` | Real CLIs link and refuse | UC-006 | Still Valid (a real folder's text is unchanged) | Reading line 337 | Run (API-10) |
| `applications/app-pages/application-update-skill-folders.e2e.test.ts` | A replaced application's skill folders | UC-006 | Needs Update (header comment, CR-003) | Line 4 | Fix comment, run (API-07) |
| Server E2E that removes packages or lists the phone's operations | Existing removal, import, phone list | AC-001, AC-009 | Still Valid | Search | Run (API-07) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-003..009 | No user sequence | Typechecks, unit, integration, web specs, guards, gates | Reused | IMP-02, 03, 05, 06, 07, 08, 09 | They ran on `2a91edf235` or code unchanged since; HEAD adds only documents |
| API-02 | UC-003, REQ-006, AC-006 | Passed | Shared-folder entry → `explain` | Durable | Unit case in the `skills` group (CR-001) | |
| API-03 | UC-001..004, AC-001..007 | UC-001 to UC-004, as written | Built node, GraphQL + WebSocket, scripted Codex | Durable | New server E2E | |
| API-04 | UC-005, AC-008, REQ-007 | UC-005, as written | Delegated agent and application agent | Durable | New server E2E | |
| API-05 | UC-003, AC-004 | UC-003, as written | Paired phone, production phone bundle | Durable | Phone probe case `MSP-7-1` | |
| API-06 | AC-009 | No user sequence | Unit and integration files of the groups only API/E2E picked | Existing Test | `vitest run` of those files | |
| API-07 | AC-001, AC-009 | No user sequence | Server E2E that reaches the changed paths: package import and removal (also `search-memory-owners`), package updates with skills (`package-personal-settings`, UC-006), skills, configured skill loading, replaced application, phone list and owner boundary | Existing Test | `vitest run` under `env -i` | |
| API-08 | — | No user sequence | Server typecheck and repository gates after API/E2E's test edits | Existing Test | gates | |
| API-09 | — | No user sequence | Demo build with the new operation | Existing Test | `prepare-demo-web.sh --build` | |
| API-10 | UC-006, AC-002, AC-009 | No user sequence | Real Claude, Codex, Grok starts with linked skills | Existing Test | `workspace-skill-links-live.e2e.test.ts`, gated | |
| API-11 | UC-006, AC-009 | No user sequence | A skill added to a running agent, real Claude and Codex (the changed mid-run link path) | Existing Test | `live-skill-definition-changes.e2e.test.ts`, gated | Added during the run: the suite was not in the first list |
| API-14 | — | No user sequence | Fresh-start release build (Linux x64) | Temporary Probe | Container script | Build proof, not a regression test |
| API-21 | UC-001, UC-002, AC-001, AC-002 | Passed | Desktop app, released build then this build, real Claude | Journey | Leftovers by beta.7; remove in Settings; import from GitHub; start; and back. The single agent left open in beta.7 is brought back by restart-resume and holds its link, so this root continues as he would: refusal naming it, stop, send again. The way back and the file order are in API-26 | Paid real runtime and a released binary |
| API-26 | UC-001, UC-002, AC-001, AC-002 | Passed | Desktop app, released build then this build: a team's idle member links, real Claude | Journey | Team run by beta.7, forced quit, new build: remove, import from GitHub, start; and back with the file watcher | Added during API-21: a single agent left open comes back at restart and holds its link |
| API-22 | UC-003, AC-004 | UC-003, as written | Desktop app, first message of a new chat | Journey | Card, **Use new location**, send again | Same |
| API-23 | UC-003, AC-004 | UC-003, as written | Desktop app, team member | Journey | Card on the member, button, send again | Same |
| API-24 | UC-004, AC-007 | UC-004, as written | Desktop app, agent still running with the old copy | Journey | Second start refused naming it; first unaffected; stop; works | Same |
| API-25 | UC-001, UC-004, AC-003, AC-007 | Passed | Real Codex finds the link itself | Temporary Probe | Killed node, restart, continue, remove package while running | Depends on real Codex's skill discovery; unit covers it with a stub |
| API-27 | — | No user sequence | API-03's file with a 6 s pause before each kill and after each start, on a scratch copy; the same pause on the file as it was (control) | Temporary Probe | `vitest run` of both copies | CR-004: the result must not depend on how long a run was open or how fast the restore is |
| API-28 | — | No user sequence | API-05's case with a second error card, without the button, put into the page before the count (control) | Temporary Probe | Temporary edit of the case, `--cases=MSP-7-1` | CR-005: the card count must be able to fail on a second card |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-02 | A project commits a relative skill link; its folder is shared with another node; an agent whose same-named skill lies elsewhere starts | A user of the Shared File System with such a project | 0 beyond a name both use | Nothing | Passed | |
| API-21 | He runs agents from a local package; quitting leaves links; he upgrades; removes the package in Settings; imports it from GitHub; starts agents; later goes back | The user, on his second computer: his stated plan | 1 (a quit that was forced; his log shows four) | The kill stands for the forced quit | Passed | |
| API-26 | He runs a team from a local package; a forced quit leaves its members' links; he upgrades; removes the package; imports it from GitHub; starts the team again; later goes back | The user on his second computer: teams are most of his 106 leftovers | 1 (the forced quit) | The kill stands for the forced quit | Passed | |
| API-25 | A Codex agent's link stays after a forced quit; he continues the agent (Codex finds the skill itself); while it runs he removes the package | The same user, cleaning up a package while an agent is open | 1 (the forced quit) | The kill stands for the forced quit | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-02 | `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/old-workspace-skill-links.test.ts` | The changed line has no regression guard (CR-001) |
| API-03 | `autobyteus-server-ts/tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts` | No test crosses removal, refusal, mutation and resend on a real node |
| API-04 | `autobyteus-server-ts/tests/e2e/skills/old-skill-links-without-a-card.e2e.test.ts` | AC-008 is proven only on the text itself |
| API-05 | `autobyteus-web/tests/e2e/phone/mobile-old-skill-links-cases.mjs` | TESTING.md requires a phone case; none exists |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-07 | `application-update-skill-folders.e2e.test.ts` header | Drop the quoted refusal text | CR-003 |
| API-03 | `old-skill-links-after-package-move.e2e.test.ts`, `killNode` | Remove the node's running-runs record after the kill, so that no agent is brought back and the leftover links are held by nobody | CR-004. Round 1 passed only because each run was open too briefly to be recorded |
| API-05 | `mobile-old-skill-links-cases.mjs`, "one card" | Count the conversation's `.error-segment`, not the button's block | CR-005 |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron, embedded server.
- Web-equivalent behavior: the card, the button, Settings → Agent Packages.
- Shell-specific or lifecycle behavior: none changed; a forced end of the app is used to leave links behind.
- Approach: isolated instances on an own `Xvnc` display, driven over the control port with `playwright-core`; the released 1.5.24-beta.7 AppImage and the AppImage of API-14, one test-owned data root per journey.
- The user's running app: not touched; separate ports, data root and process group.

## Live Environment And Fixture Plan

- Runtimes: Claude Agent SDK `haiku` for the journeys (as the before-fix reproduction), Codex and Grok as above.
- Evidence: screenshots, node GraphQL answers, `readlink` of the workspace links before and after each step, app log excerpts.
- Owned processes and state: my instances, my `Xvnc`, my container, the scratch folder under `/tmp`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| DeepSeek harness real start | `dsh` CLI not installed | Low: only its profile constant is exported | No | None |
| macOS and Windows builds | Need those runners | Low: no platform code changed | No | Release pipeline |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: while collecting API-07, three suites were found that the first list missed: `search-memory-owners`, `package-personal-settings` (both in API-07 now) and the live mid-run skill suite (API-11).
