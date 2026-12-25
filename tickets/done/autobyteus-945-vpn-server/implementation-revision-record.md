# Implementation Revision Record — autobyteus-945

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, pass | AR-015 | `Initial Baseline` | `SR-006`, `SR-007`, `ARCH-REV-003` | Program, phone apps and launcher built; the rest waits for autobyteus-834 |
| IR-002 | Solution Designer, `solution-revision-record.md`, SR-008 | None | `Requirement Gap` | `SR-008`, `ARCH-REV-003` | The finished parts go to code review; no code change |
| IR-003 | code reviewer, `code-review-report.md`, round 1 (`CRR-001`) | CR-945-01 to 04, AR-016 | `Local Fix` (01, 03, 04); `Design Impact`, answered by `SR-009` (02) | `SR-009`, `ARCH-REV-004`, `CRR-001` | The four findings fixed in the VPN program; back to code review as parts |
| IR-004 | Solution Designer, `solution-revision-record.md`, SR-011; code reviewer, `CRR-002` | None | `Initial Baseline` of the complete implementation | `SR-010`, `SR-011`, `ARCH-REV-004`, `CRR-002` | Complete; to the full code review |
| IR-005 | code reviewer, `code-review-report.md`, round 3 (`CRR-003`) | CR-945-05, CR-945-06 | `Local Fix` | `CRR-003` | Both fixed; to a targeted code review |
| IR-006 | architecture reviewer, `design-review-report.md`, `ARCH-REV-006` (the Windows addition) | None open (AR-017, AR-018 resolved in the design) | `Approved Addition` | `SR-012`, `SR-013`, `ARCH-REV-006`, `CRR-004` | Built; to code review of the change |
| IR-007 | code reviewer, `code-review-report.md`, `CRR-006` (failure origin of API/E2E round 1); architecture reviewer, `ARCH-REV-008` | CR-945-07, CR-945-08 (CR-945-09 and RG-1 through the design) | `Local Fix` and `Approved Design Change` | `SR-014`, `SR-015`, `SR-016`, `ARCH-REV-008`, `CRR-006`, `API-REV-001` | Both fixed, D-14 to D-16 built; to code review |

## Revision Entries

### IR-001 — The parts that do not need autobyteus-834

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, `ARCH-REV-003`
- Triggering finding IDs: `AR-015` (Low), fixed in the launcher
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation incomplete, blocked by the prerequisite autobyteus-834
- Related solution revision IDs: `SR-006` (design), `SR-007` (releases)
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation round
- Approved behavior or requirement IDs affected: UC-001 to UC-009, UC-011 (program); UC-005 (phone apps); UC-001,
  REQ-011, REQ-014 (launcher)
- Implementation delta: the VPN program; the launcher's `vpn` command; the one-tap flow of both phone apps
- Changed files or areas: `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: IMP-01 to IMP-14 pass, except the Android unit case that already fails on the base
  (`FU-003`)
- Next recipient or routing: Solution Designer (prerequisite)
- Remaining limitations or risks: no end-to-end path yet; the iPhone's interface read not run on a device; nothing run on
  Windows or Docker Desktop

### IR-002 — The finished parts go to code review while the ticket waits

- Triggering role, report path, and round: Solution Designer, `solution-revision-record.md`, `SR-008` (its answer to
  `IR-001`)
- Triggering finding IDs: `N/A`
- Classification: `Requirement Gap` (the prerequisite autobyteus-834 is still open)
- Prior authoritative result: `IR-001`, incomplete and blocked
- Current authoritative result: the same, with the built parts submitted for a review of parts
- Related solution revision IDs: `SR-008`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this revision is recorded: the route changes; the review is of parts and does not start API/E2E
- Approved behavior or requirement IDs affected: none changed
- Implementation delta: none; heads stay program `ac9a642`, launcher `df626dc18c`, phone apps `5ea971deba`
- Changed files or areas: `implementation-handoff.md` (what the review covers, route, the iPhone check)
- Local validation and result: nothing rerun; the code every check exercises is unchanged
- Next recipient or routing: `/code_reviewer`; its result and findings go to `/solution_designer`
- Remaining limitations or risks: as in `IR-001`

### IR-003 — The code review's four findings

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1 (`CRR-001`, Fail), passed on by
  the Solution Designer; architecture reviewer, `design-review-report.md`, round 4 (`ARCH-REV-004`, Pass on `SR-009`)
- Triggering finding IDs: `CR-945-01`, `CR-945-02`, `CR-945-03`, `CR-945-04`; `AR-016` (Low)
- Classification: `Local Fix` (CR-945-01, 03, 04); CR-945-02 was a `Design Impact`, answered by `SR-009`
- Prior authoritative result: `CRR-001` Fail on `IR-002`
- Current authoritative result: the four findings fixed in the program; implementation still incomplete (autobyteus-834)
- Related solution revision IDs: `SR-009`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`. API/E2E, delivery: `N/A`
- Why this revision is recorded: rework after a failed review of parts
- Approved behavior or requirement IDs affected: UC-003, UC-004, UC-008, UC-011; C1 `outsidePort`; C4; C8
- Implementation delta: program `db78824`. A port is proven only by a handshake made on it; the program's lookup clock is
  gone and an address that is not the saved one waits for the next report; a code made for another computer is refused;
  `tunnel` names the socket type. `data-contract.md` C8 has `AR-016`'s sentences
