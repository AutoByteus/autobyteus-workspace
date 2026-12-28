import type { ApplicationVoiceInput } from "../application-voice-input.js";
import type { ChatItem } from "./agent-chat-model.js";
import { createSwitching, type SwitchingConversation } from "./agent-chat-switch.js";
import { createAgentChatVoice, joinDictatedWords } from "./agent-chat-voice.js";

/** What the view draws: the controller's state. */
export type AgentChatViewState = {
  items: readonly ChatItem[];
  working: boolean;
  /** `false` while the first page loads. */
  loaded: boolean;
  /** The conversation could not be read: its reason, with Try again. */
  loadError: string | null;
  loadingEarlier: boolean;
  /** What the agent does now (the work line), or null. */
  currentStep: string | null;
};

export type AgentChatViewOptions = {
  agentName: string;
  subtitle?: string;
  placeholder?: string;
  suggestions?: string[];
  launcherLabel?: string;
  emptyTitle?: string;
  emptyText?: string;
  roomFor?: HTMLElement;
  onSubmit: (text: string) => void;
  onStop: () => void;
  onRetry: (text: string) => void;
  onReload: () => void;
  onNearTop: () => void;
  /** 844: the conversation's model, what can run now, Continue, Switch and continue, and the header's switch. */
  switching: SwitchingConversation;
  /** How the panel asks AutoByteus to dictate; `null`: no microphone. */
  voiceInput: ApplicationVoiceInput | null;
};

