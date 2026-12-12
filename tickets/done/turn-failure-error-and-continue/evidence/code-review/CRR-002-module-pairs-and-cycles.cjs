const fs=require('fs');const load=f=>{const g={};for(const k of Object.keys(JSON.parse(fs.readFileSync(f)))){const [a,b]=k.split(' -> ');(g[a]??=new Set()).add(b);(g[b]??=new Set());}return g;};
const pairs=g=>{const s=new Set();for(const a in g)for(const b of g[a])if(g[b]?.has(a))s.add([a,b].sort().join(' <-> '));return s;};
const scc=g=>{let i=0;const idx={},low={},st=[],on=new Set(),out=[];const sc=v=>{idx[v]=low[v]=i++;st.push(v);on.add(v);for(const w of g[v]){if(idx[w]===undefined){sc(w);low[v]=Math.min(low[v],low[w]);}else if(on.has(w))low[v]=Math.min(low[v],idx[w]);}if(low[v]===idx[v]){const c=[];let w;do{w=st.pop();on.delete(w);c.push(w);}while(w!==v);if(c.length>1)out.push(c);}};for(const v in g)if(idx[v]===undefined)sc(v);return out;};
const [B,H]=[load(process.argv[2]),load(process.argv[3])];const pb=pairs(B),ph=pairs(H);
console.log('pairs base',pb.size,'head',ph.size);console.log('NEW pairs',[...ph].filter(p=>!pb.has(p)));console.log('REMOVED pairs',[...pb].filter(p=>!ph.has(p)));
const sb=scc(B),sh=scc(H);console.log('SCC sizes base',sb.map(c=>c.length),'head',sh.map(c=>c.length));
const inB=new Set(sb.flat()),inH=new Set(sh.flat());console.log('entering cycle',[...inH].filter(x=>!inB.has(x)));console.log('leaving cycle',[...inB].filter(x=>!inH.has(x)));
