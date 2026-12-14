# Delivery and release — autobyteus-820 / DR-001

Medium / High, independent architecture review ARCH-REV-002, implementation review CRR-001 and durable test-code review CRR-002. Approved SR-003. RELEASE.md ba6c96048c as read on origin/personal a6fbea3367. Founder requested a release; REQ-009 / DEC-003 and AC-010 require a beta, not stable. No SDK, extension or application release, no deployment to a user's node.

## Integration and checks

Bootstrap 631ac539d6, product 9aad078bc4, test bec6bdc0d1, API-REV-001 0d8f652214, CRR-002 ba1eefbe47. Committed candidate, no checkpoint needed. All refreshes git fetch origin personal and git merge --no-ff --no-edit origin/personal; no conflicts.

- de78c96233 → 98d6d8f4ed. TESTING.md already cherry-picked (7c9fd105d8); git tree ad4f44191c77da7d2060edda0852efcc1bfee217 identical to ba1eefbe47. Original worktree at /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch detached at identical tree to protect the other roles' edits and outputs. Continued the ticket branch in a separate clean linked worktree, not the user's checkout. Preserved the architecture reviewer's current pass as a verbatim copy in the archive, not the earlier superseded fail.
- Target advanced before the first strict comparison, which correctly rejected a non-ancestor (exit 2). Integrated 034738be10 → 386b1d8220, then a6fbea3367 → 45770899fb. Own set: git diff --name-only 631ac539d6 ba1eefbe47 (176 paths). Incoming effective deltas: git diff --name-only 98d6d8f4ed 386b1d8220 (236 paths, application recovery) and 386b1d8220 45770899fb (one version line for beta.10). No common resolved files or product paths. Load readings and outcomes: evidence/DEL-integration.log. Node 22.23.1 / pnpm 10.28.2, one heavy check at a time (DEC-009/010).
1. Cheap gates: python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py passed on each refresh. pnpm install --frozen-lockfile. For both later merges: pnpm check:contract-dist (3/3), pnpm -C autobyteus-server-ts typecheck (0 production errors; test baseline 848/275), pnpm -C autobyteus-web typecheck (0 production errors; test baseline 85/35). Setup on clean checkout: building the frontend SDK alone lacked its workspace contracts (TS2307); pnpm --filter "@autobyteus/application-frontend-sdk..." run build built both in order. pnpm -C autobyteus-web codegen:check passed on 386b1d8220 (incoming application operations); no GraphQL delta thereafter.
2. Strict pnpm check:module-cycles on 386b1d8220 vs origin/personal target/base 034738be10 and 45770899fb vs a6fbea3367: no new reciprocal pairs. Retain the IMP-10 dispositions for the two web groups: depth 2 92→94 and depth 3 94+6→109. Conversation reuses mobile and Settings controls and their existing progress/shell imports rather than duplicating the picker. No reciprocal control import or new initialization owner.
3. No new behavioral path in switching from application recovery. The phone runner now registers separate MSP-816 cases, leaving the MSP-83 runner and fixtures unchanged. pnpm -C autobyteus-web test:nuxt tests/e2e/__tests__/mobile-shell-case-ids.spec.ts --run --maxWorkers=1 passed 4/4. No changed dependency, harness setup, migration or execution layer. No unrelated suite reruns. Keep API and implementation evidence including the fresh build, guards and desktop/mobile journeys.
4. Incoming tests: the architecture checker reads useRuntimeScopedModelSelection and the Studio composition. In isolated HOME under env -i with PATH and TMPDIR: pnpm -C autobyteus-server-ts exec vitest run tests/architecture/application-framework-boundaries.test.ts -t "keeps the complete current" --no-watch --maxWorkers=1 passed. Application install, listing, recovery and ownership tests do not drive failed-turn switching or held Settings. No shared behavioral check reached by the version-only change.

## Verification from evidence

