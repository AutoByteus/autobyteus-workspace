# Delivery and deployment report — autobyteus-127

**DR-002 · anthropic-many-image-limit · Medium / High · independent review.** [Handoff](handoff-summary.md) · [Docs sync](docs-sync-report.md) · [History](delivery-revision-record.md). Use paths relative to this archived folder for earlier evidence references.

## Decision and scope

**Finalize only**. Founder, 2026-12-16, directly to delivery: “Wait a moment, there's no need to do it, it's just finalize.” SR-010 / DEC-009 supersedes SR-009 and removes REQ-012 / AC-014. No version, tag, publication, release notes, rollout or deployment required. No release commands run. Guide: repository RELEASE.md at origin/personal d14d61cc60, unchanged by ticket. Main checkout identified via git worktree list on Linux rather than the example macOS path; no procedural deviations or proposed fixes. No change to release workflows, packaging or gates requiring build-only CI.

## Integration and checks

Bootstrap per handoff-solution-design.md: branch autobyteus-127-anthropic-many-image-limit on origin/personal 5063272bc2. DR-001: fetched d14d61cc60 (+29 commits, 314) onto clean c7a0574b6d (reviewed source e2c3b93e87); no checkpoint needed. git merge --no-edit origin/personal stopped on one design case conflict. Solution Designer resolved it in d66de3a87d (verified parents c7a0574b6d and d14d61cc60). SR-009/010 through fd8355eb7e changed only two requirements/history records during initial checks. Neither incoming branch changes nor release decisions changed the tested autobyteus-ts tree or lockfile.

Four-group rerun plan and results (exact invocations and excerpts in [DEL-01.log](evidence/DEL-01.log), Linux arm64, Node 22.23.5, pnpm 10.28.2, isolated HOME; filtered/skipped cases not counted):

1. Server and web typechecks passed with zero production errors and test baselines unchanged. Codegen current, 3 contract builds match, licensing, artifact hygiene and 3,659-test catalog passed. Strict integrated module cycles: target/base origin/personal d14d61cc60, candidate fd8355eb7e, no new pairs or review findings.
2. Manual resolution: compared design-cases.md with origin/personal, only Case 60 appended, 57–59 preserved; SR-008 and scope reference correct. Checked auto-merged glossary and TESTING.md for both tickets' additions, diff --check clean outside ticket. No executable conflict.
3. Rebuilt server and core, bootstrap smoke passed. Incoming stream/contract changes: all 85 conversation-order cases passed. API-04 restart variants (same edits as API-04.log) and full member prerequisite chain exercised changed service/AGY fixture: RS-09, SB-01..03, MS-01..05 passed. Removed temporary test copies. No change to actual image preparation, provider, worker or codec inputs. Reuse API-05 fresh build, IMP-12 web guards, core unit and live proofs; use the next group's scripted Continue for the changed server path rather than repeat external calls.
4. Incoming built tests crossing native assembly: TFC-09 provider failure, restart and Continue after tool use; UL-02 history across fallback and UL-03 router native tool call. All three passed. Other 314 changes concern routing policy, UI, peer transport or non-native backends, not new image behavior.

Checks completed before docs sync and archiving. [Docs sync](docs-sync-report.md) records all seven updated project documents. No migration or persisted-data work. No access to founder histories. Revert the merge on personal if recovery or provider behavior regresses before release; no rollback of stored images is necessary.

## Verification from evidence — sufficient

SR-010 (approved), ARCH-REV-002 pass → IR-003 → CRR-004 pass 10/10 → API-REV-002 pass → CRR-005 not applicable (no durable test changes by API/E2E). CR-001/002 closed. I followed the execution report's proof table and the implementation handoff to the logs, including the corrected reruns. File names below are in evidence/. All 13 current criteria proven:

