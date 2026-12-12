// Render harness only (autobyteus-789 implementation check): stands in for `@autobyteus/application-frontend-sdk`'s
// `startApplication`, so Lead Radar's real `app.ts` runs in a plain browser tab with a fake backend and a fake agent
// conversation. The chat panel itself is the real SDK (`@autobyteus/application-frontend-sdk/agent-chat`).
// The page state is picked by the URL: ?state=running|done|working|stopped|empty|old
type Listener<T> = (value: T) => void;

const params = new URLSearchParams(location.search);
const STATE = params.get("state") ?? "done";
const DAY = 86_400_000;
const isoDaysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString().slice(0, 10);

const settings = { draftTone: "friendly", disclosureName: "Ryan", platforms: ["reddit", "hackernews", "indiehackers", "linkedin"], maxLeads: 20 };
const profile = {
  productName: "Tallyhook",
  summary: "Invoice reminders for freelancers: polite, automatic follow-ups until the client pays.",
  problems: ["Clients pay late", "Chasing invoices by hand is awkward"],
  idealCustomer: "Freelancers and small agencies who invoice monthly",
  painPhrases: ["client still hasn't paid", "chasing invoices", "net 30 turned into net 90"],
  website: "https://tallyhook.example",
};
const REQUEST = "tallyhook.example — invoice reminders for freelancers. Focus on small agencies and designers who get paid late, not on big companies.";

let leadCounter = 0;
const makeLead = (title: string, score: number, postedAt: string | null, platform = "Reddit", draftText: string | null = null) => {
  leadCounter += 1;
  return {
    leadId: `lead-${leadCounter}`,
    url: `https://www.reddit.com/r/freelance/comments/${leadCounter}/`,
    platform,
    title,
    kind: leadCounter % 3 === 0 ? "complaining" : "asking",
    author: leadCounter % 2 ? `u/maker${leadCounter}` : null,
    postedAt,
    quote: "my client still hasn't paid and I don't know how to ask again without sounding rude",
    score,
    reason: "Asks how to chase a late invoice politely; exactly the problem.",
    quoteCheck: leadCounter % 4 === 0 ? "unverified" : "verified",
    draft: draftText
      ? { draftId: `draft-${leadCounter}`, text: draftText, editedText: null, decision: "pending", decidedAt: null }
      : null,
  };
};

const leads = [
  makeLead("Client still hasn't paid after 60 days, what do I do?", 9, isoDaysAgo(3), "Reddit", "Hi! I had the same problem last year... (disclosure: I'm Ryan and I work on Tallyhook)"),
  makeLead("How do you chase invoices without being awkward?", 8, isoDaysAgo(12), "Hacker News", "Polite reminders on a schedule worked for me. (disclosure: I'm Ryan and I work on Tallyhook)"),
  makeLead("Net 30 turned into net 90 again", 7, isoDaysAgo(40), "Indie Hackers"),
  makeLead("Any tool that reminds clients about unpaid invoices?", 6, null, "LinkedIn"),
  makeLead("Freelance accounting stack 2026", 4, isoDaysAgo(230), "Reddit"),
];

const detail = {
  searchId: "s1",
  request: REQUEST,
  status: STATE === "running" ? "running" : STATE === "stopped" ? "failed" : "done",
  stage: STATE === "running" ? "finding_posts" : "writing_drafts",
  createdAt: new Date(Date.now() - 4 * 60_000).toISOString(),
  finishedAt: STATE === "running" ? null : new Date(Date.now() - 60_000).toISOString(),
  failureKind: STATE === "stopped" ? "stopped" : null,
  failureMessage: STATE === "stopped" ? "You stopped this search." : null,
  settings,
  profile: STATE === "empty" ? null : profile,
  queriesRun: ["client still hasn't paid", "chasing invoices freelancer"],
  leads: STATE === "running" || STATE === "stopped" ? [] : leads,
  companies: [],
  working: STATE === "working",
  conversation: { bindingId: "b1" },
};
if (STATE === "empty") { detail.profile = null; detail.status = "running"; detail.stage = "reading_product"; detail.leads = []; }

