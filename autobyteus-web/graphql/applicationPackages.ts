import gql from 'graphql-tag'

export const ApplicationPackageListFields = gql`
  fragment ApplicationPackageListFields on ApplicationPackage {
    packageId
    displayName
    sourceKind
    sourceSummary
    fileName
    applicationCount
    isPlatformOwned
    isRemovable
  }
`

export const GET_APPLICATION_PACKAGES = gql`
  query GetApplicationPackages {
    applicationPackages {
      ...ApplicationPackageListFields
    }
  }
  ${ApplicationPackageListFields}
`

export const IMPORT_APPLICATION_PACKAGE = gql`
  mutation ImportApplicationPackage($input: ImportApplicationPackageInput!) {
    importApplicationPackage(input: $input) {
      ...ApplicationPackageListFields
    }
  }
  ${ApplicationPackageListFields}
`

export const RELOAD_APPLICATION_PACKAGE = gql`
  mutation ReloadApplicationPackage($packageId: String!) {
    reloadApplicationPackage(packageId: $packageId) {
      ...ApplicationPackageListFields
    }
  }
  ${ApplicationPackageListFields}
`

export const REMOVE_APPLICATION_PACKAGE = gql`
  mutation RemoveApplicationPackage($packageId: String!) {
    removeApplicationPackage(packageId: $packageId) {
      ...ApplicationPackageListFields
    }
  }
  ${ApplicationPackageListFields}
`
