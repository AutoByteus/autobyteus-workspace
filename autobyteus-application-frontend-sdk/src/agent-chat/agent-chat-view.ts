import type { ApplicationVoiceInput } from "../application-voice-input.js";
import { dateLocaleOf, type ShownLanguage } from "../shown-language.js";
import { AGENT_CHAT_WORDS, reasonText, type AgentChatWords } from "./agent-chat-texts.js";
import type { ActivityStep, AgentChatErrorDescription, ChatError, ChatItem, ChatReason } from "./agent-chat-model.js";
import { button, el, PANEL_ICON as ICON } from "./switch-controls.js";
import { createSwitching, type SwitchingConversation } from "./agent-chat-switch.js";
import { createAgentChatVoice, joinDictatedWords } from "./agent-chat-voice.js";

/** What the view draws: the controller's state. */
export type AgentChatViewState = {
  items: readonly ChatItem[];
  working: boolean;
  /** `false` while the first page loads. */
  loaded: boolean;
  /** The conversation could not be read: its reason, with Try again. */
  loadError: ChatReason | null;
  loadingEarlier: boolean;
  /** What the agent does now (the work line), or null. */
  currentStep: ActivityStep | "writing" | null;
};

type ViewTexts = {
  agentName: string;
  placeholder?: string;
  suggestions?: string[];
  launcherLabel?: string;
  emptyTitle?: string;
  emptyText?: string;
};

