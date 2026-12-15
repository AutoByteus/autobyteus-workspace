# Delivery and release — autobyteus-844

DR-001, 2026-12-15. **Large / High**, independent review at architecture, source and test stages. [Handoff](handoff-summary.md) updated; [revision record](delivery-revision-record.md). [Docs sync](docs-sync-report.md) updated for workspace, [notes](release-notes.md) include the 0.5.0 type change and user actions.

## Authority and release order

AutoByteus RELEASE.md (last edit e66d99f7f4 at verified base), Lead Radar RELEASE.md (e7b6a12). No guide deviation or proposed guide fix. Founder 2026-12-15 via Solution Designer, SR-007 / DEC-009: “Please add a release in the requirements for this ticket as well.” AC-016: publish and verify each before beginning the next. Next beta (v1.5.17 already stable; helper selects v1.5.18-beta.1), not stable; four SDK packages 0.5.0 minimum that beta; Lead Radar 1.3.0 on the registry packages; signed listing at 1.3.0 and an isolated update from 1.2.2. No manual deployment to existing nodes. Steps 3–4 held at PRQ-001 pending safe Tavily vault support, test key, credit decision and real runs; no exceptions for stub results.

## Integration and rerun plan

[Bootstrap](investigation-notes.md): origin/personal 9d476b17dd → implementation base 1100d70291; Lead Radar origin/main 20900be. Branch `codex/autobyteus-844-app-runtime-switch` in each. Fetched both. Product 80858a3ec7, standalone regression ef8b56b473, review records through 8e49fc29e0 and reviewer commit 8491bc9549. Checkpoint unnecessary; no product edits pending. Merged personal 940936fd26 with --no-ff at c035ab8fb0, no shared paths or conflicts, no 771. SR-007 144cd2a189 and PRQ-001 8606de951c on top are records only. Lead Radar 81d0c87 already current. Delivery edits followed integrated checks. Fresh fetch after the checks: both targets unchanged.

[Exact invocations, loads and selected output](evidence/delivery/integration.log) plus command wrappers beside it (suffix .sh.txt; scratch snapshot, not automation). Clean detached tree c035ab8fb0, isolated HOME for execution, Node 22, serial suites, simulated credentials, models and Tavily. Used API-02 sibling generator in scratch, API-07 released diff, API-06 scripted fixture with scratch paths and API-10/11 probe sources. Separate scratch Lead Radar tree with local SDK dist over the installed dependencies; COPYFILE_DISABLE=1. This is not a release package. First scratch driver stopped before testing on Bash 3 empty-array expansion; enabled empty arrays for that driver. A test-vault status command in the ticket checkout also invoked a prebuild during the integration run; no source changes or shared build outputs. Used serialized explicit heavy commands and load readings.

| Group and reason | Result |
|---|---|
| Cheap gates and builds on refresh | Frozen install, licensing, artifact hygiene, test catalog (3623/65), contract dist, server/web typechecks (production 0, test baselines 848/275 and 85/35 unchanged), server, frontend SDK and mobile builds passed. |
| Module boundaries against fetched personal | `pnpm check:module-cycles` exit 0. No new reciprocal pair. Same five review items: accept [review dispositions](code-review-report.md) on integrated tree. Server supervisor to application-conversation-runs shares the existing runtime group; three depths gain internal edges for binding, history, claims and options; validator uses the canonical runtime enum parser on a retained pair. No SDK cycle. |
| Native loop, media/history, errors and startup meet app restore, switch and continue | 9 switch + 2 targeted sibling (7 filtered) + 1 standalone switch + 8 conversation + 2 standalone configuration + 5 members + 10 native + 27 failure/continue + 1 pinned-media passed. Four gated cases outside selection in the last two files. No live model or scale claim. |
| Web/phone shell, native work and the two app versions | Released 1.2.2 checksum and 9 cases; updated app UI 9, phone 1, real node 24, deletion 7; restart, two-client race, withdrawn/empty/reset/typed, first-turn failure/header refusal probes all passed. Desktop accepted, phone already continued, no resend. |
| Prior proof retained | No lock, schema, app protocol, packaging or router overlap. No repeat of untouched SDK isolation, component suites, prior-server compatibility, packaged shell or unrelated computer/VM and private-network tests. 771 still owns the second-merge comparison if it lands later (FU-002). |

## Verification from evidence

