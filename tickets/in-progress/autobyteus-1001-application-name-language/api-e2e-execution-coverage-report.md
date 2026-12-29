# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 2; the test-code review of round 1 failed (CRR-003: TR-001 in NL-06 and NL-07, TR-002 in NL-14; `Local Fix`, API/E2E), sent by `/code_reviewer`
- Prior round reviewed: 1 (`API-REV-001`, Pass, 96%)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - NL-14's expectation was corrected after its first run (the plan's Notes).
  - NL-15 was added during execution (a window that cannot read the application list, QR-001).
  - COMP-01 uses a stand-in engine with its own create tool, not the real engine package, which is not in this repository.
  - REG-03 needed two temporary copies of the existing probe, and REG-01 a second and third run (their rows).
  - REPO-01 and REG-05 were first run in my clone without two preparation steps the testing guideline names; the affected parts were rerun after them (their rows).
  - The new desktop probe ran several times while I fixed its own defects; none was a product defect. Runs 1 to 3 failed on wrong selectors and expectations. Runs 4 to 6 passed with weak evidence: the stop-question pictures were taken before the dialog appeared, and one Agents-page check read the page the window was leaving. Run 8 failed because a wait was satisfied by the sidebar before the page's own content loaded. Round 1's result was run 9, repeated by run 10.
  - Round 2 corrected the desktop probe only, reran it whole (run 11, the source of the NL evidence now), and added a control run (CTRL-01). The other cases keep their round-1 results: nothing they exercise changed.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1001-application-name-language/tickets/in-progress/autobyteus-1001-application-name-language/evidence/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `b0404a0b01` | macOS arm64 (Darwin 25.6.0) | Fresh `git clone --no-local`; Node 22.23.1; release job commands | Fresh `HOME`, `env -i` |
| ENV-2 | `b0404a0b01` + the round-1 probe; round 2: a fresh clone of `afb0fb37ef` + the corrected probe (NL-01 to NL-15, CTRL-01). No product source differs between the two commits | same | Probe-owned built node, web dev server, headless Chromium 145 | Own data root; scripted Antigravity CLI; signed stand-in public list on loopback HTTPS; a new browser context per window; 1440×900; `zh-CN` and `en` |
| ENV-3 | `b0404a0b01` + this round's phone case | same | Production `/mobile` bundle served by the built node; headless Chromium 145 | Paired through Phone Access; 390×844; phone language from the browser locale |
| ENV-4 | `b0404a0b01` | same | Built node, web dev server, headless Chromium 145 as the desktop's own window through a stand-in `window.electronAPI` | Stand-in Computer Engine extension from a signed loopback catalog; `docker` is a script in the probe's folder; the node's `PATH` docker refuses |
| ENV-5 | `b0404a0b01` | same | `vitest run` of server end-to-end folders against the built server | `env -i`, fresh `HOME` |
| ENV-6 | `b0404a0b01` | same | `autobyteus-app` CLI built in the clone; desktop app built by API-01 for `validate` | Invented project from `autobyteus-app create` |

