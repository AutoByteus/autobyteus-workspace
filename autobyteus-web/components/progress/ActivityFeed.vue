<template>
  <div class="h-full flex flex-col bg-white overflow-hidden">
    <!-- Header -->
    <div 
      class="px-3 py-2 bg-white border-b border-gray-200 flex justify-between items-center flex-shrink-0 cursor-pointer hover:bg-gray-50 transition-colors select-none"
      @click="$emit('toggle')"
    >
      <div class="flex items-center gap-2">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="16" 
          height="16" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          stroke-width="2" 
          stroke-linecap="round" 
          stroke-linejoin="round"
          class="text-gray-500 transition-transform duration-300 transform"
          :class="collapsed ? '-rotate-90' : ''"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
        <h3 class="text-xs font-bold text-gray-900 tracking-wider leading-none">Activity</h3>
      </div>
      <span class="text-xs text-gray-600 font-medium">{{ activities.length }} Events</span>
    </div>

    <!-- Feed -->
    <div
      v-show="!collapsed"
      ref="feedContainer"
      data-test="activity-feed-scroll-container"
      class="flex-1 overflow-y-scroll custom-scrollbar"
    >
      <div v-if="activities.length === 0" class="p-8 text-center text-gray-700 text-sm">{{ emptyLabel }}</div>
      
      <div v-else>
        <RunActivityItem
          v-for="activity in activities"
          :key="activity.activityId"
          :activity="activity"
          :runtime-kind="runtimeKind"
          :is-highlighted="activity.activityId === highlightedId"
          :ref="(el) => setItemRef(activity.activityId, el)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { useActiveContextStore } from '~/stores/activeContextStore';
import RunActivityItem from './RunActivityItem.vue';
import { useLocalization } from '~/composables/useLocalization';

const props = defineProps<{
  collapsed?: boolean;
}>();

defineEmits<{
  (e: 'toggle'): void;
}>();

const activityStore = useAgentActivityStore();
const activeContext = useActiveContextStore();
const { t } = useLocalization();

const currentAgentRunId = computed(() => activeContext.activeAgentContext?.state.runId ?? '');
const runtimeKind = computed(() => activeContext.activeAgentContext?.config.runtimeKind ?? null);

const activities = computed(() => {
  if (!currentAgentRunId.value) return [];
  // Return reversed copy if we want newest up top? Or standard log order?
  // Standard log order (append bottom) is usually better for "Feed".
  return activityStore.getActivities(currentAgentRunId.value);
});
const emptyLabel = computed(() => t('workspace.components.progress.ActivityFeed.no_activity_history_yet'));

// Highlighting / Scrolling
const feedContainer = ref<HTMLElement | null>(null);
const itemRefs = ref<Record<string, any>>({});

const setItemRef = (id: string, el: any) => {
  if (el) itemRefs.value[id] = el;
};

const scrollItemIntoFeedViewport = (targetEl: HTMLElement, behavior: ScrollBehavior) => {
  const container = feedContainer.value;
  if (!container) return;

  const containerRect = container.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();
  const nextTop = Math.max(
    0,
    container.scrollTop + (targetRect.top - containerRect.top) - Math.max(0, (container.clientHeight - targetRect.height) / 2)
  );

  if (typeof container.scrollTo === 'function') {
    container.scrollTo({ top: nextTop, behavior });
    return;
  }

  container.scrollTop = nextTop;
};

// Scroll to bottom on new activity
watch(() => activities.value.length, () => {
  nextTick(() => {
    if (feedContainer.value) {
      feedContainer.value.scrollTop = feedContainer.value.scrollHeight;
    }
  });
});

// Scroll to highlighted
const highlightedId = computed(() => 
  currentAgentRunId.value ? activityStore.getHighlightedActivityId(currentAgentRunId.value) : null
);

let mounted = false;
onMounted(() => { mounted = true; });
watch(highlightedId, (newId) => {
  const behavior = mounted ? 'smooth' : 'instant';
  if (newId) {
    nextTick(() => {
      const refEntry = itemRefs.value[newId];
      if (refEntry) {
        const el = refEntry.$el || refEntry;
        if (el instanceof HTMLElement) {
          scrollItemIntoFeedViewport(el, behavior);
        }
      }
    });
  }
}, { immediate: true });
</script>

<style scoped>
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(100, 116, 139, 0.72) rgba(226, 232, 240, 0.96);
  scrollbar-gutter: stable both-edges;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 10px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(226, 232, 240, 0.96);
  border-radius: 9999px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.72);
  border-radius: 9999px;
  border: 2px solid rgba(226, 232, 240, 0.96);
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(71, 85, 105, 0.82);
}
</style>
