<template>
  <main data-ready="true" data-test="r7-subject">
    <section v-for="c in cases" :key="c.id" :data-case="c.id">
      <RunSubjectHeader :kind="c.kind" :name="c.name" :status="c.status" />
    </section>
  </main>
</template>
<script setup lang="ts">
import RunSubjectHeader from '~/components/run-settings/RunSubjectHeader.vue'
definePageMeta({ layout: false })
const cases = [
  { id: 'two-words', kind: 'agent', name: 'Browser Probe Agent', status: 'stopped', expect: 'BP' },
  { id: 'many-words', kind: 'agent', name: 'Product Review Team Lead', status: 'active', expect: 'PR' },
  { id: 'extra-space', kind: 'agent', name: '  research   lead ', status: 'stopped', expect: 'RL' },
  { id: 'one-word', kind: 'agent', name: 'codex', status: 'error', expect: 'C' },
  { id: 'lower-case', kind: 'agent', name: 'code reviewer', status: 'stopped', expect: 'CR' },
  { id: 'blank', kind: 'agent', name: '   ', status: 'stopped', expect: 'AI' },
  { id: 'empty', kind: 'agent', name: '', status: 'stopped', expect: 'AI' },
  { id: 'team', kind: 'team', name: 'Approval Team', status: 'stopped', expect: '' },
  { id: 'org', kind: 'org', name: 'Platform Org', status: 'stopped', expect: '' },
]
</script>
