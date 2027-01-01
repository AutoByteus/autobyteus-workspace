export const APPLICATION_TEMPLATES = [
  { value: 'react', label: 'React', hint: 'TypeScript and JSX' },
  { value: 'vue', label: 'Vue', hint: 'TypeScript and Vue components' },
] as const;

export type ApplicationTemplateName = typeof APPLICATION_TEMPLATES[number]['value'];

export const readApplicationTemplateName = (value: string | null): ApplicationTemplateName => {
  const match = APPLICATION_TEMPLATES.find((template) => template.value === value);
  if (!match) {
    const choices = APPLICATION_TEMPLATES.map((template) => template.value).join(' or ');
    throw new Error(`There is no application template '${value ?? ''}'. Choose ${choices}.`);
  }
  return match.value;
};
