const { JSDOM } = require(require.resolve('jsdom', { paths: [process.cwd()] }));
const dom = new JSDOM(`<div data-test="run-list-scroll"><ul>
<li data-test="run-list-row" data-kind="agent"><div><button data-test="run-list-disclosure" aria-expanded="false" id="a1"></button><button data-test="workspace-agent-run-row" id="a2"></button></div></li>
<li data-test="run-list-row" data-kind="team"><div><button data-test="run-list-disclosure" aria-expanded="false" id="t1"></button><button data-test="workspace-team-row-t" aria-expanded="false" id="t2"></button></div></li>
<li data-test="run-list-row" data-kind="org"><div><button data-test="run-list-disclosure" aria-expanded="false" id="o1"></button><button data-test="agent-org-run-open-o" aria-expanded="false" id="o2"></button></div>
<div data-test="agent-org-team-row-x" aria-expanded="false" id="ot1"><button data-test="agent-org-team-disclosure-x" aria-expanded="false" id="ot2"></button></div></li>
</ul></div>`);
const s = '[data-test="run-list-scroll"] [aria-expanded="false"]:not([data-test="run-list-disclosure"]):not([data-test^="agent-org-team-disclosure-"]), [data-test="run-list-scroll"] [data-test="run-list-row"][data-kind="agent"] [data-test="run-list-disclosure"][aria-expanded="false"]';
console.log('runs-view loop clicks:', [...dom.window.document.querySelectorAll(s)].map(e => e.id).join(','));
