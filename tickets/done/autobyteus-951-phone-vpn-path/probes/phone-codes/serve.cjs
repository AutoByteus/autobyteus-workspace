const http=require('http'),fs=require('fs');const q=JSON.parse(fs.readFileSync('/tmp/p951/qr.json'));
const ui='http://127.0.0.1:9462/ui/';
const csp=`sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' ${ui}; style-src 'unsafe-inline' ${ui}; img-src ${ui} data:; connect-src 'none'`;
http.createServer((r,s)=>{
 if(r.url==='/ui/index.html'){s.setHeader('content-security-policy',csp);s.setHeader('content-type','text/html');
  return s.end(`<body style="margin:0;background:#fff"><div id=r></div><script>
  let n=0;addEventListener('message',e=>{const m=e.data;if(m.locale){if(m.open?.panel==='addPhone')parent.postMessage({id:'1',call:'addPhone',input:{}},'*');return}
   const rows=m.output.qr,size=rows.length;let d='';rows.forEach((row,y)=>{for(const run of row.matchAll(/1+/g))d+='M'+run.index+' '+y+'h'+run[0].length+'v1h-'+run[0].length+'z'});
   document.getElementById('r').innerHTML='<svg role="img" aria-label="QR code" width="208" height="208" viewBox="-4 -4 '+(size+8)+' '+(size+8)+'" shape-rendering="crispEdges"><path fill="#000" d="'+d+'"/></svg>'})</script>`)}
 s.setHeader('content-type','text/html');s.end(`<body style="margin:0"><iframe id=f sandbox="allow-scripts" src="/ui/index.html" style="border:0;width:300px;height:300px"></iframe><script>
 const q=${JSON.stringify(q.rows)};let calls=0;addEventListener('message',e=>{if(e.source!==f.contentWindow)return;calls++;document.title='calls '+calls;f.contentWindow.postMessage({id:e.data.id,ok:true,output:{device:'dev_1',qr:q}},'*')});
 f.onload=()=>f.contentWindow.postMessage({locale:'en',ownComputer:true,nodeName:'Home Mac',open:{panel:'addPhone'}},'*')</script>`)
}).listen(9462,'127.0.0.1');