const listItem = (overrides: Record<string, unknown>) => ({
  searchId: "s1", request: REQUEST, productName: "Tallyhook", status: detail.status, createdAt: detail.createdAt,
  finishedAt: detail.finishedAt, leadCount: detail.leads.length, working: detail.working, stopped: STATE === "stopped", ...overrides,
});
const list = () => [
  listItem({ leadCount: detail.leads.length, status: detail.status, working: detail.working }),
  listItem({ searchId: "s0", request: "cal.com", productName: "Cal.com", status: "done", leadCount: 12, working: false, stopped: false }),
];

// ---- the agent conversation --------------------------------------------------------------------------------------
const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString();
let entryCounter = 0;
const entry = (turnId: string, rest: Record<string, unknown>) => ({ entryId: `e${++entryCounter}`, turnId, at: at(3), ...rest });
const history: Array<Record<string, unknown>> = STATE === "empty" ? [] : [
  entry("t1", { kind: "USER_MESSAGE", text: `The user's request: ${REQUEST}\nSettings for this search:\n- Sites to search: reddit.com\n- Maximum leads: 20` }),
  entry("t1", { kind: "TOOL_CALL", invocationId: "i1", toolName: "read_web_page", arguments: { url: "https://tallyhook.example" }, outcome: "SUCCEEDED", error: null }),
  entry("t1", { kind: "TOOL_CALL", invocationId: "i2", toolName: "submit_profile", arguments: {}, outcome: "SUCCEEDED", error: null }),
  entry("t1", { kind: "TOOL_CALL", invocationId: "i3", toolName: "search_tavily", arguments: { query: "client still hasn't paid", scope: "posts" }, outcome: "SUCCEEDED", error: null }),
  entry("t1", { kind: "TOOL_CALL", invocationId: "i4", toolName: "submit_leads", arguments: { leads: [1, 2, 3, 4, 5] }, outcome: "SUCCEEDED", error: null }),
  entry("t1", { kind: "TOOL_CALL", invocationId: "i5", toolName: "submit_drafts", arguments: { drafts: [1, 2] }, outcome: "SUCCEEDED", error: null }),
  entry("t1", { kind: "AGENT_TEXT", text: "I found 5 leads; the first two are freelancers asking right now how to chase a late invoice. Two drafts wait for you." }),
];
let working = STATE === "working" || STATE === "running";
const eventListeners = new Set<Listener<unknown>>();
const closeListeners = new Set<Listener<unknown>>();
const emit = (event: Record<string, unknown>) => { for (const listener of eventListeners) listener({ event }); };
const notificationListeners = new Set<Listener<{ topic: string; payload: unknown }>>();
const notify = () => { for (const listener of notificationListeners) listener({ topic: "search-changed", payload: { searchId: "s1" } }); };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** What the agent does for a chat message: steps, two new leads, a re-rank and a rewritten draft, then a reply. */
const answer = async (text: string) => {
  const turn = `t${Date.now()}`;
  history.push(entry(turn, { kind: "USER_MESSAGE", text }));
  working = true;
  detail.working = true;
  notify();
  emit({ type: "TURN_STARTED" });
  await sleep(600);
  emit({ type: "TOOL_STARTED", invocationId: "x1", toolName: "search_tavily", arguments: { query: "late invoice freelancer", scope: "posts", timeRange: "month" } });
  await sleep(1200);
  emit({ type: "TOOL_FINISHED", invocationId: "x1", toolName: "search_tavily", outcome: "SUCCEEDED", error: null });
  emit({ type: "TOOL_STARTED", invocationId: "x2", toolName: "submit_leads", arguments: { leads: [1, 2] } });
  await sleep(500);
  detail.leads = [...detail.leads, makeLead("Designer here: agency hasn't paid in 2 months", 8, isoDaysAgo(5)), makeLead("Template for a polite payment reminder?", 7, isoDaysAgo(9))];
  notify();
  emit({ type: "TOOL_FINISHED", invocationId: "x2", toolName: "submit_leads", outcome: "SUCCEEDED", error: null });
  emit({ type: "TOOL_STARTED", invocationId: "x3", toolName: "rewrite_drafts", arguments: { drafts: [1] } });
  await sleep(500);
  const first = detail.leads[0]!;
  first.draft = { ...first.draft!, text: "Same here last year. A short, friendly reminder every week did it. (disclosure: I'm Ryan and I work on Tallyhook)", decision: "pending" };
  notify();
  emit({ type: "TOOL_FINISHED", invocationId: "x3", toolName: "rewrite_drafts", outcome: "SUCCEEDED", error: null });
  const reply = "I added 2 posts from the last month and made the first draft shorter.";
  for (const word of reply.split(" ")) { emit({ type: "TEXT_DELTA", delta: `${word} ` }); await sleep(40); }
  history.push(entry(turn, { kind: "TOOL_CALL", invocationId: "x1", toolName: "search_tavily", arguments: { query: "late invoice freelancer", scope: "posts", timeRange: "month" }, outcome: "SUCCEEDED", error: null }));
  history.push(entry(turn, { kind: "TOOL_CALL", invocationId: "x2", toolName: "submit_leads", arguments: { leads: [1, 2] }, outcome: "SUCCEEDED", error: null }));
  history.push(entry(turn, { kind: "TOOL_CALL", invocationId: "x3", toolName: "rewrite_drafts", arguments: { drafts: [1] }, outcome: "SUCCEEDED", error: null }));
  history.push(entry(turn, { kind: "AGENT_TEXT", text: reply }));
  working = false;
  detail.working = false;
  emit({ type: "TURN_COMPLETED" });
  notify();
};

