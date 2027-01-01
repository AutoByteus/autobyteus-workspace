import { confirm, isCancel, select, text } from '@clack/prompts';
import { APPLICATION_TEMPLATES, type ApplicationTemplateName } from '../template/application-templates.js';

export type CreateAnswers = { template: ApplicationTemplateName; name: string; installInAutoByteus: boolean };

export const askCreateQuestions = async ({ suggestedName, askInstall }: {
  suggestedName: string;
  askInstall: boolean;
}): Promise<CreateAnswers | null> => {
  const template = await select<ApplicationTemplateName>({ message: 'Which framework?', options: [...APPLICATION_TEMPLATES] });
  if (isCancel(template)) return null;
  const name = await text({
    message: 'Application name?',
    placeholder: suggestedName,
    defaultValue: suggestedName,
    validate: (value) => value && !value.trim() ? 'Give the application a name.' : undefined,
  });
  if (isCancel(name)) return null;
  const installInAutoByteus = askInstall && await confirm({ message: 'Put it into AutoByteus now?', initialValue: true });
  if (isCancel(installInAutoByteus)) return null;
  return { template, name, installInAutoByteus };
};
