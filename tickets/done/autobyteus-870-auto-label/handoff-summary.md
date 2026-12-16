# Voice Input 2.0.1 — autobyteus-870

**Released:** [Voice Input 2.0.1](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/voice-input-v2.0.1) and the [signed catalog](https://github.com/AutoByteus/autobyteus-extensions/releases/tag/catalog) passed DR-002. Open Extensions on the node and choose Update. A fresh install and a 2.0.0 update were verified on isolated data. No app or runtime release.

Small / Low, direct route (independent architecture, source and test reviews N/A). Approved SR-003, design through SR-004, IR-001 → API-REV-001 → DR-001. Verified on aa98cc6 with no incoming changes from extensions main 3eddab2 or workspace personal f504b20997.

English and fallback: **Auto (detects the language)**. Chinese: **自动（识别语言）**. Both fit the existing 240px control. No German option, engine, app, server, wire format or stored data changes. The tests now read the package version.

[Evidence](api-e2e-execution-coverage-report.md): 21/21 focused, 135/135 clean, four-file archive verified, 3/3 after a disposable patch bump, WebKit and Chromium screenshots, six saves through the production page bridge to packaged actions and loopback requests. Auto omitted language; en/zh sent their codes. Configured updates retained settings without fetching. No live model or full desktop/node test claimed.

[Delivery](release-deployment-report.md) verifies AC-001–008. A merge alone does not publish an update. DEC-004 was resolved by the subsequent release request: package approved and verified first, separately authorized catalog second. No runtime or desktop release needed. [Documentation](docs-sync-report.md) and [two nonurgent follow-ups](follow-ups.md).