Machine load was high for the whole round (load averages 100 to 210, not from this run). One heavy run at a time.

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | Build inputs | Fresh-start build | Frozen install, hygiene, licensing, `build:electron:mac -- --arm64`, Prisma engine and packaged terminal runtime checks, `prepare-demo-web.sh --build` | ENV-1 | Pass | `API-01-fresh-build.txt` | `DONE 09:30:03`; `The demo answers all 285 compiled operations (handled or listed as unreachable).` | No tracked change after the builds |
| REU-01 | AC-001, AC-002, AC-009 | Contracts, devkit | Reused IMP-01 | — | Pass | `REU-reuse-basis.txt` | — | No file of the SDK packages changed since `0dbf7a05df` |
| REU-02 | AC-001, AC-002, AC-007 | Server | Reused IMP-02 (round 2) | — | Pass | `REU-reuse-basis.txt` | — | After `fa5ab5dd72` only one server document changed |
| REU-03 | — | Typechecks | Reused IMP-03, IMP-04 (round 2) | — | Pass | `REU-reuse-basis.txt` | — | Same source |
| REU-04 | AC-003 to AC-008, AC-010, AC-012, QR-001 | Web components and store | Reused IMP-05 (round 2) | — | Pass | `REU-reuse-basis.txt` | — | Same source |
| REU-05 | Phone demo | Demo operations | Reused IMP-08 (round 2) | — | Pass | `REU-reuse-basis.txt` | — | Same queries |
| REPO-01 | UC-001, UC-008 | Server end-to-end | `vitest run tests/e2e/applications/{app-catalog,app-config,app-pages,app-runtime} tests/e2e/runtime/{app-config,app-pages} --no-watch`; 4 files rerun after `test:integration:prepare` | ENV-5 | Pass | `REPO-01-server-e2e.txt` | Run 1: 22 files passed, 2 skipped (live-model gates), 4 failed with `Brief Studio importable package missing`; rerun: `Test Files  4 passed (4)`, `Tests  17 passed (17)` | The 4 failures were my clone lacking the prerequisite the guideline names, not the product |
| DOC-01 | AC-011, AC-002, AC-009; UC-001 | Documentation and developer CLI | Followed `docs/custom-application-development.md`: `create`, add `translations`, `pack`, `validate --autobyteus`, `release`; then the key `zh-cn` | ENV-6 | Pass | `DOC-01-developer-commands.txt` | `Package is valid`; `translations has the key 'zh-cn': use the language tag 'zh-CN'.`; `translations` in the listing entry | A `validate` without `--autobyteus` picked the installed desktop app (a release without the feature), which refused the key, as the document says older versions do |
| NL-01 | AC-001, AC-002, AC-007 | Real node, GraphQL | Desktop probe | ENV-2 | Pass | `NL-summary.txt`, `NL-result.json` | 9 refusals with their sentences; lists with `translations` or `null` | |
| NL-02 | AC-003, AC-007 | Applications page, info, menu, remove question | Desktop probe | ENV-2 | Pass | `NL-02-*.png` | Chinese order 斑马笔记, 花园规划, 雷达探针, …; English shows the manifest names | |
| NL-03 | AC-003, AC-004 | Settings switch with the page open | Desktop probe | ENV-2 | Pass | `NL-03-*.png`, `NL-result.json` | `sameLoad: true`; menus and stop question change at once; no new page request or list read | |
| NL-04 | AC-005 | Run list folders, first screen | Desktop probe | ENV-2 | Pass | `NL-04-run-list-zh.png` | Folders 花园规划, 斑马笔记 | |
| NL-05 | AC-005 | Run notice, first screen | Desktop probe | ENV-2 | Pass | `NL-05-run-notice-zh.png` | 此智能体由 花园规划 运行 | |
| NL-06 | AC-003, AC-005, AC-006 | Agents page | Desktop probe | ENV-2 | Pass | `NL-06-*.png` | Groups in Chinese order; from the full list, `花园` and `Garden Planner` each find `Probe Solo` under 花园规划 and not `Plain Probe` (`NL-result.json`, `search`) | Round 2 (TR-001): round 1 searched `Garden`, which also matches the package ID. The long package ID in an owner line is FU-001 |
| NL-07 | AC-005, AC-006 | Agent Teams page | Desktop probe | ENV-2 | Pass | `NL-07-*.png`, `NL-result.json` | From the full list, `花园` and `Garden Planner` each find `Probe Team` under 花园规划 | Round 2 (TR-001) |
| NL-08 | AC-003, AC-005 | Key Vault → Others, first screen | Desktop probe | ENV-2 | Pass | `NL-08-*.png` | Owners in the order of the shown names, both languages | |
| NL-09 | AC-005 | Replace question, first action | Desktop probe | ENV-2 | Pass | `NL-09-replace-question-zh.png` | 替换 文件探针？ | |
| NL-10 | AC-010, AC-003 | Application page and its start data | Desktop probe | ENV-2 | Pass | `NL-10-*.png` | Header 花园规划; the page reads `Garden Planner` | |
| NL-11 | AC-012 | Second window of one node | Desktop probe | ENV-2 | Pass | `NL-11-row-in-the-first-window.png` | A running row 后来的探针 in the first window, not reloaded | |
| NL-12 | AC-003 | Language never chosen | Desktop probe | ENV-2 | Pass | `NL-12-*.png` | Stored preference `system`; Chinese on a Chinese system | |
| NL-13 | AC-001, AC-003 | Replace with a translated version | Desktop probe | ENV-2 | Pass | `NL-13-*.png` | 迅捷日志 without a reload | |
| NL-14 | AC-005 alternate | Removed application | Desktop probe | ENV-2 | Pass | `NL-14-after-removal.png`, `NL-result.json` | No 斑马笔记 left; its folder is now the ordinary folder `workspace` (no application tile) and lists the run `count the stripes`; no toast, no alert (`removedFolder`) | Round 2 (TR-002): round 1 only recorded the list, with that folder closed |
| CTRL-01 | AC-006 | Control for NL-06 and NL-07 | Desktop probe in a scratch clone with the manifest's name taken out of the Agents and Teams searches | ENV-2 | Pass (NL-06 and NL-07 failed, as required) | `CTRL-01-control.txt`, `CTRL-01-NL-06-failure.png`, `CTRL-01-NL-07-failure.png` | `Fail NL-06`, `Fail NL-07` at `search Garden Planner`; `花园` still found the card; the other 13 cases `Pass` | The two source files were restored after the run |
| NL-15 | QR-001, AC-005 alternate | Unreadable application list | Desktop probe: the list request is aborted in that window | ENV-2 | Pass | `NL-15-*.png`, `NL-result.json` | Recorded name `Garden Planner` on the run list, notice and Agents page; no toast, no alert | |
| MSP-1001-1 | AC-008, AC-007, AC-010 | Production phone bundle | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1001-1` | ENV-3 | Pass | `MSP-1001-1-result.txt`, `MSP-1001-1-*.png` | Rows 斑马笔记, 花园规划, 雷达探针, Broken Probe; Configure header 花园规划; the page reads `Garden Planner` | The open application's bar reads "Applications" by design; the name there is the screen-reader heading |
| COMP-01 | AC-005 | Computer list and restart question | Temporary probe: an application's agent opens a computer; Settings → Extensions is the window's first screen; add a shared folder; Restart now | ENV-4 | Pass | `COMP-01-result.txt`, `COMP-01-*.png`, `COMP-01-probe-source.txt` | 在应用 工坊探针 中 / `In the application Workshop Probe`; `"refusedDockerCalls": []` | The red update toasts in the screenshots come from the stand-in desktop shell |
| REG-01 | UC-002, UC-003 | Existing full screen probe | `test:e2e:application-full-mode` | ENV-2 | Pass | `REG-01-full-mode.txt` | Runs 2 and 3: `"result": "Pass"` with FM-01 to FM-11 | Run 1 timed out waiting for the app page on re-entry (FM-11) under a load average of about 180. It passed in run 2 (a diagnostic copy whose extra branch was not reached) and in run 3 (unchanged). I read the start-up path and found no race that this change adds. |
| REG-02 | UC-002 | Existing header and links probe | `test:e2e:application-header-and-links` | ENV-2 | Pass | `REG-02-application-header-and-links.txt` | `"result": "Pass"` | |
| REG-03 | UC-002, UC-004 | Existing listing probe | `test:e2e:application-listing` | ENV-2 | Pass (with temporary copies) | `REG-03-listing.txt`, `REG-03-*.png`, `FU-002-base-listing.txt` | P01–P14 pass across runs 2 and 3; P08's stop sentence in both languages | The unchanged probe fails at P08 on the ticket commit and also fails on the base: FU-002 |
| REG-04 | UC-008 | Existing configuration probe | `test:e2e:application-configuration` | ENV-2 | Pass | `REG-04-application-configuration.txt` | `"result": "Pass"` | |
| REG-05 | UC-006, UC-007 | Existing phone application cases | `test:e2e:mobile-shell --cases=<27 application cases>`; MSP-986 rerun after linking `autobyteus-app`; MSP-986-9 repeated 3 times | ENV-3 | Pass (one non-repeating failure) | `REG-05-phone-application-cases.txt` | 16 cases `Pass` in run 1, 10 of 11 MSP-986 cases `Pass` in run 2, then `repeat 1..3: Pass, presses=[{"x": 960, "y": 540}]` | MSP-986-9 failed once in 4 executions: one tap arrived at (960, 303) instead of (960, 540), 48 CSS px high (screenshot `REG-05-MSP-986-9-failed-run.png`), at a load average of about 175. The cause is not established. This ticket changes no phone component and not the frontend SDK: FU-003 |
| GATE-01 | — | Repository gates | `pnpm check:test-catalog`; `scripts/check_secrets.sh` after the evidence commit | ENV-1 | Pass | `GATE-01-test-catalog.txt` | `3768 test files in 80 groups, 762 folder lines; OK`; `secret gate: PASS (no secrets found)` | Round 2: the secret gate passed again on `df4dd6b941..47e49d576b` (15 commits). No test file was added, moved or removed, so the catalog check stands |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | NL-01, NL-02, DOC-01, REU-01, REU-02 | Proven | — |
| AC-002 | Yes | NL-01, DOC-01, REU-01, REU-02 | Proven | — |
| AC-003 | Yes | NL-02, NL-03, NL-08, NL-10, NL-12, NL-13; English unchanged: NL-02, REG-01 to REG-04 | Proven | — |
| AC-004 | Yes | NL-03 | Proven | — |
| AC-005 | Yes | NL-04 to NL-09, COMP-01, NL-14, NL-15, REU-04 | Proven | — |
| AC-006 | Yes | NL-06, NL-07, CTRL-01 | Proven | — |
| AC-007 | Yes | NL-01, NL-02, MSP-1001-1, REU-02 | Proven | — |
| AC-008 | Yes | MSP-1001-1, REU-04 | Proven | — |
| AC-009 | Yes | DOC-01, REU-01 | Proven | — |
| AC-010 | Yes | NL-10, MSP-1001-1 | Proven | — |
| AC-011 | No | DOC-01 | Proven | — |
| AC-012 | Yes | NL-11, REU-04 (one extra read and no loop; row after a failed read) | Proven | — |
| QR-001 | No | NL-15, REU-04 | Proven | — |

Notes on two criteria:

- AC-003: the sidebar's running rows keep their order by application id, the node's own order on the base too; they were never ordered by name. The "Available" list keeps the public list's order, also as on the base. The lists ordered by name follow the shown name.
- AC-008: an open application's bar on the phone reads "Applications" in every language by design. The translated name is in the application list, in the screen-reader heading of the open application and in the visible header of its Configure screen.

## Validation Confidence Scorecard (Mandatory)

"Post-repository" is what the reused unit, integration and component results, the server end-to-end suites and the existing probes support on their own. The final score adds the new desktop probe, the phone case, the computer probe and the developer-command run.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 98% | All AC cases above | None material | — |
| Changed-boundary execution directness | 75% | 97% | NL-01 to NL-15, MSP-1001-1, DOC-01 | The computer surfaces rest on a stand-in engine | The real engine package on a host that can run it |
| Cross-boundary integration realism and mock gap | 70% | 95% | Built node to real screens, both languages | Model, public list, engine and desktop shell are stand-ins | The released app against the real public list |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | API-01, ENV-2, ENV-3 | macOS only; a Chinese system is a browser locale; the packaged app was built, not driven | The release pipeline's other platforms |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | Refusals, refused applications, unreadable list, removal, replacement, second window | A node restart while a window is open was not run; the change stores nothing | — |
| User-surface, browser, and desktop-shell confidence | 55% | 95% | Screenshots per criterion | The Electron window itself was not driven; the shell shows no application name | A packaged-app run |
| Durable regression coverage quality and relevance | 85% | 95% | New desktop probe (15 cases; in round 2 one whole pass after the fix, and a control that fails the two search cases) and phone case | The computer surfaces stay covered by component tests only | — |

- Overall post-repository confidence: 76%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the Electron window and the real computer engine were not run; two existing checks each failed once under high load and passed on repeat (REG-01, REG-05)

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser` (web app and production phone bundle), `Live API`, `CLI`
- Confidence gap or residual risk it addresses, and the expected gain: no existing suite imports a translated package into a built node or renders a Chinese name; component tests double the node.
- Browser validation needed, and why or why not: yes; the change is what the screens show, the order of lists and a live language switch.
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the web app in Chromium against a built node; for the computer surfaces, the same renderer as the desktop's own window through a stand-in shell. No deviation in surface.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: NL-01 to NL-15 and COMP-01 (web-equivalent); no shell-specific behavior changed; API-01 builds and checks the packaged app.
- Effect on any already-running desktop application: `None`. Probes used their own data folders, ports and browser profiles. One developer command in DOC-01 (`validate` without `--autobyteus`) read the installed desktop application under a scratch `HOME`; it changed nothing and left no process.
- Behavior not directly proven and its confidence consequence: the Electron window itself; counted in the user-surface score.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs` | Added in round 1; updated in round 2 (TR-001, TR-002) | NL-01 to NL-15 | — |
| `autobyteus-web/package.json` (script `test:e2e:application-name-language`) | Updated | NL-01 to NL-15 | — |
| `autobyteus-web/tests/e2e/phone/mobile-applications-1001-cases.mjs` | Added | MSP-1001-1 | — |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (registers the case) | Updated | MSP-1001-1 | — |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent model and CLI | Scripted Antigravity CLI | No live provider is needed; names come from the node | None for this change |
| Public application list | Signed stand-in served by the probe | No outside requests from end-to-end runs | The real list's entries were not read |
| Computer Engine extension and Docker | Stand-in extension with one create tool; a shell script | No Docker or virtual machine may be used here | The real engine's own tool was not run; the owner record is written by the node |
| Desktop shell | Stand-in `window.electronAPI` (COMP-01) | The computer panels show in the desktop's own window only | The shell's own calls are not exercised |
| Phone network | Chromium maps a private address to loopback | No second device | Same bundle and pairing |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Round 2 scratch folder `/private/tmp/api1001r2.Evf8rJ/` (fresh clone, temporary `HOME`, scripts, logs, raw outputs) | Yes | Removed by exact path after the evidence was copied | Removed; no leftover temporary data folder or process of this run |
| Scratch folder `/private/tmp/api1001.eMXzql/` (clones, temporary `HOME`, scripts, logs, raw outputs) | Yes | Removed by exact path after the evidence was copied | Removed; no leftover temporary data folder |
| Temporary probe copies (`zz-diag-*.mjs`) and `comp01.mjs` | Yes | Inside the scratch folder; `comp01.mjs` kept as text in evidence | Removed; no leftover temporary data folder |
| Nodes, dev servers, browsers started by probes | Yes | Each probe stopped its own | No process of this run left |
| Probe temporary data roots | Yes | Each probe removed its own | No process of this run left |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): —
- Next recipient from `get_handoff_rules`: `/code_reviewer`, for the second test-code review
- Notes: follow-ups FU-001 (implementation), FU-002 (the existing listing probe, urgent, already sent to the Solution Designer) and FU-003 (one tap miss in an existing phone case) are in `follow-ups.md`.
