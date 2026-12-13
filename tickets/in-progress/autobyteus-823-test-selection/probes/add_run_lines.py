"""SR-011: add the `// test-catalog-run: <arguments>` line to each non-phone case module (design-spec.md "The run
declaration"). The values were read from each probe's gate and each module's case definitions (IMP-21 evidence).

usage: python3 -I add_run_lines.py <repo>
The line goes after the module's leading `//` comment block (line 1 when it has none). Refuses a module that already
has a run line.
"""
import os, sys

E2E = "autobyteus-web/tests/e2e/"
DLD = "--cases "
RUN = {
    "settings/switch-settings-cases.mjs": "--settings=all",
    "projects/projects-voice-cases.mjs": "--voice-input",
    "settings/settings-saved-model-refresh-cases.mjs": DLD + "SSR-001,SSR-002,SSR-003,SSR-004",
    "collaboration/delegated-copy-own-file-cases.mjs": DLD + "DCR-001,DCR-002,DCR-003",
    "skills/skill-improvement-removal-cases.mjs": DLD + "SIR-001,SIR-002",
    "mcp-and-tool-lists/tool-list-update-cases.mjs": DLD + "TLU-001",
    "settings/agent-settings-focused-cases.mjs": DLD + "AFS-001,AFS-002,AFS-003",
    "run-history/large-runs-load-less-cases.mjs": DLD + "LRL-001,LRL-002,LRL-003,LRL-004,LRL-005",
    "workspaces/workspace-views-chooser-cases.mjs": DLD + "WVC-001,WVC-002,WVC-003,WVC-004",
    "run-history/run-expand-motion-live-cases.mjs": DLD + "RXM-001,RXM-002,RXM-003",
    "run-settings/stored-model-not-offered-cases.mjs": DLD + "G5-001,G5-002,G5-003",
    "collaboration/stopped-delegator-org-lookups-cases.mjs": "--cases SDV-08",
    "projects/project-manager-ux-task-locator-cases.mjs": "--cases PMU-020,PMU-021,PMU-022,PMU-023,PMU-024,PMU-025",
}
repo = sys.argv[1]
for rel, args in RUN.items():
    path = os.path.join(repo, E2E, rel)
    lines = open(path).read().split("\n")
    assert not any("test-catalog-run:" in l for l in lines), rel
    at = 0
    while at < len(lines) and lines[at].startswith("//"):
        at += 1
    lines.insert(at, f"// test-catalog-run: {args}")
    open(path, "w").write("\n".join(lines))
    print(f"{E2E}{rel}:{at + 1}\t{args}")
