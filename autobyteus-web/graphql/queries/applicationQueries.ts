import { gql } from 'graphql-tag'

export const ApplicationCatalogFields = gql`
  fragment ApplicationCatalogFields on Application {
    __typename
    id
    packageId
    name
    description
    translations
    iconAssetPath
  }
`

export const ApplicationTechnicalDetailsFields = gql`
  fragment ApplicationTechnicalDetailsFields on Application {
    __typename
    localApplicationId
    writable
    bundleResources {
      kind
      localId
      definitionId
    }
  }
`

export const ApplicationDetailFields = gql`
  fragment ApplicationDetailFields on Application {
    ...ApplicationCatalogFields
    ...ApplicationTechnicalDetailsFields
  }
  ${ApplicationCatalogFields}
  ${ApplicationTechnicalDetailsFields}
`

// autobyteus-816: the installed applications the node refused, read with the runnable ones (the phone reads it too).
export const UnavailableApplicationFields = gql`
  fragment UnavailableApplicationFields on UnavailableApplication {
    __typename
    applicationId
    packageId
    name
    translations
    installedVersion
    sourceKind
    removable
    listingId
    fileName
    refusal
    detail
  }
`

export const ListApplications = gql`
  query ListApplications {
    listApplications {
      ...ApplicationCatalogFields
    }
    listUnavailableApplications {
      ...UnavailableApplicationFields
    }
  }
  ${ApplicationCatalogFields}
  ${UnavailableApplicationFields}
`

export const GetApplicationById = gql`
  query GetApplicationById($id: String!) {
    application(id: $id) {
      ...ApplicationDetailFields
    }
  }
  ${ApplicationDetailFields}
`
