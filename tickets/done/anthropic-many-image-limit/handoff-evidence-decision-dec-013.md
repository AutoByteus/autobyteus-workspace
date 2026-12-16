# Evidence Decision — DEC-013 (autobyteus-127, SR-006)

- Classification: `Evidence Decision`
- Criterion: AC-009, "one live non-Anthropic image request with an image > 3000 px … carries the original bytes" (REQ-007, UC-007).
- Request: API/E2E engineer, `evidence/API-09.log` (test vault READY; only the Anthropic key configured; no other key source allowed).
- Decision: use other evidence. Run a loopback OpenAI-compatible endpoint through `LLMFactory`'s endpoint option, with the real OpenAI SDK and the product's renderer, and assert that the outgoing request's image payload is the original image (> 3000 px) byte for byte (sha256). Record it as AC-009's live-transport evidence.
- Accepted untested scope: a real non-Anthropic provider's acceptance of that request. Low and bounded: this ticket sends the same bytes the base sends to those providers, and the existing renderer, catalog and runtime-switch suites cover the rest. No follow-up.
- Not taken: obtaining an OpenAI or Gemini key (a credential; would need the user).
- Decided by: Solution Designer, 2026-12-16; user informed in my conversation. Recorded: `requirements-doc.md` DEC-013, `solution-revision-record.md` SR-006.
- Route: `get_handoff_rules` "Evidence Decision" → `/api_e2e_engineer`.
