# autobyteus-808-share-any-folder — DR-006

**Verified and merged.** Large / High, Code Review. Origin/personal
fea66302fa merged at de94fdfc50, extensions eeb89b5 plus docs, skills
c30007e. 341 targeted tests, Mac install, CEL-03, Remove and all eight
live CMP cases passed. No host Docker calls. See release-deployment-report.md
DR-006 for final evidence, repository status and residuals.

## What changed

Settings → Extensions → Computer Engine lists AutoByteus-Shared and up to
ten added folders. Access defaults to Read. The engine mounts the listed
folders and its computers directory, not the old broad roots. An individual
computer gets only its requested shares. Users can keep a computer and its
login between sessions. Stopping it is distinct from deleting it. An engine
Update preserves the VM; removing the engine deletes it and its kept computers.

DR-003 is resolved by SR-027 / DEC-045, contract 4. Tagged Mac hosts beta.6
through beta.9 report newerAutoByteus before Install. The current pair passed
a test catalog Install and a real four-mount startup. IR-008, CRR-013 (9.95/10),
API-REV-006 (92.9% → 95%) and CRR-014 passed. CR-8/9/10 resolved; the three
CR-11 headers were corrected in docs sync. Strict cycles, all impact checks
and AC-013 passed. See release-deployment-report.md DR-004 and docs-sync-report.md.

## Acceptance and handoff

The founder accepted custom-folder evidence and requested finalization.
DEC-046 / SR-028 ebaafabd89: read-only and writable custom shares proved;
no /opt or other real Mac path outside the earlier roots tested. The row
sent the right path to both platform actions. AC-008 met; AC-007 native
Finder step accepted unverified. No OS Finder or clipboard exercise.
DEC-041 leaves AC-012 to Linux. No further founder checks.

Archive: tickets/done/autobyteus-808-share-any-folder/. Keep FU-808-01…06.
Solution Designer passes the workspace and extension target hashes and
linux-handoff-note.md to the PM for Linux. No release requested; no tag,
signing, publication or deployment. release-notes.md is a draft for future use.

## Finalization

Workspace origin/personal merge e57ac88c86, then the DR-006 receipt only.
Extensions main 43c5911 (contract 4), skills main a3a6836 (PR 17).
The workspace, extensions and skills checkouts advanced by fast-forward;
local changes preserved. See the DR-006 finalization table for full hashes
and verification. No release. No Linux build result claimed.
