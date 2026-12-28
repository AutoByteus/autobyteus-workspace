# Handoff Summary — autobyteus-834, Shared File System

## Status

**Delivery completed (DR-002).** Shared File System 1.0.0 is released: the AutoByteus beta, the file server `v0.3.0`,
the extension and its entry in the public list. No stable AutoByteus release was made.

- `task_size=Large`, `architectural_risk=High`, reviewed route (architecture review, code review, test-code review)
- Finalized: AutoByteus `origin/personal` (`427c1c59b9`, then the records commit); file server
  `AutoByteus/autobyteus-file-server` `main` `add541d` (the repository was renamed from `autobyteus-nfs`); extensions
  `main` `e971730`
- Integration: `origin/personal` `4ecc58c695` merged; one documents conflict (`docs/design-cases.md`, ours is Case 69)

## What Was Delivered

One folder of a Mac or Linux computer is shared with the owner's other computers at the same path,
`/Volumes/autobyteus-files/<name>`, through the new Shared File System extension. It replaces the earlier NFS tool and
the NFS Guide under Nodes.

## Verification From Evidence

AC-001 to AC-023 are proven by the API/E2E evidence (API-REV-004, Round 4: Pass, 95.6 %). AC-024 is proven by
delivery: from the public list, the signed beta on a protected Mac and a Linux node installed it and shared a throwaway
folder each way. The files judged are listed in `release-deployment-report.md`.

Accepted limits (the requirements' decisions):

- DEC-834-21: on a Mac, an edit begun less than 0.05 s after another computer's save can remove that save, and can leave
  a NUL byte in the file.
- DEC-834-23 (FU-834-12): writing many small files on a connected Mac is slower, 14 to 21 s for 500 files.
- DEC-834-25: a folder on a network drive cannot be shared; macOS's question for a real external disk is untested.
- DEC-834-26, 27: on a Mac that refuses access, ending a connection can take about 5 s, or about 15 s; an empty locked
  folder can stay.

Not proven: both ways to unmount failing (stand-ins only); an Update while macOS refuses; a real NAS; a real external
disk; Intel Mac and x86 Linux were not run in the last round. The phone app has no Shared File System group.

## Documentation

`docs-sync-report.md`.

## Release

The founder's yes is DEC-834-24. Release notes: `release-notes.md`. Follow-ups: `follow-ups.md`.
