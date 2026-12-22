import gql from 'graphql-tag'

/**
 * The node's agent runtimes as the server holds them now, whether their own logins can open a browser on the node's
 * desktop, and who installs them (the user, or the node itself). Read-only: it never starts a check.
 */
export const AgentRuntimes = gql`
  query AgentRuntimes {
    agentRuntimes {
      runtimeKind
      installed
      installedVersion
      updates {
        state
        latestVersion
        channel
        newerChannel { channel version switchCommand }
      }
      skippedVersion { version }
      accountsMode
      accounts { id own active state email organization }
      key {
        label
        problem { problem keyring label vaultName vaultAddress }
      }
      signInRoute
      installInstructionsUrl
      runningAgentCount
      operation { kind accountId state outcome outcomeAccountId command step fromVersion toVersion error }
      checkInProgress
      checkedAt
    }
    agentRuntimeSignInBrowserAvailable
    agentRuntimeInstallMode
  }
`

/**
 * The phone's Accounts screen (autobyteus-902), read every few seconds while it is open: each runtime's accounts, how many
 * of its agents run, and whether an account change runs. No command, installer text or key: a phone shows none, and the
 * reading must not wait for a shared Key Vault.
 */
export const AgentRuntimeAccounts = gql`
  query AgentRuntimeAccounts {
    agentRuntimes {
      runtimeKind
      installed
      accountsMode
      accounts { id active state email organization }
      runningAgentCount
      operation { kind state accountId }
      checkInProgress
      checkedAt
      accountChangeInProgress
    }
  }
`

export const AgentRuntimeAccountIdentities = gql`
  query AgentRuntimeAccountIdentities($runtimeKind: String!) {
    agentRuntimeAccountIdentities(runtimeKind: $runtimeKind) { identityId email organization active signedOut }
  }
`
