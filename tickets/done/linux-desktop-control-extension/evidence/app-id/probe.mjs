import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { setTimeout as sleep } from 'node:timers/promises'
const { testDesktop } = await import(path.resolve('tests/desktop-control-live/test-desktop.mjs'))
const d = await testDesktop(); const uid = process.getuid()
const name = execFileSync('docker',['ps','--format','{{.Names}}'],{encoding:'utf8'}).split('\n').find((n)=>n.startsWith(`desktop-control-live-${process.pid}`))
const scopes = ['app-gnome-autobyteus\\x2dmanaged-111.scope','app-autobyteus-managed-222.scope','app-gnome-other-333.scope']
const base = `/sys/fs/cgroup/user.slice/user-${uid}.slice/user@${uid}.service/app.slice`
try { execFileSync('docker',['exec','-u','root',name,'sh','-c',`mkdir -p ${base}; ${scopes.map((s)=>`mkdir -p '${base}/${s}'; chown ${uid} '${base}/${s}/cgroup.procs'`).join('; ')}; chown ${uid} /sys/fs/cgroup/cgroup.procs; ls ${base}`],{stdio:'inherit'}) } catch (e) { await d.remove(); throw e }
const ID='com.autobyteus.DesktopControl', FILE=`~/.local/share/applications/${ID}.desktop`
const write=(extra='')=>d.sh(`mkdir -p ~/.local/share/applications; printf '[Desktop Entry]\\nType=Application\\nName=AutoByteus Desktop Control\\n${extra}' > ${FILE}`)
const FULL='Exec=/bin/true\\nNoDisplay=true\\n'
const reg=()=>{const t=d.sh('cat /tmp/register.log 2>/dev/null; rm -f /tmp/register.log; true').trim().split('\n').pop();return t}
const grant=()=>/\{[^}]*\}/.exec(d.sh(`gdbus call --session --dest org.freedesktop.impl.portal.PermissionStore --object-path /org/freedesktop/impl/portal/PermissionStore --method org.freedesktop.impl.portal.PermissionStore.Lookup remote-desktop ${d.record()?.restoreToken} 2>&1 || true`))?.[0]??'none'
const env=(scope,id=ID)=>({...(id?{PROBE_APP_ID:id}:{}),...(scope!=null?{PROBE_SCOPE:scopes[scope]}:{})})
const allow=async(v,pic)=>{const p=await d.part({},v); reg(); if(pic){ await p.actions.allow(d.ctx); await sleep(6000); d.sh('python3 /tmp/dshot.py /tmp/prompt.png'); fs.writeFileSync(pic,execFileSync('docker',['exec',name,'cat','/tmp/prompt.png'],{maxBuffer:1e8})); await d.answer(p,'interaction','share') } else await d.allow(p); const r=reg(); await p.stop(d.ctx); await sleep(1200); return `${r} -> grant ${grant()}`}
const use=async(v)=>{const p=await d.part({},v); reg(); let a; try{const x=await d.view(p); a=x.picture?'picture':`${x.outcome}: ${x.reason}`}catch(e){a='threw '+e.message}; const s=await d.page(p); const r=reg(); await p.stop(d.ctx); await sleep(1200); return `${r} -> ${a}; card ${s.state}`}
const forget=async()=>{const p=await d.part(); await p.actions.forget(d.ctx); await p.stop(d.ctx); await sleep(500)}
execFileSync('docker',['cp','-q','dshot.py',`${name}:/tmp/dshot.py`])
const step=async(t,f)=>{try{console.log(t,'\n   ',await f())}catch(e){console.log(t,'\n    ERROR',e.message)}}
try{
 d.sh(`mkdir -p ~/.local/share/applications/autobyteus; printf '[Desktop Entry]\\nType=Application\\nName=AutoByteus\\nExec=/bin/true\\n' > ~/.local/share/applications/autobyteus/managed.desktop`); await sleep(2000)
 await step('0a no register, scope managed: allow',()=>allow(env(0,'')))
 await step('0b no register, scope managed(form 2): use',()=>use(env(1,'')))
 await step('0c no register, no scope: use',()=>use(env(null,'')))
 await forget(); write(FULL)
 await step('1 own id, file written 0 s before, no scope: allow + picture of the window',()=>allow(env(null),'prompt-own-id.png'))
 for (const [i,t] of [[0,'gnome managed'],[1,'electron managed'],[2,'other app'],[null,'no scope']]) await step(`2 own id, used from scope ${t}`,()=>use(env(i)))
 d.sh(`rm ${FILE}`); await sleep(1500); await step('3 file removed: use',()=>use(env(0)))
 write(FULL); await step('4 file back, at once: use',()=>use(env(0)))
 write('NoDisplay=true\\n'); await sleep(1500); await step('5 file without Exec: use',()=>use(env(0)))
}finally{await d.remove()} process.exit(0)
