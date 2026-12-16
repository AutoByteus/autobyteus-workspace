# Delivery / release / deployment — autobyteus-870

**Current: [DR-002 — package and signed catalog published](#dr-002--publication).** The DR-001 hold below is historical.

2026-12-16 · DR-001 · task_size Small / architectural_risk Low · direct route, independent architecture/source/test reviews N/A. [Handoff](handoff-summary.md) updated; [revision record](delivery-revision-record.md).

## Integration and scope

Bootstrap: investigation-notes.md and handoff-architecture-design-complete.md. Ticket branch codex/autobyteus-870-auto-label in both projects. Release guides: AutoByteus/autobyteus-extensions RELEASE.md at 3eddab2 (file 4c58c8b), AutoByteus/autobyteus-workspace RELEASE.md at f504b20997 (file a7ebaa88b0). No deviations or proposed guide changes.

First action: git fetch --no-tags origin main (extensions), personal (workspace). Latest bases 3eddab284765b3e7c23db9af73442f764232e675 and f504b209977561a5400fcea3dcf87383d95fc0f7 respectively. Already current: 0 incoming, 4 and 8 ahead. Clean committed inputs aa98cc62bff1e9c0f09954570a5bbe3225cd1855 and 452852f08917709c963848676b113b4e0be482b6. After verification fetched again: same bases. No checkpoint, integration merge, conflicts or rerun required. Subsequent documentation only; all six API cases remain valid. [Docs sync](docs-sync-report.md): README changed, TESTING.md rule confirmed.

## Verification

**Sufficient.** I traced [API-REV-001 proof and cases](api-e2e-execution-coverage-report.md) and [IR-001 checks](implementation-handoff.md) to files under evidence/ and the actual diff. No proof gaps, user checks or accepted unverified DEC risks.

| AC | Cases and evidence checked | Observation | Result |
| --- | --- | --- | --- |
| AC-001 | API-01/05/06: IMP-09-final-focused.log #4; IMP-12-webkit.log and IMP-13-chromium.log, both en.png and reference.png pairs; API-06-en.png | Fallback and pre-locale exact; closing parenthesis fully visible at 240px after SR-004. | Proven |
| AC-002 | Same cases, both zh-CN.png captures and API-06-zh-CN.png; both engines' other-provider crops | 自动（识别语言） visible, arrows clear on both controls; 已保存. | Proven |
| AC-003 | API-01/03: IMP-09 #4, IMP-14-scope.log and UI diff | Neither obsolete restriction left in the package. | Proven |
| AC-004 | API-01/02/05/06: IMP-09 #5/8/18 and totals, IMP-10-final-npm-excerpt.log, API-06-bridge.log | 21/21 (19 retained plus two), 135/135 no skips. Both locales saved all three values, restarted, sent en/zh or no language for Auto. Invalid value refused without write. | Proven |
| AC-005 | API-01/06: IMP-09 #17 and test listener; API-06-bridge.log | Built-in files byte-identical with no requests; previous endpoint retained zh, identical settings, zero requests at install. | Proven |
| AC-006 | API-02/06: IMP-10-final-package.log, API-06-bridge.log | Clean pack 2.0.1, four files match source, checksum OK, same local archive hash independently checked below. | Proven |
| AC-007 | API-03: IMP-14-scope.log, diff and remote tag lookup | No catalog/server changes, no voice-input-v2.0.1 tag at verification. Approval applies separately to each publication, not implied by verification. | Proven |
| AC-008 | API-01–04: IMP-08-version-rule.log, IMP-14, IMP-09/10, API-04-next-patch.log and test diff | No literal/escaped Voice Input version left in tests, approved rule, preserved checks and unchanged tests passed 3/3 on 2.0.2 fixture. | Proven |

Local archive SHA-256 10d2c06487811449bf1c0fd0d248ee0caf61b537f2296a89f8a7f2d9f5836dfd (not a public release checksum). API-REV-001 96.4% exceeds 95% target; requirements and changed boundary 100%, five remaining categories 95%. Real rendered frames and saved files plus multipart inspection close the gap between isolated tests. Direct dispatch and synthetic loopback responses do not prove host transport, Electron, live model, signed node installation or font fit on other systems. Those paths are unchanged. No migration, deletion or runtime rollout. FU-001 and FU-002 are outside scope.

## Release decision, rollout and rollback

**No release authorized.** The original request is to prepare the patch; publication was explicitly gated (REQ-004 / DEC-004). Requested a package decision, not a repeat user verification. No approval received at finalization. No tag, published package, catalog edit, signing, pipeline, notes, hosted deployment or node update required. The catalog still offers 2.0.0. A source merge does not trigger the tag workflow. The local pack is evidence only.

On future approval verify the merged revision, unused tag and released runtime, publish and check package bytes at public URLs. **Only then** seek separate catalog approval; follow extensions RELEASE.md for signature and isolated install. Stop on any mismatch. Fix source by reviewed revert or follow-up before release; never move a released tag or overwrite package assets. Catalog restoration requires approval and does not downgrade installed nodes.

## Repository finalization and cleanup

- Extensions: checked portable paths and diff; README-only delta from tested tree. Ticket a4f004d2cc430e4c35b57c0f456e432200f8cc86 pushed after clean redacted gitleaks scan (origin/main..HEAD). Freshly fetched unchanged main, merged --no-ff on finalize/autobyteus-870-auto-label, verified parents, identical ticket tree, diff, second clean scan and unchanged remote before push. Pushed main 2fc9300e1dbff9b71083d7897e608cb285e0807a, fetched and verified. User checkout /Users/normy/autobyteus_org/autobyteus-extensions fast-forwarded to that SHA. Catalog/server diff empty, remote package tag absent. Removed merged ticket remote by exact lease, confirmed absence; removed dedicated extensions worktree and both local temporary branches. Kept only a local copy of the pack and checksum next to the receipt in local-build/.
- Workspace: archive tickets/done/autobyteus-870-auto-label on codex/autobyteus-870-auto-label; target origin/personal. Ticket and evidence only. No workspace version change. Final SHA, scan results, push, user checkout, worktree/branch cleanup and final status are recorded **after** this commit in the completion receipt below. Explicit worktree removals also remove registrations; no broad prune needed.

## Final status and receipt

Verification complete, no accepted evidence exceptions, publication not required. Terminal eligibility depends on successful workspace finalization and cleanup. The local completion receipt is the final section of this report for operations that cannot attest to their own commit: /Users/normy/autobyteus_org/autobyteus-delivery-records/autobyteus-870-auto-label-20261216/receipt.md

## DR-002 — Publication

**2026-12-16 · Released.** Solution Designer verified DR-001 and brought the founder's explicit request to release this ticket. Under the standing delegation the designer decided DEC-004: authorize the package and, conditional on its successful verification, the signed catalog. This supersedes the earlier hold; no authorization to alter user nodes. Authority: /Users/normy/autobyteus_org/solution-designer-receipts/autobyteus-870-auto-label/release-requested.md. Same Small / Low direct route. Release only: extensions RELEASE.md at 2fc9300 and workspace RELEASE.md at c8e39292b9, no deviations or proposed changes. Both bases freshly fetched, identical to DR-001 tips. No new application code or revalidation of the original suites required.

### Package

- Checked unused local and remote tag, merged manifest, unchanged validated package tree, published dependency v0.4.0 with runtime manifest and archives. Annotated [voice-input-v2.0.1](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/voice-input-v2.0.1) object 45cb8966fda4022c2c6879d6d67ecec9a95bd059 → 2fc9300e1dbff9b71083d7897e608cb285e0807a. [Run 49843246877](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/49843246877) test, pack and publish passed, generated notes, not Latest.
- Downloaded both assets anonymously. SHA-256 of archive **70fbbbe60e4c901a16da93b7fa94fc1b03970f9d133f5ad1bd1e85445aebc9eb**, checksum file 84123db97a4d4979688686b8fcee0a73ebc29c8b349188930536d80cc1accc32. Checked checksum, GitHub digests and every extracted file against the tag ([four matches](evidence/release/package-verify.log)). Compared to DR-001 local pack: only gzip byte 10 (OS) differs. Catalog uses the published hash.

### Catalog

- Only after package verification: compared [signed baseline](evidence/release/baseline.log) to main. Updated only version, package URL and SHA of Voice Input. Reviewed diff, manifest and all three untouched entries. [node scripts/check-catalog.mjs catalog.json](evidence/release/catalog-check.log) passed. Portable path, diff and both redacted gitleaks scans passed.
- Pushed codex/autobyteus-870-auto-label-catalog 12e6377cefcc8f7a5b37a0b0d38e4cf927974d3e. Merged --no-ff on dedicated finalize branch from unchanged main; verified second parent and tree, refreshed before pushing main 2fef20ff746b457ecd270916087015faed451abb. Rechecked published baseline including signature, other entries and exact remote SHA before dispatch.
- gh workflow run release-catalog.yml --ref main: [run 49843768659](https://github.com/AutoByteus/autobyteus-extensions/actions/runs/49843768659) on that commit passed tests, package checks, sign and publish. No failed jobs. [Anonymous public downloads](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/catalog) initially returned cached 2.0.0. Bounded polling obtained exact main bytes and [verified Ed25519](evidence/release/verified.log) with catalog-public-key.pem and the app v1.5.19-beta.2 embedded key. Catalog SHA-256 53f45895e079706a7dcbe184fe2556d8ddba65ff3a36da82e0a9224b32fb31b9; .sig file 1f27da94cf3f64d00b0cc00e179d48a857aa0d3b6bf0bfb9f2d0ad773cc31b56.

### Isolated node rollout and cleanup

- macOS arm64 Node 22.23.1. Initial local server import lacked bonjour-service. Used clean temporary server sources from v1.5.19-beta.2 (50e32d8), TypeScript emit with existing dependencies, isolated HOME, TMPDIR and data; production composeNodeExtensions without catalog or key overrides. Before catalog publication [installed 2.0.0 and set zh](evidence/release/node-before.log); afterwards [Update available → installed 2.0.1](evidence/release/node-update.log), zh retained. [Fresh install](evidence/release/node-fresh.log) 2.0.1 defaults to auto. Both enabled, no update left, HTML and both installed translations checked. Ready false expected with no provider selected. Managers stopped, scratch data removed. No inference, app or runtime publication, hosted deployment or user-node changes. Owners open Extensions and choose Update.
- Extensions user checkout fast-forwarded to 2fef20f. Removed exact merged remote ticket ref by lease, confirmed absence, removed catalog worktree and both local temporary branches. Preserve published tags; fix forward for package issues. Catalog restoration requires separate approval; it cannot downgrade installed copies.
- Release evidence and updated completion receipt for the subsequent workspace record push, checkout and final cleanup: /Users/normy/autobyteus_org/autobyteus-delivery-records/autobyteus-870-auto-label-20261216/release/receipt.md.
