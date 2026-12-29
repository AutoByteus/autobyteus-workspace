import { describe, expect, it } from "vitest";
import type { ExtensionItem } from "../../../src/extensions/domain/extension-item.js";
import { isVoiceInputAvailable } from "../../../src/extensions/domain/voice-input-availability.js";

/** autobyteus-848 N-1: a node can dictate when Voice Input is installed, on and ready; in no other state. */
const item = (overrides: Partial<ExtensionItem>): ExtensionItem => ({
  id: "voice-input", name: "Voice Input", description: "", translations: null, platforms: [], provides: null, networkKind: null,
  state: "installed", catalogVersion: "1.0.0", notAvailableReason: null, progress: null, installedVersion: "1.0.0",
  enabled: true, ready: true, message: null, messageTranslations: null, turnOffWarning: null, updateFailure: null, starting: false, update: "none", failureMessage: null,
  ownerRun: false, needsSetup: false, removeWarning: null, agentTools: [], agentSkills: [], requiredDesktops: [],
  ...overrides,
});

describe("isVoiceInputAvailable", () => {
  it("is true only when Voice Input is installed, on and ready", () => {
    expect(isVoiceInputAvailable([item({})])).toBe(true);
    expect(isVoiceInputAvailable([item({ id: "hello" }), item({})])).toBe(true);
  });

  it("is false without Voice Input, and while it is off, not ready, installing, updating or failed", () => {
    expect(isVoiceInputAvailable([])).toBe(false);
    expect(isVoiceInputAvailable([item({ id: "hello" })])).toBe(false);
    expect(isVoiceInputAvailable([item({ enabled: false })])).toBe(false);
    expect(isVoiceInputAvailable([item({ ready: false })])).toBe(false);
    expect(isVoiceInputAvailable([item({ ready: null })])).toBe(false);
    for (const state of ["notInstalled", "installing", "updating", "failed", "notAvailableHere"] as const) {
      expect(isVoiceInputAvailable([item({ state })]), state).toBe(false);
    }
  });
});
