// The SDK's real chat panel (view + stylesheet from a built dist given as PANEL) with a scripted client. Made-up text only.
import { createAgentChatView } from "PANEL/agent-chat-view.js";
import { ensureAgentChatStyles } from "PANEL/agent-chat-styles.js";

ensureAgentChatStyles(document);
const at = new Date().toISOString();
const base = { from: "history", at };
const user = (id, text) => ({ ...base, id, kind: "user", text, queued: false });
const agent = (id, text, streaming = false) => ({ ...base, id, kind: "agent", text, streaming });
const items = [
  user("0a", "Which communities should we watch?"),
  agent("0b", "Three forums for small studio owners, two subreddits about freelancing and one community for yoga teachers. Each had a question about booking in the last two weeks.\n\nI would leave out the large marketing groups: their posts are mostly from agencies selling to each other."),
  user("0c", "Agreed. Leave the marketing groups out."),
  agent("0d", "Done. The search now skips them."),
  user("1", "Find people who ask for a simpler booking tool."),
  agent("2", "I looked at recent posts and found 12 people who ask for a simpler booking tool. Most of them run small studios and want online payment without a monthly fee."),
  user("3", "Only keep posts from this week."),
  agent("4", "Done. Seven posts are from this week. I removed the other five and rewrote two drafts, because their first sentence no longer matched the post.\n\nThe strongest one is a yoga teacher who wants clients to book and pay on one page. She asked for a recommendation yesterday and has three replies so far."),
  user("5", "Make the drafts shorter."),
  agent("6", "All seven drafts are now under 60 words. Each one answers the person's question first and mentions your product once, at the end."),
];
const earlier = [user("e1", "What did you search for?"), agent("e2", "Posts that ask for a booking tool, a scheduling tool or a calendar with payment, from the last month.")];
const card = { ...base, id: "7", kind: "error", title: "Codex App Server usage limit reached", reason: "You have hit your usage limit.", retry: null,
  failure: { turnId: "t7", message: "You have hit your usage limit.", runtimeKind: "x", llmModelIdentifier: "m", runtimeName: "Codex", usageLimit: true, resetsAt: null, continuable: true } };
const models = ["Sonnet 5", "Opus 5", "Haiku 5", "Grok 5", "Gemini 4", "DeepSeek V5"].map((n, i) => ({ runtimeKind: "r", llmModelIdentifier: "m" + i, runtimeName: "Claude", providerName: "Provider", modelName: n, settings: null }));
const sentences = Array.from({ length: 30 }, (_, i) => `Draft ${i + 1} answers the question first and names the product once, at the end of the reply.`);

let view;
const state = { items, working: false, loaded: true, loadError: null, loadingEarlier: false, currentStep: null };
const draw = (change) => { Object.assign(state, change); view.draw({ ...state }); };

window.panel = {
  mount() {
    view = createAgentChatView(document, { agentName: "Lead Finder", subtitle: "Booking tool", placeholder: "Message Lead Finder",
      emptyText: "It knows this search.", suggestions: ["Only keep posts from this week", "Make the drafts shorter"],
      onSubmit() {}, onStop() {}, onRetry() {}, onReload() {}, onNearTop() {},
      switching: { offered: () => true, launch: () => ({ runtimeKind: "x", llmModelIdentifier: "m", llmConfig: null, runtimeName: "Codex", modelName: "GPT-5.5" }), runnableModels: async () => ({ models, suggested: { runtimeKind: "r", llmModelIdentifier: "m0", llmConfig: null } }) },
      voiceInput: { request() {}, subscribe() { return () => {}; }, dispose() {} } });
    view.draw({ ...state });
    view.open();
  },
  idle: () => draw({ items, working: false, currentStep: null, loaded: true, loadError: null, loadingEarlier: false }),
  working: () => draw({ items, working: true, currentStep: "Searching “booking tool recommendation”" }),
  empty: () => draw({ items: [], working: false }),
  loading: () => draw({ items: [], loaded: false }),
  loadError: () => draw({ items: [], loaded: true, loadError: "The node did not answer." }),
  failed: () => draw({ items: [...items, card], working: false, loadError: null, loaded: true }),
  /** The reply as it arrives: the user's message, then the agent's text growing sentence by sentence. */
  stream: (count) => draw({ items: [...items, user("s0", "Write thirty drafts."), agent("s1", sentences.slice(0, count).join("\n\n"), true)], working: true, currentStep: null }),
  streamEnd: () => draw({ items: [...items, user("s0", "Write thirty drafts."), agent("s1", sentences.join("\n\n"))], working: false, currentStep: null }),
  loadingEarlier: () => draw({ items, loadingEarlier: true }),
  prependEarlier: () => draw({ items: [...earlier, ...items], loadingEarlier: false }),
};
