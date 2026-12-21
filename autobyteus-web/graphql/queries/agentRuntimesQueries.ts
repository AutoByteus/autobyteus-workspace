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
      previousVersion
      skippedVersion { version reason }
      supportsAccounts
      accounts {
        id label active state signInCommand
        usage { state limits { name remainingPercent resetsAt } }
      }
      auth {
        setting choice providerName keyLabel
        keyProblem { problem keyring label vaultName vaultAddress }
      }
      signInRoute
      installInstructionsUrl
      runningAgentCount
      operation { kind accountId state command step fromVersion toVersion error }
      checkedAt
    }
    agentRuntimeSignInBrowserAvailable
    agentRuntimeInstallMode
  }
`
