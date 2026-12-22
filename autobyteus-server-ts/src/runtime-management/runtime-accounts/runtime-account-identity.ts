/** Only the fields the vendor publishes about the account. Never retain the status response. */
export type RuntimeIdentity = { email: string; organization?: string; workspace?: string };

const secondField: Readonly<Record<string, "organization" | "workspace" | null>> = {
  claude_agent_sdk: "organization", codex_app_server: "workspace", grok_build: null, antigravity_cli: null,
};

export function identityOf(kind: string, value: unknown): RuntimeIdentity | undefined {
  if (!value || typeof value !== "object") return;
  const raw = value as Record<string, unknown>;
  if (typeof raw.email !== "string" || !/^[^\s@]+@[^\s@]+$/.test(raw.email)) return;
  const field = secondField[kind];
  const extra = field && raw[field];
  return field && typeof extra === "string" && extra.trim()
    ? { email: raw.email, [field]: extra.trim() } : { email: raw.email };
}

export function sameIdentity(a?: RuntimeIdentity, b?: RuntimeIdentity) {
  return !!a && !!b && a.email.toLowerCase() === b.email.toLowerCase()
    && a.organization === b.organization && a.workspace === b.workspace;
}

export const displayIdentity = (identity?: RuntimeIdentity) => ({
  email: identity?.email ?? null, organization: identity?.organization ?? identity?.workspace ?? null,
});
