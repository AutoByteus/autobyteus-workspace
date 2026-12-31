// ARCH-REV-004, AR-015: does thread/delete also remove generated_images/<thread>, visualizations/<y>/<m>/<d>/<thread>? Private home, scripted model; the image file is placed by hand.
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { spawn } from "node:child_process"; import readline from "node:readline";
const T = "/private/tmp/arch927-codex-delete"; fs.rmSync(T,{recursive:true,force:true}); fs.mkdirSync(T+"/home/.codex",{recursive:true}); fs.mkdirSync(T+"/ws");
const PNG="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
let n=0;
const srv=http.createServer((q,r)=>{let raw="";q.on("data",c=>raw+=c);q.on("end",()=>{
 if(q.method==="GET"){r.writeHead(200,{"content-type":"application/json"});return r.end(JSON.stringify({object:"list",data:[]}));}
 const id=String(++n); const head={id:"resp_"+id,object:"response",created_at:1,model:"gpt-6.1-terra"};
 const items=[{id:"ig_"+id,type:"image_generation_call",status:"completed",revised_prompt:"a dot",result:PNG},{id:"msg_"+id,type:"message",role:"assistant",status:"completed",content:[{type:"output_text",text:"done",annotations:[]}]}];
 r.writeHead(200,{"content-type":"text/event-stream"});let s=0;const send=(t,d)=>r.write(`event: ${t}\ndata: ${JSON.stringify({type:t,sequence_number:s++,...d})}\n\n`);
 send("response.created",{response:{...head,status:"in_progress",output:[]}});
 items.forEach((item,i)=>{send("response.output_item.added",{output_index:i,item:{...item,status:"in_progress"}});send("response.output_item.done",{output_index:i,item});});
 send("response.completed",{response:{...head,status:"completed",output:items,usage:{input_tokens:1,output_tokens:1,total_tokens:2,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}});r.end();});});
await new Promise(r=>srv.listen(0,"127.0.0.1",r));
const H=T+"/home/.codex";
fs.writeFileSync(H+"/auth.json",JSON.stringify({auth_mode:"apikey",OPENAI_API_KEY:"sk-synthetic"}),{mode:0o600});
fs.writeFileSync(H+"/config.toml",`model="gpt-6.1-terra"\nmodel_provider="probe"\n[model_providers.probe]\nname="Probe"\nbase_url="http://127.0.0.1:${srv.address().port}/v1"\nexperimental_bearer_token="fixture"\nwire_api="responses"\n`);
const p=spawn("codex",["app-server"],{env:{PATH:process.env.PATH,HOME:T+"/home",CODEX_HOME:H,TMPDIR:"/private/tmp"},cwd:T+"/ws",stdio:["pipe","pipe","ignore"]});
const wait=new Map(); const notes=[]; readline.createInterface({input:p.stdout}).on("line",l=>{let m;try{m=JSON.parse(l)}catch{return} if(m.id!==undefined&&wait.has(m.id)&&!m.method)wait.get(m.id)(m); else notes.push(m);});
let k=0; const call=(method,params)=>new Promise(r=>{const id=++k;wait.set(id,r);p.stdin.write(JSON.stringify({jsonrpc:"2.0",id,method,params})+"\n");setTimeout(()=>r({timeout:method}),30000);});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await call("initialize",{clientInfo:{name:"probe",version:"1"},capabilities:{experimentalApi:true}}); p.stdin.write(JSON.stringify({jsonrpc:"2.0",method:"initialized"})+"\n");
const t=await call("thread/start",{cwd:T+"/ws"}); const id=t.result?.thread?.id; if(!id){console.log(JSON.stringify(t).slice(0,500));}
const tr=await call("turn/start",{threadId:id,input:[{type:"text",text:"hello"}]}); if(tr.error)console.log(JSON.stringify(tr.error));
for(let i=0;i<60&&!notes.some(m=>m.method==="turn/completed");i++)await sleep(500);
const list=()=>{const out=[];const w=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(f.includes(id))out.push(f.slice(H.length+1).replaceAll(id,"<ID>")+(e.isDirectory()?"/":""));if(e.isDirectory())w(f);}};w(H);return out;};
console.log("turn end:",JSON.stringify(notes.find(m=>m.method==="turn/completed")?.params?.turn?.status),"model calls",n);
console.log("made by Codex itself:",list());
const now=new Date();const v=`${H}/visualizations/${now.getFullYear()}/${String(now.getMonth()+1).padStart(2,"0")}/${String(now.getDate()).padStart(2,"0")}/${id}`;fs.mkdirSync(v,{recursive:true});fs.writeFileSync(v+"/x.html","x");
if(!fs.existsSync(`${H}/generated_images/${id}`)){fs.mkdirSync(`${H}/generated_images/${id}`,{recursive:true});fs.writeFileSync(`${H}/generated_images/${id}/x.png`,"x");console.log("(image folder placed by hand)");}
const d=await call("thread/delete",{threadId:id});console.log("delete:",JSON.stringify(d).slice(0,300));await sleep(3000);
console.log("left:",list()); p.kill(); srv.close(); await sleep(1000); fs.rmSync(T,{recursive:true,force:true}); process.exit(0);