Sufficient for AC-001..009. Read the API/E2E proof, the cases below and their logs/screenshots (all stems under evidence/). 96.4% scoped confidence supported by 95–100% category scores: paired owner and phone sessions on isolated node with real storage, streams and runtime adapters, not just component doubles. Compared rendered states with Product references VIS-003, 012, 013, 016 and DEC-008. Controlled failures, quota and inference; Chrome mobile viewport, not hardware. The failed post after commit was tested in the unit, handler and card layers rather than forced in a live browser. No accepted unverified AC, no user check. DEC-009/010 govern scheduling and scope, not waivers.

| AC | Evidence checked | Observation | Verdict |
|---|---|---|---|
|001|IMP-01/02, API-09C crew log and desktop/phone images|Stale held row before fix; both notices true after. Selected editorcrew shows Codex High on both, origin settings; sidebar identifies the same member.|Proven|
|002|API-09B agent and copy, API-09C team and org|Each named run's saved setting and both surfaces agree on High. Only passing subcases used from 09B. Its Team/Org observer and blank document locale issue are superseded by 09C.|Proven|
|003|API-09C crew-router PNG and log|After limit, held card shows native, “The editor has capacity.” and router runtime switch, no stale decision link.|Proven|
|004|API-09B dirty, API-09D log and draft-warning PNG, IMP-11|Conflicting Low edit remains with named Refresh warning and disabled Save, then High after Refresh. Clean rows follow directly.|Proven|
|005|API-09C crew reloaded, restarted and restarted-phone|Same run shows High on both clients after outage and restart.|Proven|
|006|API-07T, API-08, API-09B agent-form and 09C crew-form PNGs, IMP-09/11|Only usable alternatives, suggested first. Model and Thinking rows, medium→high, Fast and reset on model change, empty Cancel.|Proven|
|007|API-02R, API-09C/D|Exact supported-options refusal before switch, corrected high in first turn and stored reasoning_effort, confirmed on screen.|Proven|
|008|API-09C crew-desktop and crew-router|Running member locked, current model only; stop hint and router attribution agree with the switch.|Proven|
|009|API-03T/R/S, 07D/P/T, 08, IMP-05/07/09|26 recovery cases; stopped Save, pending restart and return across Org, delegated and Team cases. SB-01/03 stale root observers superseded by 03S on member streams. Exactly one winner per race, refusal and switched-not-continued texts preserved.|Proven|
|010|Pre-tag and rollout below|Published beta.11 after merge.|Proven|

API-06I/06/06V: clean frozen install, unsigned macOS ARM64 package, Prisma and packaged node-pty spawn passed; runner signing and other platforms separate. No workflow, packaging, build step or gate changed by this ticket. Persisted data directly usable, no migration, discard or data edits. Docs synchronized, see docs-sync-report.md and handoff-summary.md.

Residual CR-001 (Low under CRR-001): choosing the old model again in a marked delegated draft can clear the edit and show the new model instead. No incorrect save. Refresh before reselecting, or select again. Carried open for implementation; distinct from the tested Refresh path. FU-001: separate extended gated probe uses root rather than member event observers; no failure claimed without execution. Solution Designer to forward.

## Repository finalization — Completed

Archived tickets/done/autobyteus-820-settings-after-switch with release-notes.md before tagging. Pushed codex/autobyteus-820-settings-after-switch at a27b986cc6 after secret scan of 29 commits. On finalize/autobyteus-820-settings-after-switch from origin/personal a6fbea3367, merged with --no-ff at 7b530f914f. Identical tree to the ticket tip. Secret scan of 30 commits passed. Re-fetched before each target push; no intervening change. Pushed HEAD:personal. Used ryan-zheng-teki via the official HTTPS origin (process-scoped Git transport, no persistent change).

## AC-010 — Pre-tag

