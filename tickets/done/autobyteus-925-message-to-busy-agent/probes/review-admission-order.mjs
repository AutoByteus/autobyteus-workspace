// Model of DS-009 on the admission walk rules of agent-run-input-admission-state.ts, checking order in each ending.
class S{constructor(){this.e=[];this.claim=null;this.turn=null;this.pend=false;this.log=[]}
 add(id){this.e.push({id,st:'queued',t:null,not:null})}
 next(){if(this.claim||this.pend||this.intr)return null;for(const c of this.e){if((c.st==='forwarded'||c.st==='waiting')&&this.turn&&c.t===this.turn)continue;
   if(c.st!=='queued')return null;
   if(!this.turn){c.st='claimed';this.claim=c;this.pend=true;return[c,'start']}
   if(c.not===this.turn)return null;c.st='claimed';c.t=this.turn;this.claim=c;return[c,'append']}return null}
 wait(c){c.st='waiting';this.claim=null}
 refuse(c){c.not=c.t;c.t=null;c.st='queued'}
 take(c){c.st='forwarded';this.log.push(c.id+'>'+c.t)}
 start(c,t){c.st='forwarded';c.t=t;this.claim=null;this.pend=false;this.turn=t;this.log.push(c.id+'>'+t)}
 end(){const t=this.turn;this.turn=null;this.e=this.e.filter(c=>!(c.st==='forwarded'&&c.t===t))}
}
// every interleaving of: refuse m1, refuse m2, terminal(T), arrival of m3; drain after each step
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
let bad=0,n=0;for(const p of perms(['r1','r2','end','m3'])){const s=new S();s.turn='T';s.add('m1');s.add('m2');let k=1;
 const w=[];const drain=()=>{for(let g;(g=s.next());){const[c,d]=g;if(d==='start')s.start(c,'U'+k++);else{s.wait(c);w.push(c)}}};drain();const[a,b]=w;
 for(const x of p){if(x==='r1')s.refuse(a);if(x==='r2')s.refuse(b);if(x==='end')s.end();if(x==='m3')s.add('m3');drain()}
 // m3 may still wait in T (arrived before the end): its intake is closed, so it is refused
 for(const c of s.e)if(c.st==='waiting'&&c.t==='T'){s.refuse(c)}drain();
 for(const c of s.e)if(c.st==='waiting')s.take(c);
 const o=s.log.map(x=>x.slice(0,2)).join();n++;if(o!=='m1,m2,m3'){bad++;console.log(p.join(),s.log.join(' '))}}
console.log(n,'orders,',bad,'out of order');
