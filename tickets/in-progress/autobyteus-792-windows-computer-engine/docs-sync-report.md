# Docs sync — autobyteus-792

## DR-001 · Part A only (former 819)

Small / Low, direct. SR-001, IR-001 9784eb741c, API-REV-001 ae7235e76e.
Base refresh: extensions 43c5911aff, workspace 631ac539d6, neither
advanced. No rerun or conflict. No Part B decision.

- Updated autobyteus-extensions/README.md, Computer Engine. The phrase
  “no valid stamp” suggested that unreadable records authorized deletion;
  “every pin” incorrectly described updates. The guide now distinguishes
  missing/770, unreadable and current records, first setup, changed pins,
  an interrupted replacement and a no-op. It cautions against deleting
  the record. No package logic outside the reviewed two-file delta.
- Checked against readStamp, setUpStamp, install, updateInPlace, status,
  the start action, IMP-02 #3/5/6–16 and A-REC. No change to layout,
  C-2 actions, C-D record format, version 4, catalog or publication steps.
- Workspace DESIGN.md, TESTING.md and RELEASE.md already apply. No new
  ownership, migration, harness or release rule. No UI, Windows or core
  change to document. Independent package guide remains the extensions
  README as specified by RELEASE.md. No release notes required for this
  independent source merge; reassess for the full ticket.
