# Handoff: autobyteus-816 to architecture review

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-13
- Classification: **Architecture Design Complete**, SR-001; task_size `Medium`, architectural_risk `High`. Your Pass counts as the founder's design approval (his standing rule).
- Urgency: the founder's installed Lead Radar 1.1.0 and Proofline 0.2.2 vanished from his app list on beta.9, and there is no button to update them. He asked: "fix both applications". Please review promptly.

## The request

The Task text, in short:
- (1) a contract-7 Proofline, tested fresh and as an update from 0.2.2;
- (2) installed apps the node refuses stay visible as "Needs an update", on desktop and phone;
- (3) proof that Lead Radar 1.2.0 over a refused 1.1.0 keeps the data;
- (4) the next beta's notes say it.

Constraints: isolated nodes only, keys only from the test vault, no release without the founder's word.

## Where

- AutoByteus: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut`, branch `codex/autobyteus-816-installed-apps-contract-cut`, base `origin/personal` `fea66302fa`.
- Proofline: clone `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-proofline`, `main` `c61d41b`.
- Ticket folder: `…/autobyteus-816-installed-apps-contract-cut/tickets/in-progress/autobyteus-816-installed-apps-contract-cut/`

## Documents

- `requirements-doc.md`: approved within the direction. DEC-001 (contract policy) and DEC-006 (publication) are the founder's.
- `investigation-notes.md`: E-1..E-15.
- `design-spec.md`.
- `solution-revision-record.md`: SR-001.

## Design in brief

- **Server.** Catalog diagnostics gain `refusal` (from a typed manifest-parser error: older / newer contract, else invalid) and the manifest `name`. A new read, `listUnavailableApplications`, joins the diagnostics with the package records. It has the same access as `listApplications`; `detail` is owner-only.
- **Web.** The desktop Installed grid gains `ApplicationUnavailableCard`. Its Update button comes from the existing owner-only listing view and calls the existing update, which keeps the package id and so the data. The phone gains non-opening rows, and the empty state shows only when nothing is installed.
- **Unchanged.** The update rules are untouched; the catalog transition already keeps an invalid app's secrets.
- **Proofline.** SDK 0.1.2 → 0.4.1, contract 7, version 0.3.0. No feature change.
- **Proof.** Isolated nodes with a test listing (contract-6 node → install 1.1.0 / 0.2.2 → create data → switch the same data root to the new build), through the button and through the manual call, and also on unchanged beta.9.
