# Delivery and release — autobyteus-816

DR-001 · Medium / High · independent architecture, source and durable-test review. AutoByteus RELEASE.md at de78c96233; Proofline RELEASE.md at bc136f4 (file picker wording synchronized here); applications listing README at fbade8c and AutoByteus RELEASE.md §AutoByteus applications listing. No change to release rules. Founder “this ticket needs release as well”; DEC-006: next free 1.5.16 beta, then Proofline 0.3.0 on GitHub, then merged entry PR and maintainer-signed list. Not stable, no SDK release or deployment to a user's node.

## Integration
**Merge plan and outcome (DR-001).** Evidence through 1946b92890 (last product f3252b7a22; CRR-005 fab3b09632); merge-base fea66302fa. A clean automatic merge of de78c96233 into fab3b09632 produced 9afd254a66. Own = 230 paths (git diff --name-only fea66302fa fab3b09632); incoming = 823 (git diff --name-only fab3b09632 9afd254a66). One common file: autobyteus-web/generated/graphql.ts. No manual resolutions. No changes to the lock, runtime dependencies, shared fixtures, harnesses, build config, Prisma schema, order registries or mobile case IDs on both sides. No contract package delta. No base changes for Proofline bc136f4 (main c61d41b).

1. Cheap gates: frozen offline install in a clean linked checkout; strict module cycles, licensing, hygiene, server/web typechecks and web codegen:check. No check:contract-dist trigger. No test baseline update.
2. Both: codegen compares the combined GraphQL operations against built server schema. Check the demo reachability inventory and build, and the web stores that send and consume applications, listing and extension queries (including missing fields and rejected operations).
3. Own: 808 supplies a shared run lookup to Studio and wires bundle name resolution. Rebuild the node, exercise the three listing E2Es through real composition, check the package composition and GraphQL services. Inputs to the refused cards, install/reinstall commands, bundle parsing and app views otherwise unchanged. The new restricted REST routes are for computers/folders, not apps. No edits to phone handling, page authorization or vault. Preserve API-03/04/05–12 evidence; additionally check delivered binaries against the real list after release.
4. Incoming: extension store and application-computer ownership tests at the composition boundary. The changed gated computers cases drive /computers filters and private record location on runnable fixtures, not contract refusal, catalog or listing decisions; no engine/global suite rerun. No new common helper, catalog, migration, or other shared setup requiring expansion.

On 9afd254a66: `pnpm install --frozen-lockfile --offline`, `pnpm check:module-cycles` strict against origin/personal (base and target de78c96233): 0 new pairs, no warnings. `python3 scripts/check_licensing.py` and `python3 scripts/check_repository_artifact_hygiene.py` passed. `pnpm -C autobyteus-server-ts typecheck` first lacked built frontend SDK declarations (TS2307 in brief-studio generated client, not a merge change); after `pnpm -C autobyteus-application-frontend-sdk build`, `pnpm -C autobyteus-server-ts exec node ./scripts/typecheck.mjs` passed with zero production errors, baseline 848/275. `pnpm -C autobyteus-web codegen:check` rebuilt the server and found generated output current; `pnpm -C autobyteus-web typecheck` zero production, baseline 85/35.

Targeted checks (one heavy task at a time; load averages before groups 23.47, 39.09, 41.75; DEC-009). Server under env -i with isolated HOME/TMPDIR and runner path/user. All passed: 45/45 in 6 files, 48/48 in 5, 276 demo operations covered or explicitly unreachable.

```bash
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing tests/unit/compositions/application-packages-composition.test.ts tests/unit/api/graphql/studio-application-api-services.test.ts tests/unit/application-computers/studio-application-computer-service.test.ts --no-watch --maxWorkers=1 --reporter=verbose
pnpm -C autobyteus-web test:nuxt run --maxWorkers=1 scripts/__tests__/mobileBuildChecks.spec.ts stores/__tests__/{applicationStore,applicationListingStore,applicationsPageStore,extensionsStore}.spec.ts
autobyteus-ios/scripts/prepare-demo-web.sh --build
```

