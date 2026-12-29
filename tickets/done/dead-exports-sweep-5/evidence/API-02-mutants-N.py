# Case: API-02
# Command: python3 API-02-mutants-N.py
# Commit: 272d0f9ca7
# Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
# Date: 2026-12-29T23:10Z (file written)
import subprocess,sys,re,json
W="/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/autobyteus-server-ts/"
AP="tests/unit/agent-packages"; GE="tests/e2e/agent-definitions/agent-packages/agent-packages-graphql.e2e.test.ts"
N="tests/unit/skill-update-notices tests/integration/skill-update-notices"; CD="tests/unit/collaboration-definition-admission tests/unit/agent-package-definitions"
INS="src/agent-packages/installers/github-agent-package-installer.ts";REG="src/agent-packages/stores/agent-package-registry-store.ts";CAP="src/agent-packages/services/package-edit-capture.ts"
WA="src/skill-update-notices/monitor/skill-folder-watcher.ts";TR="src/skill-update-notices/services/run-skill-tracker.ts";ST="src/skill-update-notices/providers/seen-skill-versions-store.ts"
TX="src/collaboration-definition-admission/providers/definition-package-transaction.ts";AD="src/collaboration-definition-admission/services/definition-admission-service.ts";SV="src/agent-packages/services/agent-package-service.ts"
def R(a,b,n=1): return lambda s:(s.count(a),s.replace(a,b) if n==0 else s.replace(a,b,n))
def X(a,b): return lambda s:(len(re.findall(a,s)),re.sub(a,b,s,count=1))
M=[
("N01 the record is retried only once",TR,R('if (result !== "folder_missing" || writes.retry) return;','if (result !== "folder_missing" || writes.retry || writes.retryAttempt > 0) return;'),N),
("N02 no retry after the last listed delay",TR,R('if (result !== "folder_missing" || writes.retry) return;','if (result !== "folder_missing" || writes.retry || writes.retryAttempt > 3) return;'),N),
("N03 second retry after 6 s",TR,R("5_000, 15_000","6_000, 15_000"),N),
("N04 a restored run hears nothing (record ignored)",TR,R('activationKind === "new" ? null : await','activationKind !== null ? null : await'),N),
("N05 a change of a dropped folder is still reported",WA,R("      this.pending.delete(dir);\n",""),N),
("N06 ignored files are reported",WA,X(r"ignored: \(filePath, stats\) => \{","ignored: (filePath, stats) => { if (filePath) return false;"),N),
("N07 nested folder belongs to the outer one",WA,R("dir.length > owner.length","dir.length < owner.length"),N),
("N08 events after close are reported",WA,R("    this.listeners.clear();\n",""),N),
("N09 the cap window never restarts",WA,R("    this.firstPendingAt = null;\n    const dirs","    const dirs"),N),
("N10 a later write moves the first pending time",WA,R("this.firstPendingAt ??= now;","this.firstPendingAt = now;"),N),
("N11 temp file kept after an abort",ST,R("await fs.rm(tempPath, { force: true }).catch(() => undefined);",""),N),
("N12 the store creates a missing memory folder",ST,R('if (!(await isDirectory(owner.memoryDir))) return "folder_missing";','await fs.mkdir(owner.memoryDir, { recursive: true });'),N),
("N13 an unreadable record is taken as empty",ST,R("logger.warn(`SEEN_SKILL_VERSIONS_INVALID:${filePath}: ${String(error)}`);\n      return null;","return new Map();"),N),
("N20 staging folder stays after an install",INS,R("    } finally {\n      await fsPromises.rm(stagingDir, { recursive: true, force: true })","    } finally {\n      await fsPromises.rm(stagingDir + '-x', { recursive: true, force: true })"),AP+" "+GE),
("N21 staging folder stays after a failed replacement",INS,R("    } catch (error) {\n      await fsPromises.rm(stagingDir,","    } catch (error) {\n      await fsPromises.rm(stagingDir + '-x',"),AP+" "+GE),
("N22 the GitHub top folder stays in the path",INS,R("visibleEntries.length === 1 &&","visibleEntries.length === 9 &&"),AP+" "+GE),
("N23 an archive that is no package is installed",INS,R("      validatePackageRoot(extractedRoot);\n",""),AP+" "+GE),
("N24 commit leaves the backup",INS,X(r"(finalized = true;\n(?:\s+replacementActive = false;\n)?)\s+await cleanup\(\);\n(\s+\},\n\s+rollback)",r"\1\2"),AP+" "+GE),
("N25 a wrong commit is downloaded",INS,R("revision, archivePath);","'main', archivePath);"),AP+" "+GE),
("N26 tar failure is ignored",INS,X(r"if \(code === 0\)","if (code !== null)"),AP+" "+GE),
("N30 same-second backup overwrites",CAP,R('if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;','return candidate;'),AP),
("N31 every backup is kept",CAP,R("names.length - KEPT_BACKUPS","0"),AP),
("N32 an update is recorded without backup",CAP,R("if (changedFiles.length > 0)","if (changedFiles.length > 9)"),AP),
("N33 edits of the user are not captured",CAP,R("if (edits.length > 0)","if (edits.length > 9)"),AP),
("N34 capture staging stays",CAP,R("await fs.rm(tempDir, {","await fs.rm(tempDir + '-x', {"),AP),
("N40 createdAt lost on an upsert",REG,R("          createdAt: existing.createdAt,\n",""),AP),
("N41 a replaced record is duplicated",REG,R("(row) => row.packageId !== normalizedRecord.packageId,","() => true,"),AP),
("N42 upsert duplicates the record",REG,R("rows.filter((row) => !matcher(row))","rows.filter(() => true)"),AP),
("N43 bad rows are read",REG,R("Boolean(row?.rootPath) &&","true &&"),AP),
("N44 metadata set on a local package",REG,R('if (existing.sourceKind !== "GITHUB_REPOSITORY")','if (existing.sourceKind === null)'),AP),
("N45 a skill-name conflict does not stop an import",SV,R('    this.skillNames.assertNoIncomingSkillNameConflicts({ path: rootPath, layout: "definition_root", tier: 2 });\n',""),AP),
("N46 no folder-watch state in the list",SV,R("?.getPackageFolderWatchStatus(rootPath) ?? null","?.getPackageFolderWatchStatus('/x') ?? null"),AP+" tests/integration/agent-package-definitions tests/e2e/agent-definitions/agent-packages"),
("N50 the installed copy is not checked again",TX,R("        await input.validatePackage(canonicalPath);\n        if (currentExists)","        if (currentExists)"),CD),
("N51 staging folder stays after a refusal",TX,R("await fs.rm(stagePath, { recursive: true, force: true }).catch(() => undefined);",""),CD),
("N52 an interrupted save is not recovered",TX,R("      await this.recover(canonicalPath, input.validatePackage);\n",""),CD),
("N53 a path outside the folder is accepted",TX,R('.includes("..")','.includes("...")'),CD),
("N54 a create over an existing folder is accepted",TX,X(r"if \((input\.expectedRevision !== undefined && )?input\.expectedRevision !== actualRevision\)","if (input.expectedRevision !== undefined && input.expectedRevision !== null && input.expectedRevision !== actualRevision)"),CD),
("N60 the chain of an unavailable Org is empty",AD,R("          dependentUnavailable\n            ? [","          false as boolean\n            ? ["),CD),
("N61 a broken Team counts as available",AD,R('admitted?.status === "available" ?','admitted ?'),CD),
("N62 family mismatch not told apart",AD,R("failure: familyMismatch","failure: (familyMismatch && false)"),CD),
("N63 results out of order",AD,R("return sources.sort((left, right) =>","return [...sources].reverse().filter((left) => left); void ((left: AdmissionSource, right: AdmissionSource) =>"),CD),
]
only=set(sys.argv[2:]); side=sys.argv[1]
for name,f,fn,t in M:
    if only and name.split()[0] not in only: continue
    s=open(W+f).read(); n,m=fn(s)
    if n<1 or m==s: print("NOMATCH",side,name,flush=True); continue
    open(W+f,"w").write(m)
    try: r=subprocess.run(["/var/tmp/api159/scripts/suites.sh",*t.split()],capture_output=True,text=True)
    finally: open(W+f,"w").write(s)
    o=re.sub(r"\x1b\[[0-9;]*m","",r.stdout+r.stderr)
    fails=sorted({l.strip() for l in o.splitlines() if l.strip().startswith("FAIL ")})
    tot=[l.strip() for l in o.splitlines() if l.strip().startswith("Tests ")]
    print("CAUGHT  " if fails else "SURVIVED",side,name,f"(sites {n}, failing {len(fails)})",tot,flush=True)
    for l in fails[:3]: print("     ",l[:230],flush=True)
