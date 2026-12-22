import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string, params?: Record<string, unknown>) => (params?.name ? `${key}:${params.name}` : key) }),
}))

import ApplicationMicrophoneNotice from '../ApplicationMicrophoneNotice.vue'
import { useVoiceInputStore } from '~/stores/voiceInputStore'

const NOTICE = '[data-testid="application-microphone-notice"]'

describe('ApplicationMicrophoneNotice (autobyteus-39 app chat voice)', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('says which application has the microphone while its dictation starts or records, and goes when it closes', async () => {
    const voice = useVoiceInputStore()
    const wrapper = mount(ApplicationMicrophoneNotice, { props: { applicationName: 'Lead Radar', placement: 'over-page' } })
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(wrapper.attributes('role')).toBe('status')

    voice.recordingSource = 'application-chat'
    voice.isStarting = true
    await nextTick()
    expect(wrapper.get(NOTICE).text()).toContain('applications.microphoneNotice.on:Lead Radar')

    voice.isStarting = false
    voice.isRecording = true
    await nextTick()
    expect(wrapper.find(NOTICE).exists()).toBe(true)

    // A transcription that only runs on has no microphone.
    voice.isRecording = false
    voice.isTranscribing = true
    await nextTick()
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(wrapper.emitted('shownChange')).toEqual([[false], [true], [false]])
  })

  it('stays away for AutoByteus\'s own dictations', async () => {
    const voice = useVoiceInputStore()
    const wrapper = mount(ApplicationMicrophoneNotice, { props: { applicationName: 'Lead Radar', placement: 'bar' } })
    voice.recordingSource = 'composer'
    voice.isRecording = true
    await nextTick()
    expect(wrapper.find(NOTICE).exists()).toBe(false)
  })

  it('discards the application\'s recording on Cancel', async () => {
    const voice = useVoiceInputStore()
    const cancel = vi.spyOn(voice, 'cancelOperationForSource').mockResolvedValue(undefined)
    voice.recordingSource = 'application-chat'
    voice.isRecording = true
    const wrapper = mount(ApplicationMicrophoneNotice, { props: { applicationName: 'Lead Radar', placement: 'bar' } })
    await wrapper.get('[data-testid="application-microphone-notice-cancel"]').trigger('click')
    expect(cancel).toHaveBeenCalledWith('application-chat')
  })
})
