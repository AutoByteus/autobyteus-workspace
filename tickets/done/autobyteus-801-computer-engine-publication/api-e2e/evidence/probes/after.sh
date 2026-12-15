set -eu
cd /private/tmp/a801
node <<'JS'
const fs=require('fs');
const journal='/private/tmp/a801w/autobyteus-server-ts/tests/.tmp/ag-Ows6BG/memory/agents/check801_cd984f322c5440a68e539bb806155195/work_journal/work_journal_active.md';
const w=fs.watch(journal,()=>{try{const lines=fs.readFileSync(journal,'utf8').split('\n').filter(l=>/Destroy computer|Remove computer|cmp_97104874c0|6ea7fe70f68d|Create computer/.test(l)).map(l=>l.split(' [↗]')[0]);if(lines.length>=6)fs.writeFileSync('ev/agent-answer.txt',lines.join('\n')+'\n')}catch{}});
const check=()=>{if(fs.readFileSync('ev/agent.jsonl','utf8').split('"event":"cleanup","processes":0').length>=3)process.exit(0)};
fs.watch('ev/agent.jsonl',check);check();setTimeout(()=>process.exit(1),450000)
JS
exec bash scripts/rest.sh
