# Application chat and phone settings

Applications can now show a conversation with their agent, including earlier messages, tool activity and replies as they arrive. Users can stop work and return to the conversation later. On phones, Configure shows the current values in rows, opens editors for each setting and shows validation errors beside the field. Secret values remain hidden.

## What you need to do

- **If you use installed applications:** check for a version built for frontend contract 7 before upgrading your node. Contract-6 applications will not open on this version. In particular, wait for **Lead Radar 1.2.0** before upgrading if you use Lead Radar 1.1.0. Update the application on the upgraded node; your existing searches and drafts are kept.
- **If you build applications:** upgrade the application SDK and devkit to 0.4.0, set `ui.frontendSdkContractVersion` to `"7"` in `application.json`, rebuild, validate against a contract-7 engine and reinstall the package. A failed turn ends with `ERROR`; do not wait for a subsequent `TURN_COMPLETED`.