## Verification decision before finalization

**Verified for finalization, not proof of publication.** I traced the acceptance matrix to the cases and files below. CRR-003 10/10 and CRR-005 pass; N-1 wording only corrected. API-REV-002 confidence 96.71% (categories 95–99%). Stronger than a mocked store test: real installed records, actual released old engines/apps, signed loopback list, real vault and package writes, browser UI, paired credential. Chrome renderer rather than a second remote desktop window; remote identity supplied by the harness. The real listing and shipped assets remain separate release checks. No request for user testing or blanket suite waiver.

- AC-001, 004–005, 014, 019: evidence/api-e2e/logs/API-06-button, offline, paired and API-03-focused logs and shots/API-06-before.png, API-03-listing.png. Only Lead Radar offered Update 1.2.0; Proofline explained no new version; offline retained the card. Paired no detail; phone reason-only. Menu contrast 4.344:1 refused, 4.759:1 working, hover slate-200.
- AC-002–003, 009: API-05-seed, API-06-button and API-07-ticket logs: three searches, nine leads and nine drafts compared by fields, same folders, settings and vault ciphertext; distinct owner POST also VERIFIED. Proofline 0.2.2 → 0.3.0 opened with both key states and selected model kept.
- AC-006–007, 016, 018: API-10-repair, replace and folder logs show in-place reopening, retained IDs/settings/key and data. API-02 listing and the integrated lifecycle tests cover unauthorized and mismatched calls. IMP-27/28 and IMP-29-render in evidence/implementation cover mixed removal, built-ins and non-owner restrictions; paired log confirms no subtitle, action or diagnostic. API-11-minimum proves embedded Updates vs remote Nodes.
- AC-008: API-08-source-identity and git diff c61d41b..bc136f4 -- src (empty); API-08-file six sections, synthetic source, checked chat answer, one encrypted entry, no plaintext. Proofline IMP-10c,16,17: 123 passed, valid on beta.9, key scan and archive checks. **DEC-007 accepted unverified:** provider availability, real credentials and answer quality. Synthetic model, sources and credential only; no founder account or node. Fix forward if needed.
- AC-012: API-12-listing-browser P01..14, runnable paths in IMP-27/28 and focused listing checks. The earlier broad server failures (FU-006/007; shutdown cause still unknown) and default phone failures (FU-008/009, four focused reruns passed) remain visible, not recast as passes. CRR-004 classified them pre-existing outside these criteria.
- AC-017, 020: API-11-minimum and older logs plus shots/API-11-available.png. Valid 9.9.9+, malformed and missing generic, unchanged beta.9 accepts all; older true/newer false/minimum null, no Install and explicit refusal. AC-015 withdrawn.
- AC-010 preflight: verified the exact IMP-17 offline candidate and checksum again (5297b7fce4daa05f4c95e8800e79f2041311ef02295ff6cf8a603c8d2eea2f83; 23 members confined to README.md, applications/proofline and enclosing directories, contract 7, no AppleDouble, links or unsafe paths). Proofline source and build inputs unchanged from 1106f5a; scan clean. Draft per listing-change.md, minimum 1.5.16-beta.9 on both entries. Publisher tests 16/16 including absent/valid/invalid field, offline draft accepted with real Lead Radar and candidate Proofline bytes, test signing key only. Use Linux workflow checksum only for publication.
- AC-011 notes prepared; AC-013 depends on completed releases. No blocking application evidence gap. See docs-sync-report.md and handoff-summary.md.

## Finalization and rollout record

Cleared to archive, then finalize and release in the above order. Not terminal until publication, verification and cleanup are recorded. No data migration. Stop on a failed gate; never move a published tag. For regressions fix forward with the next beta or application patch, or revert a listing change by a new checked PR and signature. Restore a previous compatible package in place only; a contract-6 application still needs a compatible engine.

