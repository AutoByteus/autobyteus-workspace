# Delivery and beta — autobyteus-836
DR-001 · 2027-01-01 · Medium / Low, direct; independent reviews N/A. Current handoff-summary.md and delivery-revision-record.md in this folder. RELEASE.md (9147b96a56 on origin/personal 02fd3a1d79); no deviation or proposed guide fix.

## Initial refresh and rerun plan
solution-handoff.md: codex/phone-fold-composer-836 from b48cd48868, target origin/personal. Fetched personal and tags. All work committed, no checkpoint needed; the three untracked SDK dist folders excluded. Before the first push, changed only machine-identifying commit metadata (map in handoff-summary.md, 8d18ca96f8 → 610c82e171, tree diff empty). Merged one incoming commit 02fd3a1d79, parent 2 confirmed on 86c0a07791. Only three delivery records under tickets/done/autobyteus-1065-smooth-evaluations differ from validated HEAD. No conflict or change to execution environment. Checked before editing docs.

1. Cheap gates on 86c0a07791 (isolated HOME, Node 22.23.1 macOS arm64, one heavy job at a time; load before ID, web and server runs 8.96, 8.28, 15.46). All exit 0:
   - pnpm check:module-cycles — integrated strict, target origin/personal and base 02fd3a1d79. No new reciprocal pair. Accept both warnings (depths 2 and 3): existing groups unchanged, two new edges to keyboard measurement (Vue only) and textField (leaf), no reverse import.
   - python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:test-catalog — consistent, portable, 3841 files / 83 groups.
   - pnpm -C autobyteus-web typecheck; pnpm -C autobyteus-server-ts typecheck — no production errors, test baselines match 84/34 files and 711/242. No GraphQL/generated or contract change either side.
2. No manual resolution or shared probe change from base.
3. No incoming code, fixture, data or dependency reaches a ticket test.
4. No incoming tests use ticket files.
5. Environment unchanged. Neither fresh-start packaging nor a build-only dispatch triggered.
6. pnpm -C autobyteus-web test:nuxt tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts --run --maxWorkers=2 — 5 passed. No migration list change.

All other recorded results stand, including web guards, icons, OTH, production phone build and native evidence.

## Verification from evidence
Sufficient. Reviewed API-REV-001 proof/cases and IR-001 Checks Run. E = evidence/api-e2e, I = evidence/implementation/january. Numbers 1–5 = E/MSP-836-<n>-A.log except 5 uses B. Checked the screenshots and assertions against the integrated source, not December's design. All seven scores 95% after broader paired validation (previously 86.4%). Real node and production touch with scripted turn content, not live inference; separate keyboard proof. No additional evidence request.

| AC | Cases and evidence | Observation and judgement |
|---|---|---|
| 001/002 | 1, 2, R1 I/IMP-01-nuxt.log, usePhoneComposerFold.spec | Proven: 44 px button both orientations, 129 px reclaimed; text/code/space/table fold, gestures and controls guarded, Tuesday selected with box open. |
| 003/006/013 | 3, E/MSP-836-3-restored.png, R1 monitor and button specs | Proven text and review-836.txt on same focused field after 98 ms double tap, zero sends. Dot and accessible name distinguish whitespace and files. DEC-011 accepts no production skill-tag exercise (no mobile entry); optional tag tested by component. |
| 004/012 | R2 I/IMP-08-android.log, IMP-08-preview-steps.md, IMP-08-app-card-keyboard.png; R1 fold tests | Proven Gboard in Android WebView and Chrome: first tap dismisses, second folds; after Back first folds. Card keyboard hides buttons, restored after Back; blur guard in component. |
| 005 | 4, E/MSP-836-4-stopping.png, R1 button and R2 app stop | Proven Stop with or without draft, 8 px gap, busy disabled, one accepted interrupt, draft kept. |
| 009/011/014 | R1 I/IMP-03-scope.log, IMP-01-nuxt.log and corresponding specs; R2 | Proven no form diff, desktop/iPad and absence guards, viewer 32 tests and restore 4. Real store with three simulated voice phases; no microphone claim. Mounted return notice and new run reopen. Two fixture failures in first Nuxt batch corrected, 17 affected files green plus 238 unaffected. |
| 015/017 | 5 B, E/MSP-836-5-largest.png and R2 Android log | Proven: 705.91 minus 688.39 = 17.52 px clearance, reopened and grown gap 0, reader 538→538. Android headers visible, reader ~142 preserved. A timed out waiting for an inapplicable unseen-activity control; B measures scroll after test-only correction. WebKit header pan allowed by Product. |
| 016 | R2 I/IMP-07-ios.log, IMP-07-keyboard.png, IMP-07-draft.png | Simulator WKWebView keyboard and typed Review proven. DEC-007 physical iPhone unavailable; founder checks on the beta, not before tagging. |
| 018/019 | Release below; handoff-summary.md | Require published beta and coordinator notification with version and trial steps. |

