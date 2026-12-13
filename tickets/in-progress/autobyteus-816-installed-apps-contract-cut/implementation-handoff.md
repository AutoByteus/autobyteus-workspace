# Implementation handoff — autobyteus-816

**IR-001 · Design Impact · hold review and publication.** The non-owner projection in SR-003 cannot both return canonical folder-install IDs and keep node paths private. This needs a decision from Solution Designer, not a local compatibility rule.

## Blocking decision: DI-001

ARCH-REV-002, Data Contract Verdict B: “No folder path reaches a non-owner”. The new read suppresses `detail` and does not send the registry's folder `source`. However, for LOCAL_PATH, `application-package-root-summary.ts:buildLocalApplicationPackageId` includes the escaped absolute path. `application-bundle-identity.ts:buildCanonicalApplicationId` serializes that package ID again. Contract B calls for both IDs on every row. The resolver passes both through, including to a phone. The existing runnable catalog uses the same identities.

IMP-11 feeds the real resolver one synthetic local-folder row using the real ID builders. With a phone identity, `detail: null`, but both `rootInPackageId` and `rootInApplicationId` are true. This is a new disclosure for a previously absent refused app, not an issue with the listing update command. IMP-09 R02 checked only the suppressed message. Do not treat it as proving path privacy.

**Decision needed:** define both identifiers for non-owner refused folder rows. A non-owner only needs stable, distinct row keys, not mutation IDs. Consider opaque display-only keys on those rows, preserving canonical IDs for owners and all persisted identities. Specify any effect on the existing runnable catalog separately. No wire semantics or stored IDs changed unilaterally. Recheck two different folders with the same local app ID under both credentials, including the actual IDs, and confirm owner Remove still targets the package.

## Upstream artifact package

All references relative to this ticket unless specified. `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` at SR-003; no supplements. Independent review selected: `design-review-report.md`, `architecture-review-revision-record.md`, ARCH-REV-002 Pass after ARCH-REV-001, with L-3 interpreted as registry-driven removability. No triggering rework.

## Current implementation summary and classification

- Initial baseline, `implementation-revision-record.md` IR-001. SR-003 / ARCH-REV-002. CRR, API-REV, DR and triggering findings: N/A. DI-001 was discovered here.
- AutoByteus: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut`, branch `codex/autobyteus-816-installed-apps-contract-cut`, base `fea66302fa`. Code and tests `96a5d9b6b3`, UI architecture inventory correction `d56545353b`, evidence `f5d74fda5f`.
- Proofline: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-proofline`, branch `codex/autobyteus-816-contract-7`, base `c61d41b`. Package `8336efa`, version and contract test `1106f5a`.
- **task_size: Medium, architectural_risk: High — confirmed** (design spec, Task Size And Architectural Risk). Existing catalog, store, view and package owners; new shared GraphQL read with a privacy decision; data continuity and release risk. Route: **Solution Designer** for DI-001, then a later implementation round and independent code review. Direct-route self-review: N/A.

## Reviewed behavior implementation trace

| UC | Implementation path and outcome | Evidence or open work |
| --- | --- | --- |
| 001 | Both manifest parsers classify mismatches with `contractVersionRefusal`; provider attaches name and refusal; `ApplicationBundleService.listUnavailableApplications` joins diagnostics and registry. `ApplicationResolver` → `ListApplications` → `applicationStore` → Installed on `pages/applications/index.vue` → `ApplicationUnavailableCard` → existing page update. | Fixture updates to 1.2.0, same package, runnable card. Component tests cover failed update, busy, offline/unverified. |
| 002 | Verified list without a runnable offer: no button, “A newer version is not out yet.” | Component tested; real 0.2.2 pending. |
| 003 | `MobileApplicationsScreen` renders runnable rows then non-interactive `MobileUnavailableApplicationRow`; empty only when both lists empty, launch readiness reads runnable only. | Component checks. Phone has no owner-only listing information; it directs the user to the computer even when no release is available (AC-005, unlike the no-offer phone cell of Words). Confirm this wording with design. DI-001 applies. |
| 004, 005 | Registry entry selects FILE / LOCAL_PATH / BUILT_IN. Typed refusal or INVALID; neutral tile, localized remedy, owner Details. | IMP-02/07/09. Missing entire applications folder unchanged (FU-001). |
| 006 | Menu → `applicationsPageStore.askRemove` with common id/name/packageId; names across both lists and folderMany → existing dialog and commands. L-3: record-less configured root removable, built-in not. | Store and component tests; menu and Escape in preview. |
| 007, 008 | Existing `updateListedApplication` and transition kept; no Lead Radar source changes. | Real data, direct owner call and unchanged beta.9 proof still required. |
| 009, 010 | Proofline 0.3.0 SDKs/devkit ^0.4.1 locked to 0.4.1, manifest 5 / frontend 7, CI and README beta.9; version-pinned test updated. No source, sample, claim or eval changes. | IMP-10; setup, preserved model/keys and dossier/chat checks remain. |
| 011 | Notes per DEC-006 release plan. | Delivery only, no beta or listing changes here. |
| 012 | Runnable catalog and card, available filter, install/update operations and runnable mobile rows retained. | Existing tests, simultaneous runnable and refused in preview. |
| 013 | Phone-credential desktop window sees owner guidance, no Update, Remove or Details. | IMP-09 R06; wire-level IDs blocked by DI-001. |

