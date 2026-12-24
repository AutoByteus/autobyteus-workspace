// No network traffic: the mDNS server is replaced; only what the library registers is read.
const os=require('os');const B=process.argv[2];
let ip='192.0.2.10';os.networkInterfaces=()=>({en0:[{address:ip,family:'IPv4',internal:false,mac:'02:00:00:00:00:01',cidr:ip+'/24'}]});
const {Registry}=require(B+'/dist/lib/registry.js');const {Server}=require(B+'/dist/lib/mdns-server.js');
const s=Object.create(Server.prototype);s.registry={};let sent=[];s.mdns={respond:(r,cb)=>{sent.push(r);cb&&cb()},query(){},on(){},once(){},removeListener(){}};
const r=new Registry(s);const svc=r.publish({name:'n',type:'autobyteus',port:1,probe:false,host:'h.local'});
setTimeout(()=>{sent=[];ip='192.0.2.23';s.respondToQuery({questions:[{type:'PTR',name:'_autobyteus._tcp.local'}]});
console.log('address now',ip,'announced',sent.flatMap(x=>x.additionals.filter(a=>a.type==='A').map(a=>a.data)));process.exit()},300);