## Release decision and scope
REQ-REL-001 / DEC-010, founder 2027-01-01: “a beta release for this.” One qualifying beta only, no duplicate, stable, store review or changes to running nodes. No tag contained the original production commit at intake. Docs updated in autobyteus-web/docs/{remote_access,agent_execution_architecture}.md (docs-sync-report.md). Prepared release-notes.md before archive. No persisted change, no migration. Rollback on a regression: revert merge through personal and fix forward in an authorized newer version, never move tags; Docker users can pin a previous version, desktops do not downgrade.

## Finalization and rollout
Archived before final commit at tickets/done/phone-fold-composer-836. Fetched origin/personal still 02fd3a1d79; no reintegration needed. Portability check passed with archived index. Ticket commit bf8d30fdb4 pushed, refreshed personal, created finalize/phone-fold-composer-836 from origin/personal and merged --no-ff at 80e26fe66a. Verified second parent and identical tree. Pushed to personal. Secret and privacy gates passed on ticket and merge (18 and 19 commits respectively). Repository finalization completed.

## Checks before tagging
Only first-parent merge since v1.5.24-beta.5: 80e26fe66a. No migration or ticket-specific upgrade step. Prepared required oldest-version action and the archived release-notes.md phone instructions. No other beta contained the change. On the merged checkout, sequential:
- pnpm install --frozen-lockfile, pnpm -C autobyteus-server-ts prebuild, python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py and scripts/check_secrets.sh v1.5.24-beta.5..HEAD (21 commits) passed.
- Compared both built-in public keys with their official catalogs, verified file and signature presence on both fixed releases and voice-input in the extensions catalog. After pnpm -C autobyteus-server-ts build, env -u AUTOBYTEUS_APPLICATIONS_LISTING_URL -u AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY node tickets/done/applications-catalog/probes/api-post-release-check.mjs: verified, 2 entries.
- Grok plan headroom met, full reset response, on-demand use unchanged. No waiver. python3 scripts/release_smoke.py, load 15.03 at start, exit 0:

```text
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    80e26fe66a3076880cc9c0391857ec1a897c0b81
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 107s, antigravity 18s, autobyteus 8s, grok-versions 436s
result    PASS
```

- Separate signed-in Grok check as in RELEASE.md (clean env and fresh TMPDIR, maxWorkers=1, retry=0): 1 selected test passed, 6 not selected. Exactly one GROK_RELEASE_TURN, 2.0.31, instruction marker present, one successful list_available_agents, TURN_COMPLETED, total equal.
- Official admin verified. Desktop trust check passed in beta helper: v1.5.24-beta.5 witness 53140011896 attempt 1, signer 2be8978256.
- bash scripts/desktop-release.sh beta --branch finalize/phone-fold-composer-836 --no-push. Migration order check passed; only web version changed. Fetched again, target still the merge and no other beta included it. Secret and privacy gates passed. Pushed 1f362658e1951affa30bbfef2fd24897a89b9608 to personal then annotated tag v1.5.24-beta.6 (184ef55523, peeled commit verified). No manual dispatch.

