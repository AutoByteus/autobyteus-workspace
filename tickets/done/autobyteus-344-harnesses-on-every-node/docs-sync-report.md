# Docs Sync Report

## Scope

- Ticket: `autobyteus-344-harnesses-on-every-node`: agent runtimes installed and updated on every image node. `task_size` `Large`, `architectural_risk` `High`, reviewed route (ARCH-REV-002, CRR-002/CRR-004, API-REV-003, CRR-005).
- Trigger: code reviewer handoff after the post-API/E2E test-code review CRR-005 (Pass).
- Bootstrap base reference: `origin/personal` `76002e753d`.
- Integrated base reference used for docs sync: `origin/personal` `2bd95c6998`, merged as `94f3d8bbbc`.
- Post-integration verification reference: `release-deployment-report.md`, rerun plan (cheap gates and the desktop build-only run on `94f3d8bbbc`).

## Why Docs Were Updated

- Summary: implementation updated the long-lived docs for node installs in `0aa8dca914` and `6405ebe65a` (CR-002); API/E2E's `fbcb691ea7` updated `TEST-CATALOG.md`. Delivery checked each against the final code and the merged base; no further change is needed.
- Why this should live in long-lived project docs: node installs change how every image node gets, updates and rolls back its agent runtimes, and what the Agent Runtimes page shows.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Node Installs section (store, shims, private Node, previous/skipped, updates) | No change | Matches `agent-runtime-installs/*`, `agent-runtime-status-service.ts` |
| `autobyteus-server-ts/docs/modules/update_notifications.md` | Automatic runtime updates on image nodes | No change | Matches `update-automation-settings-service.ts`, `settings.ts` |
| `autobyteus-server-ts/docs/modules/computers.md` | Temporary vs kept computers | No change | Matches `computer-temporary.ts`, `computer-container-spec.ts` |
| `autobyteus-server-ts/docs/modules/deepseek_harness_runtime.md` | dsh in the image and through the store | No change | User installs vs node installs stated separately; accurate |
| `autobyteus-server-ts/docker/README.md` | Image content, launcher workspace volume, revision notice | No change | Matches `Dockerfile.monorepo`, `autobyteus-docker.*` |
| `autobyteus-web/docs/settings.md` | Agent Runtimes page on image nodes | No change | Matches the rendered page (API-04b) |
| `GLOSSARY.md`, `TEST-CATALOG.md` | New terms; new test folders | No change | `pnpm check:test-catalog` OK on the merged state |
| `autobyteus-web/docs/electron_packaging.md` (changed by the base, autobyteus-840) | Windows Linux layer | No change | Describes no agent runtime; this ticket's installs live under the server's data folder, which the layer change does not move |
| `DESIGN.md` | Project design rules | No change | No rule changed by this ticket |
| `TESTING.md` | Testing guideline | No change | Gated suites document gate and command in their file header (TESTING.md "Gated runtime suites"); the new container suite does |
| `RELEASE.md` | Release guide | No change | Image content below the system-part marker; `check-system-level` passes (API-01); no release step changed |

## Docs Updated

None by delivery. Implementation's updates (listed above) are accurate.

## Durable Design / Runtime Knowledge Promoted

Already promoted by implementation: node installs (`agent_runtimes.md`), automatic runtime updates (`update_notifications.md`), computers (`computers.md`), image and launcher (`docker/README.md`), terms (`GLOSSARY.md`).

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Updates by the vendor's global command on image nodes (`/usr/lib/node_modules`, unwritable for `vncuser`) | The node's own store under `<data>/agent-runtimes` with shims and a private Node | `agent_runtimes.md` (Node Installs) |
| `<node>-workspace` volume for new launcher nodes | No workspace volume for new nodes; existing nodes keep theirs | `docker/README.md` |

## No-Impact Decision

- Docs impact: implementation's updates cover it; delivery adds none.
- Rationale: see the table. The merged base changed only Windows-layer, desktop-updater, chat-menu and devkit docs, none of which describe this ticket's behavior.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization on `personal` (no release).
