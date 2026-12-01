import { uiEntry } from "./ui.mjs";
const m = await uiEntry(Number(process.argv[2]));
await m.js(`[...document.querySelectorAll('button')].find((b) => /Show settings/.test(b.textContent))?.click()`);
await new Promise((r) => setTimeout(r, 4000));
console.log(JSON.stringify(await m.js(`[...document.querySelectorAll('iframe')].map((f) => ({ src: (f.getAttribute('src') || '').slice(0, 140), sandbox: f.getAttribute('sandbox'), h: f.clientHeight }))`)));
await m.js(`document.querySelector('iframe')?.scrollIntoView({ block: 'start' })`);
await m.shot("shots/pn-page-open.png");
