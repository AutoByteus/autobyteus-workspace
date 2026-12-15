# Delivery handoff — autobyteus-771

Large / High, reviewed route. Requirements DEC-001…036; design SR-034a (ARCH-REV-022 pass on SR-034, wording follow-up); IR-019 source 2e8720396e; CRR-028 10/10; API-REV-011 validated 2f0f3f736f, evidence 8b3282adc3; CRR-029 test review pass. Delivery DR-001.

The router proposes a launch with settings and a reason. The person confirms by default at a usage limit or when a peer needs a launch. Auto-approve can permit automatic action, but not inside an app. Same-node delegation keeps its selection order. The router uses its own skills and memory, not a platform-provided history. See the [contract](../../../docs/model-routing-contract.md).

All eight use cases verified from evidence. Integration merge 7d092ca6bc with origin/personal 7fa69d388f passed the targeted checks, including MSP-771-1 against a rebuilt production mobile bundle. See [delivery report](release-deployment-report.md), [docs](docs-sync-report.md) and [notes](release-notes.md). DEC-036 requires Beta after repository finalization. The report records publication separately from the merge.

The Solution Designer carries [FU-002 and FU-004](follow-ups.md); FU-001 and FU-003 were folded in. An application picker may need reopening after 60 seconds. A peer Start that throws may look like it is starting until restart. The router's learning is instruction-driven. No physical phone, emulator or long-idle external relay test.

Merged b284ca957e as cf9c0e4b0f on personal. [Beta v1.5.18-beta.4](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.4) released at 0a9fc54e74 under DEC-036. All 13 smoke checks and all four release workflows passed. Verified 30 assets, Docker Beta, APK checksum and App Store Connect upload. Stable unchanged. No mandatory action or hosted deployment.
