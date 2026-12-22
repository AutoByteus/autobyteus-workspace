import type { ApplicationVoiceInputPhase } from "@autobyteus/application-sdk-contracts";
import type { ApplicationVoiceInput } from "../application-voice-input.js";

/**
 * The chat panel's voice controls (autobyteus-39, app chat voice): the microphone button, the status line above the box
 * and the page's side of one dictation. AutoByteus records and transcribes; the words go to the box through `addWords`,
 * and nothing is ever sent by dictation. Words of a dictation this has cancelled, or never started, are dropped.
 */
export type AgentChatVoiceOptions = {
  /** The client's voice service; `null` (standalone, or an AutoByteus without it): the button never shows. */
  voiceInput: ApplicationVoiceInput | null;
  addWords: (words: string) => void;
};

/** The words AutoByteus's own message box uses. */
const BUTTON_NAMES = {
  idle: "Start voice input",
  starting: "Starting microphone...",
  recording: "Stop recording",
  transcribing: "Transcribing...",
};
const STATUS_TEXTS: Record<ApplicationVoiceInputPhase, string> = {
  starting: "Starting microphone...",
  recording: "Recording... Tap stop when you are done.",
  transcribing: "Transcribing voice input...",
};
const SLOW_NOTE = "Still transcribing. The first recording after a pause can take up to 30 seconds.";
const SLOW_NOTE_AFTER_MS = 2_000;
const MIC_ICON = '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M10 2a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M5.5 9a1 1 0 0 0-2 0 6.5 6.5 0 0 0 5.5 6.4V17H7a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-1.6A6.5 6.5 0 0 0 16.5 9a1 1 0 1 0-2 0 4.5 4.5 0 1 1-9 0Z"/></svg>';
const STOP_ICON = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2"/></svg>';
const SPINNER = '<span class="abc-spin" aria-hidden="true"></span>';

/** The words appended to a draft, joined as AutoByteus's own message box joins them. */
export const joinDictatedWords = (draft: string, words: string): string => {
  const trimmed = words.trim();
  if (!trimmed) return draft;
  if (!draft.trim()) return trimmed;
  return `${draft}${/\s$/.test(draft) ? "" : " "}${trimmed}`;
};

let dictationCount = 0;
/** Unique in this page. (`crypto.randomUUID` is missing on a page served over plain HTTP.) */
const newDictationId = (): string => `dictation-${(dictationCount += 1)}-${Math.random().toString(36).slice(2, 10)}`;

export const createAgentChatVoice = (doc: Document, options: AgentChatVoiceOptions) => {
  const { voiceInput } = options;
  let available = false;
  let busy = false;
  let current: { id: string; phase: ApplicationVoiceInputPhase } | null = null;
  let seconds = 0;
  let slow = false;
  let clock: ReturnType<typeof setInterval> | undefined;
  let slowTimer: ReturnType<typeof setTimeout> | undefined;

  const el = (tag: string, cls: string): HTMLElement => {
    const node = doc.createElement(tag);
    node.className = cls;
    return node;
  };
  const button = el("button", "abc-mic") as HTMLButtonElement;
  button.type = "button";
  button.dataset.testid = "agent-chat-mic";
  const status = el("div", "abc-voice-status");
  status.setAttribute("role", "status");
  status.dataset.testid = "agent-chat-voice-status";
  const mark = el("span", "abc-voice-mark");
  const text = el("span", "abc-voice-text");
  const note = el("span", "abc-voice-slow");
  note.textContent = `· ${SLOW_NOTE}`;
  const time = el("span", "abc-voice-time");
  mark.setAttribute("aria-hidden", "true");
  time.setAttribute("aria-hidden", "true"); // the state is announced, not each second

  let icon = "";
  const draw = (): void => {
    const phase = current?.phase ?? null;
    button.hidden = !voiceInput || (!available && !current);
    // `aria-disabled`, not `disabled`: the button keeps the keyboard focus through the states.
    button.setAttribute("aria-disabled", String(current ? phase !== "recording" : busy));
    const name = BUTTON_NAMES[phase ?? "idle"];
    button.setAttribute("aria-label", name);
    button.title = name;
    button.classList.toggle("abc-mic-recording", phase === "recording");
    const nextIcon = phase === "recording" ? STOP_ICON : phase === "starting" ? SPINNER : MIC_ICON;
    if (nextIcon !== icon) button.innerHTML = icon = nextIcon;

    if (!phase) {
      status.replaceChildren();
      return;
    }
    if (status.children.length === 0) status.append(mark, text, note, time);
    status.classList.toggle("abc-voice-recording", phase === "recording");
    if (text.textContent !== STATUS_TEXTS[phase]) text.textContent = STATUS_TEXTS[phase];
    note.hidden = !slow;
    time.hidden = phase !== "recording";
    time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };

  const stopTimers = (): void => {
    clearInterval(clock);
    clearTimeout(slowTimer);
    seconds = 0;
    slow = false;
  };
  const enter = (phase: ApplicationVoiceInputPhase): void => {
    if (!current || current.phase === phase) return;
    current.phase = phase;
    stopTimers();
    if (phase === "recording") {
      const since = Date.now();
      clock = setInterval(() => { seconds = Math.floor((Date.now() - since) / 1000); draw(); }, 250);
    }
    if (phase === "transcribing") slowTimer = setTimeout(() => { slow = true; draw(); }, SLOW_NOTE_AFTER_MS);
    draw();
  };
  const finish = (): void => {
    current = null;
    stopTimers();
    draw();
  };

  button.addEventListener("click", () => {
    if (!voiceInput || button.getAttribute("aria-disabled") === "true") return;
    if (current) {
      voiceInput.request({ kind: "stop", dictationId: current.id });
      return;
    }
    current = { id: newDictationId(), phase: "starting" };
    voiceInput.request({ kind: "start", dictationId: current.id });
    draw();
  });

  const unsubscribe = voiceInput?.subscribe((update) => {
    if (update.kind === "status") {
      ({ available, busy } = update);
      draw();
      return;
    }
    if (update.dictationId !== current?.id) return;
    if (update.kind === "phase") {
      enter(update.phase);
      return;
    }
    finish();
    if (update.text !== null) options.addWords(update.text);
  });

  const cancel = (): void => {
    if (!current) return;
    voiceInput?.request({ kind: "cancel", dictationId: current.id });
    finish();
  };
  draw();

  return {
    button,
    status,
    /** Asks AutoByteus whether dictation is available, now and on changes: at mount and each time the panel opens. */
    watch: (): void => { voiceInput?.request({ kind: "watch" }); },
    cancel,
    dispose: (): void => {
      cancel();
      unsubscribe?.();
    },
  };
};
