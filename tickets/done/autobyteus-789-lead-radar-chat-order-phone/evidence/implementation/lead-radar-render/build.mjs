// Render harness build (autobyteus-789 implementation check). Bundles Lead Radar's real src/frontend/app.ts with only
// `@autobyteus/application-frontend-sdk` (startApplication) replaced by fake-sdk.ts; the agent-chat entry is the real SDK.
// Usage: node build.mjs <lead-radar checkout>   → out/index.html, out/app.js, out/styles.css
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const here = import.meta.dirname;
const app = process.argv[2];
if (!app) throw new Error("Pass the Lead Radar checkout.");
const require = createRequire(join(app, "package.json"));
const esbuild = require("esbuild");
const out = join(here, "out");
mkdirSync(out, { recursive: true });

await esbuild.build({
  entryPoints: [join(app, "src/frontend/app.ts")],
  bundle: true,
  format: "esm",
  outfile: join(out, "app.js"),
  nodePaths: [join(app, "node_modules")],
  plugins: [{
    name: "fake-start",
    setup(build) {
      build.onResolve({ filter: /^@autobyteus\/application-frontend-sdk$/ }, () => ({ path: join(here, "fake-sdk.ts") }));
    },
  }],
  logLevel: "warning",
});
copyFileSync(join(app, "src/frontend/styles.css"), join(out, "styles.css"));
writeFileSync(join(out, "index.html"), readFileSync(join(app, "src/frontend/index.html"), "utf8"));
copyFileSync(join(here, "phone.html"), join(out, "phone.html"));
console.log(`built ${out}`);