Sufficient for product finalization. Read API-REV-001 proof/cases and underlying files below (API prefixes under `evidence/api-e2e`). All seven final categories 95% against 95% target. Direct public boundary tests plus UI, packaged renderer, compatibility, restart and contention close the earlier gaps. No further evidence or user check required; no DEC evidence waiver. Not claiming native phone gestures, assistive hardware, real provider failure or cross-OS local UI. Standalone exercised at host boundary, not a second browser. Future proposals not asserted. The later AC-016 is a delivery gate, not inferred from product evidence.

| AC | Files checked | Observation | Decision |
|---|---|---|---|
| 001 | API-10-button.log, API-11-race.log, API-11-phone-card.png | One limit card, reset, actions and details, identical after reload and on paired phone. | Proven |
| 002 | API-12-renderer.log, API-12-picker.png, API-12-after.png, API-10-restart.txt, API-10-first.log | Packaged Mac renderer: runnable alternative, handover and notice, no repeat question, answer and work ends, actions gone. A failed initial search retains its original status. | Proven |
| 003 | API-11-stale.log, API-11-race.log | RESET OK once on same runtime without resend; another limit gives a new card. | Proven |
| 004 | API-11-stale.log | EMPTY message, Continue remains usable. | Proven |
| 005 | API-11-race.log, API-11-phone-claimed.png, API-11-stale.log | One accepted, phone already continued, COUNTS 0 1 2 including earlier attempt. Withdrawn choice refused without change. | Proven |
| 006 | API-06-current.log | NONLIMIT 400 reason matches stored, correct generic title, guidance and actions. | Proven |
| 007 | API-11-stale.log, API-10-button.log | TYPED and HEADER actions 0, old error retained. | Proven |
| 008 | API-07-released.log | Actual 1.2.2 archive, nine cases including Try again on new node. | Proven |
| 009 | API-08-oldserver.log | New panel against v1.5.17 source, nine cases; stored reason visible without model controls. | Proven |
| 010 | API-02-studio.log, API-02-sibling.log | SW/TM paths and explicit sibling remains on Codex with 0 entries; target native with 5. | Proven |
| 011 | API-10-bound.log, API-10-compare.log | ROUTER_NOT_SET; shared history fallback matches mounted main picker (lr-fixture at port 53607) per DEC-002 before 771. | Proven |
| 012 | API-09-standalone.log | Child host public routes, one continuation. Durable test reviewed in CRR-003. | Proven |
| 013 | API-10-restart.log | Next search uses gpt-5.6-luna, default unchanged. | Proven |
| 014 | API-10-restart.log, API-10-phone-change.png, API-10-first.log | Pending choice survives restart, return then phone change, marker before message, handover; refused header change leaves choice. | Proven |
| 015 | evidence/implementation/IMP-15-sdk-type-owner.log, frontend SDK agent-chat-controller.test.mjs, API-10-restart.log, API-02-studio.log | 54 SDK passes including empty state, non-button while working and SW05 refusal. | Proven |
| 016 | SR-007 | Post-merge sequence below. | Open |

## Finalization and rollout log

Archive: `tickets/done/autobyteus-844-app-runtime-switch`. Workspace ticket push, branch SDK verification and --no-ff merge to personal precede beta gates. Record external results after execution. App target main, listing follows release. No schema change or data action (design Not Affected): existing pending launch, claims and notices. If verification fails stop the chain, triage the failing job, keep published tags immutable; fix forward per RELEASE.md, including deprecation rather than unpublishing a bad SDK. Do not prescribe a data downgrade.

Product verification complete. Finalization, release, user checkout update and safe cleanup pending; no terminal return.

### Pre-merge refresh

First ticket push 9e65d12a4e after hygiene, licensing and range secret scan passed. [Branch SDK dry run 49502455901](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49502455901) verified all four packages, publish skipped. While it ran, personal advanced to a4048795bb. Integrated via 943e6df8f6 (protected by the ticket commit); own 279 files from 940936fd26, incoming 45, both 0. Only non-ticket change is autobyteus-111's independent user-file ETag unit test; no manual resolution, common code, shared setup, lists, router, lockfile, SDK, workflow or GraphQL change. No intersecting test cases. Retain all prior proof and SDK dry run; rechecked strict cycles against a4048795bb (same five, exit 0), catalog, hygiene, licensing, dist and both typechecks [here](evidence/delivery/refresh.log). Verified, no user-facing change.
