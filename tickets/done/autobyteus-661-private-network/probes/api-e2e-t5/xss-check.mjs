import { evaluate } from "./cdp.mjs";
import { uiEntry } from "./ui.mjs";
const port = Number(process.argv[2]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = await uiEntry(port);
await m.nav("#/settings?section=extensions"); await sleep(2500);
if (!(await m.js(`!!document.querySelector('iframe')`))) { await m.js(`[...document.querySelectorAll('button')].find((b) => /Show settings/.test(b.textContent))?.click()`); await sleep(4000); }
const frame = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "iframe" && t.url.includes("private-network"));
let page = null; for (let i = 0; i < 30; i++) { page = await evaluate(frame.webSocketDebuggerUrl, `({ text: document.body.innerText, imgs: document.querySelectorAll('img[src="x"]').length, bolds: [...document.querySelectorAll('b')].filter((b) => b.textContent === 'evil').length, xss: typeof window.__xss })`); if (page.text.includes("evil")) break; await sleep(2000); }
await m.js(`document.querySelector('iframe')?.scrollIntoView({ block: 'start' })`); await m.shot("shots/page-escaping.png");
await m.nav("#/nodes"); await sleep(4000);
const app = await m.js(`({ text: document.body.innerText.includes('<img src=x'), imgs: document.querySelectorAll('img[src="x"]').length, xss: typeof window.__xss })`);
console.log(JSON.stringify({ page: { literalShown: page.text.includes("<img src=x onerror=window.__xss=1><b>evil</b>"), injectedImgs: page.imgs, injectedBold: page.bolds, xss: page.xss, machinesLine: (page.text.match(/My machines[^]*?(?=Every machine)/) || [""])[0].replace(/\s+/g, " ").slice(0, 200) }, appWindow: app }, null, 1));
