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
Archive: tickets/done/phone-fold-composer-836. Verification passed; finalization, release and cleanup results to follow. Not yet eligible for terminal return.
