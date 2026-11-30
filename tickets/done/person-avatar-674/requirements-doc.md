# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-001
- Requested by: `/project_task_manager` for the founder (2026-11-30)
- Approved by: Solution Designer within the direction; the founder is told where the picture lives in one line before the build (this conversation, 2026-11-30).

## Scope Guardrail

- **In scope:**
  - the person's own picture on a node: set, change and remove it on the desktop;
  - it shows beside the person's own messages ("You") on desktop and phone, in agent, Team and Org runs of that node;
  - the default when none is set.
- **Out of scope:**
  - a display name (not asked);
  - a phone upload;
  - syncing the picture across nodes;
  - a structured marker for messages from another node's owner (FU-001);
  - any release.
- **Preserved:**
  - agent, team and org avatars (669);
  - the "You" label;
  - transcripts, agent inputs and work journals unchanged;
  - access rules (owner and phone; a peer gets 403).

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | The person's picture belongs to the **node**. Each node has at most one. The desktop window bound to a node and the phone paired with it show that node's picture | DEC-001 |
| REQ-002 | On the desktop, Settings → **Profile** (a new section, first in the list) shows the picture with Upload, Change and Remove. Remove returns to the default. Image types as for agent pictures (PNG, JPEG, WebP) | Task; DEC-002 |
| REQ-003 | Beside every "You" message of a run on this node (agent, Team, Org; live and stored), desktop and phone show the picture. With none set, or when it fails to load, today's person icon shows | Task |
| REQ-004 | A run on another node (a peer run seen from here) shows the default icon on its "You" rows: this node cannot vouch for or serve that node's picture | DEC-003 |
| REQ-005 | Privacy: the picture and its address never reach a model provider, an agent's input or context, a run transcript or a work journal. It is served only through the node's own authenticated route (owner and phone; a peer gets 403); the phone sends the credential in a header, never in the address | Task |
| REQ-006 | The docs say where the picture lives and how to set it | Task |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | Desktop: upload a synthetic picture in Settings → Profile; reload; change it; remove it. The node stores the picture's address, then nothing | Web spec; built-server E2E (GraphQL round trip, file persisted) |
| AC-002 | 003 | Desktop 1440×900 and the phone page 390×844, a real node: an agent run, a Team member and a stored run each show the picture on "You" rows. Remove it and the person icon shows. A broken address shows the icon | Probe screenshots (synthetic picture only) |
| AC-003 | 004 | A peer run's "You" rows show the icon | Web spec |
| AC-004 | 005 | A turn after the picture is set: the agent input, the provider request (the fake provider's received payload), the stored trace and the work journal hold no avatar address. A peer credential gets 403 on the picture's address. The phone's request carries `Authorization`, with no key in the address | Server specs; probe network log |
| AC-005 | Preserved | 669's avatar specs and the demo coverage pass; the new operations are answered or listed | Suites; demo build |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Where the picture lives | The phone reaches a node, not the desktop app, so a desktop-only picture would never show on the phone. **Per node**, held by the node, set once on each of the founder's nodes. Syncing across nodes is not asked | Solution Designer | Decided; founder told |
| DEC-002 | Where it is set | The desktop has Settings; the phone has none, and the founder asked nothing for it. **A Profile section in desktop Settings.** No phone upload (as 669) | Solution Designer | Decided |
| DEC-003 | Another node's runs | Its "You" may be another person, and its picture is that node's. **Default icon** (as 669 DEC-006 for peer rows) | Solution Designer | Decided |
| DEC-004 | Display name | Not asked; "You" is right on one's own node. **None** | Solution Designer | Decided |
| DEC-005 | A message another node's owner posts here | It is stored as an ordinary user message with the heading `From the owner of node "…"` and no marker. On the founder's own nodes the sender is the founder, so showing this node's picture is right there. In a shared setup it would be wrong. **This node's picture shows; the heading names the sender. FU-001 proposes a structured sender marker** | Solution Designer | Decided |
