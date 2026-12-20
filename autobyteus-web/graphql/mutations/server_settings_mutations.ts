import gql from 'graphql-tag'

export const UPDATE_SERVER_SETTING = gql`
  mutation UpdateServerSetting($key: String!, $value: String!) {
    updateServerSetting(key: $key, value: $value)
  }
`

export const DELETE_SERVER_SETTING = gql`
  mutation DeleteServerSetting($key: String!) {
    deleteServerSetting(key: $key)
  }
`

export const USE_SEARCH_PROVIDER = gql`
  mutation UseSearchProvider($provider: String!) { useSearchProvider(provider: $provider) }
`
