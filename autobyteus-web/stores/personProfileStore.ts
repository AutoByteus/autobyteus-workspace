import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { GetPersonProfile } from '~/graphql/queries/personProfileQueries'
import { SetPersonAvatar } from '~/graphql/mutations/personProfileMutations'

type PersonProfileData = { personProfile?: { avatarUrl?: string | null } | null }
type SetPersonAvatarData = { setPersonAvatar?: { avatarUrl?: string | null } | null }

const addressOf = (value: string | null | undefined): string | null => value?.trim() || null

/**
 * The person's own picture on this node (autobyteus-674 W-2): the one source for the rows that show their messages, on
 * the desktop and the phone. Read once per page on first use, and set by this window's own save. A failed read leaves
 * the last address (or none: the default icon shows).
 */
export const usePersonProfileStore = defineStore('personProfile', () => {
  const avatarUrl = ref<string | null>(null)
  let reading: Promise<void> | null = null
  let requested = false

  const read = (): Promise<void> => {
    // In a promise chain: a client that cannot read (no node yet) is a failed read, never a failed page.
    reading ??= Promise.resolve()
      .then(() => getApolloClient().query<PersonProfileData>({ query: GetPersonProfile, fetchPolicy: 'network-only' }))
      .then((result) => { avatarUrl.value = addressOf(result?.data?.personProfile?.avatarUrl) })
      .catch((error: unknown) => console.warn('Your picture could not be read.', error))
      .finally(() => { reading = null })
    return reading
  }

  /** Reads the picture once per page (the first ask); later asks keep it. */
  const ensureLoaded = (): Promise<void> => {
    if (requested) return reading ?? Promise.resolve()
    requested = true
    return read()
  }

  /** Saves the picture (`null` removes it); the rows show what the node kept. Throws when the node refuses. */
  const saveAvatar = async (address: string | null): Promise<void> => {
    const { data, errors } = await getApolloClient().mutate<SetPersonAvatarData>({
      mutation: SetPersonAvatar,
      variables: { avatarUrl: addressOf(address) },
    })
    if (errors?.length) throw new Error(errors.map((error) => error.message).join('; '))
    requested = true
    avatarUrl.value = addressOf(data?.setPersonAvatar?.avatarUrl)
  }

  return { avatarUrl, ensureLoaded, reload: read, saveAvatar }
})
