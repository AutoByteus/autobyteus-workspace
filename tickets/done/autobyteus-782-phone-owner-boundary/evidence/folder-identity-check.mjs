import fs from 'node:fs'; import path from 'node:path';
const id=p=>{const s=fs.statSync(p,{bigint:true});return s.dev+':'+s.ino};
const D=id('/private/tmp/s782/fs/data');
const closed=p=>{let c; try{c=fs.realpathSync(p)}catch(e){return e.code} let real=c; for(;;){ if(id(c)===D) return 'inside  real='+real; const up=path.dirname(c); if(up===c) return 'OUTSIDE real='+real; c=up;}};
for(const p of ['/tmp/s782/fs/data/db/x.db','/tmp/s782/fs/link/x.db','/private/tmp/s782/fs/DATA/DB/X.db','/System/Volumes/Data/private/tmp/s782/fs/data/db/x.db','/tmp/s782/fs','/tmp/s782/fs/data']) console.log(p,'=>',closed(p));
let t=process.hrtime.bigint(); for(let i=0;i<1000;i++) closed('/tmp/s782/fs/data/db/x.db'); console.log('per check us',Number(process.hrtime.bigint()-t)/1e6);
