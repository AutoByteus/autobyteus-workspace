import fs from 'node:fs';
const { marked } = await import('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/node_modules/.pnpm/marked@16.4.2/node_modules/marked/lib/marked.esm.js');
const slug = (t) => t.trim().toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\w\- ]/g, '').replace(/ /g, '-');
marked.use({ gfm: true, renderer: { heading({ tokens, depth }) { const text = this.parser.parseInline(tokens); return `<h${depth} id="${slug(text.replace(/<[^>]+>/g, ''))}">${text}</h${depth}>\n`; } } });
const css = 'body{font:16px/1.5 -apple-system,Segoe UI,Helvetica,Arial;max-width:980px;margin:24px auto;padding:0 24px;color:#1f2328}table{border-collapse:collapse}td,th{border:1px solid #d1d9e0;padding:6px 13px}code{background:#eff1f3;padding:.2em .4em;border-radius:6px;font-size:85%}h2{border-bottom:1px solid #d1d9e0}';
for (const f of ['TESTING', 'RELEASE']) {
  const html = marked.parse(fs.readFileSync(`${f}.head.md`, 'utf8'));
  fs.writeFileSync(`${f}.html`, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const links = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  const broken = [...new Set(links.filter((l) => !ids.has(l)))];
  const tables = [...html.matchAll(/<table>[\s\S]*?<\/table>/g)].map((t) => ({ rows: (t[0].match(/<tr>/g) || []).length, head: (t[0].match(/<th[^>]*>([^<]*)/) || [])[1] }));
  console.log(f, JSON.stringify({ headings: ids.size, links: links.length, brokenAnchors: broken, tables: tables.length, cheapGatesTable: tables.find((t) => t.head?.startsWith('The ticket changed')) ?? null }));
}
