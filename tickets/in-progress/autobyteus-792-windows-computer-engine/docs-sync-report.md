# Docs sync — autobyteus-792

## DR-003 · Part A2, Ubuntu boot (SR-003)

Small / Low, direct; IR-003, API-REV-003. Updated extensions README.md,
Computer Engine and Tests: the Mac description uses Lima's quoted
`param.internal_netplanOptional` for Ubuntu 26.04, not a network shutdown.
Documented the optional `TEST_LIMACTL` path to a verified Lima 2.3.1
validator and the distinction between parsing and real boots. Compared
vmYaml and its three callers, package test #4, IMP-11/13, and the two
A-BOOT-pair guest observations. Only README changed after verification.

No change to the stamp policy, image, contract, catalog, release order,
workspace software, DESIGN.md, TESTING.md or RELEASE.md. Existing project
rules cover the test isolation and package workflow. No claim for Linux,
Windows or the cause of the earlier SKL-11 timeout. No release notes
needed for this independent source merge.

---

## DR-002 · Corrected Part A (SR-002)

The DR-001 description of a pins object without image is superseded.
Only ENOENT or the exact historical 770 shape permits rebuilding. Updated
the independent extensions README, Computer Engine section: the sole
top-level field is `pins`; its only keys are `lima`, `image`, `engine`,
`cli`, each a 64-character lowercase hexadecimal SHA-256. A missing
top-level image alone is not enough. Retained the refusal and retry
guidance and selective-download rule.

Compared readStamp and hasExactKeys against the 770 writer (ac4ed3d),
SR-002, IMP-07, IMP-08 and the A-REC-r2 control. README only after the
validated build. No change to public contract, current record format,
catalog, DESIGN.md, TESTING.md or RELEASE.md. No release notes required
for the independent source fix. Part B remains separate.

---

## DR-001 · Historical, superseded by DR-002 · Part A only (former 819)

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
