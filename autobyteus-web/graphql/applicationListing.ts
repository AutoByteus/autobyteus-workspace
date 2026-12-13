import gql from 'graphql-tag'

export const ApplicationListingFields = gql`
  fragment ApplicationListingFields on ApplicationListing {
    status
    items {
      listingId
      name
      description
      publisher
      version
      icon
      translations
      minimumAutoByteus
      madeForOlderAutoByteus
      needsNewerAutoByteus
      installedPackageId
      installedVersion
      updateAvailable
      busy
    }
  }
`

/** `refresh` makes the node fetch the signed listing now; without it the node answers from memory. */
export const GET_APPLICATION_LISTING = gql`
  query GetApplicationListing($refresh: Boolean!) {
    applicationListing(refresh: $refresh) {
      ...ApplicationListingFields
    }
  }
  ${ApplicationListingFields}
`

export const INSTALL_LISTED_APPLICATION = gql`
  mutation InstallListedApplication($listingId: String!) {
    installListedApplication(listingId: $listingId) {
      ...ApplicationListingFields
    }
  }
  ${ApplicationListingFields}
`

export const UPDATE_LISTED_APPLICATION = gql`
  mutation UpdateListedApplication($listingId: String!) {
    updateListedApplication(listingId: $listingId) {
      ...ApplicationListingFields
    }
  }
  ${ApplicationListingFields}
`

export const REINSTALL_LISTED_APPLICATION = gql`
  mutation ReinstallListedApplication($listingId: String!) {
    reinstallListedApplication(listingId: $listingId) {
      ...ApplicationListingFields
    }
  }
  ${ApplicationListingFields}
`
