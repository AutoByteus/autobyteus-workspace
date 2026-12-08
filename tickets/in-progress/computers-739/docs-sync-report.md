# Docs Sync Report: Computers (autobyteus-739)

## Scope

- Ticket: autobyteus-739, `task_size` Large, `architectural_risk` High, reviewed route.
- Trigger: delivery round 2, after CRR-005 Pass.
- Bootstrap base reference: `origin/personal` `7bba46634d`.
- Integrated base reference used for docs sync: `origin/personal` `74c8df2408` (merge `3a662cec26`).
- Post-integration verification reference: implementation IR-002/IR-003 (IMP-16..19), API-REV-002, CRR-004/005.

## Why Docs Were Updated

- Summary: the implementation had already brought the long-lived docs in line. Delivery corrected the ticket's own
  design and data contract where the built behavior differs (the code review's Docs-Impact lines).
- Why this should live in long-lived project docs: N/A for delivery's lines; they are ticket records.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/computers.md` | The feature's module doc | No change | Tools, creation, use and idle removal, routes and close codes, upgrade: complete and current |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Hand-resolved in the base merge | No change | Holds 736's routed provider and 739's `computer` mark (reviewed in CRR-004) |
| `GLOSSARY.md` and the other server, web and phone docs the ticket changed | Rename and the Computers tab | No change | Search for old tool names, `mobile-safe`, the old setting and `sandboxes.md` outside tickets: only history and the one test that refuses `lifetimeMinutes` |
| `TESTING.md` | Computers section | No change | Updated by implementation |
| `DESIGN.md` | Project principles | No change | No principle changed; no sandbox name of our meaning |
| `RELEASE.md` | Finalization and release rules | No change | The system level check and the build-only runs it names apply as written |

Not changed: code comments in the Android and iOS shells still say "VNC Viewer" for the page's full-screen control.
No user sees them.

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `design-spec.md` | Correction | Migration Plan: the frozen reader files' names; the release records the migration ID; `sbx_*` folders also trigger the `containers` item. Stale `remote.ts` line numbers removed | Review C-05, C-06, C-07, AR-006 |
| `data-contract.md` | Correction | §1.1: MCP results leave out empty fields (`node` when null, empty `teams`); §8 is no longer marked draft | Review C-11; AC-012, the statement matches the built behavior |
| `implementation-handoff.md` | None | The idle sweep line (C-01) was already corrected by implementation | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| None by delivery | The implementation promoted it | — | `computers.md`, `GLOSSARY.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Sandbox tools, `sandboxes.md`, `AUTOBYTEUS_SANDBOX_IMAGE` | Computer tools, `computers.md`, `AUTOBYTEUS_COMPUTER_NODE_IMAGE` | `computers.md` (Upgrade from sandboxes) |
| `AUTOBYTEUS_NODE_PROFILE=mobile-safe` | `CHROMIUM_NO_SANDBOX=1` | browser-docker `README.md`; `computers.md` |
| VNC Viewer tab | Computers tab | `autobyteus-web/docs/terminal.md`, `workspace_layout.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: push the ticket branch and run the build-only release runs. The merge waits for DEC-008.
- Notes: the base image pin (after publishing) changes `system-level.json` and `Dockerfile.monorepo`; the docs
  already describe the pin generically, so no further doc change is expected.