- Changed files or areas: `implementation-handoff.md`, "What This Review Covers"
- Local validation and result: IMP-01 to IMP-04 rerun and pass on `db78824`; IMP-15 (the review's probes) passes. The
  launcher's and the phone apps' checks are not rerun: their code is unchanged
- Next recipient or routing: `/code_reviewer`; its result and findings go to `/solution_designer`
- Remaining limitations or risks: the handoff's "Known Risks"; no end-to-end path yet

### IR-004 — The node, the extension package, the web app and the documents: the implementation is complete

- Triggering role, report path, and round: Solution Designer, `solution-revision-record.md`, `SR-011` (build on top of
  autobyteus-834's reviewed branch), and its later message that 834 is merged; `SR-010` (the name); code reviewer,
  `code-review-report.md`, `CRR-002` (Pass on the built parts)
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline` of the complete implementation (`IR-001` to `IR-003` were parts)
- Prior authoritative result: `CRR-002` Pass on parts; implementation incomplete
- Current authoritative result: implementation complete, ready for the full code review
- Related solution revision IDs: `SR-010`, `SR-011`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review revision IDs: `CRR-002`. API/E2E, delivery: `N/A`
- Why this revision is recorded: the remaining parts are built and joined with the earlier ones
- Approved behavior or requirement IDs affected: UC-001 to UC-009, UC-011; UC-010 preserved
- Implementation delta: node `f4f354a970`; extension package `209a359`, `1944a77`; web `1cf75c07f3`; name `b9ef193fca`;
  documents `8e612adc21`; two web defects found by joining the parts `4793cb8b97`; test catalogue of exempt routes
  `be639ce08d`; a module cycle removed `da27226b86`; `host()` test `1445659ae9`; merges `86c6d9d81a`, `15edf41b37`,
  extensions `feddd17`
- Changed files or areas: `implementation-handoff.md`, "What To Review, And From Which Base" and "Key Files Or Areas"
- Local validation and result: IMP-16 to IMP-24 pass; earlier results reused where the code is unchanged. Found by the
  checks and fixed: a pair request without an account, Connected phones staying empty, the exempt-route catalogue, a
  new module cycle
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: the handoff's "Known Risks"; no real phone, WireGuard app, router or domain

### IR-005 — The VPN tab says why when the VPN does not run, and recovers

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 3 (`CRR-003`, Fail, Local Fix)
- Triggering finding IDs: `CR-945-05` (High), `CR-945-06` (Low)
- Classification: `Local Fix`
- Prior authoritative result: `CRR-003` Fail on `IR-004`
- Current authoritative result: both findings fixed; back to code review
- Related solution revision IDs: `N/A`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review revision IDs: `CRR-003`. API/E2E, delivery: `N/A`
- Why this revision is recorded: rework after a failed full review
- Approved behavior or requirement IDs affected: UC-005, UC-002
- Implementation delta: workspace `57bf4ae5e5` (the tab and its store; one sentence in `private_network.md`);
  extensions `b878fef` (no `needsSetup` beside a start failure, after the review's suggestion; one retry waits at a time,
  a fault found while fixing)
- Changed files or areas: `implementation-handoff.md`, "This Round"
- Local validation and result: IMP-25 to IMP-27 pass
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: `FU-006` to `FU-008`; no real phone, WireGuard app, router or domain

### IR-006 — In the Windows app: Join, and no Start

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, `ARCH-REV-006` (Pass on
  `SR-012`, `SR-013`)
- Triggering finding IDs: `N/A` (`AR-017`, `AR-018` were resolved in the design)
- Classification: an approved addition to the requirements and design; not rework of a finding
- Prior authoritative result: `CRR-004` Pass on `IR-005`; API/E2E running on `cc20fff3ef`
- Current authoritative result: the addition built; to code review
- Related solution revision IDs: `SR-012`, `SR-013`
- Related architecture-review revision IDs: `ARCH-REV-005`, `ARCH-REV-006`
- Related code-review revision IDs: `CRR-004`. API/E2E, delivery: `N/A`
- Why this revision is recorded: new approved behavior after the implementation passed review
- Approved behavior or requirement IDs affected: REQ-017, AC-014, DEC-012; UC-002, UC-004, UC-005 on Windows
- Implementation delta: workspace `07d7736d79` (`host().inWindowsApp`; Phone Setup in `nat` shows the VPN above the WSL
  card and selects it after every load; documents), `873982349d` (the block takes the card's width); extensions
  `9e0ff5c` (the page's Windows state); program `69d9606` (`canStart`, `CANNOT_START`). Beyond the design's words: the
  block asks again while no phone can be added, in place of `IR-005`'s `recovering` flag
- Changed files or areas: `implementation-handoff.md`, "This Round" and "What To Review, And From Which Base"
- Local validation and result: IMP-28 to IMP-32 pass. Found by the render check and fixed: the block's width
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: no real Windows computer, WSL or phone; the WSL card's "only this PC" lead under the
  VPN block; `FU-009`, `FU-010`

### IR-007 — The two findings of the failed round, and the design's three answers

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, `CRR-006` (Fail, failure origin of
  API/E2E round 1), passed on by the Solution Designer; architecture reviewer, `design-review-report.md`, `ARCH-REV-008`
  (Pass on `SR-014`, `SR-015`), which asked for one code review round with the fixes
- Triggering finding IDs: `CR-945-07` (High, API-29), `CR-945-08` (High, API-31). `CR-945-09` and `RG-1` are answered by
  the design (D-14; D-15, D-16)
- Classification: `Local Fix` (CR-945-07, 08); an approved design change (D-14 to D-16)
- Prior authoritative result: `CRR-006` Fail on `IR-006`
- Current authoritative result: the two findings fixed and the three design items built; to code review
- Related solution revision IDs: `SR-014`, `SR-015`, `SR-016` (the contract version is checked before the merge)
- Related architecture-review revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: `CRR-006`. API/E2E: `API-REV-001`. Delivery: `N/A`
- Why this revision is recorded: rework after a failed round, with a design change in the same round
- Approved behavior or requirement IDs affected: UC-001, UC-005, UC-008; REQ-013, REQ-015, REQ-018; AC-012, AC-015 to
  AC-017; DEC-013 to DEC-015
- Implementation delta: workspace `2673c21adc` (an extension that is on counts as starting until tried; a start already
  tried is not repeated; `extension-starts.ts`), `3d4595432b` (one press, one code), `9040f2c0ea` (`--hostname`; the
  owner's guide); program `316b242` (`lastAnswered`, the order of addresses, `onMac`); extensions `209cd1f` (the Mac's
  sentences)
- Changed files or areas: `implementation-handoff.md`, "This Round" and "What To Review, And From Which Base"
- Local validation and result: IMP-33 to IMP-38 pass; one `computer-engine` case failed in the full extensions run under
  load and passes in its file alone (IMP-36; the known `FU-004`)
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: `--hostname` on no real Docker; PowerShell not run; no real Mac firewall, router,
  Windows computer or phone; a click on the VPN page in the instant it redraws can be lost (seen once, cause presumed)