On merged personal, all passed: licensing, repository hygiene, secret gate v1.5.16-beta.10..HEAD, desktop signing readiness (official admin; witness v1.5.16-beta.9, run 49036410478, code 7ad305aeb0); matching extension and application public keys, both sets of signed catalog assets and voice-input present. Built server with prebuild; verified the production listing without overrides, proofline and lead-radar. Logs: evidence/DEL-pre.log and DEL-smoke.log. Smoke used signed-in live CLIs for the first three runtimes; scripted Antigravity and AutoByteus. No waivers.

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    7b530f914fa55626b9408015ee35faa92177a6ac
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 112s, antigravity 29s, autobyteus 9s
result    PASS
```

Only autobyteus-820 in the first-parent merges after beta.10. No required user action section. REQ-009 calls for explicit functional notes in addition to the generated changelog. Next beta 1.5.16-beta.11. With an entirely clean checkout, bash scripts/desktop-release.sh beta --branch finalize/autobyteus-820-settings-after-switch --no-push verified signing again and recorded migration order (no registry change). Only autobyteus-web/package.json changed in 147b717d2adc850e9f62fb85b885d5b4480469fc. Secret scan passed. Pushed personal, then annotated tag v1.5.16-beta.11. Watched four push workflows concurrently; no manual dispatch.

## Rollout and recovery

Partial at first: Desktop 49095631383, Android 49095631340 and Server Docker 49095631404 completed, but iOS 49095631310 attempt 1 failed, so no TestFlight upload on that attempt. Local DNS and TLS interruptions also disconnected gh run watch; resumed observers and checked GitHub's job and step states. No workflow retriggered for a monitoring interruption.

- iOS "Build And Test iOS App" job 151022435768, "Generate, build, and run implementation checks": AutoByteusMobileUITests.testUnreachableNodeShowsNativeDiagnosticWhenSmokeEnvironmentIsPresent, AutoByteusMobileUITests.swift:89 "HTTP acknowledgement switch should be on before Connect", then :32 "Expected Can't reach" and :33 missing diagnostic. Exit 65. See evidence/DEL-ios-attempt1.log. Not a failure in the Settings journey. iOS tree and workflow identical to passing beta.10 (49094419287); the helper at :94 already notes that a loaded simulator may miss taps. Cause initially unclear, so used RELEASE.md Recovery's single discriminator: gh run rerun 49095631310 --failed on the same SHA, not a new tag or a new dispatch.
- Attempt 2 on unchanged 147b717d2a passed: job 151040178137 and TestFlight upload job 151048850884 successful. Platform/transient by the guide's rerun rule; no code change. The monitoring host restarted into beta.11 during the retry; resumed the existing run, no extra dispatch. Upload verified, not subsequent Apple processing or App Store review.

## AC-010 — Proven, publication completed

[Published beta.11](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.11), 4/4 successful at the tag SHA; see evidence/DEL-release.log. Matched all 27 nonempty assets by name and upload state: both macOS architectures, Linux AppImages with signed records, Windows installer, Android APK and checksum, all six signed server files before any of the four updater manifests. Verified signing witness 49095631383. Docker Hub linux/amd64 and linux/arm64 version digest matched :beta; :latest stayed on stable. After verification published the archived functional release-notes.md above one copy of the duplicated generated changelog and read back the exact text. No hosted deployment required. No migration. Rollback: revert on personal and release a newer version; never move this tag or downgrade a desktop. Docker clients can pin the earlier image.

## Completion and cleanup

Verified all ten criteria. No open check, no additional stable blocker from this ticket. After publication fast-forwarded the finalize checkout to 0c5c22e231 (unrelated subsequent work, no change to the tagged release). User checkout /Users/normy/autobyteus_org/autobyteus-workspace-superrepo on personal already at 0c5c22e231 containing the release; preserve its edits and fast-forward after the records push. Local ticket branch deleted after integration. Remote ticket branch retained by policy. Original detached tree preserved on explicit request: architecture edits unchanged by patch digest, generated dist directories left alone. No prune needed. Remove disposable /tmp/del820.LENsTh/wt and local finalize branch after records push. Terminal receipt will carry the final record SHA, user's checkout and verified cleanup.
