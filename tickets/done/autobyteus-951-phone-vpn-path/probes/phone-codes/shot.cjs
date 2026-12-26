const {chromium}=require('playwright-core');
(async()=>{let b;for(const o of [{},{channel:'chrome'},{channel:'chromium'}]){try{b=await chromium.launch({headless:true,...o});break}catch(e){console.log(String(e).split('\n')[0])}}
for(const dpr of [1,2]){const p=await(await b.newContext({viewport:{width:390,height:400},deviceScaleFactor:dpr})).newPage();p.on('console',m=>console.log('console',m.text()));
await p.goto('http://127.0.0.1:9462/');await p.waitForTimeout(700);console.log(await p.title());await p.screenshot({path:`/tmp/p951/page/qr${dpr}.png`})}await b.close()})()
