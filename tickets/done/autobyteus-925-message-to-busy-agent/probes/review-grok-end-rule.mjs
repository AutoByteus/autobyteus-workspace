// Architecture review round 4: replays grok-names-*.log through AcpTurnPrompts of commit cb8285c01a, changed to the rule of SR-005,
// once with "a resent prompt's end uses up only a settled message" and once with "any expected message".
// usage: node --experimental-strip-types review-grok-end-rule.mjs <evidence folder> <acp-turn-prompts.ts at cb8285c01a>
// T1{...} is a turn, M1 a message, U3 a prompt. In the cases without a turn at the message, it is moved before the prompt's answer.
import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[3], 'utf8'); const dir = mkdtempSync(join(tmpdir(), 'end-rule-'));
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a); return s.replace(a, b); };
const rule = (use) => { let s = swap(src, 'import type { AcpPromptNotice, AcpPromptStartedBy } from "../acp-agent-session-profile.js";', 'type AcpPromptNotice=any; type AcpPromptStartedBy="client"|"agent";');
  s = swap(s, '    if (startedBy === "resent_message" && this.resentToRun > 0) this.resentToRun--;\n', ''); s = swap(s, 'promptEnded(promptId: string): boolean {', 'promptEnded(promptId: string, mayBe: boolean): boolean {');
  return swap(s, '    this.running.ended = true;\n', '    this.running.ended = true;\n    ' + use + '\n'); };
writeFileSync(join(dir, 'settled.ts'), rule('if (mayBe && this.resentToRun > 0) this.resentToRun--;'));
writeFileSync(join(dir, 'any.ts'), rule('if (mayBe) { if (this.resentToRun > 0) this.resentToRun--; else { const f = this.undecided.values().next(); if (!f.done) this.undecided.delete(f.value); } }'));
const D=process.argv[2];
for(const mode of ['settled','any']){const{AcpTurnPrompts}=await import(pathToFileURL(join(dir,mode+'.ts')).href);console.log('#### rule: uses up',mode==='any'?'any expected message':'only a settled message');
for(const k of ['idle','error','empty','two-and-wake','goal-end','goal-empty','stop-and-wake']){
 let L=fs.readFileSync(`${D}/grok-names-${k}.log`,'utf8').split(/\n(?=\s*\d+ )/).map(l=>/^\s*(\d+) ([\s\S]*)/.exec(l)).filter(Boolean).map(m=>m[2]);
 if(['idle','error','empty','two-and-wake'].includes(k)){const i=L.findIndex(l=>l.startsWith('prompt response')),r=L.splice(i,1)[0];let j=L.findLastIndex(l=>l.startsWith('>> interject'));L.splice(j+1,0,r)}
 let p=null,turn=0,fail=null,last=null,out=[],pendingMsgs=[],settledN=0,stopping=false;const uid=s=>/U\d+$/.exec(s)[0];
 const open=(q,o)=>{p=o?new AcpTurnPrompts(o):new AcpTurnPrompts();turn++;fail=null;last=null;stopping=false;out.push(`T${turn}{${o?o.promptId:'input'}`)};
 const settle=e=>{if(!p)return;last=e;if(!p.isOver)return;const n=p.next;out.push(`}${fail??e}`);p=null;if(n)open(0,n)};
 open(0);p.messageSent({compactCommand:false});
 for(const l of L){let m;
  if(m=/^queue\/changed (.*)$/s.exec(l)){const q=JSON.parse(m[1]);const id=q.runningPromptId;if(!id)continue;const agent=!/^U\d+$/.test(id);const s={promptId:uid(id),notice:null};
   if(!p){if(agent)open(0,s)}else if(p.promptRuns(s,agent?'agent':'client')){out.push('run '+s.promptId);if(stopping)out.push('cancel')}}
  else if(m=/^turn_completed (.*)$/s.exec(l)){const id=/"prompt_id":"([^"]+)"/.exec(l)[1],st=/"stop_reason":"([^"]+)"/.exec(l)[1];if(!p)continue;if(p.promptEnded(uid(id),id.startsWith('remote-turn-'))&&st==='error')fail='FAILED';settle(st)}
  else if(l.startsWith('>> interject')){const id='M'+(pendingMsgs.length+1);pendingMsgs.push(id);if(!p){out.push('(no turn: '+id+' would start one)');continue}p.messageJoining(id);out.push(id)}
  else if(l.startsWith('steer_settled')){const id=pendingMsgs[settledN++];if(p){p.messageSettled(id,/queued_for_next/.test(l)?'runs_next':'taken');if(last)settle(last)}}
  else if(l.startsWith('prompt response')){if(p){p.messageAnswered(1);settle(l.split(' ')[2])}}
  else if(l.startsWith('>> session/cancel'))stopping=true;
  else if(m=/^user_message_chunk[\s\S]*promptId (\S+)/.exec(l)){if(p&&p.takeNotice(uid(m[1]),{x:1}))out.push('note '+uid(m[1]))}
  else if(m=/^agent_message_chunk (.*) \|/.exec(l))out.push(`"${m[1]}"${p?'':'!OUTSIDE'}`);
 }
 console.log(k.padEnd(14),out.join(' ')+(p?' [OPEN]':''));
}}
