<template>
  <!-- The person's avatar ("You", autobyteus-674 W-1): their picture in the slot the caller sized and shaped (`class`),
       else the default person icon. The slot's place and size never change with the picture. -->
  <span
    class="inline-flex flex-shrink-0 items-center justify-center overflow-hidden"
    role="img"
    :aria-label="label"
    :data-avatar-state="src ? 'picture' : 'fallback'"
    data-test="person-avatar"
  >
    <img
      v-if="src"
      :key="src"
      :src="src"
      alt=""
      class="h-full w-full object-cover"
      data-test="person-avatar-image"
      @error="onImageError"
    >
    <svg v-else :class="iconClass" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" data-test="person-avatar-icon">
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.86 0-7 2.24-7 5a1 1 0 1 0 2 0c0-1.42 2.22-3 5-3s5 1.58 5 3a1 1 0 1 0 2 0c0-2.76-3.14-5-7-5Z" />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { useAvatarObjectUrl } from '~/composables/useAvatarObjectUrl';

const props = withDefaults(defineProps<{
  /** The person's picture address (`personProfile.avatarUrl`), or null: the default icon. */
  avatarUrl?: string | null;
  /** The accessible name; the person is "You". */
  label?: string;
  iconClass?: string;
}>(), { avatarUrl: null, label: 'You', iconClass: 'h-8 w-8 text-sky-600' });

// The picture is read as 669's definition pictures are: with the node's credential where it must be sent (the phone).
const { src, onError } = useAvatarObjectUrl(() => props.avatarUrl);
/** The picture this `<img>` showed could not be shown; an error of one since replaced changes nothing. */
const onImageError = (event: Event): void => onError((event.target as HTMLImageElement | null)?.getAttribute('src') ?? null);
</script>
