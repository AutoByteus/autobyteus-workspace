import { gql } from 'graphql-tag'

/** The person's own picture on this node (autobyteus-674 W-2), for the rows that show their messages. */
export const GetPersonProfile = gql`
  query GetPersonProfile {
    personProfile { avatarUrl }
  }
`
