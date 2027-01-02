import type { LoadedDefinition } from "./evaluation-instance-calls.js";

/**
 * Calls to an evaluation instance's own API as its owner (autobyteus-927): keys, custom providers and agent packages
 * through the routes a person's settings use. Every call ends within the time it is given, or rejects.
 */

type InstanceKey = Readonly<{ label: string; value: string; baseUrl?: string; servingConfig?: string }>;
type InstanceCustomProvider = Readonly<{ name: string; baseUrl: string; apiKey: string }>;
export type InstanceDefinitions = Readonly<{
  agents: readonly LoadedDefinition[]; teams: readonly LoadedDefinition[]; orgs: readonly LoadedDefinition[];
}>;

type Problem = Readonly<{ definitionId: string; reason: string }>;
type Listed = Readonly<{ id: string; name: string; loadIssue?: { reason: string } | null; loadIssues?: ReadonlyArray<{ reason: string }> }>;

const DEFINITIONS = `{
  agentDefinitions { id name loadIssue { reason } }
  agentTeamDefinitions { id name loadIssues { reason } }
  agentOrgDefinitions { id name loadIssues { reason } }
  brokenAgents: definitionProblems(kind: AGENT) { definitionId reason }
  brokenTeams: definitionProblems(kind: AGENT_TEAM) { definitionId reason }
  brokenOrgs: definitionProblems(kind: AGENT_ORG) { definitionId reason }
}`;

/** The listed definitions with why a file of theirs can't be read, and the broken ones that are not listed at all. */
const withProblems = (listed: readonly Listed[], problems: readonly Problem[]): LoadedDefinition[] => {
  const byId = new Map<string, { name: string; reasons: Set<string> }>(listed.map((definition) => [definition.id, {
    name: definition.name,
    reasons: new Set([definition.loadIssue, ...definition.loadIssues ?? []].flatMap((issue) => issue ? [issue.reason] : [])),
  }]));
  for (const { definitionId, reason } of problems) {
    if (!definitionId) continue;
    const known = byId.get(definitionId) ?? { name: definitionId, reasons: new Set<string>() };
    known.reasons.add(reason);
    byId.set(definitionId, known);
  }
  return [...byId].map(([id, { name, reasons }]) => ({ id, name, ...(reasons.size ? { loadIssue: [...reasons].join(" ") } : {}) }));
};

export class EvaluationInstanceClient {
  constructor(private readonly address: string, private readonly credential: string) {}

  /** `null` when the key is stored and in use, otherwise the instance's reason. */
  async addKey(keyring: string, key: InstanceKey, timeoutMs: number): Promise<string | null> {
    const response = await this.post(`/rest/vault/keyrings/${encodeURIComponent(keyring)}/organizations`, key, timeoutMs);
    if (response.status === 201) return null;
    const refusal = await response.json().catch(() => null) as { message?: unknown } | null;
    return typeof refusal?.message === "string" ? refusal.message : `The instance answered ${response.status}.`;
  }

  /** `null` when the provider is created, otherwise the instance's reason. */
  async addCustomProvider(provider: InstanceCustomProvider, timeoutMs: number): Promise<string | null> {
    const { errors } = await this.graphql(
      "mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { __typename } }",
      { input: provider }, timeoutMs);
    return errors;
  }

  async importPackage(packageRoot: string, timeoutMs: number): Promise<void> {
    const { errors } = await this.graphql(
      "mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: packageRoot } }, timeoutMs);
    if (errors) throw new Error(errors);
  }

  async definitions(timeoutMs: number): Promise<InstanceDefinitions> {
    const { data, errors } = await this.graphql(DEFINITIONS, {}, timeoutMs);
    if (errors) throw new Error(errors);
    const answer = data as {
      agentDefinitions: Listed[]; agentTeamDefinitions: Listed[]; agentOrgDefinitions: Listed[];
      brokenAgents: Problem[]; brokenTeams: Problem[]; brokenOrgs: Problem[];
    };
    return {
      agents: withProblems(answer.agentDefinitions, answer.brokenAgents),
      teams: withProblems(answer.agentTeamDefinitions, answer.brokenTeams),
      orgs: withProblems(answer.agentOrgDefinitions, answer.brokenOrgs),
    };
  }

  private async graphql(query: string, variables: Record<string, unknown>, timeoutMs: number): Promise<{ data: unknown; errors: string | null }> {
    const response = await this.post("/graphql", { query, variables }, timeoutMs);
    const answer = await response.json() as { data?: unknown; errors?: ReadonlyArray<{ message: string }> };
    return { data: answer.data, errors: answer.errors?.map((error) => error.message).join(" ") || null };
  }

  private post(route: string, body: unknown, timeoutMs: number): Promise<Response> {
    return fetch(`${this.address}${route}`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.credential}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(Math.max(1, timeoutMs)),
    });
  }
}
