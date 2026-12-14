import { chromium, webkit } from "/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app/node_modules/playwright-core/index.mjs";
const html = (rule) => `<style>body{font-family:system-ui;margin:20px} textarea{width:260px;min-height:44px;padding:11px 14px;font-size:16px;line-height:1.45;resize:none;border:1px solid #ccc;border-radius:22px;box-sizing:border-box;overflow:hidden} ${rule}</style>
<textarea rows="1" placeholder="Ask about these leads, or ask for more"></textarea>`;
for (const [name, type] of [["chromium", chromium], ["webkit", webkit]]) {
  let b; try { b = await type.launch(name === "chromium" ? { channel: "chrome" } : {}); } catch (e) { console.log(name, "unavailable:", e.message.split("\n")[0]); continue; }
  const p = await b.newPage({ viewport: { width: 320, height: 120 } });
  for (const [tag, rule] of [["before", ""], ["after", "textarea::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"]]) {
    await p.setContent(html(rule)); await p.screenshot({ path: `/tmp/sd830/${name}-${tag}.png` });
  }
  console.log(name, "ok", b.version()); await b.close();
}