Changes stayed in the Scope Guardrail. Release order stays beta first, Proofline, then the signed listing. Nothing pushed, tagged, published or installed on the user's node.

## Design health, assumptions and removal

Bug fix and package update. Missing invariant: the installed view was the runnable catalog even though refused apps remained installed. No general refactor needed; the existing diagnostics and listing update work in the fixture. The review's ownership and persistence conclusions hold, but its privacy conclusion does not (returned as Design Impact). Registry decides source/removability; listing record supplies version and preferred name; the parser owns mismatch classification. The node still refuses a mismatched app.

No compatibility path, alternate reader, stale behavior or obsolete source added. No dead code identified in touched paths. Dedicated diagnostic/read model; no universal optional card shape. Handwritten source guardrails met (max 449 nonempty lines in the provider; largest edit 147 lines in the card; generated GraphQL is regenerated, not hand maintained). No new architectural deviation assumed. FU-002 records the devkit dependency audit, outside the SDK consumer's scope.

Persisted data: **Not Affected** (design Data Contract B, architecture review Persisted-Data Transition Verdict). New fields are in memory. No schema, identity, migration, update rule or old-shape fallback added. Read existing package records directly; IMP-09 proves a synthetic package ID survives, not real data or secret continuity.

## Checks run

2026-12-13 macOS arm64, Node 22, pnpm 10.28.2; logs in `evidence/implementation/` here except IMP-10 under the **same ticket path in Proofline**. Check files have the commands; raw long logs retained locally under `/tmp/p816.IKpDpp/raw/` (Proofline one directory up). Checks before the source commit used the same worktree code, not the base product. No base merge. The project requires bounded load; the previous runtime started some checks outside that rule (including server unit at 34.86, integration at 22.16, Nuxt at 31.66). After takeover, no additional heavy run started above 20. Do not copy the earlier launch pattern.