## Completion — 2026-12-13

**Delivered in DEC-006 order.** No waiver, no stable desktop or SDK publication, no change to the founder's installed software. AC-010, AC-011 and AC-013 pass. DEC-007 remains the only accepted unverified provider scope. See evidence/delivery for the actual published notes, release checks, live probe extracts and screenshots. Earlier pre-publication statuses above are chronological.

### AutoByteus

1. After verification and a second refresh, archived the ticket and pushed codex/autobyteus-816-installed-apps-contract-cut at c1d361d1d3; integrated via --no-ff at 034738be10 on a separate finalize branch, equal tree. Pushed to personal. Rechecked base before pushes. No ticket workflow triggered. Strict cycles again at 034738be10 against de78c96233: zero new pairs, no warnings. Licensing, artifact hygiene (including paths and tracked imports), redacted secret gates over branch, merge and 196 commits since beta.9 passed.
2. Frozen install and server prebuild; release smoke via scripts/release_smoke.py, live CLI sessions and scripted other runtimes, exit 0. Actual summary:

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

commit    034738be10bf3a3d9da866c661f1a58f5f1a663c
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 102s, antigravity 24s, autobyteus 12s
result    PASS
```

3. Checked nonempty embedded catalog/listing keys against the official public keys, both signed release pairs, Voice Input and the built node (verified two entries with no override). Official admin login and desktop trust witness beta.9/49036410478 succeeded. Collected first-parent actions from 816, 808 and 789's SDK 0.4.1 panel notes (not superseded 0.4.0 instructions). Used scripts/desktop-release.sh beta --branch finalize/autobyteus-816-installed-apps-contract-cut --no-push. Migration order unchanged; version commit a6fbea33679f2fd9d861f932c418cb27dd70b686. An SSH fetch timed out before publication: verified remote parent and absence of tag via HTTPS, repeated the one-commit scan, fetched and pushed personal first, then the original local tag over HTTPS. No force or retag.
4. [AutoByteus v1.5.16-beta.10](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.10), prerelease. All successful on first attempt: [Desktop](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49094419344), [Android](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49094419330), [iOS](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49094419287) including IPA upload to TestFlight, [Docker](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49094419307). Matched all 27 nonempty assets to the expected names; all six server assets uploaded before four latest metadata files. Downloaded Android checksum verified. Mac ARM64 zip matched GitHub digest d9f35617eb64dfcbb86b3d3f13b1481e3ef74d02e902c6f4f6ab3b2493cb4c7e, bundle version confirmed. AC-011: prepended actions after success, collapsed duplicate generated changelog, verified exact notes readback and prerelease status.
5. Docker Hub at 10:57 CET: both Linux architectures; version and beta matched digest sha256:ceab73de76af8dd560a5cfce0ea7f2a6da32ee2899296957e5cd48ad63166f9a. By completion of iOS a second comparison of the moving alias differed: beta had advanced to ticket 820's beta.11, confirmed by its own digest. The versioned beta.10 digest was unchanged; no rollback of the newer tag.

### Proofline

After desktop release, pushed codex/autobyteus-816-contract-7 at 4d543c32c5219b1a8ddc56de25de51e15250c1f9, [branch CI](https://github.com/AutoByteus/autobyteus-proofline/actions/runs/49099145992) passed (watch disconnected; checked the result by run and SHA), fast-forwarded main from c61d41b and pushed. [Main CI](https://github.com/AutoByteus/autobyteus-proofline/actions/runs/49099522556) passed before tagging. Rechecked filenames, collisions, package and lock version, unchanged source, keyless isolated --tree scan and redacted history before pushes. No provider key files supplied; no access to real app credentials. No hackathon changes. Archived Proofline's ticket with its guide-specific candidate record.

[Release CI](https://github.com/AutoByteus/autobyteus-proofline/actions/runs/49099678368) passed; [v0.3.0](https://github.com/AutoByteus/autobyteus-proofline/releases/tag/v0.3.0) both assets downloaded and matched GitHub digests. The release checksum verified **proofline-0.3.0.tar.gz** (109933 bytes, SHA-256 589c9d55718f6cce45959241364bd43a8d65d44dfcc6103d9200ff189f8c9833). All 23 members passed allowlist, path, type and AppleDouble checks. The workflow tar is GNU/Linux; no macOS metadata. On a clean isolated beta.10 server the exact released file installed, setup gated access, vault held one encrypted entry, no plaintext in data or server output; six sections with synthetic sources and a chat answer using the stand-in (DEC-007).

### Signed listing and live rollout

- [Entry PR 7](https://github.com/AutoByteus/autobyteus-applications/pull/7), head 906b1cbd5a: Proofline 0.3.0 digest above, same listing ID, frontend 7; both entries carry minimumAutoByteus 1.5.16-beta.9, no change to Lead Radar 1.2.0 bytes. Checker, tests and README per Contract C. COPYFILE_DISABLE=1 node --test "tests/*.test.mjs" 16 passed; node scripts/check-listing.mjs --listing applications-listing.json verified both published packages. Redacted range clean. [PR check](https://github.com/AutoByteus/autobyteus-applications/actions/runs/49099881649) passed, publishing job intentionally skipped on PR. Merged clean without bypass; verified squash f6f6359c596be02cdadc64884762a195daf2a330 main tree matches reviewed PR. [Release the listing](https://github.com/AutoByteus/autobyteus-applications/actions/runs/49099927166) dispatched once on that SHA, both jobs passed. Downloaded bytes match the merged file, Ed25519 verified with the embedded key, built-node probe returned verified. Publisher action runtime notices: FU-010.
- **AC-013**: used the released Mac beta.10 server with its default URL/key, matching web source a6fbea3367 and isolated temporary profiles. Adapted the archived API-05 journeys in scratch: only the old beta.6 seed used a test listing with digest-checked official 1.1.0 and 0.2.2 archives. The new reader used no listing override. Live fresh-list check first waited for an Installed section deliberately absent when only Available exists (index.vue:65; page text already showed both Install buttons). Corrected only the disposable wait to target Proofline Available. One subsequent read was UNREACHABLE; direct built-node recheck verified the list. Repeated the affected fresh journey on a clean root, unchanged verifier: VERIFIED and enabled Install, actual install successful. No CI or product failure.
- On the stopped seed copy, both records were refused as MADE_FOR_OLDER_AUTOBYTEUS. Live signed listing returned VERIFIED and the exact desktop buttons **Update 1.2.0** and **Update 0.3.0**. Clicked both in place. Compared all original fields of three searches, nine leads and nine drafts, app IDs, folders, settings and vault ciphertext, including Proofline's model and both key states. No duplicates or data loss. See live-fresh.log, live-offers.log, fresh-list.png, live-offers.png and after-updates.png. No real node or app accessed.
- No changes required to release policy. Recovery per guides: fix forward without moving tags; for incompatible binaries check the engine contract before trying a prior file. Respect the separate file/listing identities. No service restart or site deployment is in scope.

### Cleanup and checkout

Removed the AutoByteus ticket worktree and merged local branch, preserving all five untracked dist trees at /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-retained/review-tree. Removed the linked Proofline main tree. The dedicated original Proofline clone stays on its existing branch, at exactly main, to retain its records and local candidate. Remote history retained. After release the finalizer fast-forwarded through 10350536b1 to 2da2ce0824 (including the independent 820 and 98 merges) for these records only, without modifying their code or republishing. Final push, checkout SHA and disposal of the finalizer are recorded in the post-push supplement /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-retained/checkout-and-cleanup.md to avoid a self-referencing commit.
