import type {
  ApplicationAgentModelChoice as Choice, ApplicationAgentModelRef as ModelRef,
  ApplicationAgentSwitchOption as ModelOption, ApplicationAgentSwitchOptions,
} from "@autobyteus/application-sdk-contracts";
import { ICON, el, button, spinner, refusalLine } from "./switch-controls.js";
import { reasonText, type AgentChatWords } from "./agent-chat-texts.js";
import { chatReasonOf, type ChatReason } from "./agent-chat-model.js";

type Level = string | boolean;
type Thinking = { name: string; values: Level[]; initial: Level | null };
const levelLabel = (level: Level | null, words: AgentChatWords) => {
  if (level === null) return words.level.default;
  if (typeof level === "boolean") return level ? words.level.on : words.level.off;
  return level.charAt(0).toUpperCase() + level.slice(1);
};

const same = (a: ModelRef | null, b: ModelRef | null) =>
  Boolean(a && b && a.runtimeKind === b.runtimeKind && a.llmModelIdentifier === b.llmModelIdentifier);

export type PickerState = {
  loading: boolean;
  error: ChatReason | null;
  options: ModelOption[];
  suggested: ModelOption | null;
  current: Choice | null;
  proposal: Choice | null;
  chosen: ModelOption | null;
  thinking: Thinking | null;
  level: Level | null;
  list: "model" | "thinking" | null;
  submitting: boolean;
};

export const newPicker = (current: Choice | null): PickerState => ({
  loading: true, error: null, options: [], suggested: null, current, proposal: null, chosen: null,
  thinking: null, level: null, list: null, submitting: false,
});

// Only the selected model's config travels with it. Changing Thinking on the same model keeps its other settings.
const baseConfig = (state: PickerState) => {
  if (same(state.chosen, state.current)) return state.current!.llmConfig;
  if (same(state.chosen, state.proposal)) return state.proposal!.llmConfig;
  return null;
};

const choose = (state: PickerState, model: ModelOption | null) => {
  state.chosen = model;
  state.thinking = null;
  state.level = null;
  for (const name of ["reasoning_effort", "thinking_level", "thinking_type", "thinking_enabled"]) {
    const setting = model?.settings?.find((field) => field.name === name);
    if (!setting) continue;
    const values = setting.values?.filter((v): v is Level => typeof v === "string" || typeof v === "boolean")
      ?? (setting.type === "boolean" ? [false, true] : []);
    if (!values.length) continue;
    const value = baseConfig(state)?.[name] ?? setting.default;
    const initial = values.find((v) => v === value) ?? null;
    state.thinking = { name, values, initial };
    state.level = initial;
    break;
  }
};

const selection = (state: PickerState): Choice => {
  const { runtimeKind, llmModelIdentifier } = state.chosen!;
  const llmConfig = baseConfig(state);
  if (!state.thinking || state.level === state.thinking.initial) return { runtimeKind, llmModelIdentifier, llmConfig };
  return { runtimeKind, llmModelIdentifier, llmConfig: { ...llmConfig, [state.thinking.name]: state.level } };
};

export const loadPicker = async (state: PickerState, read: Promise<ApplicationAgentSwitchOptions>, redraw: () => void) => {
  try {
    const { models, suggested } = await read;
    state.options = models;
    const current = models.find((model) => same(model, state.current));
    state.proposal = current ? null : suggested;
    state.suggested = models.find((model) => same(model, state.proposal)) ?? null;
    choose(state, current ?? state.suggested);
  } catch (error) {
    state.error = chatReasonOf(error);
  }
  state.loading = false;
  redraw();
};

type PickerView = {
  words: AgentChatWords;
  key: string;
  state: PickerState;
  /** "Switch and continue" (the card) or "Switch" (the header). */
  submitLabel: string;
  /** The header's picker offers Switch only when the choice differs from the conversation's model. */
  submitOnlyWhenChanged: boolean;
  ariaLabel: string;
  refusal: string | null;
  redraw: () => void;
  /** After a list opens: bring it into view. */
  revealList: () => void;
  onCancel: () => void;
  onSubmit: (to: Choice) => void;
};

