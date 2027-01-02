<template>
  <div
    ref="markdownRendererContainer"
    class="markdown-renderer-segments"
    @click="handleLinkClick"
    @keydown="handleKeydown"
  >
    <template v-for="segment in segments" :key="segment.key">
      <div v-if="segment.type === 'html'" v-html="segment.content" class="markdown-body prose dark:prose-invert prose-gray max-w-none" :class="{ 'long-unbroken-text': hasLongUnbrokenRun(segment.content) }"></div>
      <MermaidDiagram
        v-else-if="segment.type === 'mermaid'"
        :content="segment.content"
        class="mermaid-segment-container"
        @external-link="openExternalLink"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { useApplicationLinks } from '~/composables/useApplicationLinks';
import { applicationLinkId } from '~/utils/application/applicationLink';
import { hasLongUnbrokenRun } from '~/utils/text/longUnbrokenRun';
import { openExternalLink } from '~/utils/externalLink';
import { computed, ref, watch, onMounted } from 'vue';
import { useMarkdownSegments } from '~/composables/useMarkdownSegments';
import { useAuthorizedObjectUrlMap } from '~/composables/useAuthorizedObjectUrl';
import { useLoadedImages } from '~/composables/useLoadedImages';
import { useKeepPlace } from '~/composables/workspace/useKeepPlace';
import { useLocalization } from '~/composables/useLocalization';
import { useRunViewFiles } from '~/composables/remoteRuns/remoteRunFile';
import type { MarkdownImageResourceResolver } from '~/utils/markdownImageResource';
import type { AbsoluteFilePathAction, ConversationFileLink } from '~/utils/eventMonitorFilePaths/absoluteFilePathAction';
import MermaidDiagram from './MermaidDiagram.vue'; 
import { readAnchorHref, resolveExternalHttpUrl } from './externalHttpLink';
import { HEADING_ANCHOR_ID_PREFIX } from '~/utils/markdownHeadingAnchors';
import 'prismjs/themes/prism.css'; 
// Import KaTeX CSS for math rendering
import 'katex/dist/katex.min.css';

const props = defineProps<{
  content: string;
  /** How this content's pictures load; without it the run view's rule, and outside a run view as written. */
  imageResourceResolver?: MarkdownImageResourceResolver;
  enableEventMonitorFileActions?: boolean;
}>();

const emit = defineEmits<{
  (event: 'file-path-action', action: ConversationFileLink): void;
  /** A scheme-less link was clicked (its raw href); a parent that knows the document's place may open it (FU-002). */
  (event: 'relative-link', href: string): void;
}>();

const { t } = useLocalization();
const contentRef = computed(() => props.content);
const runViewFiles = useRunViewFiles();
const imageResourceResolverRef = computed(() => props.imageResourceResolver ?? runViewFiles?.imageResourceResolver);
const { parsedSegments, managedImageSources, fileActions } = useMarkdownSegments(
  contentRef,
  imageResourceResolverRef,
  {
    enableEventMonitorFileActions: props.enableEventMonitorFileActions === true,
    fileActionLabel: (action) => action.displayLabel,
  },
);
const { resolvedUrlsBySource, errorsBySource } = useAuthorizedObjectUrlMap(
  () => managedImageSources.value,
);

const segments = computed(() => parsedSegments.value);

const markdownRendererContainer = ref<HTMLElement | null>(null);

const followApplication = props.enableEventMonitorFileActions ? useApplicationLinks(markdownRendererContainer, segments) : null;
const keepPlace = useKeepPlace();
/** The address a picture loads from; null until its bytes are there. */
const addressOf = (image: HTMLImageElement): string | null => {
  const resolvedUrl = resolvedUrlsBySource.value[image.dataset.markdownImageSource ?? ''];
  return resolvedUrl ? `${resolvedUrl}${image.dataset.markdownImageFragment ?? ''}` : null;
};
/** Where a picture is on the page: its address, and which of the places that name it. Drawn again, it is put in at once. */
const shownPlaces = new Set<string>();

