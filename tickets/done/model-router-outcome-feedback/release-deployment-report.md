# Delivery and finalization — autobyteus-314

DR-001 · model-router-outcome-feedback · Large / High, independent review. [Handoff](handoff-summary.md) and [docs sync](docs-sync-report.md) updated. Guide: repository RELEASE.md on origin/personal, revision a7ebaa88b0. Target origin/personal per guide and requirements. No deviation.

## Initial delivery integration refresh

- Fetched origin/personal. API-REV-004 evidence at fdd3e447e8 after 68e3808e98 (tests) and 28a6f9bb97 (IR-004 source). Checkpoint 390900fd71 protected the outstanding review, investigation, design, Product references, decision and prototype records plus docs/design-cases.md. No source change. Excluded generated SDK dist outputs.
- Integrated 76 incoming commits through 5063272bc2 into codex/model-router-outcome-feedback as 9a2d842847. Confirmed both parents. From repository root, `git diff --name-only d3474a7b99 390900fd71 -- . ':!tickets'` gives 214 own paths; `git diff --name-only 390900fd71 9a2d842847 -- . ':!tickets'` gives 32 incoming. No intersection or conflict.
- [Exact commands, environment and selected results](evidence/delivery/integration.log) and [browser receipts](evidence/delivery/browsers.json). Node 22.23.1 macOS arm64, private HOME and TMPDIR under disposable $A, serial jobs. Capped the three targeted specs to one worker under load. Browser probes ran one at a time at loads below 15, with owned roots, scripted providers, rebuilt Studio from the codegen check and local Nuxt in Chrome. No browser errors. Cleanup receipts checked.

### Rerun by impact

1. Both type gates passed (no production errors; test baselines 848 server, 85 web). GraphQL current, contract dist matched all three packages, licensing and artifact hygiene passed, catalog 3658 tests / 65 groups. Strict integrated module cycles (no --ticket), target and base 5063272bc2, candidate 9a2d842847: zero new reciprocal pairs. Same three review dispositions as IMP-14 and IMP-42: server groups depths 2/3 (242/275) add only a GraphQL type reference to the domain's request page. Web depth 3 (110 → 109) shares display helpers without mounting Settings and uses the same leaf reconciliation function for events and snapshots. No new reverse edge. Existing debt FU-003.
2. Hand resolutions and shared files: none.
3. Own cases: incoming RunSettingsCard now drills into models even at the root. Picker, member source and card menu specs 20/20. Re-ran the two-node Decisions probe MRD-01…09 including the local and remote Settings cards, paging, launch edit and status in both languages: 9/9. Failed-turn and peer selectors already supply a catalog, member rows already nest; those drill-in branches are unchanged. ChatModelMenu changes only comments. Earlier phone and held-listener evidence stands.
4. Incoming tests through changed subject/member presentation: MENU-863 with both docks at 1440 and 1024, RSM-01 worker switch and reload, RSW-01/02 standalone switches in both directions passed. One marker after reload; no duplicate native preface. Application setup uses its own team editor directly; voice input, extension and privacy changes do not drive 314.
5. No incoming changes to dependencies, harnesses shared by these suites, configuration, migration order or Prisma. Web package version and new menu command only. No shared lists extended on both sides. Remaining results retained on their recorded commits.

## Verification from evidence

**Sufficient.** ARCH-REV-005, CRR-007 and CRR-008 passed. Reviewed the [AC proof](api-e2e-execution-coverage-report.md) and supporting files below in evidence/, including earlier passes only for unaffected behavior. Confidence 94.7% repository, 97.6% with required broader checks; all final categories at least 97%. No user check, waiver or unresolved required gate.

| AC | Evidence inspected and conclusion |
| --- | --- |
| 008, 024 | IMP-03-server4 (migration and six registry-order tests), removal test and built-server setup assertions exercised by API-03-studio / API-03-SR017: removes only retired segments, preserves request files and unrelated data, removes empty event folder; failed unlink retried. |
| 009–012, 019, 020, 022 | IMP-03-server4, IMP-04-server5: live scope, matching/nonmatching models, launch exclusions and reset handling. API-03-studio UL-05/06/07/11/13 and ULP-01/02, API-04-starts MR-01/05 and RC-771I: no fallback, defaults and inheritance, off, peer live-only read. |
| 013–015, 017 | API-03-studio UL-03/27/32, API-03-SR017 UL-17/22/25/26/28/29/33: manual and automatic continuation, cancellation, separate deadlines, 2 posts in 10-minute window vs 1 and BUSY/TIME_LIMIT at 3 minutes, 400 TURN_FAILED with detail. IMP-17-r2green and API-04-SR017 MR-02/03/09, RC-40/41/771B: one request for two agents, correction, silence vs failure, recovery and handling-node-only log. |
| 016, 023, 025 | IMP-05-web3, IMP-33-cg4, API-05-SR017 and API-05-peer: legacy sources, no decision link, reason retained. Integrated MRD checks and MRD-02 screenshot: three tabs, 47 ordered requests, 8 filtered, status opens failed request. |
| 018 | API-02-owner: both routing modes, save stopped old process, same ID and journal on Talk, change of effort and rapid changes. |
| 021 | **Not Tested (D-25).** API-01-D25 read 31 models, only native kimi-k3 blocked. API-01-live is the earlier unclassified native 429 (FU-004), not a live Grok switch. No classified source met the precondition; controlled switches stand. No quota was exhausted to create a test. |
| 026–028 | API-03-SR017 UL-17/18A–C/21/33 and API-05-SR017: two clients, manual high edit wins over low proposal, one update without picker reread on Team/Org, history after failure and both restarts (revision bases 1797448226530000 then 1797448229654000). IMP-11-convo and IMP-35-web4 cover ordering. |
| 029 | API-03-SR017 UL-19 both app bindings, cap 60021 ms with interim history, late answer on reopening; API-03-studio UL-30 settings and IMP-34-srv4 early read. |
| 030 | API-05-settle: explicit held listener, zero proposal frames, two clients each ASKING with 59766 ms left then READY at identical base 1797448333864000. IMP-35-web4: remount and cancellation. |
| D-26 / DEC-001 | API-06-arm64 fresh 68e3808e98: frozen unsigned package, both Prisma checks, staged and packaged helpers and actual node-pty spawn passed. API-06-SR017 demo 282 operations, API-05-SR017 icons and fresh mobile passed. No accepted unverified risk in place of packaging. |

The browser pair is not a physical phone, native shell or emulator. No external relay, signing, notarization, other operating systems or backward clock test. A failed or still-asking settling read needs an event or reopening, not polling.

## Release decision, persistence and recovery

**Finalize only** per RELEASE.md (no request for a release of 314). No version, tag, publication, rollout or deployment. [Release notes](release-notes.md) for the next release include **What you need to do** for anyone wishing to preserve the obsolete logs first. D-5′/17/20/23: startup migration 20261216_remove_old_model_routing_logs removes usage events, old decisions, switches and proposal segments. Does not erase the router run or request files. No live data touched during delivery. Unsupported rollback after migration: do not install an older build; contact support. If startup, request history or continuation regresses, halt rollout and fix forward. Before release, revert the merge if necessary.
