# Implementation Revision Record — autobyteus-770

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` (ARCH-REV-002 Pass), T-1 | N/A | `Initial Baseline` | SR-006, ARCH-REV-002 | Implemented T-1 (macOS); ready for code review |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (Fail) | F-1, F-2, F-3 | `Local Fix`, with a `Design Impact` for F-1 resolved by SR-007 | SR-006, SR-007, ARCH-REV-002, ARCH-REV-003, CRR-001 | F-1, F-2, F-3 done; ready for code review |

## Revision Entries

### IR-001 — T-1: computers run in the Computer Engine (macOS, Apple silicon)

- Triggering role, report path, and round: architecture reviewer (`/architecture_reviewer`), `design-review-report.md`, ARCH-REV-002 Pass, "Please implement T-1".
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: T-1 implemented in three repositories (this superrepo; `AutoByteus/autobyteus-extensions` branch `codex/autobyteus-770-computer-engine`; `AutoByteus/autobyteus-skills` branch `codex/autobyteus-770-computer-engine`), local commits only, nothing pushed, released, signed or published.
- Related solution revision IDs: SR-006 (design), SR-004 (requirements basis).
- Related architecture-review revision IDs: ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: UC-001…UC-008, UC-010, UC-012 (UC-011 is T-2); REQ-001…REQ-012 as traced in the handoff; C-1…C-4; DS-001…DS-006; AC-011 (migration, synthesized data).
- Implementation delta: the design's change sequence steps 1–12 (handoff, "Reviewed Behavior Implementation Trace" and "Key Files Or Areas").
- Changed files or areas: `autobyteus-server-ts/src/{extensions,computers,compositions,application-computers,app-data-migrations}`, `autobyteus-application-sdk-contracts/src/application-computers.ts`, `autobyteus-web` (role type, card text), docs; `autobyteus-extensions/computer-engine/**`, `scripts/lib/extension-package.mjs`, `tests/computer-engine.test.mjs`, README; `autobyteus-skills/autobyteus-computers/SKILL.md`.
- Local validation and result: handoff "Checks Run" (IMP-01…IMP-13), all Pass. IMP-02's six registry-tail failures were fixed and rerun in IMP-03.
- Size splits during this round: 8ac3b063f8 and ceed7e2364 (handoff, deviation 4).
- Next recipient or routing: code reviewer (Large / High).
- Remaining limitations or risks: handoff "Known Risks"; no live VM run in this round (API/E2E; the founder's Mac needs his yes to install).

### IR-002 — CRR-001: the card's disk, a too-long path refused, the Known Risks corrected

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, CRR-001 Fail (score 9.7; category 1 = 7, category 11 = 9.5).
- Triggering finding IDs: F-1 (High), F-2 (High), F-3 (Low).
- Classification: `Local Fix` for F-2, F-3 and the refusal part of F-1. The rest of F-1 is `Design Impact`, as the reviewer named it: making Lima run for every normal account name needs a folder outside `ctx.dir` or a core change.
- Prior authoritative result: IR-001. The card gave the download but not the disk. Install failed inside Lima for long account names, and the IR-001 text put the limit at 18 characters. The Known Risk on a cut stop was wrong for Remove.
- Current authoritative result:
  - F-2: the card states the disk in en and zh-CN (about 4 GB after Install, growing to 100 GB at most, freed by Remove). The package test and the README match it.
  - F-1 (part): Install and start check the real path of `ctx.dir` against Lima's two socket checks (the instance's `ssh.sock.1234567890123456`, and Docker's `hostSocket`) and macOS's 104 bytes. A path that is too long is refused before anything is downloaded or created.
  - F-1, measured: the binding limit is Lima's instance check, not the Docker socket. With the default data folder, Install fails for account names of 9 or more characters, not 18. Inside `ctx.dir`, the best possible limit is 12 characters.
  - F-3: the Known Risk now treats each case on its own. Node stop and Update are cut at 5 s; Off is not cut; after Remove, nothing stops the VM.
- Related solution revision IDs: SR-006. Related architecture-review revision IDs: ARCH-REV-002. Related code-review revision IDs: CRR-001. Related API/E2E and delivery revision IDs: N/A.
- Why this round is recorded: the CRR-001 Local Fix, and the Design Impact it brought.
- Approved behavior or requirement IDs affected: UC-001, UC-002; REQ-001, REQ-004, REQ-008, REQ-010; AC-001.
- Implementation delta: `autobyteus-extensions` 2950057 changes four files:
  - `computer-engine/extension.json`;
  - `computer-engine/server/index.mjs` (`UNIX_PATH_MAX`, `checkSocketPaths` on the real path, `TEXT.pathTooLong`, `dockerSocket`);
  - `tests/computer-engine.test.mjs` (a short `/tmp` root, the disk text assertions, the new too-long-path test);
  - `README.md`.

  In the superrepo, only `implementation-handoff.md` changes (Known Risks, routing, UC-001, Checks Run). No core code changed.
- Local validation and result: IMP-14. Extensions `npm test` gives 50/50.
- F-1, completed after the Design Impact: SR-007 (ARCH-REV-003 Pass) gives the `computer-engine` role `ctx.shortDir` = `<app data>/vm/<first 6 hex of SHA-256(id)>`.
  - Core, superrepo c8481d8492: `ExtensionStateStore.shortDir(id)`, with the store also taking the app data folder. `ServerPartHost` gives the folder only to the `computer-engine` role. The manager passes it to every load, keeps it on Update, and deletes it before `<id>/` on Remove and in the unfinished-install sweep (ARCH-REV-003 note 4). The sweep now loads a staged part with its own description. Plus tests, the fixture, and `docs/modules/extensions.md`.
  - Package, extensions c41988b: LIMA_HOME is `ctx.shortDir` with instance `c`; everything else stays in `ctx.dir`. The check now measures the short folder's real path. A missing `ctx.shortDir` is refused. Plus tests and the README.
  - Result: account names up to 34 characters work with the default data folder; longer ones are refused before any download.
- Validation for the SR-007 part: IMP-15 (typecheck; unit tests 296/296), IMP-16 (integration 595/596, the one INCONCLUSIVE watcher file then 14/14 alone), IMP-17 (extensions 52/52), and IMP-12/IMP-13 rerun (0 forbidden edges, 0 new cycles; largest file 495).
- Next recipient or routing: code reviewer (Large / High), for F-1…F-3 and SR-007.
- Remaining limitations or risks: an account name over 34 characters, or an app data folder whose real path is over 65 bytes, is refused at Install. Test nodes need a short app data folder (ARCH-REV-003 note 5, passed to API/E2E in the handoff). Nothing was run on a real VM.