const applyManagedImageBindings = () => {
  const images = [...markdownRendererContainer.value?.querySelectorAll<HTMLImageElement>('img[data-markdown-image-source]') ?? []];
  const namedSoFar = new Map<string, number>();
  const pictures = images.map((image) => {
    const address = addressOf(image);
    if (address) namedSoFar.set(address, (namedSoFar.get(address) ?? 0) + 1);
    return { image, address, place: address && `${namedSoFar.get(address)} ${address}` };
  });
  loadedImages.keepOnly(new Set(namedSoFar.keys()));
  for (const place of [...shownPlaces]) if (!pictures.some((picture) => picture.place === place)) shownPlaces.delete(place);

  for (const { image, address, place } of pictures) {
    const state = address ? loadedImages.stateOf(address) : null;
    if (!address || !place || state !== 'loaded') {
      image.removeAttribute('src');
    } else if (shownPlaces.has(place)) {
      // A picture that is shown is left alone when another one arrives.
      if (image.getAttribute('src') !== address) image.src = address;
    } else {
      keepPlace(image, () => {
        if (addressOf(image) !== address) return;
        shownPlaces.add(place);
        image.src = address;
      });
    }
    if (state === 'failed' || errorsBySource.value[image.dataset.markdownImageSource ?? '']) image.dataset.markdownImageError = 'load-failed';
    else image.removeAttribute('data-markdown-image-error');
  }
};
const loadedImages = useLoadedImages(applyManagedImageBindings);

const applyPostRenderEffects = () => {
  applyManagedImageBindings();
  applyFileActionAccessibility();
};

const resolveFileAction = (target: Element): AbsoluteFilePathAction | null => {
  const actionId = target.closest<HTMLElement>('[data-event-monitor-file-action-id]')
    ?.dataset.eventMonitorFileActionId;
  return actionId ? fileActions.value[actionId] || null : null;
};

const applyFileActionAccessibility = () => {
  const container = markdownRendererContainer.value;
  if (!container || !props.enableEventMonitorFileActions) return;
  container.querySelectorAll<HTMLElement>('[data-event-monitor-file-action-control="true"]').forEach((control) => {
    const action = resolveFileAction(control);
    if (!action) return;
    const label = t('workspace.components.conversation.segments.renderer.MarkdownRenderer.open_file', {
      file: action.displayLabel,
    });
    control.setAttribute('aria-label', label);
    if (control.tagName.toLowerCase() === 'button') {
      control.textContent = label;
    }
    control.setAttribute('title', action.normalizedCandidate);
  });
};

const handleFileAction = (event: Event, target: Element) => {
  if (!props.enableEventMonitorFileActions) return false;
  const action = resolveFileAction(target);
  if (!action) return false;
  event.preventDefault();
  event.stopPropagation();
  emit('file-path-action', action);
  return true;
};

const URL_SCHEME = /^[a-z][a-z\d+.-]*:/i;

/** Scrolls to the heading with this anchor in this renderer only, so two messages never cross; nothing if none. */
const scrollToHeading = (encodedAnchor: string) => {
  let anchorName = encodedAnchor;
  try {
    anchorName = decodeURIComponent(encodedAnchor);
  } catch {
    // A malformed escape is looked up as written.
  }
  const headingId = `${HEADING_ANCHOR_ID_PREFIX}${anchorName}`;
  const headings = markdownRendererContainer.value?.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6') ?? [];
  [...headings].find((heading) => heading.id === headingId)?.scrollIntoView({ block: 'start' });
};

const handleLinkClick = (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (handleFileAction(event, target)) return;
  const anchor = target.closest('a');
  if (!anchor) return;
  const appId = applicationLinkId(anchor.getAttribute('data-application-link'));
  if (appId && followApplication) {
    event.preventDefault();
    if (anchor.hasAttribute('href')) void followApplication(appId);
    return;
  }

  // Same-document and scheme-less links are decided here, before the external rule would resolve them
  // against the page's own http(s) address; the browser default would hand them to the router (a 404).
  const href = readAnchorHref(anchor)?.trim() ?? '';
  if (href.startsWith('#')) {
    event.preventDefault();
    scrollToHeading(href.slice(1));
    return;
  }
  if (href && !URL_SCHEME.test(href) && !href.startsWith('//')) {
    event.preventDefault();
    // In a run's conversation a path relative to the run's folder is a file of the run: the opener resolves it
    // (autobyteus-609 D-H). Elsewhere (a document's preview) the host resolves it against the document (576).
    if (props.enableEventMonitorFileActions && !href.startsWith('/')) emit('file-path-action', { kind: 'run-relative', href });
    else emit('relative-link', href);
    return;
  }

  const externalUrl = resolveExternalHttpUrl(anchor, window.location.href);
  if (!externalUrl) return;
  event.preventDefault();
  openExternalLink(externalUrl);
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  handleFileAction(event, target);
};

