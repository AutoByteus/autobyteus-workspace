# API/E2E report — autobyteus-874 round 2

API-REV-001. Small / Low direct; SR-007–009, IR-001. Worktree design/autobyteus-874-remove-routing-switch at e6a7313104 (base cb2d159339, FU-003 8a7df47ce4, source 7f8b41480b). No switch removal. Release added as a Delivery requirement under SR-010 (2f5b4705d7, records only). 2026-12-18 macOS ARM64. Worktree root commands; clean env -i, scratch HOME and TMPDIR; test-owned services only. Paths below under evidence/.

## Cases
|ID|Verdict|Command or steps and evidence|
|---|---|---|
| API-00 | Pass scoped | See implementation-handoff.md Checks Run and IMP-02-red.log, IMP-04-cases.log plus IMP-07-fixed.log: pre-fix 6 P-2 failures, 27 owner tests now pass; separate baseline FU-003 guard corrected (IMP-05-base.log and IMP-06-negative.log). IMP-11-build.log bootstrap, IMP-13-team.log 8, IMP-15-convo.log 85. Production unchanged since 7f8b41480b. |
| API-01 | Pass 2 | API-01-stored.log: stored-router-launch, built host with on/off. AGY PID gone, Codex received journal, effort edits, canceled pending switch to AGY resumed the original Codex thread, earlier messages and medium preserved. Explicit Stop + archive before next effort update gets exactly the new reader needed by UL-23. |
| API-02a | Pass 4 | API-02-requests.log: model-routing-delegation MR-02/06/07/09 real delegation; hidden and visible history, identity over signed-out detour, CLI failure/recovery and two pre-restore changes. |
| API-02b | Pass 2 | API-02-requests.log: UL-28/29, real posted and queued cancellation on disable and launch change. UL-23 live Not Tested (no paid calls); archive prerequisite tested offline API-01. |
| API-04a | Pass | API-04-gates.log: catalog, license, artifact hygiene and secret scan. No schema, package or release path trigger. |
| API-04b | Pass | API-04-gates.log: ticket cycle check f639ef1f22. No new reciprocal pairs. As IMP-16 both depths flag the same existing-group edge to the owning release-pending error type; preferable to a text comparison. No runtime dependency back from errors.ts. |
| API-03a | Pass | API-03-desktop.log: unsigned ARM64 worktree build including guards and web typecheck, zero production errors, test diagnostics at baseline 85. |
| API-04c | Pass | API-04-gates.log: server typecheck after durable test changes, production zero, test diagnostics at baseline. |
| API-03b | Pass | API-03-desktop.log and API-03-chat.png (f639ef1f22, 2026-12-18, macOS ARM64). See steps and launch controls, one ID at each checkpoint, three Codex inputs and two native messages, restart on same isolated root, final DOM and sidebar Model Router (1). Driver initially waited on wrong disabled attribute and new-chat selector before first input; corrected to enabled row and existing Message control. No product edits. |
### Repository assessment before the connected journey

**Broader validation Required.** Service tests use the real owner, switch, commit, selection and history store, but synthetic activation. API-01/02 add actual process disposal, launch, history projections and real messages with deterministic local providers. They do not prove the Settings controls or the messages rendered after the last choice. Use the actual worktree Electron build via isolated-app, not the user's instance, with no paid inference. The scorecard below separates these stages.

- The changed surface is the lifecycle of the standalone system-owned agent. The shared standalone switch reports structured refusal codes; the normal pending default remains refusal for automatic/application callers. No member switch semantics, renderer, protocol, transport authentication or storage format changed. Existing metadata, launch record and conversation are directly usable: no migration, duplicate state path or runtime compatibility wrapper. Previously orphaned conversations are not deleted.
- Reuse boundaries: implementation-handoff.md and evidence headers. Source unchanged from 7f8b41480b to f639ef1f22. Only three server E2E files changed after implementation. IMP-04-cases.log (unchanged files incl. selection service, R-12, lifecycle and cancellation), IMP-07-fixed.log (final owner and architecture checks), IMP-13-team.log and IMP-15-convo.log still apply; IMP-08-server.log is an interim fixture error, fixed before IMP-09-serverFinal.log. No package-to-package imports added. API-03 rebuild also runs the current web typecheck.

