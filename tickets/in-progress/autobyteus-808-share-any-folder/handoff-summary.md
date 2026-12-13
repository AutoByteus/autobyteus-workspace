# autobyteus-808-share-any-folder — DR-004

**Waiting for the founder's final Mac checks. Not delivered.**
Large / High, Code Review. Local ticket branch
`codex/autobyteus-808-share-any-folder` at a302310142 contains fetched
origin/personal 7f37c1d1c5 (beta.9 plus records). Extensions eeb89b5 and
skills c30007e. Local delivery documentation is not yet committed.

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

## Before personal

The founder's explicit permission is required for the final isolated Mac
Install, CEL-03 and CMP (billable provider calls, test vault only). Also
needed: a new founder-created test folder directly under /opt, not Homebrew,
and the founder's Finder and Copy path checks. No owner action or approval
assumed. Test data only. Keep the running app, its data, Docker Desktop and
the founder's nodes untouched. One heavy run at a time.

Retain follow-ups FU-808-01…06. At merge only, Solution Designer passes the
final workspace and extensions hashes and updated linux-handoff-note.md via
the PM. AC-012 remains a Linux build requirement under DEC-041, not a Mac result.
No release is requested. No archive, final commit, push, merge to a target,
checkout update, tag, signing, publication, deployment or ticket cleanup yet.
