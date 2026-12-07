# Implementation Revision Record — autobyteus-749

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package after ARCH-REV-004 and ARCH-REV-005 (Pass) | N/A | `Initial Baseline` | SR-001…SR-009, ARCH-REV-004, ARCH-REV-005 | Implemented; handed to code review |

## Revision Entries

### IR-001 — Header controls in the navigation, the screen's Full screen, outside links, owner-only application actions

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (through SR-009); architecture review `design-review-report.md` ARCH-REV-004 (Pass) and ARCH-REV-005 (Pass, SR-009).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the implementation described in `implementation-handoff.md`.
- Related solution revision IDs: SR-001…SR-009.
- Related architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation round.
- Approved behavior or requirement IDs affected: REQ-001…REQ-008; BEH-001…BEH-004; AC-001…AC-007.
- Implementation delta:
  - Web: AutoByteus's bar and floating control removed; the controls are a ⋯ menu on the shown application's running row and on its strip tile (`ApplicationControlsMenu.vue`, `useApplicationControls.ts`); the side panel, menu-open state and Full screen moved into `applicationHostStore`; Full screen is the document's own full screen (`applicationFullScreen.ts`) with the desktop's 3 s Esc note; the couldn't-start card offers Configure and Try again.
  - Links: contract event L (`autobyteus.application.ui.open-link`); the frontend SDK's link router and `openExternalLink`; the iframe host accepts L from its own page; the opener (`applicationExternalLinkOpener.ts`) applies the Link Opening Rules in `applicationLinksStore`; AutoByteus's box (`ApplicationLinkConfirm.vue`); the Links section in Configure; Electron `application-page:open-url`.
  - Server: link trust T (table, store, service, `GET`/`PUT /rest/applications/:id/link-settings`), forgotten when a package removal commits; owner-only application actions (REQ-008) in `node-route-permissions.ts`; NA-7 and NAS-63 in the node access model.
  - Docs: `applications.md`, `application-bundle-iframe-contract.md`, `custom-application-development.md`, `electron_packaging.md`, `GLOSSARY.md`.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Commits: `1619dc6c7c` (implementation), `e72c3b13b4` (ticket folder), `0fab85e3af` (three older server route tests
  pass `linkSettings`).
- Local validation and result: see `implementation-handoff.md`, Checks Run (IMP-01…IMP-11): unit, contract, SDK, Electron,
  web typecheck and guards pass on `1619dc6c7c`; the server typecheck gate passes on `0fab85e3af` (IMP-08, after its first
  run caught the two route tests); the native-input harness (IMP-10) shows a click's activation stays consumed after
  `window.open`. The browser probe run 3 (IMP-09) did not start: the load stayed 63–162.
- Next recipient or routing: Code Reviewer (Medium / High).
- Remaining limitations or risks: the browser probe HL-05…HL-12 was not rendered (load); the packaged desktop probe was not run (Checks Run, Not run); the 732 durable probe `application-full-mode-probe.mjs` still expects the removed bar (left to API/E2E).
