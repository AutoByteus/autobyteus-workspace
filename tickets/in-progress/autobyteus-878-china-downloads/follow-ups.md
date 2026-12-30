# Follow-ups

| ID | Found | Problem | Why Not In This Ticket | Urgent |
| --- | --- | --- | --- | --- |
| FU-878-01 | E-40, website `server/language/mainland-china-ips.json` | The list of mainland China addresses lacks 8.128.0.0 to 8.159.255.255 (Alibaba Cloud in China, 2 million addresses). The registry's file lists countries only for its own first assignments | Cloud servers, not people at home; they get GitHub and the English page, as before | No |
| FU-878-02 | ARCH-REV-004, Residual Risks | The list of mainland China addresses ages: about 207,000 of 343 million addresses that were Chinese a year ago are registered elsewhere now, nearly all in Singapore and Hong Kong. Refresh it regularly, for example with each website release (`scripts/update-mainland-china-ips.mjs` exists) | A rule for the website's releases; today's list is current | No |
| FU-878-03 | Implementation, `evidence/IMP-01-electron-suite.log` | `autobyteus-web/electron/server/__tests__/PortOwnerInspectorFaults.spec.ts`, "enforces the real 1000ms subprocess deadline", failed once in a whole-suite run at load 26 (`ENOENT … child-pid`): the child had not written its receipt before the deadline. It passed alone three times and in the next whole-suite run | The ticket changes nothing under `electron/server`; the test depends on machine load | No |
| FU-878-03 | DEC-007 | On a real Windows PC outside China: first start to finished setup with the changed app, once with the PC asleep during the download, with a network record | No Windows PC was available before the merge | Before the app's next release |
