import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { auditLocalizationLiterals } from '../../lib/localizationLiteralAudit.mjs';

const tempDirs: string[] = [];

function createFixtureDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'localization-audit-'));
  tempDirs.push(dir);

  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = path.join(dir, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
  }

  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('auditLocalizationLiterals', () => {
  it('flags raw literals in mixed templates instead of suppressing the whole file', () => {
    const appRoot = createFixtureDir({
      'components/MixedLiteral.vue': `
<template>
  <section>
    <h1>{{ $t('demo.title') }}</h1>
    <p>Run Verification</p>
  </section>
</template>
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-002', include: ['components/'] }],
    });

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeId: 'M-002',
          file: 'components/MixedLiteral.vue',
          finding: 'Run Verification',
          status: 'unresolved',
        }),
      ]),
    );
  });

  it('flags raw user-facing labels in producer ts files', () => {
    const appRoot = createFixtureDir({
      'composables/useRightSideTabs.ts': `
export const tabs = [
  { name: 'files', label: 'Files' },
  { name: 'progress', label: localizationRuntime.translate('shell.rightTabs.activity') },
];
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-013', include: ['composables/'] }],
    });

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeId: 'M-013',
          file: 'composables/useRightSideTabs.ts',
          finding: 'Files',
          status: 'unresolved',
        }),
      ]),
    );
  });

  it('flags raw literals returned from vue script setup blocks', () => {
    const appRoot = createFixtureDir({
      'components/notifications/NotificationRow.vue': `
<template>
  <p>{{ statusMessage }}</p>
</template>
<script setup lang="ts">
const statusMessage = computed(() => {
  return 'Update downloaded. Restart to install.';
});
</script>
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-001', include: ['components/'] }],
    });

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeId: 'M-001',
          file: 'components/notifications/NotificationRow.vue#script-1',
          finding: 'Update downloaded. Restart to install.',
          status: 'unresolved',
        }),
      ]),
    );
  });

  it('flags raw toast strings in broad store producer files', () => {
    const appRoot = createFixtureDir({
      'stores/appUpdateStore.ts': `
function install() {
  addToast('Update downloaded. Restart to install.', 'success');
}
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-013', include: ['stores/'] }],
    });

    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          scopeId: 'M-013',
          file: 'stores/appUpdateStore.ts',
          finding: 'Update downloaded. Restart to install.',
          status: 'unresolved',
        }),
      ]),
    );
  });

  it('strictly audits Agent Org template text, interpolation, bound attributes, and script feedback', () => {
    const appRoot = createFixtureDir({
      'components/agentOrgs/AgentOrgExperience.vue': `
<template>
  <section>
    <input placeholder="Search organizations by name">
    <p>No organizations matched “{{ search.trim() }}”</p>
    <button>{{ reloading ? 'Reloading…' : 'Reload' }}</button>
    <button :aria-label="added ? \`\${name} added\` : \`Add \${name}\`">{{ name }}</button>
  </section>
</template>
<script setup lang="ts">
const catalogSections = computed(() => [{ title: 'Featured organizations' }]);
const endpoint = { group: 'Team Agents' };
const saveError = ref('');
const save = () => {
  saveError.value = 'Enter an Agent Org name before saving.';
  throw new Error('Agent Org save failed.');
};
</script>
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-014', include: ['components/agentOrgs/'], strictVueLiterals: true }],
    });

    expect(findings.map((finding) => finding.finding)).toEqual(expect.arrayContaining([
      'Search organizations by name',
      'No organizations matched “”',
      'Reloading…',
      'Reload',
      '{{expr}} added',
      'Add {{expr}}',
      'Featured organizations',
      'Team Agents',
      'Enter an Agent Org name before saving.',
      'Agent Org save failed.',
    ]));
  });

  it('autobyteus-654 B: the strict memory scope flags paging words, labels with values and expression literals; a dynamic key is not a literal', () => {
    const appRoot = createFixtureDir({
      'components/memory/MemoryFixture.vue': `
<template>
  <div>
    <button @click="go(page - 1)">Prev</button>
    <span>Page {{ page }} / {{ totalPages }}</span>
    <p>{{ trace.content || '(no content)' }}</p>
    <span>Images: {{ count }}</span>
    <h3>{{ $t(\`memory.index.step.\${step.id}.name\`) }}</h3>
  </div>
</template>
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-007', include: ['components/memory/'], strictVueLiterals: true }],
    }).map((finding) => finding.finding);

    expect(findings).toEqual(expect.arrayContaining(['Prev', 'Page  /', '(no content)', 'Images:']));
    expect(findings.filter((finding) => finding.startsWith('memory.index.step'))).toEqual([]);
  });

  it('autobyteus-654 E: the extension card, dialogs and microphone panel scripts are audited', () => {
    const script = `<template><div /></template>
<script setup lang="ts">
const errorText = ref('');
const fail = () => { errorText.value = 'Could not install the extension.'; };
</script>
`;
    const appRoot = createFixtureDir({
      'components/settings/extensions/ExtensionCard.vue': script,
      'components/settings/extensions/ExtensionDialogs.vue': script,
      'components/settings/extensions/VoiceMicrophonePanel.vue': script,
    });

    const files = auditLocalizationLiterals({ appRoot, scopes: [{ scopeId: 'M-002', include: ['components/settings/'] }] })
      .filter((finding) => finding.finding === 'Could not install the extension.').map((finding) => finding.file.split('#')[0]).sort();

    expect(files).toEqual(['components/settings/extensions/ExtensionCard.vue', 'components/settings/extensions/ExtensionDialogs.vue',
      'components/settings/extensions/VoiceMicrophonePanel.vue']);
  });

  it('accepts localized Agent Org template and script presentation', () => {
    const appRoot = createFixtureDir({
      'components/agentOrgs/LocalizedAgentOrg.vue': `
<template>
  <section>
    <input :placeholder="t('agentOrgs.searchPlaceholder')">
    <p>{{ t('agentOrgs.emptyFiltered', { query: search.trim() }) }}</p>
    <button :aria-label="t('agentOrgs.addMember', { name })">{{ t('agentOrgs.add') }}</button>
  </section>
</template>
<script setup lang="ts">
const catalogSections = computed(() => [{ title: t('agentOrgs.featured') }]);
const endpoint = { group: t('handoffs.manager.groups.teamAgents') };
const saveError = ref('');
const save = () => {
  saveError.value = t('agentOrgs.nameRequired');
  throw new Error(t('agentOrgs.saveFailed'));
};
</script>
`,
    });

    const findings = auditLocalizationLiterals({
      appRoot,
      scopes: [{ scopeId: 'M-014', include: ['components/agentOrgs/'], strictVueLiterals: true }],
    });

    expect(findings).toEqual([]);
  });
});
