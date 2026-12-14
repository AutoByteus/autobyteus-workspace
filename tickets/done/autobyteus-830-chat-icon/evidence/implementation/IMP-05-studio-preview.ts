// IMP-05 | autobyteus-830 | local interactive preview, Lead Radar 36404ac + SDK 716f3eb46c.
// Run via vite-node in disposable Lead Radar clone, with project test doubles only (see handoff).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { startEnvironment, makeSyntheticKey, gate, heldBy, runSearch, waitWorkEnded,
  PROFILE_WITH_SITE, searchThenChat, callTool } from './tests/e2e/support/harness.js';
import { reserveLoopbackPort, startStudioWeb, loadBrowser } from './tests/e2e/support/studio-web.js';
import { POSTS, POST_AGE_DAYS, quoteOf, dayOf } from './tests/e2e/support/corpus.js';
import { answerFromCorpus } from './tests/e2e/support/tavily-stub.js';

const webDir = process.env.AUTOBYTEUS_WEB_DIR!;
const output = process.env.SHOTS!;
fs.mkdirSync(output);
let web, browser, env, hold;
let lastPage, lastApp, searchId;
const errors = [];
let stage = 'node';
const note = (s:string) => { stage = s; console.log(s); };
const posts = [POSTS.redditAsk, POSTS.redditPain, POSTS.hnAsk];
const reasons = ['A small agency needs an automatic calendar check before each client can book.',
  'They are willing to pay to replace the email exchange with a booking link.',
  'The team specifically wants an open source, self-hosted tool.'];
