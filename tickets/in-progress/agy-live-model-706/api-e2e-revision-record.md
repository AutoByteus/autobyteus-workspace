# API/E2E Revision Record — agy-live-model-706

| Revision ID | Trigger | Prior | Current |
| --- | --- | --- | --- |
| API-REV-001 | Implementation engineer IR-001 | N/A | **Fail** / 85.3% |

## API-REV-001

- Cases:
  - Pass: API-01 (unit 7/7), API-02 (scripted "what a person sees" 2/2), API-03 (the retired model is red at the preflight).
  - **Fail:** API-04 and API-05 (F-01).
  - API-R1 reused; API-06 Next Round.
- **F-01:** four `AGY_LIVE=1` tests under `tests/unit/agent-execution/backends/antigravity/` still run the real `agy` on `gemini-3.8-flash-low` (API-04: `AGY_MODEL_UNAVAILABLE`), and one reads `AGY_LIVE_MODEL` as a second override. The handoff classified them as historical data.
- Recommended owner: `/code_reviewer` for failure origin. Preliminary: `Local Fix`.
