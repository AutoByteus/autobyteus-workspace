# Follow-ups — autobyteus-27

| ID | Problem | Evidence | Why not this ticket | Owner / Where | Urgency |
| --- | --- | --- | --- | --- | --- |
| FU-27-01 | After a refused Install, `create_computer` relays "The Computer Engine failed: … and Install again. Install it again in Settings → Extensions.", saying "Install again" twice. | API/E2E round 1 (API-05) | 770's core composition (the engine-unavailable refusal) wraps the part's failure text. The host-check text needs its own "Install again" on the card. | core, the Computer Engine refusal text (770 area) | low |
