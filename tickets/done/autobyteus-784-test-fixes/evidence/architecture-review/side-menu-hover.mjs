import { createRequire } from 'node:module'
const require = createRequire('/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes/autobyteus-web/package.json')
const { chromium } = require('playwright-core')
// Same handlers and timer as ChatModelMenu.vue (openSubmenu / clearHoverTimer, 90 ms); only the side menu's parent differs.
const page_ = (inside) => `<style>body{margin:0}#menu{position:absolute;left:50px;top:200px;width:200px}.row{position:relative;height:32px}#sub{position:absolute;left:205px;width:200px;height:200px;background:#ddd}</style>
<div id=menu><div id=list>${['X','B','A'].map(r=>`<div class=row data-r=${r}>${r}</div>`).join('')}</div></div>
<script>let sub=null,timer=null,log=[];const menu=document.getElementById('menu');const el=document.createElement('div');el.id='sub';
const clear=()=>{clearTimeout(timer);timer=null}
const apply=(r)=>{sub=r;log.push(r);const row=document.querySelector('[data-r='+r+']');if(${inside}){el.style.bottom='-5px';row.append(el)}else{el.style.bottom=(menu.getBoundingClientRect().bottom-row.getBoundingClientRect().bottom-5)+'px';menu.append(el)}}
const open=(r)=>{clear();if(sub===null)apply(r);else timer=setTimeout(()=>apply(r),90)}
document.querySelectorAll('.row').forEach(d=>d.addEventListener('mouseenter',()=>open(d.dataset.r)))</script>`
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-mock-keychain','--password-store=basic'] })
for (const inside of [true,false]) { const p = await b.newPage(); await p.setContent(page_(inside))
  await p.mouse.move(150,280); await p.waitForTimeout(200)         // hover row A (264..296): its side menu opens
  await p.mouse.move(230,250); await p.waitForTimeout(30)           // cross row B (232..264) for 30 ms
  await p.mouse.move(300,220); await p.waitForTimeout(300)          // inside A's side menu
  console.log(inside ? 'side menu inside the row (today)' : 'side menu beside the list (design)', await p.evaluate(()=>({shown:sub,log})))
}
await b.close()
