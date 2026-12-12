// What the devkit generates from an application.json (AC-009): one tool, one choice setting and more.
import "@autobyteus/application-backend-sdk";
declare module "@autobyteus/application-backend-sdk" {
  interface ApplicationDeclarations {
    manifest: {"agentTools":[{"name":"save_note","description":"Save a note","inputSchema":{"type":"object","properties":{"title":{"type":"string"},"count":{"type":"integer"},"mood":{"type":"string","enum":["calm","busy"]},"tags":{"type":"array","items":{"type":"string"}}},"required":["title"]}}],"configurationFields":[{"key":"region","label":"Region","kind":"choice","options":[{"value":"eu","label":"EU"},{"value":"us","label":"US"}]},{"key":"maxLeads","label":"Max leads","kind":"number","default":25},{"key":"sources","label":"Sources","kind":"multiChoice","options":[{"value":"reddit","label":"Reddit"},{"value":"hn","label":"HN"}],"default":["reddit"]},{"key":"apiKey","label":"API key","kind":"secret"}]};
  }
}
