// DS-005 as written: known() every 2 s while RUNNING; re-ask when nothing kept or a problem's answer is older than 10 s.
const run=(name,durs,{fast=0,unreadable=false,limit=1800}={})=>{ // seconds, step 0.1
  const q=durs.map(d=>({d,kept:null,end:null,asks:0})); let nextRead=0,done=null,reads=0;
  for(let i=0;i<=limit*10;i++){const t=i/10; for(const x of q) if(x.end!==null&&t>=x.end){x.end=null; if(!unreadable)x.kept=t;}
    if(t>=nextRead&&done===null){reads++; for(const x of q) if((x.kept===null||t-x.kept>10)&&x.end===null){x.end=t+x.d;x.asks++;}
      if(q.some(x=>x.end!==null)) nextRead=t+2; else done=t;}}
  console.log(name.padEnd(62),'DONE after',done===null?`never (30 min)`:done.toFixed(0)+' s','asks',q.map(x=>x.asks).join('/'),'reads',reads)};
run('one runtime, signed out, answers in 1 s',[1]);
run('one runtime silent 120 s (Codex)',[120]);
run('Codex silent 120 s + another signed out (1.5 s)',[120,1.5]);
run('Codex silent 120 s + Antigravity silent 30 s',[120,30]);
run('Codex silent 120 s + Grok silent 90 s',[120,90]);
run('Antigravity silent 30 s + Grok silent 90 s',[30,90]);
run('Codex 120 + Antigravity 30 + Grok 90',[120,30,90]);
run('account file cannot be read (answer has no identity, not kept)',[0.01],{unreadable:true});
