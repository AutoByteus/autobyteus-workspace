it("application run across an account move",async()=>{
  const workspace=path.join(fake.dataDir,"workspace"); fs.mkdirSync(workspace,{recursive:true});
  const kind="codex_app_server"; const added=await login(kind);
  const all=await client.post("{listApplications{id localApplicationId}}");
  const applicationId=all.data.listApplications.find((a:any)=>a.localApplicationId==="nat").id;
  const rest=async(route:string,body?:object)=>{
    const res=await sources.realFetch(new URL("/rest"+route,baseUrl), {method:body?"POST":"GET",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
    const result=await res.json() as any; if(!res.ok) throw new Error(res.status+" "+JSON.stringify(result)); return result; };
  const pathId="/applications/"+encodeURIComponent(applicationId);
  await rest(pathId+"/backend/ensure-ready",{}); const {pagePath}=await rest(pathId+"/page");
  const call=async(name:string,input:object={})=>(await rest(pagePath+"/backend/commands/"+name,{requestContext:{applicationId},input:{bindingId,...input}})).result;
  let bindingId=""; ({bindingId}=await call("start",{id:"launch498",agent:"finder",model:"gpt-5.6-luna",workspace}));
  const turns=()=> (states.read("turns.jsonl")??"").split("\n").filter(Boolean).map(line=>JSON.parse(line));
  const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms));
  const act=actionsFor(kind);
  const use=async(id:string)=>expect((await act("use",id)).code).toBeNull();
  const T=["TURN_STARTED","TURN_COMPLETED"];
  /** Sends one message, waits past two end checks, and returns the binding as the application sees it. */
  const say=async(account:string)=>{ const n=turns().length; await call("say",{text:"Parcel "+n}); await until(()=>turns().length>n,"input",15000);
    expect(turns()[n]).toMatchObject({account,threadId:turns()[0].threadId}); await pause(2300); };
  const sees=async(status:string,received:string[])=>{const r=await call("inspect"); console.log("CASE",process.env.CASE,JSON.stringify(r)); expect(r).toMatchObject({status,received});};
  const repeat=(n:number)=>Array(n).fill(T).flat();
  await say("default"); await sees("ATTACHED",repeat(1));
  switch(process.env.CASE){
    case "control": await say("default"); await say("default"); await sees("ATTACHED",repeat(3)); break;
    case "switch": await use(added); await say(added); await sees("ATTACHED",repeat(2)); await use("default"); await say("default"); await say("default"); await sees("ATTACHED",repeat(4)); break;
    case "again": await use(added); await say(added); await login(kind,added,"signedIn"); await say(added); await say(added); await sees("ATTACHED",repeat(4)); break;
    case "continue": {
      await use(added); states.set("codex-turn","holdLimit"); states.set("release-limit","complete");
      const n=turns().length; await call("say",{text:"limit"}); await until(()=>turns().length>n,"limit turn"); await pause(2300);
      const r=await call("inspect"); console.log("CASE continue failed",JSON.stringify(r)); expect(r.status).toBe("FAILED");
      const before=r.received.length; states.set("codex-turn","complete"); await use("default");
      const memory=fs.globSync(path.join(fake.dataDir,"memory/agents/*/raw_traces*.jsonl"));
      const failed=memory.flatMap(f=>fs.readFileSync(f,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l))).filter(t=>/fail/i.test(JSON.stringify(t.trace_type??t))).at(-1);
      const turnId=failed.turn_id; const answers=[];
      for (const id of ["turn:v1:"+turnId.length+":"+turnId]) { try { answers.push([id,await call("continueTurn",{turnId:id})]); } catch(e){ answers.push([id,String(e)]); } }
      console.log("CASE continue answers",JSON.stringify(answers));
      await until(()=>turns().length>n+1,"continue turn",10000); expect(turns().at(-1)).toMatchObject({account:"default",threadId:turns()[0].threadId});
      await pause(2300); let after=await call("inspect"); console.log("CASE continue after",JSON.stringify(after)); expect(after.received.slice(before)).toEqual(T);
      await say("default"); after=await call("inspect"); expect(after.received.slice(before)).toEqual(repeat(2)); break; }
    case "remove": await use(added); await say(added); await use("default"); expect((await act("remove",added)).code).toBeNull();
      await pause(2300); await sees("ATTACHED",repeat(2)); await say("default"); await say("default"); await sees("ATTACHED",repeat(4)); break;
    case "removefails": await use(added); await say(added); await use("default"); states.set("codex-resume","fail");
      expect((await act("remove",added)).code).toBeNull(); await pause(2300); await sees("TERMINATED",[...repeat(2),"CLOSED:BINDING_ENDED"]);
      states.set("codex-resume",""); expect(await call("reopen")).toBe("ATTACHED"); await say("default"); await sees("ATTACHED",[...repeat(2),"CLOSED:BINDING_ENDED",...T]); break;
    case "removestop": await use(added); await say(added); await use("default"); states.set("codex-resume-ms","3000"); {
      const removing=act("remove",added); await pause(1200); const stop=call("terminate"); expect((await removing).code).toBeNull(); expect(await stop).toBe("TERMINATED");
      await pause(2300); await sees("TERMINATED",[...repeat(2),"CLOSED:BINDING_ENDED"]);
      const { AgentRunManager }=await import("./src/agent-execution/services/agent-run-manager.js"); expect(AgentRunManager.getInstance().listActiveRuns()).toEqual([]); } break;
    case "movefails": await use(added); states.set("codex-resume","fail"); await expect(call("say",{text:"lost"})).rejects.toThrow(/not available/); await pause(2300);
      await sees("TERMINATED",[...T,"CLOSED:BINDING_ENDED"]); states.set("codex-resume",""); expect(await call("reopen")).toBe("ATTACHED"); await say(added);
      await sees("ATTACHED",[...T,"CLOSED:BINDING_ENDED",...T]); break;
    case "slow": await use(added); states.set("codex-resume-ms","4000"); { const n=turns().length; const said=call("say",{text:"slow"}); await pause(1500);
      expect(await call("subscribe")).toBe(true); await said; await until(()=>turns().length>n,"slow turn"); await pause(1500); await sees("ATTACHED",repeat(2));
      expect((await call("inspect")).late).toEqual(T); } break;
    case "stop": expect(await call("terminate")).toBe("TERMINATED"); await pause(500); await sees("TERMINATED",[...T,"CLOSED:BINDING_ENDED"]); break;
    case "crash": { const { AgentRunManager }=await import("./src/agent-execution/services/agent-run-manager.js"); const m=AgentRunManager.getInstance();
      await use(added); await say(added); await m.terminateAgentRun(m.listActiveRuns()[0]!); await pause(2300); await sees("TERMINATED",[...repeat(2),"CLOSED:BINDING_ENDED"]); } break;
    default: throw new Error("case");
  }
}, 90000);
