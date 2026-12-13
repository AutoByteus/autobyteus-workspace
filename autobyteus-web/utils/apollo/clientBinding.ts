import type { ApolloClient, NormalizedCacheObject } from '@apollo/client/core'

export const BOUND_APOLLO_CLIENT_KEY = '__boundApolloClient'

declare module '#app' {
  interface NuxtApp {
    [BOUND_APOLLO_CLIENT_KEY]?: ApolloClient<NormalizedCacheObject>
  }
}
