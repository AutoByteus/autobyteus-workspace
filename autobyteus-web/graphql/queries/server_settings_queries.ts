import gql from 'graphql-tag'

export const GET_SERVER_SETTINGS = gql`
  query GetServerSettings {
    getServerSettings {
      __typename
      key
      value
      description
      isEditable
      isDeletable
    }
    getEffectiveStreamingContentFlushIntervalMs
  }
`

export const ACTIVE_SEARCH_PROVIDER = gql`
  query ActiveSearchProvider { activeSearchProvider }
`