| AC | Cases and evidence examined | Observed |
|---|---|---|
| 001 | IMP-01-red.log, IMP-30-worker.log, API-06.log | Base returned a path; 31 images reached Claude twice, HTTP 200, max side 2576, max base64 39,476, geometry within one pixel. |
| 002 | API-08-probe.txt, API-08.log | E 8001 → 2576 × 64; G 11,565,884 → 2,763,228 base64 bytes. Both 200. |
| 003 | API-06/07/08.log | Same 31-image digest twice, 124,154 cached tokens read. First 30 identical after restart. Three mixed originals matched. |
| 004 | stuck-run-restore-continue-base-red.json, API-07/10/10R.log | Base restored failure and built 400 image_dimensions_too_large. Restored 30-image send succeeds; built independent copy 200 with original offline. Used 10R, not 10’s ambiguous history text search. |
| 005 | API-10K.log | Real adaptive thinking refusal with kept=1 after simulated old limits, one retry kept=0, identical fitted digest, HTTP 200 and completed turn. |
| 006 | IMP-05-summary.log, IMP-30-worker.log, llm-phase-summary-port.test.ts | Cached summary fake SDK checks 21 PNGs, each 2576 wide, within byte cap, originals intact. No inference-quality claim. |
| 007 | IMP-30-worker.log, API-10R.log | Both snapshots show 21 images and 21 pins; pin and URL digests unchanged. |
| 008 | IMP-30-worker.log, media-input-sanitizer.test.ts, API-08.log | Broken large PNG separately yields one invalid diagnostic; mixed live request omitted it and HTML, exactly two warnings. |
| 009 | API-02/03-recheck/04/09L/09A.log, DEL-01.log | 215 core passes (2 skipped), importer and switches pass. One real OpenAI 200; original and wire SHA-256 ac9599f6… identical on 1440 × 3200 PNG, also at loopback receiver. DEC-013 interim gap closed SR-007. |
| 010 | IMP-33-packaged.log, API-05/05X/10R.log | Deployed worker on Node 22/24, 31 dependency packages and zero .node files. Fresh Linux arm64 AppImage with test trust, 84 units and packaged startup pass; built reduction worked. Host alternative satisfied, not other OS or production signing. |
| 011 | API-10/10R.log | Built native agent, 21 images (three large before), 2576 maximum on Continue; assistant actually stored CAMPAIGN-OK after user Continue. |
| 012 | IMP-30-worker.log, media-input-sanitizer.test.ts, API-08.log | Mocked download and inline PNG labels from bytes; real reversed suffixes sent JPEG and PNG respectively, accepted. |
| 013 | API-08-probe.txt, API-08.log, IMP-30-worker.log | Disguised HTML omitted once, damaged small JPEG retained byte for byte; mixed request 200. |

I accept 96.4% (requirements/directness/recovery 100; realism/surface/regression 95; environment 90). Live provider responses, independent restore and stored assistant content establish the API path. Seeding older history and simulating old limits make those cases repeatable. No UI change; API is an approved surface. No further user check or accepted unverified criterion. No new external provider requests by delivery. API-03.log records the unrelated NAS-80 name check (FU-004, autobyteus-854) and native-input-history missing child hydration import (FU-005, autobyteus-827) on the base, not counted as passes. FU-001..003 remain separate (aggregate limits, other providers and future fallback).


## Operational limits

First use may delay Stop (IMP-33: about 1.4 seconds for a 12 MP photo, about 9–10 seconds for 31 reductions on this host). Reduction applies orientation and keeps the first GIF frame. A changed image can cause one cache restart and a signed-thinking refusal/retry. These are per-image limits, not a total request-size guarantee.

## Repository finalization — completed

- After verification, fetched d14d61cc60 again. No advance; no second integration required. Moved 95 files into tickets/done/anthropic-many-image-limit (none left in progress). Cached diff and repository artifact hygiene passed, including Windows paths (126,022 tracked files). All build outputs excluded.
- Committed ticket 635cb37043909f1dff2e2b4ed5367320ea3f8d95, passed scripts/check_secrets.sh origin/personal..HEAD (38 commits) and pushed origin/autobyteus-127-anthropic-many-image-limit. Fetched personal, created finalize/anthropic-many-image-limit from origin/personal in /home/autobyteus/workspace/autobyteus-127.
- Merged --no-ff at **454568c8c2afd19c37b394e65443ca3b35ba06f6**. Verified first parent d14d61cc60, second 635cb37043 and identical tree to ticket. Merged Secret Gate passed (39 commits); strict pnpm check:module-cycles target/base d14d61cc60 HEAD 454568c8c2, zero new reciprocal pairs, no findings. Re-fetched, confirmed unchanged base and pushed HEAD:personal without tags. Verified both remote heads by ls-remote.
- User checkout /home/autobyteus/workspace/autobyteus-workspace on personal: no local-only commits. Fetched and fast-forwarded d3474a7b99 → 454568c8c2 with git merge --ff-only origin/personal. No tracked changes. No stash, reset or checkout of user files.
- Verification complete; release/deployment not required. The post-push receipt at /home/autobyteus/workspace/.codex/delivery-packages/autobyteus-127/receipt.md records the report commit, final checkout refresh and safe cleanup. Remote ticket branch retained. Terminal return requires that receipt.
