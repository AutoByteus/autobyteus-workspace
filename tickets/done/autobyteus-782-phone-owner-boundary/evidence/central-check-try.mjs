import {createRequire} from 'node:module'; const r=createRequire(process.argv[2]+'/package.json');
const {buildSchema,graphql,GraphQLError}=r('graphql');
const s=buildSchema('type Query{a:Int b:Int} type Mutation{m:Int}'); const run=[];
s.getQueryType().getFields().a.resolve=()=>{run.push('a');return 1}; s.getQueryType().getFields().b.resolve=()=>{run.push('b');return 2}; s.getMutationType().getFields().m.resolve=()=>{run.push('m');return 3};
const ok=new Set(['Query.a']); for(const t of [s.getQueryType(),s.getMutationType()]) for(const [n,f] of Object.entries(t.getFields())){const inner=f.resolve; f.resolve=(src,args,ctx,info)=>{if(ctx.k!=='owner'&&!(ctx.k==='phone'&&ok.has(t.name+'.'+n))) throw new GraphQLError('no',{extensions:{code:'NODE_ROUTE_NOT_PERMITTED'}}); return inner(src,args,ctx,info)}}
for(const [k,q] of [['phone','{x:b a}'],['phone','fragment F on Query{b} {...F}'],['phone','mutation{m}'],['owner','mutation{m}'],[null,'{a}'],['phone','{__typename}']]){run.length=0; const o=await graphql({schema:s,source:q,contextValue:{k}}); console.log(k,q,JSON.stringify(o.data),o.errors?.map(e=>e.extensions.code).join(),'ran:',run.join());}