## Checkout and cleanup
User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo fast-forwarded from 02fd3a1d79 to 1f362658e1, all 2645 existing uncommitted file fingerprints identical. Record-only push and final fast-forward reported in the terminal message (this document cannot contain its own commit hash).
Ticket worktree /Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-composer-836 removed cleanly. Confirmed ancestry; local ticket bf8d30fdb4 and finalize 1f362658e1 branches deleted. Remote ticket deleted with exact lease; ls-remote, worktree list and prune dry run clear. No finalize branch pushed. Preserved codex/phone-fold-composer-836-december at 457be2823e per handoff; SDK outputs not committed.

## Rollout
Tag push triggered exactly these four runs at the release commit:
- [Android APK](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/53157436264) attempt 1 success.
- [Server Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/53157436219) attempt 1 success.
- [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/53157436220) attempt 1 success. Job 164620035327, 15:56:53 UTC: “UPLOAD SUCCEEDED with no errors”, AutoByteus_personal_ios-1.5.24-beta.6.ipa, TestFlight 1.5.24 (467). Upload only; no claim about processing, access or store review.
- [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/53157436201) recovery below.

### Pipeline recovery
Only Desktop was affected. Platform capacity, not code: each cancelled job had zero steps and “The job was not acquired by Runner of type hosted even after multiple attempts”. Used gh run rerun 53157436201 --failed, never reran a successful job or moved the tag.
- Attempt 1: macOS ARM64 164610694324 and Intel x64 164610694348; publish skipped. Retried both failed jobs.
- Attempt 2: ARM64 succeeded, Intel 164617135553 again not acquired. The founder also asked to retrigger Intel. GitHub refused an immediate job retry while ARM64 was active (“The workflow run containing this job is already running”). On completion retried the only failure, Intel, at 15:59:41 UTC.
- Attempt 3: Intel 164626048142 again unacquired, same annotation. Retried failed only at 16:15:15 UTC.
- Attempt 4: Intel 164632087423 passed at 16:39:52 UTC. Publish 164641456993 passed. All four workflows completed successfully at 1f362658e1.

### Publication checks and deployment
AC-018 proven. [v1.5.24-beta.6](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.24-beta.6) is a published GitHub pre-release, not a draft. The tag includes 2c127ecddb and merge 80e26fe66a. Exactly 30 uploaded assets, same names as beta.5 with the new version. Read back the action line, phone instructions and a single generated Full Changelog (duplicate removed), still pre-release with 30 assets. No other user actions required by the one merged ticket.
- Compared both macOS architectures' disk images, zips and blockmaps, both Linux AppImages and their signed records, Windows installer and split WSL archive, Android APK and checksum, both Linux server package triples and four updater manifests. All four manifests reference this version and existing assets with stated sizes correct. All published at 16:45:12 UTC after the last server asset at 15:32:17 UTC.
- APK checksum matches GitHub's digest. Both WSL parts match manifest bytes and SHA-256, total correct. Both server description signatures verified with repository public key, version correct and level 3, archive sizes and hashes match GitHub.
- Docker Hub autobyteus/autobyteus-server:1.5.24-beta.6 and :beta match index sha256:71a4b936a47f1d9e3fb4f310bdd426bda94add89d504ca1bb8e324c6b8a0a9c6, linux/amd64 and linux/arm64. Docker :latest and GitHub Latest remain 1.5.23. This is the server rollout; no node, store or mirror operation required.

## Final status
Verification, repository finalization, release, rollout and ticket cleanup completed. No blockers. Personal advanced after publication of the tag (162); records only on the newer base, no change to tagged bits or this ticket. Eligible for Delivery Completed; actual return and final record SHA are in the team message. AC-019: Solution Designer to relay version, build and trial from handoff-summary.md. Physical device check still belongs to the founder.

