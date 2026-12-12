// API-10n: one real native agent. LM Studio-compatible catalog and transport only; inference is live.
// Native agent discovers and calls tools; preserve messages, tools and completion stream byte-for-byte.
// No product changes, no provider key in the server or its vault; the server must save a synthetic app secret.
// Run from AB after the build with RUN_LIVE_PROVIDER_TESTS=1 and AUTOBYTEUS_TEST_VAULT set.
import http from 'node:http';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {Readable} from 'node:stream';
import {once} from 'node:events';
import {resolveProviderApiKeyResolver} from '../../../../../../autobyteus-ts/dist/secrets/provider-api-key-resolver.js';

if (process.env.RUN_LIVE_PROVIDER_TESTS !== '1' || !process.env.AUTOBYTEUS_TEST_VAULT) throw Error('live gate required');
const control=process.argv.includes('--with-today');
const reverse=process.argv.includes('--reverse');
const diagnostics=[];
const model = 'gpt-5.4-mini';
const prefix = '/' + randomBytes(24).toString('hex');
const resolver = resolveProviderApiKeyResolver();
let calls = 0;
const server = http.createServer(async(req,res)=>{
  const reply=(status,data)=>{res.writeHead(status,{'content-type':'application/json'}); res.end(JSON.stringify(data));};
  if(req.method === 'GET' && req.url===prefix+'/api/v1/models')
    return reply(200,{models:[{key:model,max_context_length:64000,loaded_instances:[{config:{context_length:64000}}]}]});
  if(req.method!=='POST' || req.url!==prefix+'/v1/chat/completions' || calls>=36) return reply(404,{});
  try {
    let body='';
    for await(const part of req) {body+=part; if(body.length>500000) return reply(413,{});}
    const {messages, tools, tool_choice, stream, stream_options} = JSON.parse(body);
    if(!Array.isArray(messages) || !body.includes('Lead Radar')) return reply(400,{});
    calls++;
    const dates = text => [...new Set(text.match(/\d{4}-\d{2}-\d{2}/g) ?? [])];
    if (calls === 1) console.log('first input:', JSON.stringify({
      clock:new Date().toISOString(), dates:dates(body),
      ageRule:body.includes('Never deliver a post older than 12 months.'),
      dateHints:(body.match(/.{0,24}(?:current date|today|December).{0,55}/gi) ?? []).slice(0,6)
    }));
    console.log('request',calls,'user inputs',JSON.stringify(messages.filter(m=>m.role==='user').map(m=>String(m.content).slice(0,130))),'latest',messages.at(-1)?.role);
    if (messages.length > 2) {
      for (const m of messages.slice(-2)) {
        const json = JSON.stringify(m);
        if (m.role==='tool' || m.tool_calls) console.log('input',m.role,dates(json),json.includes('lr0003')?'lr0003':'',JSON.stringify(m.tool_calls??m.content).slice(0,m.role==='tool'?300:150));
      }
    }
    const infer=async(testMessages)=>fetch('https://api.openai.com/v1/chat/completions',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(120000),
      headers:{'content-type':'application/json', authorization:'Bearer '+(await resolver.resolve('OPENAI')).revealToTrustedConsumer()},
      body:JSON.stringify({model,messages:testMessages,tools,tool_choice,stream,stream_options,reasoning_effort:'none',max_completion_tokens:8192,store:false})
    });
    const upstream=await infer(messages);
    if(reverse && messages.at(-1)?.role==='user' && calls>1 && diagnostics.length<2) diagnostics.push(async()=>{
      // No changed input or reply goes back into the agent or the application.
      const turnOnly=JSON.parse(JSON.stringify(messages)
        .replaceAll('The search is complete; do not call any more tools.', 'The first search is complete. End this turn now; handle any later chat normally.')
        .replaceAll('This ends the search; write nothing after it.', 'End this first turn. This does not apply to a later chat.'));
      console.log('diagnostic replay, same prompt except two turn limits',JSON.stringify(turnOnly)!==JSON.stringify(messages));
      for(const [label,body] of [['unaltered',messages],['turn-scoped',turnOnly]]){
        const replay=await infer(body);
        if(!replay.ok){console.log('replay HTTP',replay.status);await replay.body?.cancel();continue;}
        const choices=(await replay.text()).split('\n').filter(l=>l.startsWith('data: {')).map(l=>JSON.parse(l.slice(6)).choices?.[0]).filter(Boolean);
        console.log('replay',label,JSON.stringify({chars:choices.map(c=>c.delta?.content??'').join('').length,functions:choices.flatMap(c=>c.delta?.tool_calls??[]).map(t=>t.function?.name).filter(Boolean),finish:choices.map(c=>c.finish_reason).filter(Boolean)}));
      }
    });
    if (calls === 1) console.log('background tool schema:', JSON.stringify(tools?.find(t=>t.function?.name==='run_bash')?.function?.parameters).includes('run_in_background')); console.log('native completion', calls, 'HTTP', upstream.status, 'messages', messages.length, 'tools', tools?.map(t=>t.function?.name));
    if(!upstream.ok) {const {error} = await upstream.json();
      console.log('provider refusal', error?.code, error?.type, error?.param, error?.code==='invalid_api_key'?'':String(error?.message).replace(/sk-[^ ]+/g,'[redacted]').slice(0,240));
      return reply(upstream.status,{error:{message:'Provider refusal HTTP '+upstream.status}});}
    const seq=calls;
    void upstream.clone().text().then(text=>{
      const choices=text.split('\n').filter(l=>l.startsWith('data: {')).map(l=>JSON.parse(l.slice(6)).choices?.[0]).filter(Boolean);
      console.log('model output',seq,JSON.stringify({chars:choices.map(c=>c.delta?.content??'').join('').length,functions:choices.flatMap(c=>c.delta?.tool_calls??[]).map(t=>t.function?.name).filter(Boolean),finish:choices.map(c=>c.finish_reason).filter(Boolean)}));
    }).catch(()=>console.log('no stream facts',seq));
    res.writeHead(200,{'content-type':upstream.headers.get('content-type')});
    Readable.fromWeb(upstream.body).on('error',()=>res.destroy()).pipe(res);
  } catch { if(!res.headersSent) reply(502,{error:{message:'native model transport unavailable'}}); else res.destroy(); }
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const root = process.cwd();
const lr = root.replace(/789-api-e2e$/,'789-lead-radar-api-e2e');
const env = {PATH:process.env.PATH, HOME:process.env.HOME, TMPDIR:process.env.TMPDIR, LANG:'en_US.UTF-8',
  AUTOBYTEUS_SERVER_DIR:root+'/autobyteus-server-ts',
  LEAD_RADAR_RELEASE_FILE:'/private/tmp/api789/lr-fresh/release/lead-radar-1.2.0.tar.gz',
  LIVE_RUN_CHAT:reverse?'Reorder my list with the oldest dated post first and undated posts last.|Rewrite the first reply draft shorter, at most two sentences.':process.argv.includes('--question')?'Why did you pick the first lead?|Put the best fit first, please.|Rewrite the top draft shorter.':'Put the newest posts first.|Rewrite the top draft shorter.'};
try {
  const child = spawn('npx',['vite-node','tests/e2e/live/live-full-run.ts','http://127.0.0.1:'+server.address().port+prefix,model,'cal.com: people who run small agencies and lose calls to double booking'+(control?'. Today is '+new Date().toISOString().slice(0,10)+'.':''),'900','stub'],{cwd:lr,env,stdio:['ignore','pipe','pipe']});
  let output='';
  for(const pipe of [child.stdout,child.stderr]) pipe.on('data',d=>output+=d);
  const [code] = await once(child,'close');
  console.log(output.replaceAll(prefix,'/[ephemeral]'));
  for(const probe of diagnostics) await probe();
  console.log('API-10n native calls',calls,'exit',code);
  process.exitCode = code||!calls||!output.includes('done stage=')?1:0;
} finally {server.close();server.closeAllConnections();}
