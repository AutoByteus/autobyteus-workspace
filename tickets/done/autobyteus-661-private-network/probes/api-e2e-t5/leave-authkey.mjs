// T-5 page: Leave (with its confirmation) → not joined; "Use an auth key instead" with a made-up key → the approved
// refusal; the key never in a log. Usage: node leave-authkey.mjs <cdp>
import { evaluate } from "./cdp.mjs";
const port = Number(process.argv[2]);
const frame = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "iframe" && t.url.includes("private-network"));
const ev = (e) => evaluate(frame.webSocketDebuggerUrl, e);
const text = () => ev(`document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 500)`);
const press = (re) => ev(`(() => { const b = [...document.querySelectorAll('button, a')].find((x) => ${re}.test(x.textContent.trim())); b?.click(); return b?.textContent.trim() ?? null; })()`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const leave1 = await press(/^Leave this private network$/); await sleep(800);
const confirm = await text();
const leave2 = await press(/^Leave$|^Leave the network$|^Leave this private network$/); await sleep(5000);
const afterLeave = await text();
const keyLink = await press(/Use an auth key instead/); await sleep(800);
const KEY = "tskey-auth-kAPIE2ET5FAKE-1234567890abcdefghij";
const typed = await ev(`(() => { const i = document.querySelector('input[type="password"], input[type="text"], input'); if (!i) return false; i.value = ${JSON.stringify(KEY)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const submit = await press(/^(Join|Use this key|Use key|Join with this key)$/); await sleep(6000);
const afterKey = await text();
console.log(JSON.stringify({ leave1, confirm, leave2, afterLeave, keyLink, typed, submit, afterKey: afterKey.replace(KEY, "<the key>"), keyShownOnPage: afterKey.includes(KEY) }, null, 1));
