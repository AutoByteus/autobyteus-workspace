# Case: API-02
# Command: python3 API-02-mutants-M.py
# Commit: 272d0f9ca7
# Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
# Date: 2026-12-29T23:10Z (file written)
import subprocess,sys,re
W="/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/autobyteus-server-ts/"
AP="tests/unit/agent-packages/"; I=AP+"github-agent-package-installer.test.ts"
SW="tests/unit/skill-update-notices/skill-folder-watcher.test.ts"; SI="tests/integration/skill-update-notices/skill-update-notice-service.integration.test.ts"
RW="tests/unit/collaboration-definition-admission/registered-package-definition-writes.test.ts"; AD="tests/unit/collaboration-definition-admission/definition-admission-service.test.ts"
GE="tests/e2e/agent-definitions/agent-packages/agent-packages-graphql.e2e.test.ts"
INS="src/agent-packages/installers/github-agent-package-installer.ts"; W1="src/skill-update-notices/monitor/skill-folder-watcher.ts"; TX="src/collaboration-definition-admission/providers/definition-package-transaction.ts"
M=[("M01 Windows runs tar, not its tar.exe",INS,'runTarExtractionCommand("tar.exe"','runTarExtractionCommand("tar"',I),
("M02 no fallback without tar.exe",INS,"if (!isCommandNotFound(error)) throw error;","throw error;",I),
("M03 falls back after any tar.exe failure",INS,"if (!isCommandNotFound(error)) throw error;","void error;",I),
("M04 backup folder named by a fixed time","src/agent-packages/services/package-edit-capture.ts","compactUtcTime(new Date())","compactUtcTime(new Date(0))",AP+"package-edit-capture.test.ts"),
("M05 quiet window 900 ms",W1,"SETTLE_QUIET_MS = 1000","SETTLE_QUIET_MS = 900",SW),
("M06 cap 3500 ms",W1,"SETTLE_CAP_MS = 3000","SETTLE_CAP_MS = 3500",SW),
("M07 a folder no longer used keeps its watch",W1,"      this.closeWatch(folder.watch);\n","",SW+" "+SI),
("M08 first retry after 10 s","src/skill-update-notices/services/run-skill-tracker.ts","[1_000, 5_000,","[10_000, 5_000,",SI),
("M09 seen versions written after release","src/skill-update-notices/providers/seen-skill-versions-store.ts","shouldContinue()","true","tests/unit/skill-update-notices/skill-update-notice-parts.test.ts"),
("M10 registry record without its GitHub state","src/agent-packages/stores/agent-package-registry-store.ts","        input.sourceMetadata,","        null,",AP+"agent-package-registry-store.test.ts"),
("M11 links rewritten on save",TX,"verbatimSymlinks: true","verbatimSymlinks: false",RW),
("M12 a stale save is accepted",TX,"if (input.expectedRevision !== actualRevision)","if (false as boolean)",RW),
("M13 template folders listed as agents","src/agent-package-definitions/providers/definition-folder-presence.ts",'!name.startsWith("_")',"true","tests/unit/agent-package-definitions"),
("M14 unavailable Team member not named","src/collaboration-definition-admission/services/definition-admission-service.ts",'if (dependency?.status === "unavailable") return','if (dependency?.status === ("none" as string)) return',AD),
("M15 import state UNKNOWN","src/agent-packages/services/agent-package-service.ts",'updateStatus: "UP_TO_DATE",','updateStatus: "UNKNOWN",',GE),
("M16 rollback does not restore the installed package",INS,"          await fsPromises.rename(backupDir, resolvedInstallDir);\n          await cleanup();","          await cleanup();",GE),
]
only=sys.argv[1:]
for name,f,a,b,t in M:
    if only and name.split()[0] not in only: continue
    s=open(W+f).read(); n=s.count(a)
    if n<1: print(name,"NO MATCH",f,flush=True); continue
    open(W+f,"w").write(s.replace(a,b))
    try:
        r=subprocess.run(["/var/tmp/api159/scripts/suites.sh",*t.split()],capture_output=True,text=True)
    finally: open(W+f,"w").write(s)
    o=re.sub(r"\x1b\[[0-9;]*m","",r.stdout+r.stderr)
    fails=[l.strip() for l in o.splitlines() if l.strip().startswith("FAIL ")]
    print(("CAUGHT " if fails else "SURVIVED "),name,f"(sites {n})",flush=True)
    for l in fails[:4]: print("     ",l[:230],flush=True)
