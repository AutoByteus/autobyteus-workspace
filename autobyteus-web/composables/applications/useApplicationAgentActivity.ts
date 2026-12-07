import { ref, watch, type Ref } from 'vue'
import type { GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables } from '~/generated/graphql'
import { GetApplicationAgentActivity } from '~/graphql/queries/applicationAgentActivityQueries'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { getApolloClient } from '~/utils/apolloClient'

export type ApplicationAgentActivityRow = GetApplicationAgentActivityQuery['applicationAgentActivity'][number]

/**
 * An application's Agent activity (autobyteus-732, DS-006), read from the node. It reads again whenever the running feed
 * changes the app's state or working count, so an open list follows its agents without a second push channel.
 */
export const useApplicationAgentActivity = (applicationId: Ref<string | null>) => {
  const runningApplications = useRunningApplicationsStore()
  const rows = ref<ApplicationAgentActivityRow[]>([])
  const loaded = ref(false)
  const error = ref<string | null>(null)
  let request = 0

  const load = async (id: string): Promise<void> => {
    const token = ++request
    try {
      const { data, errors } = await getApolloClient().query<GetApplicationAgentActivityQuery, GetApplicationAgentActivityQueryVariables>({
        query: GetApplicationAgentActivity,
        variables: { applicationId: id },
        fetchPolicy: 'network-only',
      })
      if (token !== request) return
      if (errors?.length) throw new Error(errors.map((entry) => entry.message).join(', '))
      rows.value = [...(data?.applicationAgentActivity ?? [])]
      error.value = null
    } catch (cause) {
      if (token !== request) return
      error.value = cause instanceof Error ? cause.message : String(cause)
    } finally {
      if (token === request) loaded.value = true
    }
  }

  watch(
    () => (applicationId.value ? `${applicationId.value}|${runningApplications.revisionOf(applicationId.value)}` : null),
    (key, previousKey) => {
      const id = applicationId.value
      if (!key || !id) {
        request += 1 // a read still in flight answers for a list no longer shown
        rows.value = []
        loaded.value = false
        return
      }
      if (previousKey?.split('|')[0] !== id) {
        rows.value = []
        loaded.value = false
      }
      void load(id)
    },
    { immediate: true },
  )

  return { rows, loaded, error }
}