## Interim checkpoint — paused at founder request, not a result

API-03b completed on f639ef1f22 before the new switch-first requirement. Five message/reply pairs in one history; Sonnet 5.5 → Codex medium → xhigh before the next message, off/on and another xhigh turn, return to native with restart before message, fourth activation on Codex medium. Actual isolated app and node using scripted model transports, not paid inference. One run in the sidebar and one ID in all reads. AC-3 drift/same-launch and AC-5…7 refusal and retry paths covered by the real store and scoped fault injection in IMP-07, not all via desktop. API-01 checks archive replacement on a built server. Reassess reuse after the additional change. No final score, route or release action while paused. SR-010 keeps AC-8 for Delivery.

## Cases — resumed at IR-002 (SR-011/012)

|ID|Verdict|Command or steps and evidence|
|---|---|---|
| API-05 | Pass scoped | IR-002 49c13cb66d: IMP-17-pre-switch.log vs IMP-18-switch.log, expected old reason failures vs 148 pass. IMP-19-service.log 50, IMP-20-webswitch.log 25, IMP-24-preview.log component preview only; IMP-25-rebuild.log and IMP-26-order.log 85. Additional E2E paths below. |
| API-06a | Pass 3 | API-06-mode.log MR-01/01b/02: unset off and explicit on without model each bypass routing. With model, one request serves two members. |
| API-06b | Pass 3 | API-06-mode.log RC-03/39/40: pairing; peer returns off in both unconfigured states; no requests or run; disabled runtime then active, two actual requests on beta. |
| API-06c | Pass 3 | API-06-mode.log: UL-01/03/07 fresh OFF, configured with switch unset, routing off, answered request. |
| API-06d | Pass 1 | API-06-mode.log UL-07 temporary variant: explicit true, no model, Codex failure → history, no switch, run or request by router. Unit matrix and MR-01b durable, no need to copy whole server fixture. |

### Repository evidence and broader decision (SR-011/012)

Pre-desktop score across both parts, excluding Delivery-only release: 84.9% (594/7, see scorecard). Required: isolated desktop, not another mocked unit. The effective-mode matrix and real node requests prove bypass vs dispatch, not which values the disabled controls display. The preview does not exercise the persisted approval and launch together. API-03 is still good for run identity; it cannot prove the new setup order or upgrade. API-07 and API-08 address these gaps.

Environment: same clean process profile as API-01, local ARM64 macOS and workspace dependencies, capped workers. API-07 worktree packaged from 8ce7babef1 (production 49c13cb66d). API-08 the published beta.1 ZIP, not the user's installation. One instance at a time; isolated-app with an explicit data root, mock CLI commands, no vault, proxy to a closed port except loopback. Playwright CDP attached only to the returned control endpoint, native renderer/GraphQL stack. Scratch roots do not overlap production. Upgrade checks use identical data between builds, one root per seed, no settings writes by the driver between starts.

