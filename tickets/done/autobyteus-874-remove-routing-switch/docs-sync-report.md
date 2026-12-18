# Documentation sync · 874 round 2

Small / Low direct. SR-013, IR-003, API-REV-002. Base at bootstrap and both refreshes: origin/personal cb2d159339; 758ecd1675 already contains it. No incoming changes. Reviewed the integrated sources and validated behavior before archiving.

| Long-lived document | Result and reason |
| --- | --- |
| docs/model-routing-contract.md §§3,6 | Updated. Switch first, compatibility for unset switches, re-editing pending launches and narrow replacement rules. Delivery clarified saved approval vs effective mode and that validating the first save does not create a run. |
| autobyteus-server-ts/docs/modules/model_routing.md | Updated in implementation. Folder before validation, status vs policy, owner retries and logged replacement. |
| autobyteus-web/docs/settings.md | Updated in implementation. Disabled controls retain saved choices, Configuration opens when a model is needed and later edits keep the conversation. |
| GLOSSARY.md | Updated in implementation for the switch and router semantics. |
| DESIGN.md | No change: existing owner and switch rules reused. The runtime-selection-rule comment now distinguishes settings edits from automatic switches. No policy implementation change there. |
| TESTING.md | No change: existing isolated desktop, repair and post-integration rules apply. Strengthened four existing E2E paths, no new catalog entry needed. |
| RELEASE.md (a7ebaa88b0) | No change: normal beta procedure; no new platform or release gate. |

No switch was removed. The historical proposal under not-built-switch-removal is not the current contract. Existing duplicate runs are not deleted or merged.
