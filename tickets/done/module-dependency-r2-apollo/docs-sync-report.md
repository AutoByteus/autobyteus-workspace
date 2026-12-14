# Docs sync · autobyteus-98 / module-dependency-r2-apollo

## DR-003 · 2026-12-13 UTC · Docs synchronized

[DEC-003 / SR-005](round-2-finalization-approval.md) authorizes finalization. Small / Low, direct path with requested independent architecture and implementation reviews. Rechecked the four product/test files on 43810e2e29 against f625bc712c and confirmed unchanged origin/personal 147b717d2a. Promoted the ownership note below to [Frontend Client](../../../autobyteus-web/ARCHITECTURE.md#1-frontend-client). It names the typed field owner, the only installer, and the per-app reader. No remaining instruction to import the key from the plugin. No change to public APIs, app setup, user instructions or project rules in DESIGN.md, TESTING.md or RELEASE.md. The unrelated backend description is [FU-005](follow-ups.md), not a change to this design.

---

## Previous local assessment · DR-002 · 2026-12-13 UTC · Local refresh

Checked 43810e2e29 on 147b717d2a against the previous assessment, [coverage map](delivery-coverage-investigation.md) and [fresh evidence](evidence/DR-002-integration.log). No new long-lived docs impact. The product and focused spec remain byte-identical to DR-001. Incoming applications, settings, credential checks and stream consumers still use the same per-app field and operation-time access. The earlier proposed ownership paragraph remains accurate. The new base's TESTING.md requires a pre-run impact assessment; it was followed without changing rules. DESIGN.md, RELEASE.md and the frontend architecture map have not changed. No user-facing migration, API or release-note change. No edits to standing docs under the local refresh-only decision. FU-005 remains separate.

---

## Previous local assessment · DR-001 (historical)

DR-001 · 2026-12-12 · Small / Low. Direct route, plus requested independent architecture and implementation reviews; post-validation test review not required. Local verification only, pending the Round 2 repository decision.

## Scope and finding

API-REV-002 on the ef4ec629c4 base, refreshed to 441b6f8666 in 59bce494f6. Checked the integrated source, design DS-1–4, implementation handoff, CRR-001/002, and [delivery evidence](evidence/DR-001-integration.log) before recording this assessment.

| Long-lived document | Result | Reason |
| --- | --- | --- |
| DESIGN.md | No change | One dependency direction corrected using existing ownership and removal rules, not a new design rule. |
| TESTING.md | No change | Existing rerun-by-impact and strict integration commands apply. SR-004 is a ticket constraint. FU-001/002 are separate issues, not authority to change policy. |
| RELEASE.md | No change | Existing personal integration and no-release default apply. No packaging or publication path changed. |
| autobyteus-web/docs/projects.md, docs/settings.md | No change | No feature, cache, user instruction, node selection, credential response or direct-node client change. |
| autobyteus-web/ARCHITECTURE.md · Frontend Client | Local review complete; short ownership note proposed below | No previous key path to correct. Document how callers avoid startup imports. Separate documentation issue FU-005 is not part of this change. |

## Durable ownership and removed paths

The setup plugin no longer defines or exports the binding key or NuxtAppLike. The string endpoint arm used only by tests is gone; a callback resolves the endpoint per operation. The key and optional NuxtApp field type now have one owner with no client or runtime imports. Neither current-app access nor error policy changed.

Suggested insertion under Frontend Client on resumption, based on design-spec.md and the actual integrated files:

> **GraphQL for the current app:** `plugins/30.apollo.client.ts` creates and registers the Apollo client on each Nuxt app. Callers use `getApolloClient()` from `utils/apolloClient.ts`, which reads the current app and throws if no client was bound. The plugin and reader both import the typed field key from `utils/apollo/clientBinding.ts`. Importing the reader does not import startup code or create a client.

No non-ticket edits while restricted to local verification. No change needed to user-facing docs or release notes. The recommendation is not a request for a new product decision.