export type AgentChatViewOptions = ViewTexts & {
  shown: () => ShownLanguage;
  describeStep: (step: ActivityStep) => string;
  describeError: (error: ChatError) => AgentChatErrorDescription;
  subtitle?: string;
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
const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
const dayLabel = (iso: string, shown: ShownLanguage, now = new Date()): string => {
  const day = new Date(iso);
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((start(now) - start(day)) / 86_400_000);
  if (diff === 0) return AGENT_CHAT_WORDS[shown].today;
  if (diff === 1) return AGENT_CHAT_WORDS[shown].yesterday;
  return day.toLocaleDateString(dateLocaleOf(shown), { day: "numeric", month: "long", year: day.getFullYear() === now.getFullYear() ? undefined : "numeric" });
};

/** The panel's DOM (from the approved design's `prototype/sdk/agent-chat.ts`): launcher, docked panel or phone sheet. */
export const createAgentChatView = (doc: Document, options: AgentChatViewOptions) => {
  let texts: ViewTexts = options;
  const win = doc.defaultView ?? window;
  const wide = (): boolean => win.matchMedia(WIDE).matches;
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
    const words = AGENT_CHAT_WORDS[options.shown()];
    const label = state.working ? words.agentWorking : texts.launcherLabel ?? words.launcher;
    const name = dot ? words.newReply(label) : label;
    launcher.setAttribute("aria-label", name);
    launcher.title = name;
    launcher.innerHTML = `${state.working ? '<span class="abc-spin" aria-hidden="true"></span>' : ICON.chat}${dot ? '<span class="abc-dot" aria-hidden="true"></span>' : ""}`;
  };
  launcher.addEventListener("click", () => open());

  const panel = el("section", "abc-panel");
  panel.setAttribute("role", "dialog");
  panel.dataset.testid = "agent-chat-panel";
  panel.hidden = true;
  const handleBar = el("div", "abc-handle");
  handleBar.append(el("span"));
  handleBar.addEventListener("click", () => setSize(size === "half" ? "tall" : "half"));
  const header = el("header", "abc-head");
  const avatar = el("span", "abc-avatar");
  avatar.setAttribute("aria-hidden", "true");
  const titles = el("div", "abc-titles");
  const title = el("div", "abc-title");
  const status = el("span", "abc-status");
  // 844: the app's subtitle moves up beside the name; the second line is the conversation's model.
  const titleSub = el("span", "abc-title-sub", subtitleText);
  const agentTitle = el("span", "abc-title-name");
  title.append(agentTitle, titleSub, status);
  const secondLine = el("div", "abc-second");
  titles.append(title, secondLine);
  const sizeButton = button("abc-icon-btn abc-size");
  sizeButton.addEventListener("click", () => setSize(size === "half" ? "tall" : "half"));
  header.addEventListener("click", (event) => {
    if (size === "peek" && !(event.target as HTMLElement).closest("button")) setSize("half");
  });
  const closeButton = button("abc-icon-btn");
  closeButton.dataset.testid = "agent-chat-close";
  closeButton.innerHTML = ICON.close;
  closeButton.addEventListener("click", () => close());
  header.append(avatar, titles, sizeButton, closeButton);

  const log = el("div", "abc-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  log.dataset.testid = "agent-chat-log";
  const jump = button("abc-jump");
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
  input.dataset.testid = "agent-chat-input";
  const send = el("button", "abc-send") as HTMLButtonElement;
  send.type = "submit";
  send.dataset.testid = "agent-chat-send";
  // autobyteus-39 (app chat voice): dictated words join the box's text, to be edited and sent as typed text is.
  const voice = createAgentChatVoice(doc, {
    shown: options.shown, voiceInput: options.voiceInput,
    addWords: (words) => { input.value = joinDictatedWords(input.value, words); grow(); },
  });
  composer.append(voice.status, input, voice.button, send);
  // One round button: Send, or Stop while the agent works and the box is empty; typing turns it back into Send.
  const stopMode = (): boolean => state.working && !input.value.trim();
  const drawSend = (): void => {
    const words = AGENT_CHAT_WORDS[options.shown()];
    const stop = stopMode();
    send.classList.toggle("abc-send-stop", stop);
    send.setAttribute("aria-label", stop ? words.stop : words.send);
    send.title = stop ? words.stop : "";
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
    shown: options.shown, conversation: options.switching,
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
    const again = button("abc-retry", AGENT_CHAT_WORDS[options.shown()].retry);
    again.addEventListener("click", retry);
    body.append(el("strong", "", heading), el("p", "", reason), again);
    box.append(icon, body);
    return box;
  };
  const drawItem = (item: ChatItem, words: AgentChatWords): HTMLElement => {
    switch (item.kind) {
      case "user": {
        const row = el("div", `abc-row abc-user${item.queued ? " abc-queued" : ""}`);
        const bubble = el("div", "abc-bubble", item.text);
        bubble.lang = "";
        row.append(bubble);
        if (item.queued) row.append(el("div", "abc-meta", words.queued));
        return row;
      }
      case "agent": {
        const row = el("div", "abc-row abc-agent");
        row.lang = "";
        row.append(el("div", `abc-text${item.streaming ? " abc-streaming" : ""}`, item.text));
        return row;
      }
      case "activity": {
        const running = item.steps.some((step) => step.state === "running");
        const expanded = running || openSteps.has(item.id);
        const box = el("div", `abc-activity${expanded ? " abc-open" : ""}`);
        if (!running) {
          const toggle = button("abc-activity-toggle", undefined, `steps:${item.id}`);
          toggle.setAttribute("aria-expanded", String(expanded));
          toggle.innerHTML = ICON.chevron;
          toggle.append(el("span", "", words.steps(item.steps.length)));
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
            li.append(mark, el("span", "abc-step-label", options.describeStep(step)));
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
        return switching.drawNotice(words.notice[item.notice], item.text);
      case "error": {
        const { title, reason } = options.describeError(item.error);
        if (item.failure && options.switching.offered()) return switching.drawCard(item.failure, item === openFailure(), reason);
        const retry = item.retry;
        const box = drawError(title, reason, () => { if (retry) options.onRetry(retry); });
        if (!retry) box.querySelector(".abc-retry")?.remove();
        return box;
      }
      default:
        return el("div", "abc-stopped", words.stopped);
    }
  };
  const drawEmpty = (words: AgentChatWords): HTMLElement => {
    const empty = el("div", "abc-empty");
    empty.dataset.testid = "agent-chat-empty";
    empty.append(el("span", "abc-avatar abc-avatar-lg", initials(texts.agentName)),
      el("p", "abc-empty-title", texts.emptyTitle ?? words.ask(texts.agentName)));
    if (texts.emptyText) empty.append(el("p", "abc-empty-sub", texts.emptyText));
    if (texts.suggestions?.length) {
      const chips = el("div", "abc-chips");
      for (const suggestion of texts.suggestions) {
        const chip = button("abc-chip", suggestion);
        chip.addEventListener("click", () => options.onSubmit(suggestion));
        chips.append(chip);
      }
      empty.append(chips);
    }
    return empty;
  };

  function draw(next: AgentChatViewState, follow = true): void {
    const shown = options.shown();
    const words = AGENT_CHAT_WORDS[shown];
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
      log.append(drawError(words.loadError, reasonText(state.loadError, words), options.onReload));
    } else if (!state.loaded) {
      log.append(el("div", "abc-loading", words.loadingConversation));
    } else if (state.items.length === 0) {
      log.append(drawEmpty(words));
    } else {
      if (state.loadingEarlier) log.append(el("div", "abc-earlier", words.loadingEarlier));
      let lastDay = "";
      for (const item of state.items) {
        const day = item.at ? dayLabel(item.at, shown) : lastDay;
        if (day && day !== lastDay) { log.append(el("div", "abc-day", day)); lastDay = day; }
        log.append(drawItem(item, words));
      }
    }
    status.textContent = state.working ? words.working : "";
    status.hidden = !state.working;
    workBar.hidden = !state.working;
    drawSend();
    const step = state.currentStep;
    const activity = step === "writing" ? words.writing : step ? options.describeStep(step) : null;
    workText.textContent = activity ?? words.workingNow;
    sizeButton.hidden = wide();
    sizeButton.innerHTML = size === "tall" ? ICON.down : ICON.expand;
    sizeButton.setAttribute("aria-label", size === "tall" ? words.smaller : size === "peek" ? words.show : words.taller);
    titleSub.textContent = subtitleText;
    titleSub.hidden = !subtitleText;
    // 844: the second line is the conversation's model: switchable while the agent is not working, plain text while it
    // works. In the phone's bar ("peek") a working agent's step shows there instead. An empty conversation (no run yet)
    // shows no model: the app's own page says what new runs use.
    const empty = !state.loaded || state.loadError !== null || state.items.length === 0;
    if (state.working || empty || size === "peek") switching.closeLayer();
    if (size === "peek" && state.working) secondLine.replaceChildren(el("div", "abc-subtitle", words.workingOn(activity ?? "…")));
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

  const drawTexts = (): void => {
    // When lines above wrap differently, the same scrollTop would show a different entry.
    const pinned = atEnd();
    const top = pinned ? 0 : log.getBoundingClientRect().top;
    const index = pinned ? -1 : Array.from(log.children).findIndex((child) => child.getBoundingClientRect().bottom > top);
    const offset = index < 0 ? 0 : log.children[index]!.getBoundingClientRect().top - top;
    const shown = options.shown();
    const words = AGENT_CHAT_WORDS[shown];
    launcher.lang = panel.lang = shown;
    panel.setAttribute("aria-label", words.chatWith(texts.agentName));
    agentTitle.textContent = texts.agentName;
    avatar.textContent = initials(texts.agentName);
    closeButton.setAttribute("aria-label", words.close);
    jump.innerHTML = `${ICON.down}<span>${words.latest}</span>`;
    input.placeholder = texts.placeholder ?? words.placeholder;
    input.setAttribute("aria-label", words.message(texts.agentName));
    voice.draw();
    draw(state, false);
    if (pinned) scrollToEnd();
    else if (log.children[index]) {
      log.scrollTop += log.children[index]!.getBoundingClientRect().top - log.getBoundingClientRect().top - offset;
      jump.hidden = noJump();
    }
  };
  drawTexts();

  return {
    drawTexts,
    setTexts: (changes: Partial<ViewTexts>): void => {
      texts = { ...texts, ...changes, agentName: changes.agentName ?? texts.agentName };
      drawTexts();
    },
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
