import type { TranslationCatalog } from '../../runtime/types';

// autobyteus-771 UC-007: the delegation card, a delegation to another node that waits for your launch choice.
const delegationCardMessages = {
  'delegationCard.title.waiting': 'Choose a runtime for {{target}} on node {{node}}',
  'delegationCard.title.starting': 'Starting {{target}} on node {{node}}…',
  'delegationCard.title.started': '{{target}} started on node {{node}}: run {{run}}',
  'delegationCard.title.cancelled': 'Delegation of {{target}} to node {{node}} cancelled',
  'delegationCard.runtime': 'Runtime',
  'delegationCard.empty': 'No models are available on {{node}} right now.',
  'delegationCard.unavailable': 'The selected model is no longer available on {{node}}. Choose another.',
  'delegationCard.retry': 'Try again',
  'delegationCard.gone': 'This delegation is no longer waiting.',
  'delegationCard.why.noUsableDefault': 'No usable default on {{node}}.',
  'delegationCard.why.routerFailed': '{{node}}’s Model Router could not choose.',
  'delegationCard.why.autoApproveOff': 'Auto-approve is off on {{node}}. Review the suggestion before starting.',
  'delegationCard.suggestion.routerReason': 'Proposed by {{node}}’s Model Router: {{reason}}',
  'delegationCard.suggestion.router': 'Proposed by {{node}}’s Model Router.',
  'delegationCard.suggestion.history': 'The model this agent last ran on {{node}}.',
  'delegationCard.optionsLoading': 'Reading what {{node}} can run now…',
  'delegationCard.optionsError': 'What {{node}} can run could not be read: {{reason}}',
  'delegationCard.noticeUndelivered': 'The delegating agent could not be told: {{reason}}',
  'delegationCard.cancel': 'Cancel',
  'delegationCard.start': 'Start',
  'delegationCard.starting': 'Starting…',
} as const satisfies TranslationCatalog;

export default delegationCardMessages;
