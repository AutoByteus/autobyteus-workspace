#!/bin/bash
# API-06 probe app: the packed starter plus a declared secret field, a non-entry backend file that throws
# (src/backend/pricing.ts) and a page button that calls the typed `quote` command. Committed in the starter's
# local git so API-06 can restore its page edit.
set -euo pipefail
P=/private/tmp/ab810-api/starter/ts-journey
cd "$P"
node -e '
const fs=require("fs");const m=JSON.parse(fs.readFileSync("application.json","utf8"));
m.configurationFields=[{key:"priceServiceKey",label:"Price service key",kind:"secret"}];
fs.writeFileSync("application.json",JSON.stringify(m,null,2)+"\n");'
cat > src/backend/pricing.ts <<'TS'
export type QuoteInput = { item: string; quantity: number };

// A non-entry module: its stack line must name this file (AC-004).
export function priceFor(input: QuoteInput, serviceKey: string): number {
  if (input.quantity > 10) {
    throw new Error(`Price service refused ${input.quantity} x ${input.item} for key ${serviceKey}`);
  }
  return input.quantity * 3;
}
TS
node -e '
const fs=require("fs");let s=fs.readFileSync("src/backend/index.ts","utf8");
s=s.replace("import { defineApplication } from \x27@autobyteus/application-backend-sdk\x27;","import { defineApplication } from \x27@autobyteus/application-backend-sdk\x27;\nimport { priceFor, type QuoteInput } from \x27./pricing.js\x27;");
s=s.replace("  commands: {\n","  commands: {\n    quote: async (input: QuoteInput, context) => {\n      const key = await context.configuration.resolveSecret(\x27priceServiceKey\x27);\n      return { total: priceFor(input, key.reveal()) };\n    },\n");
fs.writeFileSync("src/backend/index.ts",s);
let a=fs.readFileSync("src/frontend/app.ts","utf8");
a=a.replace("    `;\n  },\n});","    `;\n    rootElement.insertAdjacentHTML(\x27beforeend\x27, \x27<button id=\"quote-big\" type=\"button\">Quote 11 widgets</button><p id=\"quote-result\"></p>\x27);\n    document.getElementById(\x27quote-big\x27)?.addEventListener(\x27click\x27, async () => {\n      const out = document.getElementById(\x27quote-result\x27);\n      if (!out) return;\n      try {\n        const quote = await applicationClient.backend.command(\x27quote\x27, { item: \x27widget\x27, quantity: 11 });\n        out.textContent = `total ${quote.total}`;\n      } catch (error) {\n        out.textContent = `error: ${error instanceof Error ? error.message : String(error)}`;\n      }\n    });\n  },\n});");
fs.writeFileSync("src/frontend/app.ts",a);'
grep -n "quote" src/backend/index.ts src/frontend/app.ts | head; grep -n "throw" src/backend/pricing.ts
npm run typecheck
git add -A && git -c user.email=probe@example.invalid -c user.name=probe commit -qm "API-06 probe app" && echo "== probe app committed"