export const drawPicker = (view: PickerView): HTMLElement => {
  const { state, key, words } = view;
  const box = el("div", "abc-picker");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", view.ariaLabel);
  box.dataset.testid = "agent-chat-picker";
  box.dataset.pickerKey = key;
  if (state.loading) {
    const loading = el("div", "abc-picker-loading");
    loading.setAttribute("role", "status");
    loading.append(spinner(), el("span", "", words.loading));
    box.append(loading);
    return box;
  }
  const actions = el("div", "abc-picker-actions");
  const cancel = button("abc-btn abc-btn-secondary", words.cancel, `${key}:cancel`);
  cancel.disabled = state.submitting;
  cancel.dataset.testid = "agent-chat-picker-cancel";
  cancel.addEventListener("click", view.onCancel);
  actions.append(cancel);

  if (state.options.length === 0) {
    const empty = el("p", "abc-picker-empty", state.error ? reasonText(state.error, words) : words.empty);
    empty.setAttribute("role", "status");
    box.append(empty, actions);
    return box;
  }

  const rows = el("div", "abc-picker-rows");
  // Model: a select with the model's name, its runtime under it, and "Suggested" while the node's pick is chosen.
  const modelRow = el("div", "abc-picker-row");
  const modelLabel = el("span", "abc-picker-label", words.model);
  modelLabel.id = `${key}-model-label`;
  const modelSelect = button("abc-select", undefined, `${key}:model`);
  modelSelect.setAttribute("aria-haspopup", "listbox");
  modelSelect.setAttribute("aria-expanded", String(state.list === "model"));
  modelSelect.setAttribute("aria-labelledby", `${key}-model-label ${key}-model-value`);
  modelSelect.disabled = state.submitting;
  modelSelect.dataset.testid = "agent-chat-picker-model";
  const value = el("span", "abc-select-value");
  value.id = `${key}-model-value`;
  const line = el("span", "abc-select-line");
  line.append(el("span", "abc-select-name", state.chosen?.modelName ?? "—"));
  if (state.chosen && same(state.chosen, state.suggested)) line.append(el("span", "abc-suggested", words.suggested));
  value.append(line, el("span", "abc-select-sub", state.chosen?.runtimeName ?? ""));
  const chevron = el("span", "abc-select-chevron");
  chevron.innerHTML = ICON.down;
  modelSelect.append(value, chevron);
  modelSelect.addEventListener("click", () => { state.list = state.list === "model" ? null : "model"; view.redraw(); if (state.list) view.revealList(); });
  modelRow.append(modelLabel, modelSelect);
  rows.append(modelRow);
  if (state.list === "model") rows.append(drawModelList(view));

  // Thinking: the chosen model's levels, or a note when the model has none.
  const thinkingRow = el("div", "abc-picker-row");
  const thinkingLabel = el("span", "abc-picker-label", words.thinking);
  thinkingLabel.id = `${key}-thinking-label`;
  thinkingRow.append(thinkingLabel);
  if (state.thinking) {
    const thinkingSelect = button("abc-select abc-select-compact", undefined, `${key}:thinking`);
    thinkingSelect.setAttribute("aria-haspopup", "listbox");
    thinkingSelect.setAttribute("aria-expanded", String(state.list === "thinking"));
    thinkingSelect.setAttribute("aria-labelledby", `${key}-thinking-label ${key}-thinking-value`);
    thinkingSelect.disabled = state.submitting;
    const thinkingChevron = el("span", "abc-select-chevron");
    thinkingChevron.innerHTML = ICON.down;
    const selected = el("span", "abc-select-name", levelLabel(state.level, words));
    selected.id = `${key}-thinking-value`;
    thinkingSelect.append(selected, thinkingChevron);
    thinkingSelect.addEventListener("click", () => { state.list = state.list === "thinking" ? null : "thinking"; view.redraw(); if (state.list) view.revealList(); });
    thinkingRow.append(thinkingSelect);
  } else {
    thinkingRow.append(el("span", "abc-picker-na", words.noThinking));
  }
  rows.append(thinkingRow);
  if (state.list === "thinking" && state.thinking) rows.append(drawThinkingList(view, state.thinking));
  box.append(rows);

  if (view.refusal) box.append(refusalLine(view.refusal, "abc-picker-refusal"));

  const changed = !same(state.chosen, state.current) || state.level !== (state.thinking?.initial ?? null);
  if (state.chosen && (!view.submitOnlyWhenChanged || changed)) {
    const submit = button("abc-btn abc-btn-primary abc-btn-wide", undefined, `${key}:submit`);
    submit.disabled = state.submitting;
    submit.dataset.testid = "agent-chat-picker-submit";
    if (state.submitting) { submit.setAttribute("aria-busy", "true"); submit.append(spinner()); }
    submit.append(el("span", "", state.submitting ? words.submitting : view.submitLabel));
    submit.addEventListener("click", () => {
      if (!state.chosen || state.submitting) return;
      view.onSubmit(selection(state));
    });
    actions.append(submit);
  }
  box.append(actions);
  return box;
};

const drawModelList = (view: PickerView): HTMLElement => {
  const { state, key, words } = view;
  const list = el("div", "abc-options");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", words.groupAria);
  list.dataset.testid = "agent-chat-picker-models";
  const option = (entry: ModelOption): HTMLElement => {
    const selected = same(entry, state.chosen);
    const row = button(`abc-option${selected ? " abc-option-selected" : ""}`, undefined, `${key}:option:${entry.runtimeKind}:${entry.llmModelIdentifier}`);
    row.disabled = state.submitting;
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(selected));
    row.append(el("span", "abc-option-name", entry.modelName));
    if (same(entry, state.current)) row.append(el("span", "abc-option-tag", words.current));
    const mark = el("span", "abc-option-check");
    if (selected) mark.innerHTML = ICON.check;
    row.append(mark);
    row.addEventListener("click", () => {
      if (!same(entry, state.chosen)) choose(state, entry);
      state.list = null;
      view.redraw();
    });
    return row;
  };
  // The node's pick first ("Suggested"), then each runtime with its models; the pick is not repeated below.
  const showSuggested = Boolean(state.suggested);
  if (state.suggested) {
    list.append(el("div", "abc-options-group", words.suggested), option(state.suggested));
  }
  const runtimes = [...new Set(state.options.map((entry) => entry.runtimeName))];
  for (const runtime of runtimes) {
    const models = state.options.filter((entry) => entry.runtimeName === runtime && !(showSuggested && same(entry, state.suggested)));
    if (!models.length) continue;
    list.append(el("div", "abc-options-group", runtime), ...models.map(option));
  }
  return list;
};

const drawThinkingList = (view: PickerView, setting: Thinking): HTMLElement => {
  const { state, key, words } = view;
  const list = el("div", "abc-options");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", words.thinking);
  const levels = setting.initial === null ? [null, ...setting.values] : setting.values;
  for (const level of levels) {
    const selected = level === state.level;
    const row = button(`abc-option${selected ? " abc-option-selected" : ""}`, undefined, `${key}:level:${level}`);
    row.disabled = state.submitting;
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(selected));
    const mark = el("span", "abc-option-check");
    if (selected) mark.innerHTML = ICON.check;
    row.append(el("span", "abc-option-name", levelLabel(level, words)), mark);
    row.addEventListener("click", () => { state.level = level; state.list = null; view.redraw(); });
    list.append(row);
  }
  return list;
};