const query = 'scheduling tool double booking';
const search = 'Find small agencies struggling with double booking for Cal.com';
const launch = [
  () => callTool('submit_profile', PROFILE_WITH_SITE),
  () => callTool('search_tavily', {query,scope:'posts'}),
  () => callTool('submit_leads', {queriesRun:[query], leads:posts.map((post,i)=>({
    url:post.url, platform:i===2?'hackernews':'reddit', title:post.title, quote:quoteOf(post,0,10),
    reason:reasons[i], score:9-i,kind:i===1?'complaining':'asking',postedAt:dayOf([POST_AGE_DAYS.redditAsk,POST_AGE_DAYS.redditPain,POST_AGE_DAYS.hnAsk][i])
  }))}),
  () => callTool('submit_drafts',{drafts:posts.map(post=>({leadUrl:post.url,text:"Have you tried checking your team's availability before offering a time? Disclosure: I work on Cal.com."}))}),
  () => ({kind:'text',text:'I found 3 leads and wrote 3 drafts.'}),
];
try {
  const port = await reserveLoopbackPort();
  env = await startEnvironment({allowedOrigin:'http://127.0.0.1:'+port});
  note('isolated node ready');
  env.tavily.setBehavior(answerFromCorpus);
  assert.equal((await env.configure([{key:'tavilyApiKey',action:'SET_SECRET',secret:makeSyntheticKey()}])).status,200);
  env.model.setScript(searchThenChat(launch,{}));
  note('fixture search');
  const result = await runSearch(env,search);
  searchId = result.searchId;
  console.log('fixture status',result.final.status,result.final.failureKind??'');
  assert.equal(result.final.status,'done');
  await waitWorkEnded(env,result.searchId);
  note('start Studio');
  web = await startStudioWeb(webDir,port,env.node.baseUrl,env.node.credential);
  const {chromium, executablePath} = loadBrowser(webDir);
  // The same browser and flags as the project's UI e2e. Installed Chrome's headless window is smaller than the emulated
  // viewport, and clicks outside it went to the host page instead of the application iframe (probe-click.log).
  browser = await chromium.launch({headless:true, executablePath, args:['--no-sandbox','--disable-dev-shm-usage']});
  console.log('Chromium',browser.version());
  for(const mobile of [false,true]) {
    const kind = mobile?'phone':'desktop';
    const viewport = mobile?{width:390,height:844}:{width:1440,height:960};
    note(kind+' enter');
    const context = await browser.newContext({viewport,locale:'en-US',timezoneId:'UTC',hasTouch:mobile,deviceScaleFactor:mobile?2:1});
    await context.addInitScript(()=>{ if(window===window.top) localStorage.setItem('autobyteus.localization.preference-mode','en'); });
    const page = await context.newPage();
    page.on('pageerror',e=>{errors.push(e.name);console.log('pageerror',e.name)});
    page.on('console',m=>{if(m.type()==='error'){errors.push('console');console.log('console error',m.text().match(/status of \d+/)?.[0]??'non-HTTP')}});
    page.setDefaultTimeout(45000);
    await page.goto(web.url+'/applications/'+encodeURIComponent(env.applicationId),{waitUntil:'domcontentloaded',timeout:120000});
    await page.locator('[data-testid="application-page-enter"],[data-testid="application-full-mode"]').first().waitFor({timeout:120000});
    if(!(await page.getByTestId('application-full-mode').isVisible())) await page.getByRole('button',{name:'Enter',exact:true}).click();
    const app = page.frameLocator('iframe').first();
    lastPage = page; lastApp = app;
    const button = app.getByTestId('agent-chat-launcher');
    const panel = app.getByTestId('agent-chat-panel');
    const input = app.getByTestId('agent-chat-input');
    const click = async el => mobile?el.tap():el.click();
    const shot = async label=>{
      // Capture the resting state. A button hidden right after a tap keeps Chromium's :hover when it returns, so pass the
      // pointer over it, then park on neutral ground inside the frame (leaving the frame does not clear its hover).
      if(await button.isVisible()) await button.hover();
      await app.locator('.topbar').hover();
      await button.evaluate(async el=>{await document.fonts.ready; await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))});
      await page.screenshot({path:path.join(output,kind+'-'+label+'.png')});
    };
    note(kind+' leads');
    await app.locator('article.lead').first().waitFor({timeout:90000});
    const align = async()=>app.locator('#leads-card').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
    await align();
    const header=await app.locator('.topbar').evaluate(el=>({
      title:el.innerText.trim(),height:el.offsetHeight,pills:el.querySelectorAll('.pill').length,
      scrollMargin:getComputedStyle(document.querySelector('#leads-card')!).scrollMarginTop,
      target:document.querySelector('#leads-card')!.getBoundingClientRect().top,
      viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>innerWidth
    }));
    console.log(JSON.stringify({kind,header}));
    assert.equal(header.title,'Lead Radar');assert(!header.pills&&!header.overflow);
    assert(header.target>=header.height && header.scrollMargin==='72px');
    const inspect = async(label,expected)=>{
      await app.getByRole('button',{name:expected,exact:true}).waitFor();
      await shot(label);
      const facts = await button.evaluate(el=>{
        const r=el.getBoundingClientRect(),css=getComputedStyle(el),dot=el.querySelector('.abc-dot'),spin=el.querySelector('.abc-spin');
        return {name:el.getAttribute('aria-label'),title:el.title,text:el.innerText,hover:el.matches(':hover'),
          size:[r.width,r.height],radius:css.borderRadius,color:css.backgroundColor,
          bottom:innerHeight-r.bottom,right:innerWidth-r.right,
          icon:el.querySelector('svg')?.getBoundingClientRect().width??null,
          spin:spin?.offsetWidth??null,dot:dot?[getComputedStyle(dot).top,getComputedStyle(dot).right,dot.getAttribute('aria-hidden')]:null}
      });
      console.log(JSON.stringify({kind,label,...facts}));
      assert.equal(facts.name,expected); assert.equal(facts.title,expected); assert.equal(facts.text,'');
      assert.deepEqual(facts.size,mobile?[52,52]:[48,48]); assert.equal(facts.radius,'50%');
      assert.equal(facts.right,mobile?16:24); assert.equal(facts.bottom,mobile?16:24);
      assert.equal(facts.spin,label==='working'?20:null);
      assert.equal(facts.icon,label==='working'?null:24);
      assert.equal(facts.color,label==='working'?'rgb(255, 255, 255)':'rgb(79, 70, 229)');
      assert.deepEqual(facts.dot,label==='unseen'?['2px','2px','true']:null);
    };
    note(kind+' closed');
    await inspect('closed','Chat with the agent');
    if(!mobile) {
      // Keyboard only: a button hidden while hovered keeps Chromium's :hover until the pointer passes over it again.
      await button.focus();
      await page.keyboard.press('Enter');
    } else await click(button);
    await panel.waitFor(); assert(await button.isHidden());
    note(kind+' open');
    await app.getByTestId('agent-chat-log').getByText('I found 3 leads and wrote 3 drafts.').waitFor();
    await align(); await shot('open');
    const hint = await input.evaluate(el=>{
      const css=getComputedStyle(el);
      const ctx=document.createElement('canvas').getContext('2d')!;
      ctx.font=css.font;
      return {text:el.placeholder,wrap:getComputedStyle(el,'::placeholder').whiteSpace,
        width:ctx.measureText(el.placeholder).width,available:el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight),
        height:el.clientHeight,scroll:el.scrollHeight};
    });
    console.log(JSON.stringify({kind,hint}));
    assert.equal(hint.text,'Ask about these leads');assert.equal(hint.wrap,'nowrap');
    assert(hint.width<hint.available&&hint.height>=hint.scroll);
    hold=gate();
    const question=mobile?'What should I ask them?':'Which lead should I contact first?';
    env.model.setScript(searchThenChat(launch,{},[heldBy(hold,{kind:'text',text:mobile?'Ask which calendars their team uses and how often two clients book the same slot.':'Start with the Reddit question about double booking. They are looking for a tool right now.'})]));
    await click(input);
    await input.fill(question);
    const sentAt = Date.now();
    await click(app.getByTestId('agent-chat-send'));
    await app.getByTestId('agent-chat-working').waitFor();
    console.log(kind,'working bar visible after ms',Date.now()-sentAt);
    await click(app.getByTestId('agent-chat-close'));
    await align();
    note(kind+' working');
    await inspect('working','Agent working…');
    hold.release();
    note(kind+' reply');
    await waitWorkEnded(env,result.searchId);
    await inspect('unseen','Chat with the agent, new reply');
    await click(button);
    await panel.waitFor();
    await click(app.getByTestId('agent-chat-close'));
    await app.getByRole('button',{name:'Chat with the agent',exact:true}).waitFor();
    assert.equal(await button.locator('.abc-dot').count(),0);
    note(kind+' reply cleared');
    await context.close();
  }
  console.log('browser errors',errors.length);
  assert.equal(errors.length,0);
} catch(e) {
  console.error('PREVIEW FAILED at',stage,e.name,e.code??'',String(e.message).split(':')[0].replace(/[^a-zA-Z ._-]/g,'').slice(0,70));
  console.error('stack',e.stack.split('\n').filter(l=>!/(key|token|secret|credential|password|tavily|auth|own_|headers|Cookie|Bearer|data:)/i.test(l)).slice(-14).map(l=>l.replace(/[A-Za-z0-9_-]{30,}/g,'…').slice(0,200)).join('\n'));
  process.exitCode=1;
  try {
    console.log('model requests',JSON.stringify(env.model.requests.map(r=>[r.userMessageCount,r.toolResults.length,r.turnToolResults.length,r.lastUserMessage.slice(0,40)])));
    const detail = await env.detail(searchId);
    console.log('search',detail.status,'working',detail.working);
    await lastPage.screenshot({path:path.join(output,'failure.png')});
    console.log('chat log',JSON.stringify((await lastApp.getByTestId('agent-chat-log').innerText()).slice(-600)));
  } catch(inner) { console.log('diagnostics failed',inner.name); }
} finally {
  hold?.release();
  await browser?.close();
  await web?.stop();
  await env?.cleanup();
  console.log('cleaned up',Boolean(env));
  if(!env) process.exit(1);
}