onMounted(applyPostRenderEffects);
// In the flush that drew the message, before anything measures it: a picture already shown keeps its size.
watch(segments, applyPostRenderEffects, { deep: true, flush: 'post' });
watch(
  [resolvedUrlsBySource, errorsBySource],
  applyManagedImageBindings,
  { flush: 'sync' },
);

</script>

<style>
/* A run with no break point that is longer than the line (a path, URL, long word) breaks inside to fit it.
   Inherited by inline code, links, prose and headings; table cells keep their min-content width. */
.markdown-renderer-segments .markdown-body {
  overflow-wrap: break-word;
}

.markdown-renderer-segments .markdown-body pre[class*="language-"] {
  margin: 1em 0;
  padding: 1em;
  overflow: auto;
}

/* Every fenced code block, with or without a language, wraps long lines to its box.
   A soft wrap adds no character, so selection copy gives the original text. */
.markdown-renderer-segments .markdown-body pre,
.markdown-renderer-segments .markdown-body pre > code {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.markdown-renderer-segments .markdown-body code[class*="language-"] {
  font-family: 'Fira Code', monospace;
  font-size: 0.875rem;
  line-height: 1.5;
}

/* Content that cannot wrap scrolls sideways inside its own box. */
.markdown-renderer-segments .markdown-body .markdown-table-scroll {
  max-width: 100%;
  overflow-x: auto;
}

.markdown-renderer-segments .markdown-body p.katex-block {
  /* Reduce default paragraph margin for display math */
  margin: 0.35em 0;
}

.markdown-renderer-segments .markdown-body .katex-display {
  /* Tighten KaTeX block spacing inside lists */
  margin: 0.25em 0;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  /* Tall glyphs (big delimiters, matrices, limits) reach past KaTeX's line box; this keeps them inside the clip. */
  padding: 0.5em 0;
}

.markdown-renderer-segments .markdown-body li > p {
  /* Keep list items compact while preserving readability */
  margin: 0.2em 0 0.35em;
}

.markdown-renderer-segments .event-monitor-file-action-link {
  color: rgb(55 65 81);
  cursor: pointer;
  text-decoration-line: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.15em;
}

.markdown-renderer-segments .event-monitor-file-action-link:hover {
  color: rgb(17 24 39);
}

.markdown-renderer-segments .event-monitor-file-action-link:focus-visible {
  outline: 2px solid rgb(99 102 241);
  outline-offset: 2px;
}

.markdown-renderer-segments .markdown-body a.app-open-button {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  border-radius: 0.5rem;
  background: rgb(37 99 235);
  padding: 0.5rem 1rem;
  color: white;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.5rem;
  text-decoration: none;
  transition: background-color 150ms;
}

.markdown-renderer-segments .markdown-body a.app-open-button:hover {
  background: rgb(29 78 216);
}

.markdown-renderer-segments .markdown-body a.app-open-button:focus-visible {
  outline: 2px solid rgb(59 130 246);
  outline-offset: 2px;
}

.markdown-renderer-segments .markdown-body a.app-open-gone {
  color: inherit;
  cursor: text;
  font-weight: inherit;
  text-decoration: none;
}

.markdown-renderer-segments .event-monitor-file-action-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.25rem;
}

.markdown-renderer-segments .md-panel {
  background: #f5f7fb;
  border: 1px solid #e4e7ee;
  border-radius: 10px;
  padding: 12px 14px;
  margin: 0.65em 0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.markdown-renderer-segments .md-panel p:last-child {
  margin-bottom: 0;
}

.mermaid-segment-container {
  margin: 1em 0;
}
</style>