| ID | Command / commit | Exercises / criteria | Result, evidence and what to look for |
| --- | --- | --- | --- |
| IMP-01 | Frozen offline install; frontend SDK build; package `pnpm typecheck` in server and web, working tree of 96a5d9b6b3. Final `node scripts/typecheck.mjs` in server d56545353b. | Production and test typings AC-001..007/012 | Pass at baselines, `IMP-01-types.log`: production 0, server 848 and web 85 test errors. Initial server gate lacked frontend SDK dist in a fresh worktree and a diagnostic fixture lacked two fields. Web gate prepared Nuxt files missing from initial spec run. Web gate preceded removal of two broken avatar mocks; rerun on next revision. |
| IMP-02 | Targeted Vitest commands in `IMP-02-focused.log`, 96a5d9b6b3 tree | Parser, registry, resolver, desktop and phone AC-001/004–007 | Pass: 69 server, 27 card/row. The avatar mock supplied an object instead of a Vue ref, causing eight assertions to fail; removed and reran both files. |
| IMP-03 | Web guards, literal audit, codegen:local; codegen:check on 96a5d9b6b3 | Query, client and locales AC-001/005/012 | Pass, `IMP-03-guards.log`: current, zero unresolved findings. |
| IMP-04 | `node scripts/module-cycles/check.mjs --ticket` on 96a5d9b6b3 | Dependency graph | Pass, `IMP-04-cycles.log`: target origin/personal 631ac539d6, base fea66302fa, 0 new pairs, no findings. Not integration evidence. |
| IMP-05 | Server `pnpm test:unit -- --maxWorkers=4` on 96a5d9b6b3; direct Vitest architecture rerun with d56545353b | Whole unit regression including AC-012 | Initial fail: 10,674 passed, 9 skipped, one stale 31-file count. Count now 32 (+card); no boundary loosened. Affected file rerun 26 passed. `IMP-05-unit.log`. |
| IMP-06 | Server `pnpm test:integration:prepare && pnpm test:integration`, 96a5d9b6b3 plus count correction | Package fixtures and integration regression | Pass, `IMP-06-integration.log`: 104 files / 606 tests passed, 72 skipped. |
| IMP-07 | Web `pnpm test:nuxt run --maxWorkers=2` plus remaining files with 1 worker on d56545353b | Web regression AC-001/004–007/012 | Interrupted before final report after 862 passing files. Compared `pnpm test:nuxt list --filesOnly --maxWorkers=2` with completed paths; ran the remaining 28. 27 passed, private-network integration skipped. All 890 paths accounted for, **not** a single clean whole-suite exit. `IMP-07-nuxt.log`. |
| IMP-08 | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` on d56545353b | Repo constraints | Pass, `IMP-08-repo.log`. |
| IMP-09 | `IMP-09-render.mjs` from autobyteus-web, isolated HOME, 96a5d9b6b3 tree | Preview AC-001/006/007/012 | R01–R06 pass and zero reported browser errors in `IMP-09-render.log`; see screenshots. Not path privacy, real app or data-migration proof. |
| IMP-10 | Proofline `npm ci --include=dev`, `npm ls`, `npm test`, `node scripts/check-secrets.mjs --tree` in a fresh clone of 1106f5a; GNU tar, Chrome, empty environment except runner variables, scratch HOME and npm cache | AC-008/010 | 8336efa had one stale version assertion (98/99 non-browser). 1106f5a manifest rerun 3/3, full 123/123 with no skips. SDKs 0.4.1. No secret values found. `IMP-10a-version.log`, `IMP-10b-dependencies.log`, `IMP-10c-ci.log`. Dev-only audit findings FU-002. |
| IMP-11 | `node <evidence>/IMP-11-identity.mjs` in built autobyteus-server-ts at d56545353b | Contract B, UC-003/004/013 | **Fail** on privacy invariant: `IMP-11-identity.log`, phone section, both booleans true. |

Proofline evidence commit `d4aeee0` also contains `IMP-10d-files.log`: RELEASE.md filename/case checks clean and tree scan with evidence clean. The pinned version test is the only change beyond the package/contract/CI/README bump and evidence. No product code change in Proofline.

## Frontend rendered result

Design Words / AC-001, 004–007, 012; no separate product mock. Followed adjacent Applications cards, ApplicationIconTile, ApplicationCardMenu and mobile row conventions. TESTING.md browser preview, isolated built server with fixture packages and loopback signed publisher, Nuxt dev, headless Chrome 1280×1100. IMP-09: checked owner installed order, neutral initials, wrapped English refusal copy, version, aligned action areas, expanded invalid details and collapsed mismatch details. Opened removable folder menu and pressed Escape (focus ring visible), clicked Update; observed Updating… and verified replacement with normal card. Checked zh-CN and a non-owner desktop viewport with paired phone credential. See `IMP-09-R03-desktop-owner.png`, `IMP-09-R04-after-update.png`, `IMP-09-R05-zh.png`, `IMP-09-R06-not-owner.png`. No visual defect observed in these states. Preview fixture corrections: real paired credential instead of default owner fetch; required listing icon so test entry is not dropped; separate zh-CN context.

A phone credential in a desktop window is **not** an inspection of the mobile layout. Phone component assertions passed but the real phone viewport, tap, offline, busy and no-offer visuals still need the renderer check; not claiming that pass.

## Remaining work and environment

- No merge, review, API/E2E or delivery sign-off. Resolve DI-001 before further dependent implementation. Check the phone wording noted above against AC-005. Revisit the common-case empty-diagnostics read (a registry lookup can be avoided), reuse of the two-list package names, and stale verified listing after a refresh error in the next implementation round.
- Machine-load gate (>20 on this shared Mac) prevents starting more builds at handoff. Proofline pack, beta.9 engine validation, tar and checksum, workflow rehearsal and listing draft are **pending**; a pre-build `validate --help` invocation did not show help (it attempted validation and reported the not-yet-built package root missing). No release artifact is claimed. No user app or data used.
- Local preparation for next implementation round (uncommitted scratch, can be rebuilt per Proofline TESTING.md): `/tmp/p816.IKpDpp/verify2` and `release2` are separate no-local clones at 1106f5a; verify2 has run ci steps 02–04. Under that scratch root, `beta/AutoByteus.app` is the isolated macOS arm64 beta.9 zip extracted after SHA-256 verification against the release asset (9ae422e04def3a5b1dde44470d7d18d6bc667c733c93ad18d9a5270480161244). `steps/` holds workflow run blocks, `bin/tar` is temporary GNU tar and `bin/gh` records only; no real release commands. Once load allows, build in verify2 and validate with the explicit scratch installation (not the user's copy); separate release2 clone for TESTING.md offline workflow checks. Remove scratch after saving results and moving any candidate to an isolated artifact location.
- AutoByteus: fresh-start desktop check applies (generated GraphQL); defer until the read contract is settled. Rerun affected checks and cheap gates on revision. Generated untracked dist trees from setup and integration in the ticket worktree are not staged. Do not mix them into either ticket commit.
- API/E2E later: real phone/mobile-shell and application-listing journeys; server E2E; beta.6 test listing under the real IDs, copy the populated data root before switching, verify both updates on the ticket engine and direct owner Lead Radar update on unchanged beta.9 with before/after counts, one identity, configuration and vault state. Use only isolated data, test vault for any live gate, no key output. Verify the Proofline file plus listing update under AC-008/009, including the dossier and chat. Delivery owns release, live listing/signature checks and notes (AC-010/011/013).