|ID|Verdict|Command or steps and evidence|
|---|---|---|
| API-09a | Pass | API-09-gates.log: catalog, license, hygiene, secrets and whitespace clean against cb2d159339. |
| API-09b | Pass | API-09-gates.log: no new reciprocal pair; both warnings unchanged and accepted for the same reasons as API-04b. |
| API-09c | Pass | API-09-gates.log: server typecheck 0 production errors, tests at baseline 848. |
| API-07a | Pass | API-07-settings.log build: guards, production diagnostics zero, 85 tests baseline, unsigned ARM64 macOS zip and DMG. |
| API-07b | Pass | API-07-settings.log and API-07-fresh.png, API-07-zh-on.png: usable switch; Configuration open from Decisions; no model, run or request before or after restart. Same instance, PID 10714 → 10855. Both locales. All API-07 screenshots: 8ce7babef1 2026-12-18 macOS ARM64, isolated-app, actual Settings panel. |
| API-07c | Fail F-874-01 | API-07-settings.log and API-07-rejected.png: choose the offered GPT E2E on Codex as first launch. Two save attempts, two ENOENT errors. Same executable and selection succeed when only the missing working directory is supplied. |
| API-07d | Fail F-874-02 | API-07-settings.log (approvalVisible) and API-07-saved-on.png vs API-07-saved-off.png, API-07-zh-disabled.png: after diagnostic control, all controls disabled, model / Xhigh / 17 retained, but saved true approval appears off until re-enabled. Label on reload is initially raw ID; settled zh row shows model and Xhigh. |
| API-08 | Pass 8 pairs | API-08-upgrade.log: all six supported stored combinations + two malformed switch cases; same effective/active, time, launch and approval across each same-root upgrade. false-model: disabled time control now shows 17. First navigation attempt raced beta chat startup; fixed driver to wait for Settings. |
| API-07e | Reproduced | API-07-settings.log: same first-selection rejection on two additional pristine roots (beta.1 and worktree) without reload, proving pre-existing origin and failure of the new path. API-08 false-model shows disabled approval false on both with saved true. |

## Acceptance-criteria proof

|AC / scenario|Result and direct proof|
|---|---|
|1 / UC-1|Pass. API-03b: five exchanges, one run. Settings, Talk, abrupt double edit with no intermediate message, actual Codex xhigh receipt, prior conversation in UI. IMP-07 real switch and commit.|
|2 / UC-2|Pass. IMP-07 real validation, selection, pending session and commit for three runtimes, return and settings. API-01 undo preserves the original process thread after restoration; API-03b activated return across restart and fourth activation.|
|3 / UC-3|Pass. IMP-07 AC-3 parameterized independent edits to medium and xhigh, actual store vs drift and same-launch refusal. Not inferred from UI.|
|4 / UC-4|Pass. API-03b off/on sends the next turn to the same Codex thread, one listed run. IMP-07 and API-02b for continuity vs cancellation.|
|5 / UC-5|Pass. IMP-07 missing, archived and switch-time reasons, one replacement, log with ID and reason. API-01 archive and replacement after real Stop.|
|6 / UC-6|Pass. IMP-07 launch_invalid/save_failed/run_active/already_switched: controlled failures, retained ID, retry. API-02a MR-09 real CLI crash and reuse. This concerns an existing run, not first configuration.|
|7 / UC-7/8|Pass. IMP-07 forced closing-runtime error and restoration retry versus permanent failure with warning + new run. No artificial machine load.|
|8 / REQ-6|Pending Delivery only (SR-010 D-5). After acceptance and merge to personal, one beta containing both changes per RELEASE.md, release gates, green workflows and all expected files. Stable only on changed founder instruction before tagging. No deployment to founder nodes. Not a local validation claim.|
|9 / UC-9|Pass. API-07b fresh OFF usable; launch group inert and aria-disabled, description points to turn-on hint. Talk and Auto-approve disabled, time hidden until configured. Group covers thinking and options even when none rendered on an empty model.|
|9a / UC-12|Fail F-874-02. API-07d: disabled checks pass; saved true approval does not show. Model, Xhigh and 17 still visible. No loss on re-enable.|
|10 / UC-10,11|Fail F-874-01. API-07b on-without-model usability passes, API-06 proves no premature work and actual routing when configured. API-07c cannot save the offered Codex model as the first selection. No fabricated workspace counts as a pass.|
|11 / UC-10,12|Pass. API-07b renderer reload then full isolated restart while on without launch; still on and asking. Off with no launch persists across reload.|
|12 / UC-13|Pass. API-08: explicit true alone now asks; unset or invalid alone now OFF; with launch, unset, invalid and true stay active. False stays off either way. No change to eligibility.|
|13 / UC-9…12|Pass. API-07b matching en and zh-CN turn-on and choose-model lines and Decisions empty hints. Off link absent, no off hint when on. IMP-20/24 and API-07a supplement.|

## Confidence and gaps

