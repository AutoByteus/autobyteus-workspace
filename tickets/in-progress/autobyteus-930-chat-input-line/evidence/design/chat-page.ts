import { createAgentChatView } from "../../../../../autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts";
import { ensureAgentChatStyles } from "../../../../../autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts";
ensureAgentChatStyles(document);
const at = new Date().toISOString();
const base = { from: "history" as const, at };
const items: any[] = [
  { ...base, id: "1", kind: "user", text: "Find people who ask for a simpler booking tool.", queued: false },
  { ...base, id: "2", kind: "agent", text: "I looked at recent posts and found 12 people who ask for a simpler booking tool. Most of them run small studios and want online payment without a monthly fee.", streaming: false },
  { ...base, id: "3", kind: "user", text: "Only keep posts from this week.", queued: false },
  { ...base, id: "4", kind: "agent", text: "Done. Seven posts are from this week. I removed the other five and rewrote two drafts, because their first sentence no longer matched the post.\n\nThe strongest one is a yoga teacher who wants clients to book and pay on one page. She asked for a recommendation yesterday and has three replies so far.", streaming: false },
  { ...base, id: "5", kind: "user", text: "Make the drafts shorter.", queued: false },
  { ...base, id: "6", kind: "agent", text: "All seven drafts are now under 60 words. Each one answers the person's question first and mentions your product once, at the end.", streaming: false },
];
const updates: any[] = [];
const card = { ...base, id: "7", kind: "error", title: "Codex App Server usage limit reached", reason: "You have hit your usage limit.", retry: null,
  failure: { turnId: "t7", message: "You have hit your usage limit.", runtimeKind: "x", llmModelIdentifier: "m", runtimeName: "Codex", usageLimit: true, resetsAt: null, continuable: true } };
const models = ["Sonnet 5", "Opus 5", "Haiku 5", "Grok 5", "Gemini 4", "DeepSeek V5"].map((n, i) => ({ runtimeKind: "r", llmModelIdentifier: "m" + i, runtimeName: "Claude", providerName: "Provider", modelName: n, settings: null }));
(window as any).start = (working: boolean, chips: boolean, failed = false) => {
  const view = createAgentChatView(document, { agentName: "Lead Finder", subtitle: "Booking tool", placeholder: "Message Lead Finder",
    emptyText: "It knows this search.", suggestions: ["Only keep posts from this week", "Make the drafts shorter"],
    onSubmit() {}, onStop() {}, onRetry() {}, onReload() {}, onNearTop() {},
    switching: { offered: () => true, launch: () => ({ runtimeKind: "x", llmModelIdentifier: "m", llmConfig: null, runtimeName: "Codex", modelName: "GPT-5.5" }), runnableModels: async () => ({ models, suggested: { runtimeKind: "r", llmModelIdentifier: "m0", llmConfig: null } }) } as any,
    voiceInput: { request() {}, subscribe(l: any) { updates.push(l); return () => {}; }, dispose() {} } as any });
  view.draw({ items: chips ? [] : failed ? [...items, card] : items, working, loaded: true, loadError: null, loadingEarlier: false, currentStep: working ? "Searching “booking tool recommendation”" : null });
  (view as any).open();
};
(window as any).voice = (u: any) => updates.forEach((l) => l(u));
