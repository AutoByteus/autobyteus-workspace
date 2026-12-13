# Docs sync · autobyteus-98 / module-dependency-r2-apollo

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