|Category|After repository|Final|Evidence, limits and next proof|
|---|---:|---:|---|
|Requirements and AC|75%|50%|Server and preview did not cover first launch or saved true display. AC-10 and AC-9a fail. Retest both.|
|Changed boundary|90%|98%|Real validation, commit and metadata; actual isolated first setup, save and retry. Injected refusals are not a physical storage failure.|
|Integration realism|90%|96%|Real HTTP/WS/GraphQL, processes and two packaged builds. Synthetic provider behavior; only live providers could prove their own uptime, not needed here.|
|Environment and identity|85%|96%|Published ARM64 beta and local ARM64 candidate on matched disposable roots, separate stored IDs, no production data. Not cross-platform proof.|
|Failure, edge and recovery|95%|95%|Archive and stale cases, error propagation, release-pending retry, activation and restart. Recheck retry after fixing first-run selection.|
|User surface|65%|50%|From mocked preview to direct proof of two visible failures. Repeat against updated package with a missing directory and true approval.|
|Durable regression coverage|94%|85%|E2E and real-store tests now pin continuity and intent vs effective mode. Missing automated regression for a cwd-sensitive first choice and checked value while off. Add alongside fixes.|

Equal means 84.9% → 81.4% (570/7). Below 95%, critical failures override average. Broader validation Required and executed. No new or removed test files. API changed these four durable E2E paths (f639ef1f22, 8ce7babef1):

- autobyteus-server-ts/tests/e2e/model-routing/stored-router-launch.e2e.test.ts — undo + archive replacement.
- autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts — MR-07/09 identity, MR-01/01b unconfigured cases.
- autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts — UL-23 archive prerequisite and unset-state expectation.
- autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts — RC-39 two distinct unconfigured peer states.

No migration, schema change, new storage path or retained legacy branch was required. No package/build input or workspace dependency change triggers fresh-clone proof. Signing, other OS builds, release workflows and real provider inference Not Tested here. No user-only evidence or environment decision pending.

## Preliminary failure-origin assessment

- **F-874-01 (API-07c, AC-10, UC-11): Local Fix candidate, implementation.** First setup offers a Codex choice, then rejects the save. The command exists. Validation uses the router's internal working directory through model-routing-settings.ts setRouterLaunch and model-routing-composition.ts:48. model-router-agent.ts workspacePath() computes the name; directory creation occurs later when starting a run. Codex cannot spawn with a missing cwd. The same selection on the same instance works after only making that folder. Ensure the actual validation context is usable before the first save, without starting a run, bypassing validation or relying on a previous Talk. This is the setup path in AC-10, not a request for new provider support. The earlier journey began on native and already had a workspace when selecting Codex.
- **F-874-02 (API-07d, AC-9a, UC-12): Design Impact candidate, Solution Designer.** Saved Auto-approve true is shown as false while disabled. ModelRouter.status returns effective false for OFF, and ModelRoutingManager uses that value for aria-checked. This matches the effective behavior, not “the saved values still show.” The design keeps approval tied to enabled. Confirm the saved display contract and how the renderer can obtain it on reload, distinct from effective mode. Do not allow any approval or routing while off. Not a data-loss issue. No approval exception assumed.
- Recheck both before other impacted cases. Preserve part 1 and unrelated passing evidence. No successful-test review or delivery handoff on this result.

## Cleanup and result

All test-owned processes stopped. API-07-settings.log ends with zero Codex fixture turns in part 2 and isolated-app list empty. API-08-upgrade.log has both ports released for each instance. Temporary UL variant and generated app, devkit, frontend SDK and Brief Studio outputs moved outside checkout; pre-existing web dist restored. Private scratch retained for the failure rerun only. No edits to the founder's data, settings or installation.

**API-REV-001 — Fail, 81.4%, Small / Low direct.** Prior pause checkpoint superseded. No product regressions attributed to the change on the evidence: both failures also present in beta.1, but each obstructs an explicit criterion in the changed setup flow. Focused failure-origin review requested, not successful-test review. ARCH-REV, CRR and DR N/A at input. Release remains pending; no merge or tag.