const connection = (address: unknown) => ({
  address,
  state: "open",
  ready: Promise.resolve(),
  sendInput: async () => undefined,
  onEvent: (listener: Listener<unknown>) => { eventListeners.add(listener); return () => eventListeners.delete(listener); },
  onError: () => () => undefined,
  onClose: (listener: Listener<unknown>) => { closeListeners.add(listener); return () => closeListeners.delete(listener); },
  close: () => undefined,
});

const applicationClient = {
  backend: {
    query: async (name: string) => {
      if (name === "getSettings") return { ...settings, tavilyKey: "set" };
      if (name === "listSearches") return list();
      if (name === "getSearch") return structuredClone(detail);
      throw new Error(`unknown query ${name}`);
    },
    command: async (name: string, input: Record<string, unknown>) => {
      if (name === "sendChatMessage") { void answer(String(input.text)); return { accepted: true }; }
      if (name === "stopSearch") { working = false; detail.working = false; emit({ type: "TURN_INTERRUPTED" }); notify(); return {}; }
      if (name === "startSearch") {
        const request = String(input.request ?? "");
        if (request.length > 1000) throw new Error(`That is ${request.length.toLocaleString("en-US")} characters. Keep it to 1,000.`);
        return { searchId: "s1" };
      }
      return {};
    },
  },
  notifications: { subscribe: (listener: Listener<{ topic: string; payload: unknown }>) => { notificationListeners.add(listener); return () => notificationListeners.delete(listener); } },
  agentCommunication: {
    readConversation: async (address: unknown) => ({ address, entries: structuredClone(history), earlier: null, working, ended: false }),
    connect: connection,
    reopen: async () => undefined,
    interrupt: async () => undefined,
  },
};

export const startApplication = (options: { rootElement: HTMLElement | null; onBootstrapped: (context: unknown) => void }) => {
  queueMicrotask(() => options.onBootstrapped({ applicationClient, rootElement: options.rootElement }));
  return { dispose: () => undefined };
};
