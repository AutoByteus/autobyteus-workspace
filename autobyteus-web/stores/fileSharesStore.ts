import { defineStore } from 'pinia';
import type { GetFileSharesQuery } from '~/generated/graphql';
import { GetFileShares } from '~/graphql/queries/fileSharesQueries';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { getApolloClient } from '~/utils/apolloClient';

/** One file share of this window's node: `computer` stores the folder (none: the node's own computer). */
export type FileShare = GetFileSharesQuery['fileShares'][number];

/**
 * The shared folders the chat's workspace menu offers (autobyteus-834), read when the menu opens. A node that cannot say
 * (Shared File System absent or off, or a node without the query) has none.
 */
export const useFileSharesStore = defineStore('fileShares', {
  state: () => ({ shares: [] as FileShare[], bindingRevision: -1 }),
  actions: {
    async refresh(): Promise<void> {
      const windowNode = useWindowNodeContextStore();
      const revision = windowNode.bindingRevision;
      if (this.bindingRevision !== revision) {
        this.shares = [];
        this.bindingRevision = revision;
      }
      let shares: FileShare[] = [];
      try {
        const { data } = await getApolloClient().query<GetFileSharesQuery>({ query: GetFileShares, fetchPolicy: 'no-cache' });
        shares = data?.fileShares ?? [];
      } catch {
        shares = [];
      }
      // An answer of the node this window showed before says nothing about the one it shows now.
      if (windowNode.bindingRevision === revision) this.shares = shares;
    },
  },
});
