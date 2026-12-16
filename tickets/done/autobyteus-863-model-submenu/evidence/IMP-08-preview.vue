<!-- IMP-08 | 04ad2a2354ec | 2026-12-16 | Darwin arm64 Node 22.23.1 | Component preview: temporarily copy to autobyteus-web/pages/preview-863.vue; see IMP-08-preview.txt -->
<template>
  <div class="flex h-screen bg-white text-gray-900 text-sm">
    <aside class="shrink-0 border-r-[6px] border-gray-200" :style="{width: shell.leftPanel.preferredWidth + 6 + 'px'}" data-side="runs">
      <header class="font-semibold h-12 border-b px-4 py-3">Chat</header>
      <h2 class="mt-4 ml-4 font-semibold">Runs</h2>
      <div class="px-5 py-3 font-semibold">⌄ &nbsp; Software engineering team</div>
      <div class="mx-5 pl-5 py-1 text-gray-600">Solution designer</div>
      <div class="mx-5 pl-5 py-1 border-l-2 border-indigo-500 text-indigo-900 bg-indigo-50">Implementation engineer</div>
      <div class="mx-5 pl-5 py-1 text-gray-600">Code reviewer</div>
    </aside>
    <main class="relative flex-1 min-w-0 overflow-hidden flex flex-col">
      <header class="font-semibold border-b px-4 py-2 flex items-center justify-between">
        {{ application ? 'Application setup' : 'Team Configuration' }} <span class="text-indigo-600 h-8 leading-8 text-xl">←</span>
      </header>
      <div class="flex flex-col min-h-0 flex-1" v-if="!application">
        <ExistingRunSettings kind="team" name="Software engineering team" :is-active="false" can-edit state="editable"
          :stop="{label:'Stop',pending:false,error:null}" :root="original" :members="[member]"
          :subject="{origin:'member', subject:member, group:'root'}"
          :dirty="dirty" :can-save="dirty" :saving="false" :saved="false" :unsaved-names="[member.name]"
          :runtime-change-pending="dirty" @change-member="change"/>
      </div>
      <div class="overflow-y-auto flex-1 px-4 py-5" v-else>
        <h2 class="font-semibold mb-4">Documentation Writer</h2>
        <div class="rounded-xl border border-gray-200 bg-white px-4 py-2 shadow-sm">
          <ApplicationAgentLaunchProfileEditor slot-key="writer" name="Documentation Writer" v-model:draft="appDraft"
            :baseline="null" :saved-draft="null" default-folder="/workspace/docs"/>
        </div>
      </div>
    </main>
    <aside class="shrink-0 border-l-4 border-gray-200" :style="{width: shell.rightPanel.preferredWidth + 4 + 'px'}" data-side="activity">
      <header class="flex items-center justify-around font-medium h-12 border-b text-gray-500">
        <span>Files</span><span>Messages</span><span>Terminal</span><span class="text-blue-600 h-full leading-[3rem] border-b-2 border-blue-600">Activity</span>
      </header>
      <div class="px-4 py-2 border-b font-semibold text-xs">› &nbsp; Background Tasks</div>
      <div class="px-4 py-2 border-b font-semibold text-xs">⌄ &nbsp; Activity</div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import ExistingRunSettings from '~/components/run-settings/ExistingRunSettings.vue'
import ApplicationAgentLaunchProfileEditor from '~/components/applications/setup/ApplicationAgentLaunchProfileEditor.vue'
import { resolveResponsiveWorkspaceShellState } from '~/utils/layout/responsiveLayoutPolicy'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import { useRuntimeAvailabilityStore } from '~/stores/runtimeAvailabilityStore'
definePageMeta({ layout:false })
const application = useRoute().query.app === '1'
const compact = innerWidth < 1200
const shell = resolveResponsiveWorkspaceShellState({
  viewportWidth:innerWidth,viewportHeight:innerHeight,leftPanelPreference:'visible',rightPanelPreference:'visible',
  leftPanelPreferredWidth:compact?260:320,rightPanelPreferredWidth:compact?400:450,rightPanelResizeIntent:'user-sized'
})
const availability = useRuntimeAvailabilityStore()
const provider = useLLMProviderConfigStore()
const original = { runtimeKind:'claude_agent_sdk', llmModelIdentifier:'claude-opus-5-5', llmConfig:null, workspace:null, autoExecuteTools:false }
const appDraft = ref({kind:'AGENT',...original, workspaceRootPath:''})
const codex = ['GPT-5.6 Sol','GPT-5.6 Mini','GPT-5.6 Instant','GPT-5.5','GPT-5.4','GPT-5.4 Mini','GPT-5.3 Codex','GPT-5.2 Codex','GPT-5.1 Codex']
const samples = {autobyteus:['mock/preview'],codex_app_server:codex,claude_agent_sdk:['claude-opus-5-5']}
availability.availabilities = Object.keys(samples).map(runtimeKind=>({runtimeKind,enabled:true,reason:null}))
availability.hasFetched = true
for (const [runtimeKind,labels] of Object.entries(samples)) {
  availability.requestsByKind[runtimeKind]={status:'ready',sequence:1,error:null}
  const llmModels=labels.map(name=>({name,modelIdentifier:name.toLowerCase().replaceAll(' ','-'),description:'Synthetic run-settings model',providerName:'Preview'}))
  provider.catalogByRuntimeKind[runtimeKind]={state:'ready',runtimeKind,hasSuccessfulPayload:true,refreshing:false,refreshError:null,
    providersById:{preview:{ownerProvider:{id:'preview',name:'Preview',catalogMode:'STATIC'},llmModels,sources:[]}}}
}
provider.fetchProvidersWithModels = provider.refreshCatalog = async kind=>provider.catalogSnapshot(kind)
const member = ref({key:'/writer',kind:'agent',name:'Implementation engineer',isCoordinator:false,
  values:{...original},parentValues:original,fields:['model','thinking','approval'],customized:{},customizedOptionKeys:[],launchNotes:[],children:[]})
const dirty = computed(()=>member.value.values.llmModelIdentifier !== original.llmModelIdentifier)
function change(key, event) {
  if (key===member.value.key && event.field==='model') Object.assign(member.value.values,event.choice)
}
</script>
