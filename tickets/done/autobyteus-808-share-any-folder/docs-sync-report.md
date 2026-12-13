# Docs sync — autobyteus-808 · DR-006

**Confirmed current.** Large / High, Code Review. SR-028 at ebaafabd89
records the founder's custom-folder acceptance and DEC-046 native check
decision. No change to behavior, contract, guides, release notes, or
the instructions for Linux. All bases unchanged since DR-005. Retain the
DR-004 edits and CR-11 doc corrections. No publication.

## DR-005 — impact check retained


**No new guide change.** Large / High, Code Review. Checkpoint dcb88d966d
preserved the DR-004 workspace edits before merging origin/personal
fea66302fa at de94fdfc50. No overlap. SDK 0.4.1 metadata, devkit defaults
and its guide do not change sharing, extension compatibility, lifecycle or
the instructions below. Server and web implementation and tests unaffected.
DESIGN.md, TESTING.md, RELEASE.md, extension/skills bases unchanged.
The Mac install, disk test and CMP support the existing guide wording;
AC-013 still passes. No changes to the draft release notes or Linux handoff.
See release-deployment-report.md DR-005 and evidence/delivery/round5.
The separate /opt and manual checks remain open.

## DR-004 — guide updates retained

**Updated for the integrated candidate.** Large / High, Code Review. Trigger:
SR-027, ARCH-REV-004, IR-008 and CRR-013, API-REV-006 and CRR-014. These
resolve DR-003's design blocker. Bootstrap a8d348cd22; origin/personal
7f37c1d1c5 merged at a302310142. See release-deployment-report.md DR-004
and evidence/delivery/round4/ for the impact checks. Extensions eeb89b5,
skills c30007e. These delivery edits are local, not a release or a merge to personal.

## Why these changes belong in the guides

A user should know who gets the folder, what a restart interrupts and what an
engine removal deletes. An extension author must know why the new server part
needs a version boundary even though no engine had been published. The current
app and the extension use contract 4 (DEC-045). Released hosts at 3 must decline
it before Install. The new list replaces broad root sharing, not the user's files.

## Long-lived documents and checks

| Path | Result | What was verified or changed |
| --- | --- | --- |
| DESIGN.md | No change | Rule 9, second exception honored by DEC-045. No new compatibility layer for broad mounts. |
| TESTING.md | No rule edit | The Computers cleanup example at 522–530 still mentions host Docker. Use only the test engine and exact test names. This and the local fresh-build environment wording were already reported in 770's archived docs and release reports, held for founder approval in 801. No new follow-up or permission to change a project rule. |
| RELEASE.md (7f37c1d1c5) | No change | Separate app and extension releases, no release by default. No new release-stage test. |
| GLOSSARY.md | Updated | Computer Engine role at 4. A VM always mounts AutoByteus-Shared; individual computers get only requested shares. Access for the computer is separate from the VM mount. |
| autobyteus-server-ts/docs/modules/computers.md | Updated | Clarified that the host keeps provider keys and described the two levels of access. Verified the list, refusals, default, mount paths, pending changes, preservation and removal. |
| autobyteus-server-ts/docs/modules/extensions.md | Updated | Contract heading 1–4, old host behavior through beta.9, required mountPoint and availability. Corrected status text, stopping vs successful Remove, loss of VM volumes vs preservation of host workspaces. |
| autobyteus-web/docs/settings.md | Updated | Actual stopped status, Open, picker, Read by default, write and delete access, refused locations, waiting and the Later/Restart now decision, Copy path and removal. |
| autobyteus-server-ts/docs/design/node_access_model.md; autobyteus-web/docs/{agent_management,terminal,workspace_layout}.md | Integrated updates retained | Ownership, controlled nodes and workspace access do not change with the contract version. |
| Extensions README.md, scripts/lib/extension-package.mjs | Updated | Contract list and minimum version; only the packer's introductory comment changed. Compared lines 2 onward to eeb89b5 with cmp and checked syntax with node --check. No engine package change. |
| Skills autobyteus-computers/SKILL.md | Integrated update retained | Uses the shared list and requested names/paths with the user's access choice. No contract version in the agent instructions. |

CR-11: corrected all three stale headers in this doc pass. The original reviewer
report remains the historical result. No production logic or test changed.
No edit to the signed catalog, version, downloads or guide rules.

## Verification and continuation

- AC-013: compared requirements, design C-C, C-D and DEC-043/045 with
  computer-folders.ts, shared-folders.ts, computer-manager.ts (engineStopping
  and engineRemoved), computer-composition.ts, package status and validation,
  SharedFolderRow.vue, English messages and the two guides. IMP-29-render
  R2b and R4b show the waiting entry, Later and the restart confirmation.
  API-REV-006 SKL-03 proves the exact guest shares and container binds.
  The language now distinguishes a VM restart from a container restart and
  engine Remove from Remove from list. Docs proof complete on this candidate.
- Updated release-notes.md for future use only. The Linux note already
  specifies contract 4 and its own AC-012 gate. Do not send it ahead of merge.
- Verification as a whole remains open for the final Mac checks. If these
  change the solution, revisit affected wording and evidence before archiving.
