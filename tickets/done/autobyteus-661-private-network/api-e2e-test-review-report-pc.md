# API/E2E Test Review Report — autobyteus-661, PoC phase C round (CRR-047)

## Review Meta

- Round: 1 for this package. Trigger: API/E2E round 17 (API-REV-019) **Pass**, 94%, on code commit 35f360dedb; API/E2E commit 65d81f2890.
- Context:
  - `code-review-report-pc.md` (CRR-043…046);
  - `design-spec.md` UI-001 (revised);
  - `api-e2e-execution-coverage-report.md` § Round 17;
  - TESTING.md.
- Large / High, unchanged.

## Changed durable test code

| File | Changed by | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` (MN-P squeeze rule) | API/E2E, 65d81f2890 | Pass | It now counts only text that wraps (2 or more lines). The failure it exists for is a sentence wrapped into a narrow column, so the change narrows the rule to that defect without weakening it. The proof runs both ways: red on the pre-fix `PrivateNetworkCard.vue` with round 16's four findings (`mn-mutation.log`), and 9/9 on 35f360dedb. The line height also falls back to 1.2 × font size, which fixes `parseFloat('normal')` → NaN in the old line count. The comments now sit on their own checks. |
| same file (MN-P `pairsPerUnpairedRow`) | implementation, 5922c13e52 / 35f360dedb | Pass | Counts visible Pair buttons (en/zh-CN) on every unpaired controlled row, in both layouts, at all sizes. It targets UI-001 exactly. A row that needs connecting has no `node-pair-*` and is covered by `NodeRow.spec` plus API-PC-12. |
| `autobyteus-web/tests/e2e/nodes-sections-layout-probe.mjs` + `fixtures/nodes-sections-layout.page.vue` | implementation, 5922c13e52 | Pass | Covers the states MN-P cannot reach. Invented data, stubbed store actions. The fixture page is installed temporarily, refused if already present, and removed in `finally`, the established pattern of about ten probes. It runs at 800 px (Default and Extra-large, en and zh-CN) and at 1440 px. Red on the old components (12 failures). |
| `NodeRow.spec.ts`, `nodeRowStatus.spec.ts`, `nodeListStore.spec.ts`, `local-network.test.ts`, `peers-to-node-keys-migration.test.ts` | implementation, 35f360dedb | Pass (reviewed in CRR-046) | They assert observable outcomes: buttons by test ID, the mDNS fake's live services and destroyed stack, the registry's definition. No test-only hooks. |

- `probes/api-e2e-pc/pc12-*.{mjs,sh}` are ticket probes, not durable tests. They are not reviewed as test code. Their result (API-PC-12) was read: the only action is Connect, with no Pair and no line button, at 800 and 1440 px.
- API/E2E's minor note about a long monospace address breaking inside its port at 800 px Extra-large: the address cell uses `break-all` (a 654 baseline style), so this is not a 661 defect. No finding.

## Findings

None.

## Follow-ups

- **FU-661-12** (added): an isolated desktop with a fresh HOME reaches the macOS Keychain when it stores a node credential through `safeStorage`, which very likely put a dialog on the owner's screen in API-PC-10 and API-PC-12. Not this ticket's behavior. It belongs with autobyteus-623's isolation rule, next to FU-661-10, as `--use-mock-keychain` or a refusal, plus a TESTING.md line.

## Latest Authoritative Result

- Result: **Pass**.
- Changed durable test paths reviewed: `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs`, `autobyteus-web/tests/e2e/nodes-sections-layout-probe.mjs`, `autobyteus-web/tests/e2e/fixtures/nodes-sections-layout.page.vue`, and the five specs above.
- Unresolved finding IDs: none.
- Recommended recipient: `/delivery_engineer`.
- Notes:
  - Phase C round 2, on the real tailnet with the owner's machines, is still outstanding, per the Solution Designer's plan.
  - Docs for delivery's sync (CRR-045):
    - `settings.md` should say that 661's parts switch by their card's width (36 rem; the add band also at 56 rem);
    - an unpaired node's line is information only.
