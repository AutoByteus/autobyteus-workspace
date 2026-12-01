# Docs Sync Report — autobyteus-675 (one Model Routing switch)

## Scope

- Ticket: `one-model-routing-switch` (Project Task autobyteus-675, absorbs autobyteus-667)
- Trigger: API/E2E API-REV-001 Pass on the direct route (Medium / Low)
- Bootstrap base reference: `origin/personal` @ `1131b41003`
- Integrated base reference used for docs sync: `origin/personal` @ `1131b41003` (not advanced; the branch was already current)
- Post-integration verification reference: no new base commits, so none is required (RELEASE.md "delivery audits; it does not redo"); a delivery smoke rerun is in `evidence/delivery/DEL-01-usage-limit-e2e-rerun.log`

## Why Docs Were Updated

- Summary: the implementation updated the docs this change affects, and delivery checked them against the final code:
  - `GLOSSARY.md`: Model Routing is the one switch for automatic runtime choices, in two situations; new term "Switch request".
  - `model_routing.md`: the one switch and its only reader, the removal of `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` with no migration, the exhausted-default skip and the switch only while on, the router's "Switch requests" section and `submit_runtime_switch` in its tools, the mutation list.
  - `run_events.md`: the detector publishes and the listener switches only while Model Routing is on.
  - `autobyteus-web/docs/settings.md`: the page has one switch with an on/off description; the usage-limit switch row is gone.
  - Delivery added the API/E2E round's new cases to the two test listings: UL-15 (a stored old key is read by nothing) and the gated live UL-16 with its gate variables.
- Why this should live in long-lived project docs: the switch now decides every automatic runtime choice, and "off" means the behavior before autobyteus-646. Later Model Routing work (autobyteus-314, autobyteus-683) builds on that rule.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/model_routing.md` | Owns the switch, the router and its tools | Updated | Implementation's text matches `model-routing-settings.ts`, `run-events-composition.ts`, `collaborator-launch-resolver.ts`, the template. Delivery added UL-15 and UL-16 to Tests |
| `autobyteus-server-ts/docs/modules/run_events.md` | Detector and switch listener | Updated | Implementation's gate text checked. Delivery changed the built-server E2E listing from UL-01…UL-14 to UL-01…UL-15 plus the gated UL-16 |
| `autobyteus-web/docs/settings.md` | Settings → Model Routing | No change by delivery | Header and the removed row match `ModelRoutingSetup.vue` and the MRD-01 screenshot |
| `GLOSSARY.md` | Model Routing vocabulary | No change by delivery | "Model Routing" and "Switch request" match the code and the template |
| `autobyteus-server-ts/docs/modules/agent_memory.md`, `launch-fallback-ports.ts` comments, `SystemTaskNotificationSegment.vue` comment | They name "the usage-limit switch" | No change | They mean the switching mechanism (still present while on), not the removed setting |
| `DESIGN.md` | Project document | No change | No rule about these settings; the clean cut follows its rule 9 |
| `TESTING.md` | Project document | Needs follow-up (FU-002) | "Clean environment elsewhere" allows unsetting only `AUTOBYTEUS_*`; API-04's incident shows a built server then inherits `DATABASE_URL`. It is a rule in API/E2E's document and outside this ticket: proposed fix in FU-002 |
| `RELEASE.md` | Project document | No change | Nothing release-specific changed |
| Demo operation list (`autobyteus-web/demo/graphql/unreachable-operations.json`, autobyteus-670) | Named the removed mutation | Updated by the implementation | Entry removed; API-06 shows the demo answers all 266 compiled operations |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/run_events.md` | Tests | UL-15 and the gated UL-16 (`RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1`, `AUTOBYTEUS_TEST_VAULT`) in the built-server E2E listing; the stored old key kept in the node's `.env` for every case | API/E2E added them (`b95d82451a`) |
| `autobyteus-server-ts/docs/modules/model_routing.md` | Tests | UL-15 and UL-16 in the E2E listing | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One switch | `readModelRoutingEnabled` is the only reader; off = before autobyteus-646 | design-spec § Data Contract, Ownership | `model_routing.md`, `run_events.md`, `GLOSSARY.md` (implementation) |
| Router's switch requests | the template's "Switch requests" section and `submit_runtime_switch` | design-spec (DEC-005 text) | `model_routing.md`, the template itself |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED`, `readUsageLimitSwitchEnabled`, `setUsageLimitSwitchEnabled`, status field `usageLimitSwitchEnabled`, the page's "Switch runtime when a usage limit is reached" row | `AUTOBYTEUS_MODEL_ROUTING_ENABLED` alone | `model_routing.md` § Settings (removal, no migration, listed as a custom setting), `settings.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive, finalize on `personal`, no release.
- Notes: FU-002 recorded (`follow-ups.md`).
