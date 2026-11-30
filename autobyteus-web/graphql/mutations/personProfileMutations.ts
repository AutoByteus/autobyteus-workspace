import { gql } from 'graphql-tag'

/** Sets the person's picture (autobyteus-674 W-4); `null` removes it. */
export const SetPersonAvatar = gql`
  mutation SetPersonAvatar($avatarUrl: String) {
    setPersonAvatar(avatarUrl: $avatarUrl) { avatarUrl }
  }
`
