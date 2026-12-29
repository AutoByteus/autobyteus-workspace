# autobyteus-1003 — application page language

**Blocked at GitHub access, not delivered.** DR-001 · Medium / High · reviewed route.
Branch codex/autobyteus-1003-application-page-language. Reviewed e9379f2419 plus origin/personal 1afe212b18
merged at d0560253c7 without conflicts. Integrated checks passed with the web typecheck in a clean clone.
ARCH-REV-001, CRR-001, API-REV-001 (97.3%) and CRR-002 passed. AC-001–008 verified locally; no risk accepted.

An application chooses its own texts, fallback and override. Rebuild with a frontend SDK that exposes
`language` in `onBootstrapped`. Read `language.current()` before drawing, optionally listen with
`language.onChange(show)` and update in place. Tags today: en and zh-CN. Standalone or without
a host signal, the browser supplies the initial tag. Older pages keep working; no backend locale is implied.
See docs/custom-application-development.md, “Your page in the user's language”.
FU-001: SDK controls remain English. FU-002: send the nested-worktree heap evidence to autobyteus-1018.

No push, target merge, archive, tag, publication or deployment. Resume with GitHub integration, recheck
the target, then follow [the delivery report](release-deployment-report.md). DEC-006 requires the successful
verify job and exact ticket SHA before merge. No release authorized.
