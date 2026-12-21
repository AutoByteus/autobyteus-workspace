import { hasRuntimeAuthChoice, runtimeAuthChoice } from "../../credential-proxy/provider-relays/runtime-auth-setting.js";
import { relayedNodeSettings } from "../../credential-proxy/provider-relays/provider-relay-settings.js";
import { getRuntimeAccounts } from "../runtime-accounts/runtime-accounts.js";

/** Discovery uses the local account only for a runtime using its own sign-in. */
export function storesAccountsHere(kind: string) {
  return hasRuntimeAuthChoice(kind) && !relayedNodeSettings();
}

export function usesLocalAccounts(kind: string) {
  return hasRuntimeAuthChoice(kind) && !relayedNodeSettings() && runtimeAuthChoice(kind) === "sign-in";
}

export function accountForRead(kind: string, requestedId?: string | null) {
  const accounts = getRuntimeAccounts();
  if (!usesLocalAccounts(kind)) return accounts.environmentOf(kind, "default");
  const active = accounts.activeEnvironment(kind);
  return requestedId == null || requestedId === active.accountId ? active : accounts.environmentOf(kind, requestedId);
}
