# Docs sync — autobyteus-792

## DR-005 · Part B, Windows: AutoByteus in its own WSL Linux (final)

Large / High, reviewed route. SR-031, IR-014, API-REV-011, CRR-017 and CRR-018.

- **Integrated base:** origin/personal `a3492e07f0`, merged into the ticket
  branch as `7e3e4b2a23`. Incoming: one TESTING.md line and the server's
  `tsconfig.tests.json` paths.
- **Post-integration check:** server typecheck (production 0 errors, tests 848
  in 275 files, equal to the baseline), test catalog 3588 files in 65 groups,
  licensing and artifact hygiene passed. Web sources were not touched by the
  incoming commits, so nothing of the web was rerun.
- **Docs impact:** yes. CRR-017 named it; the desktop packaging guide, both
  READMEs and the devkit guide still described a Windows app that bundles and
  runs the server.

| Document | Result | What changed |
| --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | Updated | New section "Windows: AutoByteus in its own Linux" (the Linux, first start, later starts and quit, updates, shared folders, other devices, uninstall); no server in the Windows package or `resources/server`; manager classes; WSL archive build and its release assets; data location; E2E distribution; Voice Input build |
| `autobyteus-web/README.md` | Updated | First start on Windows, data location, build and `prepare-server` |
| `autobyteus-web/docs/settings.md` | Updated | Computer Engine card and **Your AutoByteus** in the Windows window |
| `autobyteus-web/docs/remote_access.md` | Updated | WSL NAT and mirrored networking in Phone Setup |
| `autobyteus-web/docs/github-actions-tag-build.md` | Updated | `build-wsl` job and its two asset patterns |
| `autobyteus-server-ts/docs/features/remote_access.md` | Updated | `NodeNetwork.wslNetworking` and what a WSL node reports |
| `autobyteus-server-ts/docs/modules/node_desktop.md` | Updated | The WSL node desktop's private Unix socket (`AUTOBYTEUS_NODE_DESKTOP_SOCKET`) |
| `autobyteus-server-ts/docs/modules/computers.md` | Updated | `AUTOBYTEUS_SHARED_ROOT_FROM_HOST`, a missing shared root, and the two folder records |
| `autobyteus-application-devkit/README.md`, `docs/custom-application-development.md`, `GLOSSARY.md` | Updated | The Windows app has no engine for the devkit |
| `docs/windows-prisma-sqlite-url-repair.md` | Updated | Applies only to the earlier native Windows app |
| `RELEASE.md` | Updated | Asset table and the complete-release count include the WSL description and parts (the branch had already added the build and checks) |
| `DESIGN.md`, `TESTING.md` | No further change | The branch's own additions match the final code |

**Replaced:** the native Windows server (`resources/server` in the NSIS
package, `prepare-server.mjs`, `npm-before.mjs`) by the release's WSL archive.
Recorded in the packaging guide. No long-lived doc keeps the old path as current.

Result: **Pass**. Follow-ups: none new from docs.

---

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
