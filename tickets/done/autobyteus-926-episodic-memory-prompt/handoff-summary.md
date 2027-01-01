# autobyteus-926 — Tell agents where to find their earlier runs

**Verified and merged into personal (e582ec9730).** Medium / Low, direct; independent reviews not applicable.
SR-002 (approved words and order), SR-003/004 (evidence only), IR-001,
API-REV-001, DR-001.

When a run's instructions are composed and its agent has a catalog, the
prompt now places **Episodic Memory** immediately before **Semantic Memory**.
It gives the absolute path and explains that the newest run is last and each
entry points to its Work Journal. It does not include prior content, change
permissions, or substitute the node's catalog for an application's. No file:
the original prompt, byte for byte. Catalog updates are asynchronous;
already retained instructions do not refresh just because the file appeared.

All four acceptance criteria passed. The six runtime paths delivered the exact
text and opened the named catalog with a configured tool against scripted
models. Signed-in Codex also supplied a real Team instruction capture.
DEC-007: actual Anthropic inference on Claude and native AutoByteus was
not tested. This is not a guarantee of autonomous reads.

Integrated `origin/personal` at `64adb0d798` by merge `15f8b09ef2`.
Integration gates passed. No release requested; no tag, rollout or data step.
[Verification and repository state](release-deployment-report.md) ·
[Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) ·
[Nonurgent web heap follow-up FU-001](follow-ups.md).
