// The panel ships separately. Its English copy follows autobyteus-web turnFailure.ts.
export const T = {
  usageLimit: (runtime: string) => `${runtime} usage limit reached`,
  other: "An Error Occurred",
  resets: (time: string) => `Resets at ${time}`,
  guideLimit: "Switch the model, or continue after the reset.",
  guideLimitLater: "Switch the model, or continue later.",
  guideOther: "Continue to try again, or switch the model.",
  showMessage: "Show the runtime’s message",
  continue: "Continue",
  continueAria: "Continue the failed turn",
  continuing: "Continuing…",
  switchModel: "Switch model",
  switchModelAria: "Switch model and continue",
  refusal: {
    already_continued: "Already continued.",
    not_continuable: "This turn can no longer be continued.",
    already_switched: "The run was switched to another model in the meantime. Nothing changed.",
    switch_refused: (reason: string) => `Couldn’t switch: ${reason} Nothing changed.`,
    switched_not_continued: "The run was switched, but it could not be continued. Use Continue.",
    not_accepted: "Couldn’t continue. Nothing changed; try again.",
  },
  pickerTitle: "Switch model and continue",
  loading: "Looking for models that can run now…",
  suggested: "Suggested",
  current: "Current",
  empty: "No other model can run now; continue after the reset.",
  cancel: "Cancel",
  submit: "Switch and continue",
  submitting: "Switching…",
  groupAria: "Models by runtime",
  model: "Model",
  thinking: "Thinking",
  noThinking: "Not available for this model",
  headerTitle: "Switch model",
  headerSubmit: "Switch",
};

export const ICON = {
  x: '<svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.7 7.3a1 1 0 0 0-1.4 1.4L8.6 10l-1.3 1.3a1 1 0 1 0 1.4 1.4l1.3-1.3 1.3 1.3a1 1 0 0 0 1.4-1.4L11.4 10l1.3-1.3a1 1 0 0 0-1.4-1.4L10 8.6 8.7 7.3Z" clip-rule="evenodd"/></svg>',
  info: '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.25v2.75a.75.75 0 0 0 1.5 0v-3.5A.75.75 0 0 0 10 9H9Z" clip-rule="evenodd"/></svg>',
  infoOutline: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="7.25"/><path d="M10 9v4.5" stroke-linecap="round"/><circle cx="10" cy="6.6" r=".9" fill="currentColor" stroke="none"/></svg>',
  down: '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z"/></svg>',
  check: '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"/></svg>',
  caret: '<svg viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M7 5.5v9l7-4.5-7-4.5Z"/></svg>',
};

export const el = (tag: string, cls = "", text?: string): HTMLElement => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
export const button = (cls: string, text?: string, focusKey?: string): HTMLButtonElement => {
  const node = el("button", cls, text) as HTMLButtonElement;
  node.type = "button";
  if (focusKey) node.dataset.focusKey = focusKey;
  return node;
};
export const spinner = (): HTMLElement => { const spin = el("span", "abc-spin abc-spin-sm"); spin.setAttribute("aria-hidden", "true"); return spin; };

export const refusalLine = (text: string, cls: string): HTMLElement => {
  const line = el("p", `abc-refusal ${cls}`);
  line.setAttribute("role", "status");
  line.dataset.testid = "agent-chat-refusal";
  const icon = el("span", "abc-refusal-icon");
  icon.innerHTML = ICON.info;
  line.append(icon, el("span", "", text));
  return line;
};
