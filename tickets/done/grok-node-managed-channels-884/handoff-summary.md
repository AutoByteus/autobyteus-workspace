# Grok on managed nodes · autobyteus-884

Medium / High, independent review. SR-011, design SR-008, ARCH-REV-006, IR-004, source CRR-006 10/10 and test CRR-007 Pass. DR-001 integration resolved by eda121ce6c against 673baca1f7, confirmed current at 4f36541770. Both auth choices preserved without the previous-version control. Verified API-REV-004 96.4% from execution evidence, no user retest. NAS-83–89 title guard fails upstream (FU-006). No signed-in Grok turn inside Docker claimed (RK-001).

DEC-010/015 authorize a single beta. No release hold or dependency on 888. See [release record](release-deployment-report.md), [user action](release-notes.md) and [follow-ups](follow-ups.md). For Task Manager: npm's updater stays on 1.x and refuses a channel change. The managed launcher uses its own selected copy even after restart. The new image uses xAI’s installer and keeps the start check and running-agent guard, with no previous-version action.
