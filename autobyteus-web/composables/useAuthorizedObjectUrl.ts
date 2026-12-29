import { onBeforeUnmount, ref, watch, type Ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore';
import {
  fetchAuthorizedResourceBlob,
  shouldLoadResourceThroughAuthorizedFetchWithCredential,
} from '~/utils/remoteAccess/authorizedResourceUrl';
import type { DownloadProgress } from '~/utils/download/responseBlobProgress';

type UrlSource = () => string | null | undefined;

const revokeObjectUrl = (url: string | null): void => {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

const normalizedSources = (sources: string[]): string[] => (
  [...new Set(sources.map((url) => url.trim()).filter(Boolean))]
);

/**
 * A displayable URL for a resource: an object URL of its bytes where the node key must be sent (the phone), else the URL
 * itself. `revision` (an open file's `contentRevision`, autobyteus-450) reloads the same URL: a reload always reads the
 * bytes again (`no-store`) into an object URL, since a browser shows an image it already has for a URL it saw before.
 * While the bytes are read, `loading` is true and `progress` says how much has arrived (autobyteus-572 D-2): a viewer
 * shows that, never "not available", for a file that is on its way.
 */
export function useAuthorizedObjectUrl(source: UrlSource, options: Readonly<{ revision?: () => number }> = {}): {
  resolvedUrl: Ref<string | null>;
  error: Ref<string | null>;
  loading: Ref<boolean>;
  progress: Ref<DownloadProgress | null>;
  refresh: () => Promise<void>;
} {
  const resolvedUrl = ref<string | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);
  const progress = ref<DownloadProgress | null>(null);
  let activeObjectUrl: string | null = null;
  let loadToken = 0;
  const { activeCredential } = storeToRefs(useMobileNodeSessionStore());

  const clearObjectUrl = (): void => {
    revokeObjectUrl(activeObjectUrl);
    activeObjectUrl = null;
  };

  const refresh = async (): Promise<void> => {
    const currentToken = ++loadToken;
    const nextSource = source()?.trim() || null;
    const credentialSnapshot = activeCredential.value;
    resolvedUrl.value = null;
    error.value = null;
    loading.value = false;
    progress.value = null;
    clearObjectUrl();

    if (!nextSource) {
      resolvedUrl.value = null;
      return;
    }

    const reloaded = (options.revision?.() ?? 0) > 0 && !/^(blob:|data:)/i.test(nextSource);
    if (!reloaded && !shouldLoadResourceThroughAuthorizedFetchWithCredential(nextSource, credentialSnapshot)) {
      resolvedUrl.value = nextSource;
      return;
    }

    loading.value = true;
    try {
      const blob = await fetchAuthorizedResourceBlob(nextSource, {}, credentialSnapshot, (next) => {
        if (currentToken === loadToken) progress.value = next;
      });
      if (currentToken !== loadToken) {
        return;
      }
      activeObjectUrl = URL.createObjectURL(blob);
      resolvedUrl.value = activeObjectUrl;
    } catch (fetchError) {
      if (currentToken !== loadToken) {
        return;
      }
      error.value = fetchError instanceof Error ? fetchError.message : String(fetchError);
      resolvedUrl.value = null;
    } finally {
      if (currentToken === loadToken) {
        loading.value = false;
        progress.value = null;
      }
    }
  };

  watch(
    [() => source()?.trim() || null, activeCredential, () => options.revision?.() ?? 0],
    () => {
      void refresh();
    },
    { immediate: true, flush: 'sync' },
  );

  onBeforeUnmount(() => {
    loadToken += 1;
    resolvedUrl.value = null;
    error.value = null;
    loading.value = false;
    progress.value = null;
    clearObjectUrl();
  });

  return { resolvedUrl, error, loading, progress, refresh };
}

/**
 * Displayable URLs for a list of resources, each published as soon as it is there: the URL itself where no node key is
 * needed, else an object URL of its bytes. The protected ones are read one after another in listed order, so on a slow
 * link the first shows first (autobyteus-1002). A changed list reads only what it adds; a changed key reads all again.
 */
export function useAuthorizedObjectUrlMap(sourceUrls: () => string[]): {
  resolvedUrlsBySource: Ref<Record<string, string>>;
  errorsBySource: Ref<Record<string, string>>;
  resolveUrl: (sourceUrl: string) => string | null;
} {
  const resolvedUrlsBySource = ref<Record<string, string>>({});
  const errorsBySource = ref<Record<string, string>>({});
  const { activeCredential } = storeToRefs(useMobileNodeSessionStore());
  let listed: string[] = [];
  let credential: string | null = null;
  let sourceBeingRead: string | null = null;
  /** The current pass over the list; an answer that arrives for an earlier pass is ignored. */
  let currentPass = 0;

  const readInOrder = async (): Promise<void> => {
    const pass = ++currentPass;
    for (;;) {
      const source = listed.find((candidate) => !(candidate in resolvedUrlsBySource.value) && !(candidate in errorsBySource.value));
      sourceBeingRead = source ?? null;
      if (!source) return;
      try {
        const blob = await fetchAuthorizedResourceBlob(source, {}, credential);
        if (pass !== currentPass) return;
        resolvedUrlsBySource.value = { ...resolvedUrlsBySource.value, [source]: URL.createObjectURL(blob) };
      } catch (fetchError) {
        if (pass !== currentPass) return;
        errorsBySource.value = { ...errorsBySource.value, [source]: fetchError instanceof Error ? fetchError.message : String(fetchError) };
      }
    }
  };

  /** Keeps the results of the sources in `kept`, publishes `direct` as they are, and revokes the object URLs dropped. */
  const publish = (kept: string[], direct: string[]): void => {
    const pick = (record: Record<string, string>): Record<string, string> =>
      Object.fromEntries(Object.entries(record).filter(([source]) => kept.includes(source)));
    const dropped = Object.entries(resolvedUrlsBySource.value).filter(([source, url]) => url !== source && !kept.includes(source));
    resolvedUrlsBySource.value = { ...pick(resolvedUrlsBySource.value), ...Object.fromEntries(direct.map((source) => [source, source])) };
    errorsBySource.value = pick(errorsBySource.value);
    for (const [, objectUrl] of dropped) revokeObjectUrl(objectUrl);
  };

  watch(
    [() => JSON.stringify(normalizedSources(sourceUrls())), activeCredential],
    () => {
      const credentialChanged = activeCredential.value !== credential;
      credential = activeCredential.value;
      listed = normalizedSources(sourceUrls());
      publish(
        credentialChanged ? [] : listed,
        listed.filter((source) => !shouldLoadResourceThroughAuthorizedFetchWithCredential(source, credential)),
      );
      const stillReading = !credentialChanged && sourceBeingRead !== null && listed.includes(sourceBeingRead);
      if (!stillReading) void readInOrder();
    },
    { immediate: true, flush: 'sync' },
  );

  onBeforeUnmount(() => {
    currentPass += 1;
    publish([], []);
  });

  return {
    resolvedUrlsBySource,
    errorsBySource,
    resolveUrl: (sourceUrl: string) => resolvedUrlsBySource.value[sourceUrl] ?? null,
  };
}
