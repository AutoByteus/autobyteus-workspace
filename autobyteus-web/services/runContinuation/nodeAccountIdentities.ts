import { AgentRuntimeAccountIdentities } from '~/graphql/queries/agentRuntimesQueries';
import { getApolloClient } from '~/utils/apolloClient';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';

export type AccountIdentity = {
  identityId: string | null; email: string | null; organization: string | null; active: boolean; signedOut: boolean;
};

const cache = new Map<string, { id: symbol; binding: number; at: number; read: Promise<AccountIdentity[] | null> }>();
export const forgetAccountIdentities = () => cache.clear();

/** One lookup per runtime and runtime-report generation. Keep identity data out of Apollo's cache. */
export function readAccountIdentities(runtimeKind: string) {
  const node = useWindowNodeContextStore();
  const binding = node.bindingRevision;
  const cached = cache.get(runtimeKind);
  if (cached?.binding === binding && Date.now() - cached.at < 30_000) return cached.read;
  const id = Symbol();
  const read = (async (): Promise<AccountIdentity[] | null> => {
    try {
      if (!await node.waitForBoundBackendReady()) return null;
      const { data, errors } = await getApolloClient().query({
        query: AgentRuntimeAccountIdentities, variables: { runtimeKind }, fetchPolicy: 'no-cache',
      });
      if (errors?.length || node.bindingRevision !== binding || cache.get(runtimeKind)?.id !== id) return null;
      return data.agentRuntimeAccountIdentities as AccountIdentity[];
    } catch { return null; }
  })();
  cache.set(runtimeKind, { id, binding, read, at: Date.now() });
  return read;
}

export function nameOfIdentity(entries: AccountIdentity[], identity?: AccountIdentity) {
  if (!identity?.email) return '';
  const { email, organization } = identity;
  return organization && entries.some(other => other !== identity && other.email?.toLowerCase() === email.toLowerCase())
    ? email + ' (' + organization + ')' : email;
}
