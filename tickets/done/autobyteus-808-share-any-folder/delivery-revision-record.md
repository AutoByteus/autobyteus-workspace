# Delivery revision record — autobyteus-808

| Revision | Trigger | Prior | Result | Canonical record |
| --- | --- | --- | --- | --- |
| DR-001 | CRR-008 Pass after API-REV-003 | N/A | Blocked: base conflicts | release-deployment-report.md |
| DR-002 | CRR-010 Pass after API-REV-004 | DR-001 blocked, resolved on 3d8ddd65d6 | Blocked: new beta.8 locale conflicts | release-deployment-report.md |
| DR-003 | CRR-012 Pass after API-REV-005 | DR-002 resolved at 38db0eeebc | Blocked: Design Impact, published host accepts incompatible engine | release-deployment-report.md, docs-sync-report.md, handoff-summary.md |
| DR-004 | CRR-014 Pass after API-REV-006 | DR-003 resolved by DEC-045 | Integrated checks pass, awaiting founder Mac gate | release-deployment-report.md, docs-sync-report.md, handoff-summary.md, release-notes.md |
| DR-005 | Founder approval for the final Mac run | DR-004 awaiting owner | Install, CEL-03 and CMP pass; /opt and manual checks pending | release-deployment-report.md, docs-sync-report.md, handoff-summary.md, evidence/delivery/round5 |
| DR-006 | Finalize request and DEC-046 | DR-005 Mac evidence accepted | Verified and merged in three repositories; no release | release-deployment-report.md, docs-sync-report.md, handoff-summary.md, release-notes.md |

## DR-001 — integration blocked

Large / High, Code Review. Source CRR-007 and test review CRR-008 passed.
Local merge fc62797871 brought the API/E2E tip 43e9ecb7e7 into the ticket.
Preflight against origin/personal 441b6f8666 found three conflicting files.
No base merge committed, no checks on a combined state and no delivery verification.
The delivery report records the Local Fix and rerun plan for implementation.
Docs sync, handoff summary, release notes, finalization and cleanup are deferred.
The separate founder Mac gate remains mandatory before personal (DEC-040);
AC-012 belongs to the Linux build (DEC-041). No release. Terminal return not eligible.

## DR-002 — second base advance

IR-006, CRR-009, API-REV-004 and CRR-010 close DR-001. Local receipt merge
c69052d922 is product-identical to 3d8ddd65d6. New origin/personal 5e81330a61
conflicts in two locale files; see release-deployment-report.md for the Local Fix
and delta plan for implementation. No tested beta.8 integration yet. Docs sync,
handoff summary, verification, founder Mac gate, finalization and cleanup remain
open. No release. Terminal return not eligible.

## DR-003 — version 3 host already shipped

Large / High, Code Review. IR-007, CRR-011, API-REV-005 and CRR-012 close
DR-002. Base 5e81330a61 current; local receipt merge 6fc6cc5320 is identical
outside tickets/ to 38db0eeebc. Strict cycles pass, prior delta checks stand.
Matched-pair evidence cannot cover a false compatibility promise: the tagged
beta.6–8 hosts accept the candidate manifest but send no mountPoint and the
candidate refuses start (evidence/delivery/published-host.log). The contract
assumption, not the narrow mount policy, needs revision by Solution Designer.

Verification, final docs and the DEC-040 owner gate are blocked. AC-012 stays
at the Linux build (DEC-041). No rollout to reverse; no archive, finalization,
release or worktree cleanup. Terminal return not eligible. See DR-003 in
release-deployment-report.md for reproduction, proof audit and recovery;
docs-sync-report.md and handoff-summary.md are interim records only.

## DR-004 — contract 4 verified, beta.9 integrated, owner gate open

Large / High, Code Review. SR-027, ARCH-REV-004, IR-008, CRR-013,
API-REV-006 and CRR-014 close DR-003. Receipt merge 3954adc39d, then
origin/personal 7f37c1d1c5 merged at a302310142; extensions eeb89b5,
skills c30007e. Strict cycles, all impact checks and 341 ticket tests
passed. Old hosts including beta.9 decline the new package; the current
pair installs and starts with four intended mounts. Docs sync and AC-013
complete on this candidate; CR-11 corrected in documentation. See DR-004
in release-deployment-report.md for proof and the remaining conditions.

Final verification awaits the founder's permission, final Mac Install,
CEL-03, CMP, /opt and manual checks (DEC-040). AC-012 remains a Linux
gate (DEC-041). No rollout to reverse, no release, no finalization or
worktree cleanup, no terminal return.

## DR-005 — final Mac live checks passed; native steps open

Large / High, Code Review. Founder approved the Mac gate and delegated
test-folder creation. Checkpoint dcb88d966d, origin/personal fea66302fa
merged at de94fdfc50, extensions eeb89b5, skills c30007e. No overlap,
341 tests and impact checks passed. Isolated final-package Install,
CEL-03, Remove and CMP-01…08 passed; zero host Docker calls. VM removed,
test disk detached, no test processes left. See release-deployment-report.md
DR-005 and evidence/delivery/round5. No new long-lived docs impact.

Waiting for native macOS authentication for /opt (request closed, no folder
created) and manual UI checks under DEC-040 before personal. No waiver;
AC-012 remains a Linux gate under DEC-041. No finalization, release,
rollout, ticket cleanup or terminal receipt.

## DR-006 — verification accepted and finalization requested

Large / High, Code Review. Founder custom-folder acceptance and explicit
finalization request. SR-028 / DEC-046 at ebaafabd89 closes the remaining Mac
gate with the /opt and native OS residuals named in release-deployment-report.md.
DR-005 evidence retained; AC-012 is still the separate Linux gate under
DEC-041. All bases re-fetched unchanged. Neither the decision nor archiving
changes the product. Finalization only, no release. See DR-006 there for
the three repositories, checkout updates and cleanup.

Merged on 2026-12-13: workspace e57ac88c86 plus the DR-006 record,
extensions 43c5911, skills a3a6836. SDK verify-only run 49058696131
passed; publish skipped. Owner checkouts fast-forwarded with local
status unchanged. No release or deployment.
