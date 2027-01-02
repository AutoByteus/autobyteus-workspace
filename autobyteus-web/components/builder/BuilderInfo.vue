<template>
  <!-- What one can do here, in one word and one sentence each (DEC-027), always at the top of the Agent Builder's and the App Builder's page. Text on the white page: the
       font of the two words alone catches the eye. It is dark, not blue as a link, and there is nothing to click. -->
  <div class="w-full" :class="$style.info" data-test="builder-info">
    <div :class="[$style.ways, ways.length === 1 ? $style.one : '']">
      <section v-for="way in ways" :key="way.word">
        <h2 class="text-gray-900" :class="$style.word">{{ way.word }}</h2>
        <p class="whitespace-pre-line text-balance text-gray-700" :class="$style.text">{{ way.text }}</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ ways: readonly { word: string; text: string }[] }>()
</script>

<style module>
/* Only for these two words. */
@font-face {
  font-family: 'Fraunces';
  src: url('~/assets/fonts/fraunces-latin.woff2') format('woff2');
  font-weight: 100 900;
  font-display: swap;
}
/* The page's own width counts, not the window's: the menu and the panel take theirs from it. */
.info { container-type: inline-size; padding-top: 2.25rem; }
.ways { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; max-width: 48rem; margin: 0 auto; text-align: center; }
.ways.one { grid-template-columns: 1fr; }
.word { font-family: 'Fraunces', 'Songti SC', 'Noto Serif SC', serif; font-size: 2.75rem; line-height: 3.25rem; font-weight: 600; letter-spacing: -0.025em; }
.text { max-width: 18.5rem; margin: 0.375rem auto 0; font-size: 1rem; line-height: 1.5rem; }

/* Little room beside each other. */
@container (max-width: 36rem) {
  .ways { gap: 1rem; }
  .word { font-size: 2.25rem; line-height: 2.75rem; }
  .text { font-size: 0.9375rem; line-height: 1.3125rem; }
}
/* No room beside each other: one below the other. */
@container (max-width: 27rem) {
  .ways { grid-template-columns: 1fr; gap: 1.25rem; }
  .word { font-size: 2rem; line-height: 2.375rem; }
  .text { max-width: none; margin-top: 0.125rem; }
}
@media (max-height: 760px) { .info { padding-top: 1.5rem; } }
/* A low window: the field comes first. */
@media (max-height: 719px) {
  .info { padding-top: 1.25rem; }
  .word { font-size: 2rem; line-height: 2.375rem; }
  .text { margin-top: 0.125rem; font-size: 0.9375rem; line-height: 1.25rem; }
}
</style>
