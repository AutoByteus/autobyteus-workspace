# Implementation Revision Record — autobyteus-951: connecting a phone over AutoByteus VPN

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A | `Initial Baseline` | `SR-007`, `ARCH-REV-003` | Ready for code review |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail) | CR-951-01, CR-951-02 | `Local Fix` | `SR-007`, `ARCH-REV-003`, `CRR-001` | Fixed; back to code review |
| IR-003 | Code Reviewer, `api-e2e-test-review-report.md`, CRR-003 (Fail) | CR-951-03 | `Local Fix` | `SR-007`, `ARCH-REV-003`, `CRR-003`, `API-REV-001` | Both bases merged, version 9; back to code review |

## Revision Entries

### IR-001 — The design built in the three repositories

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md` in this folder, ARCH-REV-003 (10/10, no open finding)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented, implementation checks IMP-01 to IMP-10 pass; `Large` / `High` confirmed
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-008 (UC-009 preserved); AC-001 to AC-008, AC-010
- Implementation delta:
  - VPN program `00d00b5`
  - Extension 1.1.0 `59f9159`
  - AutoByteus: node `e88aea7451`, web `861c7e6440`, Android `a3178704d1`, iPhone `43070e0317`, documents `1623e3391a`; baseline test fix `1b5268f539`
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: see `implementation-handoff.md`, "Checks Run"; all pass
- Next recipient or routing: Code Review (Large / High)
- Remaining limitations or risks: program checksums are placeholders in the extension until `vpn-v0.2.0` exists (strict pin test to restore); `origin/personal` moved and is not merged; no camera scan, no iPhone joined run, no phone app 1.5.20 check

### IR-002 — "Change the port" in a phone's panel, and the removed-phone test

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` in this folder, CRR-001 (Fail, `Local Fix`, 9.7/10)
- Triggering finding IDs: CR-951-01 (High), CR-951-02 (Low)
- Classification: `Local Fix`
- Prior authoritative result: IR-001, ready for code review
- Current authoritative result: both findings fixed; `Large` / `High` unchanged
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: source review found that the press closed the phone's panel and showed no form while the page reported a problem
- Approved behavior or requirement IDs affected: UC-005, REQ-006 (AC-006)
- Implementation delta: the panel's port link has its own id and action (`changePhonePort`), which opens the form in the panel whatever the page reports; `changePort` (note and "port in use" box) is the released page's line again. On another network neither form nor link is offered in the panel (saving there would make that network the computer's home). The removed-phone steps of the Phone Setup case now set the case up and assert it
- Changed files or areas: extension only, `a2e9622`: `ui/page.js`, `ui/phone.js`, `tests/private-network-autobyteus.test.mjs`
- Local validation and result: IMP-11 (red before, `npm test` 252 pass 1 skipped, pack, gitleaks, rendered), IMP-02 rerun; pass
- Next recipient or routing: Code Review (Large / High), a short look at the two findings
- Remaining limitations or risks: under `domainRefused` the program refuses the save (the refusal shows under the form); that sentence was not rendered; limits of IR-001 stand

### IR-003 — The base took contract version 8: this ticket's part is version 9

- Triggering role, report path, and round: `/code_reviewer`, `api-e2e-test-review-report.md` in this folder, CRR-003 (`Fail`, `Local Fix`, one finding), after API/E2E round 1 passed
- Triggering finding IDs: CR-951-03 (High)
- Classification: `Local Fix`
- Prior authoritative result: IR-002, passed source review (CRR-002) and API/E2E round 1 (API-REV-001)
- Current authoritative result: fixed; `Large` / `High` unchanged
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-002`, `CRR-003`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: `personal` gave version 8 another meaning (an extension's own tools and skills) and published it in 1.5.21-beta.13, which would have installed AutoByteus VPN 1.1.0 and failed at "Add a phone"
- Approved behavior or requirement IDs affected: D-6 ("Needs a newer AutoByteus"), UC-001, UC-006; design Change Sequence, release order step 2
- Implementation delta:
  - AutoByteus `1b482c607b`: merge of `origin/personal` `422c4228d3`; supported versions 1 to 9; `PHONE_STATE_CONTRACT_VERSION` 9 (versions 6 to 8 answer `onNetwork`); comments, tests and documents renumbered; the base's version 8 text kept as it is
  - Conflicts: the extensions store keeps this ticket's `bind()` in `refresh()`, and the base's `readList()` now only calls `refresh()`; the other five conflicts keep both sides' text or cases
  - Extension: merge of `main` `8c817ef` (`8393c80`), then `1689baa`: `contractVersion` 9, headers and README, and a named test that the package is not one a reader of 1 to 8 takes
- Changed files or areas: the files above; no change to the program or the phone apps
- Local validation and result: IMP-12 (whole-tree checks), IMP-13 (tests where the two sides meet), IMP-14 (beta.13's extension manager refuses Install and Update of the packed package and keeps 1.0.0), IMP-15 (merged node, repacked extension and program joined); all pass. Rerun plan in `implementation-handoff.md`
- Next recipient or routing: Code Review (the merge and the number), then API/E2E for what the rerun plan reaches
- Remaining limitations or risks: IMP-15 used no phone, so no listed phone's state was read in a joined run at version 9 (the entry's form is unchanged since IMP-09); IMP-14 ran beta.13's extension manager, not its app; the limits of IR-001 and IR-002 stand