# DR-002 — one-tap fold, 2027-01-01
Small / Low direct, reviews not applicable. SR-013 / IR-002 / API-REV-002; see solution-handoff-2.md, appendices to docs-sync-report.md, handoff-summary.md and delivery-revision-record.md. Guide RELEASE.md at 9147b96a56 on origin/personal; no deviation or guide change. REQ-REL-002, founder: “remember we need to do a beta releas thanks”. One new qualifying beta, not another if already covered, no stable or store submission. No tag contained this change at intake.

## Integration and verification
Fetched origin/personal d8564b8bde, identical to bootstrap. No new base commits, checkpoint, merge or rerun plan needed. Already committed. Pre-publication neutral identity normalization only (map in handoff-summary.md, diff afa3bdc18a vs b1c70e4807 empty). Before delivery edits, pnpm check:module-cycles on b1c70e4807 against target origin/personal and base d8564b8bde, integrated strict, exit 0, no findings or new reciprocal pairs (load 22.55, one run). The existing checks stand, including IMP-10 typechecks at 84/711 test errors and zero production errors, guards, 18 web and 33 server tests; IMP-11 builds passed. GATE.log: catalog, licensing, hygiene and ticket cycles passed. IMP-14 scope: only the gesture, its spec and remote_access.md. No release-input, codegen or contract change.

Evidence sufficient: API-REV-002 95% across seven categories after required broader paired validation. Opened the evidence below; I = evidence/implementation/one-tap, E = evidence/api-e2e/one-tap. MSP numbers refer to E/MSP-836-<n>-C.log. Real paired mobile bundle with scripted content, no inference claim. Unchanged round 1 results retained, not its superseded AC-004 rule.

| AC | Cases and evidence | Judgement |
|---|---|---|
| 004,012 | R1, R2, OBS: I/IMP-09-gesture.log, IMP-12-steps.md, IMP-12-android.log, IMP-13-ios.log, keyboard/one and card screenshots, E/OBS.log | Proven. Old code failed three expectations, 75 tests green with fix. Gboard app and Chrome restore 312 px in one tap, 25 characters and dot intact, repeat inert, Back by itself leaves form. Card retains Library, no false dot, buttons hide for keyboard. Paired iOS Simulator shows Review, then dotted icon and no keyboard; repeated image identical. |
| 017,015 | R2, OBS, 5 | Android latest gap 1 through both resizes, reader 229.714 unchanged, header visible. iOS reading and kept images identical. Largest clears 17.52 px; Chrome touch growth gap 0, reader 538→538. Proven. |
| 001,002 | R1, 1, 2 | Portrait/landscape, 129 px reclaimed; controls, selection and gestures guarded. Tuesday selected, box open. Proven. |
| 003,006,013 | R1, 3, R2 | File and text retained in same focused field after 99 ms double tap, zero sends. Dot and name tests. Proven except DEC-011 (no production phone writer for skill tags; component only). |
| 005 | R1, 4 | Stopping… disabled, one accepted interrupt, draft kept. Proven. |
| 009,011,014 | R1 and scope | Proven: unchanged form, desktop and iPad exclusions, dictation veto and blur (simulated phases), delivery notice and run/absent-box guards. |
| 016 | R2, IMP-13-reading-keyboard.png and prior IMP-07 | Simulator proven. DEC-007 physical iPhone unavailable; founder tries on beta. |
| 018,019 | Release below; handoff-summary.md | Publication and coordinator communication required again. |

Not counting the scratch iOS exit 65 as a pass. Absolute accessibility coordinates shifted equally for text and icon (−62 pt, unchanged relative offset); the identical rendered pair proves position. Corrected TextView locator retest passed, answer and final images verified. No additional evidence gap. No persisted change, no migration. If necessary revert on personal and release forward with approval; never retag or downgrade desktops, Docker can pin a previous version.

## Repository and release
Archive tickets/done/phone-fold-composer-836. Integrated docs match behavior; added current release-notes.md section before archive. Finalization, release and cleanup results follow.
