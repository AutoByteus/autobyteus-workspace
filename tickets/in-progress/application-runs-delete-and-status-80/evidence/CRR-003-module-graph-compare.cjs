const fs=require('fs'); const B=JSON.parse(fs.readFileSync('/tmp/cr80g/base.json')), H=JSON.parse(fs.readFileSync('/tmp/cr80g/head.json'));
const keys=o=>new Set(Object.keys(o));
const nb=keys(B), nh=keys(H);
console.log('== NEW module edges (head only)'); for(const k of nh) if(!nb.has(k)) console.log(k, JSON.stringify(H[k]));
console.log('== REMOVED module edges (base only)'); for(const k of nb) if(!nh.has(k)) console.log(k);
const pairs=E=>{const s=new Set(); for(const k of Object.keys(E)){const [a,b]=k.split(' -> '); if(E[b+' -> '+a]) s.add([a,b].sort().join(' <-> '));} return s;};
const pb=pairs(B), ph=pairs(H);
console.log('== two-way pairs base',pb.size,'head',ph.size);
console.log('== NEW two-way pairs'); for(const p of ph) if(!pb.has(p)) console.log(p);
console.log('== REMOVED two-way pairs'); for(const p of pb) if(!ph.has(p)) console.log(p);
const scc=E=>{const adj={}; for(const k of Object.keys(E)){const [a,b]=k.split(' -> '); (adj[a]=adj[a]||[]).push(b); adj[b]=adj[b]||[];}
 let i=0; const idx={},low={},st=[],on={},res=[]; const sc=v=>{idx[v]=low[v]=i++; st.push(v); on[v]=1; for(const w of adj[v]){ if(idx[w]===undefined){sc(w); low[v]=Math.min(low[v],low[w]);} else if(on[w]) low[v]=Math.min(low[v],idx[w]); } if(low[v]===idx[v]){const c=[];let w; do{w=st.pop(); on[w]=0; c.push(w);}while(w!==v); if(c.length>1) res.push(c.sort());}};
 for(const v of Object.keys(adj)) if(idx[v]===undefined) sc(v); return res;};
const sb=scc(B), sh=scc(H);
console.log('== SCC sizes base',sb.map(c=>c.length),'head',sh.map(c=>c.length));
const big=c=>c.length; const bset=new Set(sb.flat()), hset=new Set(sh.flat());
console.log('== modules entering a cycle'); for(const m of hset) if(!bset.has(m)) console.log(m);
console.log('== modules leaving a cycle'); for(const m of bset) if(!hset.has(m)) console.log(m);
