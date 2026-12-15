import type {
  ApplicationAgentConversationModel, ApplicationAgentModelChoice,
  ApplicationAgentSwitchOptions,
} from "@autobyteus/application-sdk-contracts";
import { drawPicker, loadPicker, newPicker, type PickerState } from "./model-picker.js";
import { T, ICON, el, button, spinner, refusalLine } from "./switch-controls.js";

import type { TurnFailure } from "./agent-chat-model.js";

export type Outcome = { outcome: "accepted" | keyof typeof T.refusal; reason?: string };
export type SwitchingConversation = {
  offered: () => boolean;
  launch: () => ApplicationAgentConversationModel | null;
  runnableModels: (turnId: string | null) => Promise<ApplicationAgentSwitchOptions>;
  continueTurn: (failure: TurnFailure, to: ApplicationAgentModelChoice | null) => Promise<Outcome>;
  switchModel: (from: ApplicationAgentConversationModel, to: ApplicationAgentModelChoice) => Promise<Outcome>;
};

/** "11:26" today, "Dec 19, 11:26" on another day (the main product's reset time). */
const localTime = (iso: string): string => {
  const at = new Date(iso);
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  return at.toDateString() === new Date().toDateString()
    ? new Intl.DateTimeFormat(undefined, time).format(at)
    : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", ...time }).format(at);
};

const refusalText = (outcome: Outcome): string => {
  if (outcome.outcome === "switch_refused") return T.refusal.switch_refused(outcome.reason ?? "");
  if (outcome.outcome === "accepted") return "";
  return T.refusal[outcome.outcome];
};

// ---- The failed-turn card ------------------------------------------------------------------------------------------

type CardState = { pending: "continue" | "switch" | null; refusal: string | null; picker: PickerState | null; messageOpen: boolean };

export type SwitchingPanel = {
  /**
   * The card for a failed turn; `open`: the latest failed turn, not continued, agent not working. `reason`: the line
   * an error other than a usage limit shows (the runtime's message, or the app's own text from `describeError`).
   */
  drawCard: (failure: TurnFailure, open: boolean, reason: string) => HTMLElement;
  /** A platform notice row: "Agent runtime changed" with its text; "Continued after an error", the label only. */
  drawNotice: (label: string, text: string) => HTMLElement;
  /** The header's second line: the conversation's model (a button while it can be switched); null without a model. */
  drawHeaderModel: (mode: "switchable" | "static") => HTMLElement | null;
  /** The header's picker, under the header, or null when closed. */
  drawLayer: () => HTMLElement | null;
  closeLayer: () => void;
  layerOpen: () => boolean;
  /** Another conversation: the cards' and the header's open pickers go. */
  reset: () => void;
};

