// Probe H-1 (SR-016): http and https on one port, own certificate checked by fingerprint, over the local network address.
// Needs good.crt/.key and other.crt/.key (self-signed, P-256) in the current folder.
import net from 'node:net'; import http from 'node:http'; import https from 'node:https'; import tls from 'node:tls'; import fs from 'node:fs'; import os from 'node:os'
const marker='MARKER-KEY-VALUE', access='vak_'+'x'.repeat(43)
const ip=Object.values(os.networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168|10\.|172\.)/.test(i.address))?.address
const seen=[]; const wire=[]
const handler=(q,r)=>{seen.push(q.headers.authorization??null); r.end(JSON.stringify({tls:!!q.socket.encrypted,client:q.socket.remoteAddress===ip,value:marker}))}
// one port, both protocols: first byte 0x16 = TLS
function serve(name){const h=http.createServer(handler), s=https.createServer({key:fs.readFileSync(name+'.key'),cert:fs.readFileSync(name+'.crt')},handler); s.on('tlsClientError',()=>{})
 const front=net.createServer(c=>{c.on('error',()=>{});c.once('readable',()=>{const b=c.read(1); if(!b) return c.destroy(); c.unshift(b); (b[0]===0x16?s:h).emit('connection',c)})})
 return new Promise(r=>front.listen(0,'0.0.0.0',()=>r(front)))}
// wire recorder between client and server, stands for someone on the network
const tap=port=>new Promise(r=>{const t=net.createServer(c=>{const u=net.connect(port,ip);u.on('error',()=>{});c.on('error',()=>{});c.on('data',d=>{wire.push(d);u.write(d)});u.on('data',d=>{wire.push(d);c.write(d)});c.on('close',()=>u.destroy());u.on('close',()=>c.destroy())});t.listen(0,'0.0.0.0',()=>r(t))})
const fp=n=>new (await0())(fs.readFileSync(n+'.crt')).fingerprint256
import {X509Certificate} from 'node:crypto'; function await0(){return X509Certificate}
async function pinned(port,want){const sock=tls.connect({host:ip,port,rejectUnauthorized:false,minVersion:'TLSv1.3'}); await new Promise((a,b)=>{sock.once('secureConnect',a);sock.once('error',b)})
 if(sock.getPeerCertificate().fingerprint256!==want){sock.destroy();throw new Error('WRONG_CERTIFICATE')} return req(http,{createConnection:()=>sock,host:ip,port,agent:undefined})}
const req=(m,o)=>new Promise((a,b)=>{m.request({...o,path:'/',headers:{authorization:'Bearer '+access},agent:o.createConnection?undefined:false},r=>{let s='';r.on('data',d=>s+=d).on('end',()=>a(JSON.parse(s)))}).on('error',b).end()})
const has=()=>{const t=Buffer.concat(wire).toString('latin1');return t.includes(marker)||t.includes(access)}
const f=await serve('good'), p=f.address().port, t=await tap(p), tp=t.address().port
const ok=(n,c,x='')=>console.log(c?'PASS':'FAIL',n,x)
let a=await req(http,{host:ip,port:tp}); ok('plain http: a listener on the network reads key and access key',has()&&!a.tls)
wire.length=0; a=await pinned(tp,fp('good')); ok('https on the SAME port, pinned certificate: answer arrives',a.tls&&a.value===marker); ok('https: listener reads neither',!has()&&wire.length>0)
wire.length=0; const n0=seen.length; let e=''; const bad=await serve('other'); try{await pinned(bad.address().port,fp('good'))}catch(x){e=x.message} ok('another computer in its place: refused, access key not sent',e==='WRONG_CERTIFICATE'&&seen.length===n0,e)
e='';try{await fetch(`https://${ip}:${p}/`)}catch(x){e=x.cause?.code??x.message} ok('an ordinary program (no pinning) refuses the own certificate',!!e,e)
const T=async(fn)=>{const s=performance.now();for(let i=0;i<50;i++)await fn();return ((performance.now()-s)/50).toFixed(1)+' ms'}
console.log('time per new connection: http',await T(()=>req(http,{host:ip,port:p})),'| https',await T(()=>pinned(p,fp('good')))); process.exit(0)
