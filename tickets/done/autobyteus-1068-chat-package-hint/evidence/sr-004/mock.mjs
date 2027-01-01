import { createRequire } from 'module'
const r=createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint/autobyteus-web/package.json')
const {chromium}=r('playwright-core')
const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
const A='class="rounded font-medium text-blue-600 hover:underline"'
const ico='<svg class="ml-1 inline h-3.5 w-3.5 align-[-0.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"/></svg>'
const V={
 one:{en:`You haven't imported the <a ${A}>AutoByteus agent package${ico}</a> yet. <a ${A}>Import it in Settings</a>.`},
 two:{en:`You haven't imported the <a ${A}>AutoByteus agent package${ico}</a> yet.<br><a ${A}>Import it in Settings</a> to get ready-made agents and agent teams.`,
      zh:`你还没有导入 <a ${A}>AutoByteus 智能体包${ico}</a>。<br><a ${A}>在设置中导入</a>，即可获得现成的智能体和智能体团队。`}}

const X=[['f-en',1440,900,'en','two',20,64],['f-zh',1440,900,'zh','two',20,64],['f-1024',1024,640,'en','two',18,28],['f-390',390,780,'en','two',18,56]]
for(const [n,w,h,l,v,fs,top] of X){
const c=await b.newContext({viewport:{width:w,height:h}})
await c.addInitScript((l)=>{localStorage.setItem('autobyteus.prototype.builderPackage','missing');if(l==='zh')localStorage.setItem('autobyteus.localization.preference-mode','zh-CN')},l)
const p=await c.newPage()
await p.goto('http://127.0.0.1:4068/chat');await p.waitForTimeout(2000)
console.log(n,JSON.stringify(await p.evaluate(({h,fs,top})=>{
 const old=document.querySelector('[data-test=chat-package-hint]');if(!old)return 'no hint'
 old.style.display='none'
 const s=document.querySelector('[data-test=chat-new]');s.style.position='relative'
 const d=document.createElement('p');d.className='text-center text-gray-700';d.style.cssText=`position:absolute;left:0;right:0;top:${top}px;padding:0 24px;font-size:${fs}px;line-height:${Math.round(fs*1.67)}px`;d.innerHTML=h
 s.append(d)
 const r=d.getBoundingClientRect(),t=document.querySelector('[data-test=chat-new-target]').getBoundingClientRect()
 return {bottom:r.bottom,title:t.top,page:s.getBoundingClientRect().top}
},{h:V[v][l]||V.two.en,fs,top})))
await p.screenshot({path:`/tmp/h4/t-${n}.png`}); await c.close()}
await b.close()
