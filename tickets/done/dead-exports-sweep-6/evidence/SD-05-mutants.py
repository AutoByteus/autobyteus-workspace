import subprocess,sys,re
W="/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-6/autobyteus-server-ts/"
AP="tests/unit/application-packages tests/unit/api/graphql/types/app-catalog tests/unit/application-bundles"
UN="tests/unit/update-notifications tests/unit/api/graphql/updates tests/unit/runtime-management/agent-runtime-installs"
TL="tests/unit/tool-list-updates tests/integration/tool-list-updates"
ME="tests/unit/services/user-files tests/integration/services/user-files"
MC="tests/unit/mcp-server-management tests/integration/mcp-server-management"
CAPT="tests/unit/agent-packages"
SK="tests/unit/skills tests/e2e/skills"
P="src/update-notifications/services/update-pass.ts";SC="src/update-notifications/services/update-check-scheduler.ts";NS="src/update-notifications/services/update-notification-service.ts";AS="src/update-notifications/services/update-automation-settings-service.ts";HB="src/update-notifications/changes/update-notification-change-messages.ts"
LE="src/application-packages/listing/application-listing-entry.ts";LS="src/application-packages/listing/application-listing-source.ts";AI="src/application-packages/installers/application-package-archive-installer.ts";RS="src/application-packages/stores/application-package-registry-store.ts";RO="src/application-packages/stores/application-package-root-settings-store.ts";RG="src/application-packages/services/application-package-registry-service.ts";CS="src/application-packages/services/application-package-command-service.ts";EU="src/application-packages/services/application-package-registry-entry-utils.ts";SU="src/application-packages/utils/application-package-root-summary.ts";MA="src/application-packages/services/built-in-application-package-materializer.ts"
TS="src/tool-list-updates/services/tool-list-update-service.ts";ST="src/tool-list-updates/providers/seen-tool-names-store.ts";NB="src/tool-list-updates/services/tool-list-update-notice-builder.ts"
MS="src/services/media-storage-service.ts";CAP="src/agent-packages/services/package-edit-capture.ts";SS="src/skills/services/skill-service.ts"
def R(a,b,n=1): return lambda s:(s.count(a),s.replace(a,b) if n==0 else s.replace(a,b,n))
def X(a,b): return lambda s:(len(re.findall(a,s)),re.sub(a,b,s,count=1))
M=[
("Z0 no fault (AP)",P,R("export class UpdatePass","export  class UpdatePass"),AP),
("Z1 no fault (UN)",P,R("export class UpdatePass","export  class UpdatePass"),UN),
("Z2 no fault (TL)",P,R("export class UpdatePass","export  class UpdatePass"),TL),
("Z3 no fault (ME)",P,R("export class UpdatePass","export  class UpdatePass"),ME),
("Z4 no fault (MC)",P,R("export class UpdatePass","export  class UpdatePass"),MC),
("Z5 no fault (CAPT)",P,R("export class UpdatePass","export  class UpdatePass"),CAPT),
("Z6 no fault (SK)",P,R("export class UpdatePass","export  class UpdatePass"),SK),
("U01 no spreading delay",P,R("this.jitterFraction[kind] * Math.min","0 * Math.min"),UN),
("U02 spreading delay up to the whole interval",P,R("Math.min(intervalMs / 5, MAX_JITTER_MS)","intervalMs"),UN),
("U03 newest check first",P,R("checkedTime(left) - checkedTime(right)","checkedTime(right) - checkedTime(left)"),UN),
("U04 the runtimes come first",P,X(r"(UPDATE_NOTIFICATION_KINDS|KIND_ORDER)\.filter\(","[...\\1].reverse().filter("),UN),
("U05 runtimes checked where the node has none",P,R(' || this.deps.runtimes !== null',' || true'),UN),
("U06 a skipped update is recorded as failed",P,R('case "skipped": return null;','case "skipped": return { outcome: "AUTO_FAILED", candidateLatest: candidate.latestRevision, reason: "x" };'),UN),
("U07 all kinds share one delay",P,R("AGENT_RUNTIME: Math.random()","AGENT_RUNTIME: 0"),UN),
("U07b all kinds share one delay (base)",P,R("AGENT_RUNTIME: random()","AGENT_RUNTIME: 0"),UN),
("U10 first tick without the random part",SC,X(r"FIRST_TICK_DELAY_MS \+ [^;]*\* FIRST_TICK_DELAY_MS","FIRST_TICK_DELAY_MS"),UN),
("U11 only one tick",SC,R(".finally(() => this.schedule(TICK_INTERVAL_MS))",""),UN),
("U12 close leaves the timer",SC,X(r"if \(this\.timer\) (this\.timers\.)?clearTimeout\(this\.timer\);",""),UN),
("U13 tick after close",SC,R("    if (this.closed) return;\n",""),UN),
("U14 a failed pass ends the ticks",SC,R('.catch((error) => console.warn("UPDATE_PASS_FAILED", error))\n        .finally(','.then('),UN),
("U15 the timer keeps the process alive",SC,X(r"\n\s+(this\.timer|handle)\.unref(\?\.)?\(\);",""),UN),
("U20 a failed update is tried again at once",NS,R("+ failedRetryMs <= now","<= now"),UN),
("U21 a failed update is never tried again",NS,R("+ failedRetryMs <= now","+ failedRetryMs <= 0"),UN),
("U22 not-applied outcome not logged",NS,R('if (result === "not_applied") console.info','if (result === null) console.info'),UN),
("U23 applied outcome logged as not applied",NS,R('if (result === "not_applied") console.info','if (result !== null) console.info'),UN),
("U24 runtime source ignored",NS,R("this.runtimeSource ? [...this.deps.sources, this.runtimeSource] : this.deps.sources","this.deps.sources"),UN),
("U25 every read is announced",NS,R("if (changed || commandChanged)","if (true)"),UN),
("U30 runtimes automatic everywhere",AS,X(r'kind === "AGENT_RUNTIME" && \(?[^;]*;','kind === "AGENT_RUNTIME";'),UN),
("U31 runtimes never automatic",AS,X(r'return kind === "AGENT_RUNTIME" && \(?[^;]*;','return false;'),UN),
("U32 checksAgentRuntimes always true",AS,X(r"checksAgentRuntimes: [^\n]*,","checksAgentRuntimes: true,"),UN),
("U33 checksAgentRuntimes always false",AS,X(r"checksAgentRuntimes: [^\n]*,","checksAgentRuntimes: false,"),UN),
("U34 no change message after a store",AS,R('type: "update_settings_changed"','type: "update_notifications_changed"'),UN),
("A01 a newer contract runs here",LE,R('return "NEEDS_NEWER_AUTOBYTEUS";\n    }\n  }','older = false;\n    }\n  }'),AP),
("A02 unknown requirement ignored",LE,R('if (!Object.hasOwn(SUPPORTED_REQUIREMENTS, key)) return "NEEDS_NEWER_AUTOBYTEUS";','if (!Object.hasOwn(SUPPORTED_REQUIREMENTS, key)) continue;'),AP),
("A03 older contract runs here",LE,R("      older = true;","      older = false;"),AP),
("A04 wrong URL variable",LS,R('"AUTOBYTEUS_APPLICATIONS_LISTING_URL"','"AUTOBYTEUS_APPLICATIONS_LISTING_URLX"'),AP),
("A05 wrong key variable",LS,R('"AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY"','"AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEYX"'),AP),
("A10 a leftover pending folder stays",AI,R("    await fs.rm(pending, { recursive: true, force: true });\n",""),AP),
("A11 pending under another name",AI,R("const pending = `${root}.new`;","const pending = `${root}.next`;"),AP),
("A12 checksum not checked message",AI,R('error.reason === "checksum"','error.reason === "x" as never'),AP),
("A20 createdAt lost on an update",RS,R("createdAt: existing.createdAt, ",""),AP),
("A21 upsert duplicates the record",RS,R("rows.filter((row) => !matcher(row))","rows.filter(() => true)"),AP),
("A22 a FILE row without file name is read",RS,R("return isText(row.fileName) ?","return true ?"),AP),
("A23 restore duplicates",RS,R("rows.filter((row) => row.packageId !== record.packageId)","rows.filter(() => true)"),AP),
("A24 listing record without its version",RS,R("version: input.version","version: input.name"),AP),
("A25 updatedAt kept",RS,R("updatedAt: new Date().toISOString() }","updatedAt: existing.updatedAt }"),AP),
("A30 bundled root can be added",RO,R("resolved === this.getBundledSourceRootPath()","resolved === '/x'"),AP),
("A31 bundled root is listed",RO,R("        || resolved === bundledSourceRootPath\n",""),AP),
("A40 a record without its root setting is not listed",RG,R("if (additionalRootSet.has(rootPath)) {","if (true) {"),AP),
("A41 built-in not first",RG,R("if (left.isPlatformOwned) return -1;","if (left.isPlatformOwned) return 1;"),AP),
("A42 a root with a record loses it",RG,X(r"recordByRootPath\.get\(additionalRootPath\)","undefined"),AP),
("A43 record listed twice",RG,R("if (additionalRootSet.has(rootPath)) {","if (false) {"),AP),
("A44 restore does nothing",RG,R("await this.registryStore.restorePackageRecord(record);",""),AP),
("A50 no definition change announced",CS,X(r"this\.dependencies\.definitionChanges(\?)?\.notifyChanged\(\);",""),AP),
("A51 busy never ends",CS,R("this.busy.delete(packageId);",""),AP),
("A52 two at once",CS,R("this.busy.add(packageId);",""),AP),
("A53 withBusy does not wait",CS,X(r"(return )?await work\(\);","void work();"),AP),
("A54 removal rollback loses the record",CS,R("if (existingRecord) await this.dependencies.registry.restorePackageRecord(existingRecord);",""),AP),
("A60 file name shown for a listing package",EU,X(r"fileName: record\.sourceKind === (FILE_SOURCE_KIND|\"FILE\")",'fileName: record.sourceKind !== "FILE"'),AP),
("A61 file package read as a folder",EU,X(r'case (FILE_SOURCE_KIND|"FILE"):\n','case "x" as never:\n'),AP),
("A70 folder without application.json counted",SU,X(r'if \(fs\.existsSync\(path\.join\(directoryPath, entry\.name, [^)]*\)\)\)',"if (true)"),AP),
("A71 underscore folders counted",SU,R(' || entry.name.startsWith("_")',""),AP),
("A80 built-ins copied again each time",MA,X(r"if \(this\.hasMaterialized && [^\n]*\{","if (false) {"),AP),
("A81 built-ins not repaired after a delete",MA,X(r"if \(this\.hasMaterialized && [^\n]*\{","if (this.hasMaterialized) {"),AP),
("T01 second retry after 6 s",TS,R("5_000, 15_000","6_000, 15_000"),TL),
("T02 only one retry",TS,R('|| tracked.writes.retry) return;','|| tracked.writes.retry || tracked.writes.retryAttempt > 0) return;'),TL),
("T03 no retry after the last listed delay",TS,R('|| tracked.writes.retry) return;','|| tracked.writes.retry || tracked.writes.retryAttempt > 3) return;'),TL),
("T04 retry goes on after the release",TS,X(r"if \(this\.isCurrent\(tracked\)\) void this\.persist\(tracked\);","void this.persist(tracked);"),TL),
("T05 store creates a missing folder",ST,R('if (!(await isDirectory(owner.memoryDir))) return "folder_missing";','await fs.mkdir(owner.memoryDir, { recursive: true });'),TL),
("T06 abort ignored",ST,R('if (!shouldContinue()) return "aborted";','',0),TL),
("T07 notice without the hidden marker",NB,R("    [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,\n",""),TL),
("T08 notice without its sender",NB,R("sender_id: TOOL_LIST_UPDATE_NOTICE_SENDER_ID,",""),TL),
("D01 an image goes to documents",MS,X(r"return (this\.)?imagesDir;",r"return \1documentsDir;"),ME),
("D02 no type goes to documents",MS,X(r"return (this\.)?othersDir;",r"return \1documentsDir;"),ME),
("D03 an existing file is overwritten",MS,X(r"while \(fs\.existsSync\(path\.join\(destinationDir, candidateName\)\)\)","while (false)"),ME),
("D04 stem not cleaned",MS,X(r"const cleaned = [^;]*;","const cleaned = stem;"),ME),
("D05 ingested_context cannot be deleted from",MS,R("      ingested_context: this.ingestedContextDir,\n",""),ME),
("D06 downloaded file keeps its name",MS,X(r"(return|filePath =) this\.renameWithStem\(filePath, desiredFilename\);",r"\1 filePath;"),ME),
("D07 file without ending gets none",MS,R('path.extname(localPathStr) || ".bin"','path.extname(localPathStr)'),ME),
("K01 Org folders not captured",CAP,X(r"of (AGENT_PACKAGE_DEFINITION_KINDS|KINDS)\)",r"of \1.slice(0, 2))"),CAPT),
("K02 disabled skills file elsewhere",SS,R('"disabled_skills.json"','"disabled_skillsx.json"'),SK),
("K03 disabled state ignored",SS,R("record.skill.isDisabled = this.disabledStore.isDisabled(record.skill.name)","record.skill.isDisabled = false"),SK),
]
only=set(sys.argv[2:]); side=sys.argv[1]
for name,f,fn,t in M:
    if only and name.split()[0] not in only: continue
    s=open(W+f).read(); n,m=fn(s)
    if n<1 or m==s: print("NOMATCH",side,name,flush=True); continue
    open(W+f,"w").write(m)
    try: r=subprocess.run(["bash","/tmp/r37/suites.sh",*t.split()],capture_output=True,text=True)
    finally: open(W+f,"w").write(s)
    o=re.sub(r"\x1b\[[0-9;]*m","",r.stdout+r.stderr)
    fails=sorted({l.strip() for l in o.splitlines() if l.strip().startswith("FAIL ")})
    tot=[l.strip() for l in o.splitlines() if l.strip().startswith("Tests ")]
    print("CAUGHT  " if fails else "SURVIVED",side,name,f"(sites {n}, failing {len(fails)})",tot,flush=True)
    for l in fails[:3]: print("     ",l[:230],flush=True)