export const createSwitching = (options: {
  conversation: SwitchingConversation;
  redraw: () => void;
  /** A phone: the sheet grows to full height so the picker (on the card or under the header) fits. */
  makeRoom: () => void;
  /** Bring an element into view inside the chat's scrolling log. */
  reveal: (key: string, part: "card" | "list") => void;
}): SwitchingPanel => {
  const { conversation, redraw } = options;
  const cards = new Map<string, CardState>();
  let layer: { from: ApplicationAgentConversationModel; picker: PickerState; refusal: string | null } | null = null;
  const cardOf = (turnId: string): CardState => {
    let card = cards.get(turnId);
    if (!card) { card = { pending: null, refusal: null, picker: null, messageOpen: false }; cards.set(turnId, card); }
    return card;
  };

  const settle = (card: CardState, outcome: Outcome, turnId: string): void => {
    card.pending = null;
    if (card.picker) card.picker.submitting = false;
    if (outcome.outcome === "accepted") { card.picker = null; card.refusal = null; }
    else {
      card.refusal = refusalText(outcome);
      // A refused switch keeps the picker open, so another model can be picked (UC-006).
      if (outcome.outcome !== "switch_refused" && outcome.outcome !== "already_switched") card.picker = null;
    }
    redraw();
    if (card.picker) options.reveal(`picker:${turnId}`, "card");
  };

  const drawCard = (failure: TurnFailure, open: boolean, reason: string): HTMLElement => {
    const card = cardOf(failure.turnId);
    if (!open) card.picker = null;
    const usageLimit = failure.usageLimit;
    const box = el("section", "abc-error abc-failure");
    box.setAttribute("role", "group");
    box.setAttribute("aria-labelledby", `abc-failure-${failure.turnId}`);
    box.dataset.testid = "agent-chat-turn-failure";
    box.dataset.open = String(open);
    const icon = el("span", "abc-error-icon");
    icon.innerHTML = ICON.x;
    const body = el("div", "abc-error-body");
    const title = el("strong", "abc-failure-title", usageLimit ? T.usageLimit(failure.runtimeName) : T.other);
    title.id = `abc-failure-${failure.turnId}`;
    body.append(title);
    if (usageLimit && failure.resetsAt) body.append(el("p", "abc-failure-reset", T.resets(localTime(failure.resetsAt))));
    if (!usageLimit) body.append(el("p", "abc-failure-message", reason));
    body.append(el("p", "abc-failure-guide", !usageLimit ? T.guideOther : failure.resetsAt ? T.guideLimit : T.guideLimitLater));

    if (open) {
      const actions = el("div", "abc-failure-actions");
      const busy = card.pending !== null;
      const continueButton = button("abc-btn abc-btn-primary", undefined, `${failure.turnId}:continue`);
      continueButton.setAttribute("aria-label", T.continueAria);
      continueButton.disabled = busy;
      continueButton.dataset.testid = "agent-chat-continue";
      if (card.pending === "continue") { continueButton.setAttribute("aria-busy", "true"); continueButton.append(spinner()); }
      continueButton.append(el("span", "", card.pending === "continue" ? T.continuing : T.continue));
      continueButton.addEventListener("click", () => {
        card.picker = null;
        card.pending = "continue";
        card.refusal = null;
        redraw();
        void conversation.continueTurn(failure, null).then((outcome) => settle(card, outcome, failure.turnId));
      });
      const switchButton = button("abc-btn abc-btn-secondary", T.switchModel, `${failure.turnId}:switch`);
      switchButton.setAttribute("aria-label", T.switchModelAria);
      switchButton.setAttribute("aria-haspopup", "true");
      switchButton.setAttribute("aria-expanded", String(card.picker !== null));
      switchButton.disabled = busy;
      switchButton.dataset.testid = "agent-chat-switch-model";
      switchButton.addEventListener("click", () => {
        if (card.picker) { card.picker = null; redraw(); return; }
        card.picker = newPicker(null);
        card.refusal = null;
        void loadPicker(card.picker, conversation.runnableModels(failure.turnId), () => { redraw(); options.reveal(`picker:${failure.turnId}`, "card"); });
        options.makeRoom();
        redraw();
        options.reveal(`picker:${failure.turnId}`, "card");
      });
      actions.append(continueButton, switchButton);
      body.append(actions);
    }
    if (card.refusal) body.append(refusalLine(card.refusal, "abc-failure-refusal"));
    if (open && card.picker) {
      body.append(drawPicker({
        key: `picker:${failure.turnId}`,
        state: card.picker,
        submitLabel: T.submit,
        submitOnlyWhenChanged: false,
        ariaLabel: T.pickerTitle,
        refusal: null,
        redraw,
        revealList: () => options.reveal(`picker:${failure.turnId}`, "list"),
        onCancel: () => { card.picker = null; redraw(); },
        onSubmit: (to) => {
          card.pending = "switch";
          card.refusal = null;
          card.picker!.submitting = true;
          redraw();
          void conversation.continueTurn(failure, to).then((outcome) => settle(card, outcome, failure.turnId));
        },
      }));
    }
    if (usageLimit && failure.message) {
      const details = el("details", "abc-failure-details") as HTMLDetailsElement;
      details.open = card.messageOpen;
      details.addEventListener("toggle", () => { card.messageOpen = details.open; });
      const summary = el("summary", "");
      summary.dataset.focusKey = `${failure.turnId}:message`;
      const caret = el("span", "abc-caret");
      caret.innerHTML = ICON.caret;
      summary.append(caret, el("span", "", T.showMessage));
      const pre = el("pre", "", failure.message);
      details.append(summary, pre);
      body.append(details);
    }
    box.append(icon, body);
    return box;
  };

  const drawNotice = (label: string, text: string): HTMLElement => {
    const row = el("div", text ? "abc-notice" : "abc-notice abc-notice-solo");
    row.setAttribute("role", "note");
    row.setAttribute("aria-label", label);
    row.dataset.testid = "agent-chat-notice";
    const icon = el("span", "abc-notice-icon");
    icon.innerHTML = ICON.infoOutline;
    const body = el("div", "abc-notice-body");
    // "Continued after an error" has no text (the node sends ""): the label alone.
    body.append(el("div", "abc-notice-label", label));
    if (text) body.append(el("div", "abc-notice-text", text));
    row.append(icon, body);
    return row;
  };

  const drawHeaderModel = (mode: "switchable" | "static"): HTMLElement | null => {
    const launch = conversation.launch();
    if (!launch) return null;
    const parts = (): HTMLElement[] => [el("span", "abc-model-name", launch.modelName), el("span", "abc-model-runtime", launch.runtimeName)];
    if (mode === "static" || !conversation.offered()) {
      const text = el("div", "abc-model abc-model-static");
      text.dataset.testid = "agent-chat-model";
      text.append(...parts());
      return text;
    }
    const trigger = button("abc-model", undefined, "header:model");
    trigger.disabled = Boolean(layer?.picker.submitting || [...cards.values()].some((card) => card.pending));
    trigger.dataset.testid = "agent-chat-model";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", String(layer !== null));
    trigger.setAttribute("aria-label", `Model: ${launch.modelName}, ${launch.runtimeName}. ${T.headerTitle}`);
    const chevron = el("span", "abc-model-chevron");
    chevron.innerHTML = ICON.down;
    trigger.append(...parts(), chevron);
    trigger.addEventListener("click", () => {
      if (layer?.picker.submitting) return;
      if (layer) { layer = null; redraw(); return; }
      layer = { from: launch, picker: newPicker(launch), refusal: null };
      const picker = layer.picker;
      void loadPicker(picker, conversation.runnableModels(null), redraw);
      options.makeRoom(); // a phone: the sheet grows to full height, so the picker and its list fit
      redraw();
    });
    return trigger;
  };

  const drawLayer = (): HTMLElement | null => {
    if (!layer) return null;
    const current = layer;
    const wrap = el("div", "abc-layer-wrap");
    const scrim = el("div", "abc-scrim");
    scrim.addEventListener("click", () => { if (current.picker.submitting) return; layer = null; redraw(); });
    const sheet = el("div", "abc-layer");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", T.headerTitle);
    sheet.dataset.testid = "agent-chat-model-layer";
    sheet.append(drawPicker({
      key: "header",
      state: current.picker,
      submitLabel: T.headerSubmit,
      submitOnlyWhenChanged: true,
      ariaLabel: T.headerTitle,
      refusal: current.refusal,
      redraw,
      revealList: () => options.reveal("header", "list"),
      onCancel: () => { layer = null; redraw(); },
      onSubmit: (to) => {
        current.picker.submitting = true;
        current.refusal = null;
        redraw();
        void conversation.switchModel(current.from, to).then((outcome) => {
          current.picker.submitting = false;
          if (current !== layer) return;
          if (outcome.outcome === "accepted") layer = null;
          else current.refusal = refusalText(outcome);
          redraw();
        });
      },
    }));
    wrap.append(scrim, sheet);
    return wrap;
  };

  return {
    drawCard,
    drawNotice,
    drawHeaderModel,
    drawLayer,
    closeLayer: () => { layer = null; },
    layerOpen: () => layer !== null,
    reset: () => { layer = null; cards.clear(); },
  };
};
