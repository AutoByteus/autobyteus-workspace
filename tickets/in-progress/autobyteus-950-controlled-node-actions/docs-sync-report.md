# Docs Sync Report — autobyteus-950

## Scope

- Ticket: `autobyteus-950-controlled-node-actions` — the Nodes page sorts and acts on nodes by control, not by the pairing record
- Trigger: validated package from the Code Reviewer (source review CRR-002 Pass, API/E2E API-REV-001 Pass, test-code review CRR-003 Pass)
- Classification: `task_size` Large, `architectural_risk` High, route Reviewed
- Bootstrap base reference: `origin/personal` `19397e0ec8`
- Integrated base reference used for docs sync: `origin/personal` `7dfee81983`, merged into the ticket branch as `2b93441f90`
- Post-integration verification reference: release/deployment report, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: implementation updated the glossary, the server module doc, the web settings doc and the design cases with the code. Delivery checked them on the integrated state, added one sentence to the settings doc, and renumbered this ticket's design case after the merge.
- Why this should live in long-lived project docs: "controlled" and "paired" are two separate things that the product had mixed up. A later change must not guess whose node it is from a pairing record again.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | New term; changed meaning of `own` / `teammate` | No change (updated by implementation) | "Peer record" wording and "Controlled node" match the code |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | New mutation `markPeerNodeOwn` | No change (updated by implementation) | Matches: only `relation` changes; `own` and pre-node-key records are answered unchanged |
| `autobyteus-web/docs/settings.md` | The Nodes page was rebuilt | Updated | One sentence added by delivery (below); the rest was rewritten by implementation and matches |
| `docs/design-cases.md` | New design case; merge conflict | Updated | Numbered 71 after the merge (autobyteus-69 took 70 on `origin/personal`) |
| `DESIGN.md` | Project design rules | No change | The change follows them; no new project-wide rule. The lesson is Case 71 |
| `TESTING.md` | Project testing rules | No change | No command or rule changed by this ticket. The stale Docker probe is older than the ticket (FU-009) |
| `RELEASE.md` | Release guide | No change | Nothing is released from this ticket |
| `autobyteus-web/docs/node_access_model.md`, privacy policy | Mention owner and access wording | No change | Still accurate for this change |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Addition (delivery) | Unpair: a node that does not answer cannot be told and keeps its own record of this one until the two are paired again | True and seen in journey J-07; the doc only said that the other node is told |
| `docs/design-cases.md` | Merge resolution (delivery) | Both "Case 70" entries kept; this ticket's is now Case 71 | Two tickets took the same number |
| `GLOSSARY.md`, `remote_collaboration.md`, `settings.md`, `design-cases.md` | Implementation | Terms, the owner-only correction, the rebuilt Nodes page, the design case | Made with the code |

`tickets/.../design-spec.md` (ticket document, not long-lived) names the design case by its new number.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Control and pairing are separate | The page sorts by control; a pair never gives control and does not say whose node it is | `requirements-doc.md`, `design-spec.md` | `GLOSSARY.md`, `autobyteus-web/docs/settings.md` |
| Correcting `teammate` to `own` | Only the owner's app can do it, on both nodes, while reading a listed paired node; no way back except a new pair | `design-spec.md` | `remote_collaboration.md`, `settings.md` |
| A record of how something began is not a statement of what it is | Read such a record as history; take the current fact from its owner | `design-spec.md` | `docs/design-cases.md` Case 71 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `RemoteCollaborationOfferToggle.vue` | The offer summary inside `NodeRowPairing.vue` / the Agents column | `settings.md`, "The offer" |
| `nodeChangeDialogStore.unpairDirect`, `connect` / `disconnect` dialogs | One `unpair` after the question under the row | `settings.md`, "Unpair" |
| Sorting by the pairing record ("someone else's node" for a `teammate` record) | Sorting by control; the Owner column in Paired nodes | `settings.md`, `GLOSSARY.md` |
| Icon actions for Open and Remove | Word actions on every controlled row | `settings.md`, "A row" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence, then finalization once the commit author address is settled (release/deployment report, "Escalation / Reroute")
- Notes: a search of the live docs found no mention of a removed part.
