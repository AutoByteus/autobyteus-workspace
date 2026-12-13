# Round 2 · Apollo client ownership
## Document status
Approved SR-001 by Solution Designer within user direction, 2026-12-12, conversation “I’ve approved Round 2’s scope”. autobyteus-98 / module-dependency-r2-apollo. Requested by the user directly, Solution Designer, 2026-12-12. No normative supplement.
## Problem and desired outcome
Separate client access from setup without changing renderer behavior. Determine actual ownership before changing dependencies.

## Use cases
All normal supported unless marked edge. Paths and evidence in investigation-notes.md by UC. Maintainers need one ownership decision; renderer users must see no change.
| ID | Actor/trigger and current supported outcome | Status and desired outcome | Error/refusal and basis |
|---|---|---|---|
| UC-001 | Operational: contributor inspects or imports access to the current GraphQL client. Today it depends on setup just for the field name. | Changed: access needs the binding contract, not setup or transport implementation. | Reject disguised or replaced cycles. User Round 2, prior FU-001, measured graph. |
| UC-002 | System: start browser, desktop renderer or phone; bind the client for this app. Later accesses return that very client, not one from a different app. | Refactored; same as current. | Contract edge: absent binding on a present app fails explicitly; no fallback. Prior 294 CR-001, rank 2, reader guard, Nuxt startup. |
| UC-003 | User: list Runs (desktop and paired phone), read or change Projects on desktop. Use the bound client with current node and credentials and the same result/cache rules. | Passing through; same as current. | Preserve no stale cross-window selection, existing readiness and request failures. Projects docs, MSP-01, store actions. |
| UC-004 | System: operation fails. Preserve existing GraphQL/network reporting and handling of a remote desktop needing connection. | Passing through; same as current. | Supported explicit edge: invalid credential follows existing rate-limited recheck policy, missing one does not; no raw 401 for owner desktop case. Embedded/browser/phone handling distinct. Settings docs and plugin spec. |

Rejected: simultaneous app switching in one window, invoking before startup as a supported user flow, binding a second client on failure or supporting historical compatibility slots. Isolation and unbound tests are contract checks, not new user features.

## Scope Guardrail
- In scope: UC-001 and UC-002 only, one web Apollo binding responsibility plus focused proof.
- Preserve UC-002–004, including typed access, app lifetime, startup order, error text and transport. Zero external or stored data changes or loss. No UI/UX work or normative supplements.
- Outside: other cycles, node selection and credential policies, GraphQL schema/operations, mobile pairing, network or cache redesign, new singleton, store or caller rewrites, other-node clients, shared test setup, gate/rule edits, builds/config changes, release/deployment. No running user nodes (especially 8001) or real data.
- Non-goals: eliminate all longer cycles, claim runtime speedup, satisfy a file-count quota or create a generic shared area. Prerequisites: none.
- Review authority: blockers trace to a UC/REQ/AC here. Product or policy expansion is a Requirement Gap requiring explicit user direction and renewed approval; adjacent improvements are follow-ups, not corrections.

## Requirements, traceability and acceptance
All mandatory. No uncertain technology; feasibility in measured graph, earlier cut model and existing Nuxt/Apollo paths. TESTING.md applies.
| Requirement and use cases | Criterion and trigger → observable result | Verification intent |
|---|---|---|
| REQ-001 UC-001: remove the accidental setup dependency with one owner of binding identity. | AC-001: compare clean commits. Reader cannot reach plugin through explicit local imports, one typed field definition, no duplicate literal in production, no bypass. Web plugins ↔ utils gone at D1/2/3 with no new pairs. | Repeat diagnostic and inspect diff, run mandatory ticket then integrated comparison, disposition warnings. Expect web 12/73/82 → 11/72/81 on pin; if base changes reconcile by identity, not quota. |
| REQ-002 UC-002: retain exactly one typed bound client per app; access never silently creates, replaces or shares it. | AC-002: real registration then repeated real access returns identical object; separate apps do not inherit each other's client. Present but unbound throws the current explicit diagnostic. | Focused isolated app/reader checks bypassing getter doubles, typechecks; don't change production for tests. |
| REQ-003 UC-002–004: preserve startup, current endpoint and authorization per operation, query/mutation behavior, error and refusal handling. | AC-003: startup to working Runs data on desktop renderer and production phone, current query/mutation and failure behavior unchanged including UC-004 distinctions. | Real stack via probe-owned desktop browser + phone (MSP-01 within whole mobile-shell), plugin errors and controlled operation checks, existing store tests and whole Nuxt suite; inspect no transport, store or policy edits. No shell change or paid provider needed. |

## Decisions, readiness and design input
- DEC-001 (user, decided): “Let's go with the next round round two yes” in response to Apollo recommendation authorizes the next single refactor, not later rounds or release. No transfer of Round 1's specific push/CI approval.
- DEC-002 (Solution Designer, decided): dependency appears once at each depth for the same reason. Fix ownership of that name, do not redesign client lifetime or unrelated file cycles. A folder count alone would miss a hidden dependency; require actual reader isolation. Standard mocks skip the binding so require real access proof.
- No unresolved scope, feasibility, cost or Product decisions. Architecture to check ownership of the field and type, placement relative to Nuxt auto-discovery, app isolation, real getter proof despite test doubles. Content ready for approval.
- Ready for design: yes. All UC, REQ and AC above approved unchanged in scope under DEC-001/002, Task reread identical. No supplements or blockers.
- DEC-003 (user, 2026-12-13): “yes” after DR-002 refresh/retest to “Ready to finalize into `personal` whenever you approve.” Authorizes finalizing Round 2 including merge and push to origin/personal after required checks, no release or deployment. See round-2-finalization-approval.md.
