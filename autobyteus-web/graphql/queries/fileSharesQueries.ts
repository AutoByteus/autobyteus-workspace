import gql from 'graphql-tag'

/** The file shares of this window's node (autobyteus-834), for the chat's workspace menu. */
export const GetFileShares = gql`
  query GetFileShares {
    fileShares {
      computer
      name
      path
      state
    }
  }
`
