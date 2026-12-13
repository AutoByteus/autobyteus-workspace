#!/bin/bash
# AC-023/DS-013, after the merged CFA suite on its dedicated test VM only. Use CFA's built node and app agent setup.
set -eu
test "$PWD" = /private/tmp/ab808w
test "$(git rev-parse --short=10 HEAD)" = 3d8ddd65d6
test "$COMPUTER_LIVE_E2E_DOCKER_HOST" = unix:///private/tmp/ab808e/v/c/sock/docker.sock
test "$RUN_COMPUTER_LIVE_E2E" = 1
export APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR=/private/tmp/ab808t/CFA-DS013
base=autobyteus-server-ts/tests/e2e/applications
f=$base/cfa-merged-exclusion.e2e.test.ts
test ! -e "$f"
trap 'unlink "$f"' EXIT
sed '/^  it("CFA-01:/,$d' "$base/application-computers-live.e2e.test.ts" > "$f"
cat >> "$f" <<'TS'
  it("CFA-DS013 (AC-023): an application agent cannot start or use the user's kept computer by name", async () => {
    const made=await rest("POST","/computers",{name:"Research",kind:"plain",folders:[]});
    expect(made.status).toBe(201);
    const id=made.body.computerId;
    seen.add(id);
    const state=async()=>((await rest("GET","/computers")).body.computers as Json[]).find(c=>c.computerId===id)?.state;
    await waitUntil("Research starts",state,s=>s==="ready",180000,500);
    expect((await rest("POST","/computers/"+id+"/stop")).status).toBe(200);
    expect(await state()).toBe("stopped");
    const from=toolLog().length;
    const run=await launchAgent(appA,callText("run_in_computer",{computerName:"Research",argv:["echo","not-authorized"]}));
    const answer=await nextToolResult(from,"run_in_computer");
    const after=await state();
    const listed=(await pageComputers(appA)).length;
    const deleted=await rest("DELETE","/computers/"+id);
    evidence("CFA-DS013",{computerId:id,applicationRun:run.agentRunId,answer:{ok:answer.ok,code:answer.code,message:answer.message},after,listed,deleted:deleted.status,hostDockerCalls:dockerCallsOf(hostDocker)});
    expect(answer.ok).toBe(false);
    expect(answer.code).toBe("COMPUTER_NOT_YOURS");
    expect(after).toBe("stopped");
    expect(listed).toBe(0);
    expect(deleted.status).toBe(204);
    expect(dockerCallsOf(hostDocker)).toEqual([]);
  }, CASE_TIMEOUT);
});
TS
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/cfa-merged-exclusion.e2e.test.ts --no-watch --reporter=verbose
