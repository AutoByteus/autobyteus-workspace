# Handoff SR-004 — autobyteus-22 → Architecture Review (delta)

- Classification: `Architecture Design Complete`, Medium / High (unchanged). This is a delta on SR-003 (ARCH-REV-003 Pass).
- Trigger: API-07b failed in API/E2E round 1. The code reviewer's failure-origin review CRR-002 found a Design Impact (CR-001), reported in `code-review-report.md`.

## Delta 1: launch-check refusals (CR-001, DEC-010)

A delegation to a signed-out Antigravity agent is refused at admission, before any run exists (E-B13):
- The chain is `LaunchUsabilityCheck.runtimeVerdict` → `getRuntimeAvailability` → the capability's fixed text → `AGENT_CANNOT_RUN`.
- Observed: "…cannot run there: Not signed in on this node. Run `agy` to sign in, and Model Routing is off on node "beta"."

Design (Data Contract §3, spine S-B5):
- `RuntimeAvailability` gains `signedOut?: true` (in-process only), which the Antigravity provider sets for `AGY_SIGN_IN_REQUIRED`. `reason` is unchanged, so Settings → Agent Runtimes and the application launch validator are unchanged.
- `runtimeVerdict` gives `signed_out` with `runtimeSignedOutDetail(kind)` in two cases: availability says signed out, or Model Routing's facts list the runtime (the latter as today, but with the new text).
- The detail is one sentence ending with a period, because every frame that embeds it strips the period and may append text: "<Name> isn't signed in on the node the agent would run on (sign in to <Name> in Settings → Agent Runtimes for that node)."
- Walked through each frame: peer delegation (with and without routing state), same-node delegation, collaborator add, launch fallback notes.

This answers the reviewer's three questions:
- Owner: `LaunchUsabilityCheck` plus the provider's fact.
- Settings keeps its text.
- The Model Routing form is covered too, for every runtime.

## Delta 2: glossary runtime names (DEC-011)

GLOSSARY.md requires one name per runtime from `agentRuntimeName`, with "no short forms". SR-001..SR-003 used "Codex", "Grok" and so on, which ARCH-REV-001 also missed.
- The shared owner now takes `RuntimeKind` and uses `agentRuntimeName`; it keeps no name list.
- Examples: "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node." and "(Grok Build said: …)".

## Changed documents

All in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/`:
- `design-spec.md`: approval basis, Terminology, Change Scope, Data Contract §2 rules and §3, S-B5, ownership, interfaces, file mapping, names in examples
- `requirements-doc.md`: REQ-B1, AC-B6, DEC-010, DEC-011
- `investigation-notes.md`: E-B13, E-B14
- `solution-revision-record.md`: SR-004

## After implementation

API/E2E reruns API-07b on a peer and, if possible, on the same node, then API-11 and API-12. Its other results stay valid. The merge hold applies, and D.3 still waits for DEC-005.
