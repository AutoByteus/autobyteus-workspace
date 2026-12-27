// Reads one Claude account's usage: a query whose input never yields, so no message and no tokens.
import { createRequire } from "node:module";
const sdk = await import(process.env.SDK);
let end; const never = new Promise(r => { end = r; });
const env = { ...process.env }; delete env.SDK; delete env.LABEL; delete env.CLAUDE;
const t = Date.now();
const q = sdk.query({ prompt: (async function* () { await never; })(), options: { pathToClaudeCodeExecutable: process.env.CLAUDE, env, cwd: process.env.HOME, settingSources: [], persistSession: false } });
const kill = setTimeout(() => { console.log(process.env.LABEL, "timed out"); process.exit(1); }, 30000);
try {
  const m = Object.getOwnPropertyNames(Object.getPrototypeOf(q)).filter(n => /usage/i.test(n));
  const a = await q.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
  const l = a?.rate_limits?.limits ?? [];
  console.log(process.env.LABEL, `${Date.now() - t} ms`, "available:", a?.rate_limits_available);
  for (const x of l) console.log("   ", x.kind, x.scope?.model?.display_name ?? "", "left", x.percent == null ? null : 100 - x.percent, "% resets", x.resets_at);
} catch (e) { console.log(process.env.LABEL, "failed:", String(e.message).slice(0, 160)); }
clearTimeout(kill); end(); q.close?.(); process.exit(0);