const WIDE = "(min-width: 900px)";
const ICON = {
  chat: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3.5 4.5A2.5 2.5 0 0 1 6 2h8a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 14 13H9.2l-3.6 3.1A.6.6 0 0 1 4.6 15.6V13H6 4.6A2.5 2.5 0 0 1 3.5 10.5v-6Z"/></svg>',
  close: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4Z"/></svg>',
  send: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M10 3a1 1 0 0 1 .7.3l5 5a1 1 0 0 1-1.4 1.4L11 6.4V16a1 1 0 1 1-2 0V6.4L5.7 9.7a1 1 0 0 1-1.4-1.4l5-5A1 1 0 0 1 10 3Z"/></svg>',
  stop: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="2"/></svg>',
  check: '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"/></svg>',
  chevron: '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4L11.6 10 7.3 5.7a1 1 0 0 1 0-1.4Z"/></svg>',
  expand: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M5.3 12.7a1 1 0 0 1 0-1.4l4-4a1 1 0 0 1 1.4 0l4 4a1 1 0 0 1-1.4 1.4L10 9.4l-3.3 3.3a1 1 0 0 1-1.4 0Z"/></svg>',
  down: '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z"/></svg>',
  alert: '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4a1 1 0 0 1 1 1v3.5a1 1 0 1 1-2 0V7a1 1 0 0 1 1-1Zm0 8.5a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z" clip-rule="evenodd"/></svg>',
};
const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
const dayLabel = (iso: string, now = new Date()): string => {
  const day = new Date(iso);
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((start(now) - start(day)) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return day.toLocaleDateString([], { day: "numeric", month: "long", year: day.getFullYear() === now.getFullYear() ? undefined : "numeric" });
};

/** The panel's DOM (from the approved design's `prototype/sdk/agent-chat.ts`): launcher, docked panel or phone sheet. */
export const createAgentChatView = (doc: Document, options: AgentChatViewOptions) => {
  const win = doc.defaultView ?? window;
  const wide = (): boolean => win.matchMedia(WIDE).matches;
  const el = (tag: string, cls = "", text?: string): HTMLElement => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (cls: string, text?: string): HTMLButtonElement => {
    const node = el("button", cls, text) as HTMLButtonElement;
    node.type = "button";
    return node;
  };
  let state: AgentChatViewState = { items: [], working: false, loaded: false, loadError: null, loadingEarlier: false, currentStep: null };
  let opened = false;
  let unseen = false;
  let launcherShown = true;
  /** A phone's sheet: "peek" (a bar: name and state), "half" (the page stays in view above), "tall" (typing). */
  let size: "peek" | "half" | "tall" = "half";
  let subtitleText = options.subtitle ?? "";
  const openSteps = new Set<string>();

  const launcher = button("abc-launcher");
  launcher.dataset.testid = "agent-chat-launcher";
  const drawLauncher = (): void => {
    launcher.hidden = opened || !launcherShown;
    launcher.classList.toggle("abc-launcher-working", state.working);
    const dot = unseen && !state.working;
    const label = state.working ? "Agent working…" : options.launcherLabel ?? "Chat with the agent";
    const name = dot ? `${label}, new reply` : label;
    launcher.setAttribute("aria-label", name);
    launcher.title = name;
    launcher.innerHTML = `${state.working ? '<span class="abc-spin" aria-hidden="true"></span>' : ICON.chat}${dot ? '<span class="abc-dot" aria-hidden="true"></span>' : ""}`;
  };
  launcher.addEventListener("click", () => open());

  const panel = el("section", "abc-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", `Chat with ${options.agentName}`);
  panel.dataset.testid = "agent-chat-panel";
  panel.hidden = true;
  const handleBar = el("div", "abc-handle");
  handleBar.append(el("span"));
  handleBar.addEventListener("click", () => setSize(size === "half" ? "tall" : "half"));
  const header = el("header", "abc-head");
  const avatar = el("span", "abc-avatar", initials(options.agentName));
  avatar.setAttribute("aria-hidden", "true");
  const titles = el("div", "abc-titles");
  const title = el("div", "abc-title");
  const status = el("span", "abc-status");
  // 844: the app's subtitle moves up beside the name; the second line is the conversation's model.
  const titleSub = el("span", "abc-title-sub", subtitleText);
  title.append(el("span", "abc-title-name", options.agentName), titleSub, status);
  const secondLine = el("div", "abc-second");
  titles.append(title, secondLine);
  const sizeButton = button("abc-icon-btn abc-size");
  sizeButton.addEventListener("click", () => setSize(size === "half" ? "tall" : "half"));
  header.addEventListener("click", (event) => {
    if (size === "peek" && !(event.target as HTMLElement).closest("button")) setSize("half");
  });
  const closeButton = button("abc-icon-btn");
  closeButton.setAttribute("aria-label", "Close the chat");
  closeButton.dataset.testid = "agent-chat-close";
  closeButton.innerHTML = ICON.close;
  closeButton.addEventListener("click", () => close());
  header.append(avatar, titles, sizeButton, closeButton);

  const log = el("div", "abc-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  log.dataset.testid = "agent-chat-log";
  const jump = button("abc-jump");
  jump.innerHTML = `${ICON.down}<span>Latest</span>`;
  jump.hidden = true;
  jump.addEventListener("click", () => scrollToEnd(true));
  const logWrap = el("div", "abc-log-wrap");
  logWrap.append(log, jump);
  const workBar = el("div", "abc-workbar");
  workBar.dataset.testid = "agent-chat-working";
  const workText = el("span", "abc-worktext");
  workBar.append(el("span", "abc-spin"), workText);

  const composer = el("form", "abc-composer") as HTMLFormElement;
  const input = el("textarea", "abc-input") as HTMLTextAreaElement;
  input.rows = 1;
  input.placeholder = options.placeholder ?? "Message the agent";
  input.setAttribute("aria-label", `Message ${options.agentName}`);
  input.dataset.testid = "agent-chat-input";
  const send = el("button", "abc-send") as HTMLButtonElement;
  send.type = "submit";
  send.dataset.testid = "agent-chat-send";
  // autobyteus-39 (app chat voice): dictated words join the box's text, to be edited and sent as typed text is.
  const voice = createAgentChatVoice(doc, {
    voiceInput: options.voiceInput,
    addWords: (words) => { input.value = joinDictatedWords(input.value, words); grow(); },
  });
  composer.append(voice.status, input, voice.button, send);
  // One round button: Send, or Stop while the agent works and the box is empty; typing turns it back into Send.
  const stopMode = (): boolean => state.working && !input.value.trim();
  const drawSend = (): void => {
    const stop = stopMode();
    send.classList.toggle("abc-send-stop", stop);
    send.setAttribute("aria-label", stop ? "Stop" : "Send");
    send.title = stop ? "Stop" : "";
    send.innerHTML = stop ? ICON.stop : ICON.send;
    send.disabled = !stop && !input.value.trim();
  };
  const grow = (): void => {
    // As many rows as the text has lines. The browser turns rows into a height without rounding; a height we measured would be rounded.
    input.rows = 1;
    input.style.overflowY = "hidden"; // a scrollbar would narrow the text and add lines
    const { paddingTop, paddingBottom, lineHeight } = win.getComputedStyle(input);
    const lines = Math.round((input.scrollHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) / parseFloat(lineHeight));
    input.style.overflowY = "";
    input.rows = Math.max(1, lines);
    drawSend();
  };
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (input.value.trim()) composer.requestSubmit();
    }
  });
  input.addEventListener("focus", () => { if (!wide()) setSize("tall"); });
  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    if (stopMode()) { options.onStop(); return; }
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    grow();
    options.onSubmit(text);
    // A phone: sending closes the keyboard and the sheet goes back to its normal height, so the page stays in view.
    if (!wide()) { input.blur(); setSize("half"); }
  });
  panel.append(handleBar, header, logWrap, workBar, composer);
  doc.body.append(launcher, panel);
  voice.watch();

  // 844: the failed-turn card, its picker and the header's model.
  const switching = createSwitching({
    conversation: options.switching,
    redraw: () => draw(state, false),
    makeRoom: () => { if (!wide() && size !== "tall") setSize("tall"); },
    // The picker opens inside the card: bring the whole card into view; an opened list, as little as needed.
    reveal: (key, part) => win.requestAnimationFrame(() => {
      const picker = panel.querySelector<HTMLElement>(`[data-picker-key="${CSS.escape(key)}"]`);
      const target = part === "list" ? picker?.querySelector<HTMLElement>(".abc-options") : picker?.closest<HTMLElement>(".abc-failure");
      target?.scrollIntoView({ block: part === "list" ? "nearest" : "end", behavior: win.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }),
  });
  let layerWrap: HTMLElement | null = null;
  /** 844: the card with Continue and Switch model: the latest failed turn, not continued, while the agent is not working. */
  const openFailure = (): ChatItem | null => {
    if (state.working) return null;
    for (let index = state.items.length - 1; index >= 0; index -= 1) {
      const item = state.items[index]!;
      if (item.from === "local") continue; // the app's notes do not make a failed turn older
      return item.kind === "error" && item.failure && item.failure.continuable ? item : null;
    }
    return null;
  };

  const atEnd = (): boolean => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  // 844: an open picker on the card is the conversation's end: no "Latest" over it.
  const noJump = (): boolean => atEnd() || log.querySelector(".abc-failure .abc-picker") !== null;
  const scrollToEnd = (smooth = false): void => {
    log.scrollTo({ top: log.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    jump.hidden = true;
  };
  log.addEventListener("scroll", () => {
    jump.hidden = noJump();
    if (log.scrollTop < 40) options.onNearTop();
  });

  const drawError = (heading: string, reason: string, retry: () => void): HTMLElement => {
    const box = el("div", "abc-error");
    box.setAttribute("role", "alert");
    box.dataset.testid = "agent-chat-error";
    const icon = el("span", "abc-error-icon");
    icon.innerHTML = ICON.alert;
    const body = el("div", "abc-error-body");
    const again = button("abc-retry", "Try again");
    again.addEventListener("click", retry);
    body.append(el("strong", "", heading), el("p", "", reason), again);
    box.append(icon, body);
    return box;
  };
  const drawItem = (item: ChatItem): HTMLElement => {
    switch (item.kind) {
      case "user": {
        const row = el("div", `abc-row abc-user${item.queued ? " abc-queued" : ""}`);
        row.append(el("div", "abc-bubble", item.text));
        if (item.queued) row.append(el("div", "abc-meta", "Sent while the agent works. It reads this next."));
        return row;
      }
      case "agent": {
        const row = el("div", "abc-row abc-agent");
        row.append(el("div", `abc-text${item.streaming ? " abc-streaming" : ""}`, item.text));
        return row;
      }
      case "activity": {
        const running = item.steps.some((step) => step.state === "running");
        const expanded = running || openSteps.has(item.id);
        const box = el("div", `abc-activity${expanded ? " abc-open" : ""}`);
        if (!running) {
          const toggle = button("abc-activity-toggle");
          toggle.setAttribute("aria-expanded", String(expanded));
          toggle.innerHTML = ICON.chevron;
          toggle.append(el("span", "", `${item.steps.length} ${item.steps.length === 1 ? "step" : "steps"}`));
          toggle.addEventListener("click", () => {
            if (!openSteps.delete(item.id)) openSteps.add(item.id);
            draw(state, false);
          });
          box.append(toggle);
        }
        if (expanded) {
          const list = el("ul", "abc-steps");
          for (const step of item.steps) {
            const li = el("li", `abc-step abc-step-${step.state}`);
            const mark = el("span", "abc-step-mark");
            if (step.state === "running") mark.innerHTML = '<span class="abc-spin abc-spin-sm"></span>';
            else if (step.state === "done") mark.innerHTML = ICON.check;
            else mark.textContent = "!";
            li.append(mark, el("span", "abc-step-label", step.label));
            list.append(li);
          }
          box.append(list);
        }
        return box;
      }
      case "note": {
        const note = el("div", "abc-note");
        note.dataset.testid = "agent-chat-note";
        note.append(el("span", "abc-note-text", item.text));
        const action = item.action;
        if (action) {
          const run = button("abc-note-action", action.label);
          // A phone: the chat shrinks to its bar so what changed fills the screen; a tap on the bar brings it back.
          run.addEventListener("click", () => { if (!wide()) setSize("peek"); action.run(); });
          note.append(run);
        }
        return note;
      }
      case "notice":
        return switching.drawNotice(item.label, item.text);
      case "error": {
        if (item.failure && options.switching.offered()) return switching.drawCard(item.failure, item === openFailure(), item.reason);
        const retry = item.retry;
        const box = drawError(item.title, item.reason, () => { if (retry) options.onRetry(retry); });
        if (!retry) box.querySelector(".abc-retry")?.remove();
        return box;
      }
      default:
        return el("div", "abc-stopped", "Stopped. What the agent found so far is kept.");
    }
  };
  const drawEmpty = (): HTMLElement => {
    const empty = el("div", "abc-empty");
    empty.dataset.testid = "agent-chat-empty";
    empty.append(el("span", "abc-avatar abc-avatar-lg", initials(options.agentName)),
      el("p", "abc-empty-title", options.emptyTitle ?? `Ask ${options.agentName}`));
    if (options.emptyText) empty.append(el("p", "abc-empty-sub", options.emptyText));
    if (options.suggestions?.length) {
      const chips = el("div", "abc-chips");
      for (const suggestion of options.suggestions) {
        const chip = button("abc-chip", suggestion);
        chip.addEventListener("click", () => options.onSubmit(suggestion));
        chips.append(chip);
      }
      empty.append(chips);
    }
    return empty;
  };

  function draw(next: AgentChatViewState, follow = true): void {
    const wasAtEnd = atEnd();
    const fromBottom = log.scrollHeight - log.scrollTop;
    const grewAbove = next.items.length > 0 && state.items.length > 0 && next.items[0] !== state.items[0]
      && next.items.includes(state.items[0]!);
    // 844: a redraw keeps the keyboard focus on the same control (the card and the picker are drawn again).
    const focusKey = panel.contains(doc.activeElement) ? (doc.activeElement as HTMLElement)?.dataset?.focusKey : null;
    const keepTop = log.scrollTop;
    state = next;
    log.replaceChildren();
    if (state.loadError) {
      log.append(drawError("The conversation couldn't be loaded", state.loadError, options.onReload));
    } else if (!state.loaded) {
      log.append(el("div", "abc-loading", "Loading the conversation…"));
    } else if (state.items.length === 0) {
      log.append(drawEmpty());
    } else {
      if (state.loadingEarlier) log.append(el("div", "abc-earlier", "Loading earlier messages…"));
      let lastDay = "";
      for (const item of state.items) {
        const day = item.at ? dayLabel(item.at) : lastDay;
        if (day && day !== lastDay) { log.append(el("div", "abc-day", day)); lastDay = day; }
        log.append(drawItem(item));
      }
    }
    status.textContent = state.working ? "Working" : "";
    status.hidden = !state.working;
    workBar.hidden = !state.working;
    drawSend();
    workText.textContent = state.currentStep ?? "Working…";
    sizeButton.hidden = wide();
    sizeButton.innerHTML = size === "tall" ? ICON.down : ICON.expand;
    sizeButton.setAttribute("aria-label", size === "tall" ? "Make the chat smaller" : size === "peek" ? "Show the chat" : "Make the chat taller");
    titleSub.textContent = subtitleText;
    titleSub.hidden = !subtitleText;
    // 844: the second line is the conversation's model: switchable while the agent is not working, plain text while it
    // works. In the phone's bar ("peek") a working agent's step shows there instead. An empty conversation (no run yet)
    // shows no model: the app's own page says what new runs use.
    const empty = !state.loaded || state.loadError !== null || state.items.length === 0;
    if (state.working || empty || size === "peek") switching.closeLayer();
    if (size === "peek" && state.working) secondLine.replaceChildren(el("div", "abc-subtitle", `Working: ${state.currentStep ?? "…"}`));
    else if (empty) secondLine.replaceChildren();
    else {
      const model = switching.drawHeaderModel(state.working || size === "peek" ? "static" : "switchable");
      secondLine.replaceChildren(...(model ? [model] : []));
    }
    secondLine.hidden = secondLine.childElementCount === 0;
    layerWrap?.remove();
    layerWrap = switching.drawLayer();
    logWrap.inert = workBar.inert = composer.inert = layerWrap !== null;
    if (layerWrap) {
      layerWrap.style.top = `${header.offsetTop + header.offsetHeight}px`;
      panel.append(layerWrap);
    }
    if (grewAbove) log.scrollTop = log.scrollHeight - fromBottom; // earlier messages: keep what the user looks at
    else if (follow && (wasAtEnd || state.working)) scrollToEnd();
    else { log.scrollTop = keepTop; jump.hidden = noJump(); }
    if (focusKey) {
      // An option disappears when picked. Move focus back to its select rather than to the document body.
      const returnTo = focusKey.replace(/:option:.*$/, ":model").replace(/:level:.*$/, ":thinking");
      const control = (key: string) => panel.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`);
      (control(focusKey) ?? control(returnTo))?.focus({ preventScroll: true });
    }
    drawLauncher();
  }

  const setSize = (value: typeof size): void => {
    size = value;
    // Reduced to its bar, the panel has no box for the words to go to.
    if (size === "peek") voice.cancel();
    panel.classList.toggle("abc-tall", size === "tall");
    panel.classList.toggle("abc-peek", size === "peek");
    draw(state, false);
    if (size !== "peek") {
      grow();
      scrollToEnd();
    }
  };
  panel.addEventListener("transitionend", (event) => {
    if (event.target === panel && event.propertyName === "height" && size !== "peek") scrollToEnd();
  });
  function open(): void {
    opened = true;
    unseen = false;
    panel.hidden = false;
    options.roomFor?.classList.add("abc-room");
    doc.documentElement.classList.add("abc-chat-open");
    size = "half";
    panel.classList.remove("abc-tall", "abc-peek");
    draw(state, false);
    grow(); // a draft set while the panel was closed has not been measured
    voice.watch();
    scrollToEnd();
    if (wide()) input.focus({ preventScroll: true });
  }
  function close(): void {
    const hadFocus = panel.contains(doc.activeElement);
    voice.cancel();
    switching.closeLayer();
    opened = false;
    panel.hidden = true;
    options.roomFor?.classList.remove("abc-room");
    doc.documentElement.classList.remove("abc-chat-open");
    drawLauncher();
    if (hadFocus && !launcher.hidden) launcher.focus(); // focus goes back where the chat was opened
  }
  // 844: Escape closes the header's model picker first (focus back on the model line), then the chat.
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (switching.layerOpen()) {
      switching.closeLayer();
      draw(state, false);
      panel.querySelector<HTMLElement>("[data-focus-key='header:model']")?.focus();
      return;
    }
    close();
  });
  const media = win.matchMedia(WIDE);
  const onMedia = (): void => draw(state, false);
  media.addEventListener("change", onMedia);
  draw(state);

  return {
    draw,
    open,
    close,
    isOpen: (): boolean => opened,
    /** A reply arrived while the panel was closed: the launcher's dot. */
    markUnseen: (): void => { if (!opened) { unseen = true; drawLauncher(); } },
    showLauncher: (shown: boolean): void => { launcherShown = shown; drawLauncher(); },
    setSubtitle: (text: string): void => { subtitleText = text; draw(state, false); },
    /** The box's unsent text; the controller keeps one for each conversation. */
    draft: (): string => input.value,
    setDraft: (text: string): void => { input.value = text; grow(); },
    cancelDictation: (): void => voice.cancel(),
    /** A refused send keeps the typed message in the box. */
    restoreInput: (text: string): void => { if (!input.value.trim()) { input.value = text; grow(); } },
    resetSteps: (): void => { openSteps.clear(); switching.reset(); },
    dispose: (): void => {
      voice.dispose();
      media.removeEventListener("change", onMedia);
      launcher.remove();
      panel.remove();
      options.roomFor?.classList.remove("abc-room");
      doc.documentElement.classList.remove("abc-chat-open");
    },
  };
};

export type AgentChatView = ReturnType<typeof createAgentChatView>;
