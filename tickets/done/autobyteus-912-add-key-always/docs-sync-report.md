# Docs Sync Report — autobyteus-912: "Add key" is always there

## Scope

- Ticket: autobyteus-912. `task_size` Small, `architectural_risk` Low, direct route (architecture, source and test review: Not Applicable).
- Trigger: API/E2E `API-REV-001` Pass, 97%.
- Bootstrap base reference: `origin/personal` `29e970cd9c`.
- Integrated base reference used for docs sync: `origin/personal` `c0dde70420`, merged at `5e48b37b2b`.
- Post-integration verification reference: `evidence/delivery/DEL-01-gates.log`.

## Why Docs Were Updated

- Summary: the web settings guide said how to add a key, but not that **Add key** is now always there where keys may be added, nor that several rows can be open at once.
- Why it belongs in the long-lived doc: it is what the user sees on the page, and later changes to the Key Vault have to keep it. It replaces part of rule 2 of the `vault-settings-779` page design, which is recorded only in ticket and design records.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Describes Settings → Key Vault | Updated | "API keys" bullet |
| `autobyteus-server-ts/docs/modules/secret_management.md` | Keyring rules: first key in use, Use, Remove, unique labels | No change | Server behavior is unchanged |
| `autobyteus-server-ts/README.md`, `GLOSSARY.md` | Mention Key Vault and keyrings | No change | No statement about the button or the rows; no new term |
| `DESIGN.md` | Project design rules | No change | View state only |
| `RELEASE.md` | Release guide | No change | No release; no new step |
| `TESTING.md` | Testing guideline; the implementation handoff recorded a rule conflict | Needs follow-up | Proposed fix below; not changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Behavior | **Add key** is there wherever this node may add keys, also before the first one, with an open row named **Default**; each click opens one more row; rows are saved or cancelled on their own; Remove leaves open rows; leaving the provider drops unsaved ones | The page changed (REQ-001, REQ-002) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Open rows | Several rows, each independent; a list without keys always has one | `requirements-doc.md` (UC-001 to UC-005), `design-spec.md` | `autobyteus-web/docs/settings.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The separate "no key" branch and the `adding` flag in `VaultKeyList.vue` | One list of open rows | The component itself; no doc named them |

## Proposed Guide Fix (not applied)

`TESTING.md` rule 9 ("Fix every failure you hit; find its cause first") tells a ticket to fix a small local failure it did not cause, in the same branch. The founder's direction of 2026-12-22, which this ticket followed (SR-004), is that a failure already on the base is recorded as a follow-up and not pulled into the ticket. Suggested change: rule 9 covers failures the ticket's change causes; a failure that is also on the base gets one follow-up row with its evidence, and is a prerequisite only when it blocks the ticket's own goal. The rule is the project's and this ticket is not about it, so it needs the founder's yes.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification record, finalization into `personal`.
- Notes: None.
