# Phone fold — autobyteus-836
Medium / Low, direct; independent reviews not applicable. January SR-009…012 and IR-001 supersede December. API-REV-001 Pass 95%, verified in release-deployment-report.md. Refreshed b48cd48868 with origin/personal 02fd3a1d79 (only 1065 records), merged at 86c0a07791; all integration gates passed. See docs-sync-report.md and delivery-revision-record.md.

On a phone with an updated node, open a writable run, leave a draft and tap conversation text (twice if the keyboard is up). Look for a blue dot on the keyboard button. Tap it once: the same field should be ready to type with the draft and files intact. Try Stop beside the button while a run works. No changes to the input form, desktop or full-size iPad. DEC-007 physical iPhone is the founder's beta trial, not proved by the simulator. DEC-011 optional skill state component-only; no phone menu. No data transition. FU-001…005 remain for the coordinator.

## Delivery
Personal merge 80e26fe66a, released and verified [v1.5.24-beta.6](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.24-beta.6) at 1f362658e1 (DEC-010). All four runs succeeded, including Intel after runner retries; 30 assets, Docker :beta and TestFlight upload 1.5.24 (467). Use the beta on the serving node and refresh the phone view. The upload does not assert availability to a particular tester. Cleanup complete; December branch retained. AC-019: Solution Designer communicates the released version and steps above. No store review.

## Pre-publication identity map
All 16 unpushed commits carried the machine address. Reissued with a neutral team identity; same trees, messages and dates. Evidence references to original hashes correspond to:
- a598cbb064 -> 7b78293d6c
- b8e97fd7f4 -> 72bbea382e
- f887691a5a -> 37c12e7acd
- 8cf9c9b8ec -> d4d33ffa21
- c3ca1f3f69 -> 32e05e9542
- e17f1286c1 -> 832df2fb68
- afb3376829 -> 6f78a4fa9b
- 95e30af6fe -> 2c127ecddb
- 462ed975db -> dcf8b85fd8
- ec0b1716a8 -> 55f7c0990a
- cc1473d258 -> b00375430d
- b36f784b30 -> eef5e81a20
- ca02fa3020 -> d344d6e006
- 4fdab77827 -> 154c5c5466
- 27fb8d640a -> 9089b9a56f
- 8d18ca96f8 -> 610c82e171

## DR-002 — current handoff (supersedes the two-tap rule above)
Small / Low direct, no independent reviews. SR-013, IR-002, API-REV-002 Pass 95%. Base and refreshed origin/personal d8564b8bde; integrated cycle check clean. DEC-012 and REQ-REL-002: one NEW beta after merge. Released and verified [v1.5.24-beta.7](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.24-beta.7), merge 11cfd092e6, tag commit 751733192f. All four workflows passed; 30 assets, Docker :beta and TestFlight upload 1.5.24 (468). Beta.6 lacks this correction. AC-019: relay this version and the trial below.

On a phone paired to the updated node, open a writable run, type a draft and leave the keyboard up. Tap plain conversation text once. Both keyboard and message box should disappear, leaving a dotted keyboard button at bottom right. Tap it to resume typing. Try answering a question and tapping outside its card: the answer stays. DEC-007 physical iPhone trial belongs to the founder; DEC-011 optional skill state remains component-only. No migration. FU-006 records the unrelated iOS media timeout that passed on retry.

Pre-push identity map (standardized the three Solution Designer commits to @localhost; same file trees throughout):
- 801af14da3 -> 709452f2b9
- de55aea067 -> 2d1700eac4
- 40bb835e09 -> 17b11cd9e5
- a898bf03f1 -> cd2d2fd9af
- de35145f5c -> f0968cc58e
- daacd60c3e -> d7427ea743
- e163dc2788 -> ab93afe219
- afa3bdc18a -> b1c70e4807
