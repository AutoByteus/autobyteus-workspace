// GraphQL from desktop D's main window to its embedded node (the desktop attaches its own credential).
import { uiEntry } from "./ui.mjs";
const [port, srv, query] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const m = await uiEntry(port);
console.log(JSON.stringify(await m.js(`fetch('http://127.0.0.1:${srv}/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: ${JSON.stringify(query)} }) }).then((r) => r.json())`), null, 1));
