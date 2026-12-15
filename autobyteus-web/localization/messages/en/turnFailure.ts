import type { TranslationCatalog } from '../../runtime/types';

// turn-failure-error-and-continue: the failed-turn card, Continue, and Switch model.
// The English strings are normative UI copy (tickets/…/turn-failure-error-and-continue/ui-ux-spec.md).
const turnFailureMessages = {
  // The card (REQ-003)
  'turnFailure.title.usageLimit': '{{runtime}} usage limit reached',
  'turnFailure.title.other': 'An Error Occurred',
  'turnFailure.resets': 'Resets at {{time}}',
  'turnFailure.guidance.usageLimit': 'Switch the model, or continue after the reset.',
  'turnFailure.guidance.usageLimitLater': 'Switch the model, or continue later.',
  'turnFailure.guidance.other': 'Continue to try again, or switch the model.',
  'turnFailure.showMessage': 'Show the runtime’s message',

  // Buttons (REQ-005, REQ-009)
  'turnFailure.continue': 'Continue',
  'turnFailure.continueAria': 'Continue the failed turn',
  'turnFailure.continuing': 'Continuing…',
  'turnFailure.switchModel': 'Switch model',
  'turnFailure.switchModelAria': 'Switch model and continue',

  // Refusals, shown on the card (REQ-007, REQ-009)
  'turnFailure.refusal.alreadyContinued': 'Already continued.',
  'turnFailure.refusal.notContinuable': 'This turn can no longer be continued.',
  'turnFailure.refusal.alreadySwitched': 'The run was switched to another model in the meantime. Nothing changed.',
  'turnFailure.refusal.switchRefused': 'Couldn’t switch: {{reason}} Nothing changed.',
  'turnFailure.refusal.switchedNotContinued': 'The run was switched, but it could not be continued. Use Continue.',
  'turnFailure.refusal.continueFailed': 'Couldn’t continue. Nothing changed; try again.',

  // The picker (REQ-009, REQ-010)
  'turnFailure.picker.title': 'Switch model and continue',
  'turnFailure.picker.loading': 'Looking for models that can run now…',
  'turnFailure.picker.suggested': 'Suggested',
  'turnFailure.picker.empty': 'No other model can run now; continue after the reset.',
  'turnFailure.picker.cancel': 'Cancel',
  'turnFailure.picker.submit': 'Switch and continue',
  'turnFailure.picker.submitting': 'Switching…',
  'turnFailure.picker.groupAria': 'Models by runtime',
  'turnFailure.picker.asking': 'Asking the Model Router…',
  'turnFailure.picker.routerReason': 'Proposed by the Model Router: {{reason}}',
  'turnFailure.picker.routerProposed': 'Proposed by the Model Router.',
  'turnFailure.picker.routerNoAnswer': 'The Model Router didn’t answer.',

  // The continue notice row (REQ-005, REQ-006): the product's notice row; label and text
  'turnFailure.switchNotice.change': 'Switched from {{from}} to {{to}}.',
  'turnFailure.switchNotice.reset': '{{runtime}}’s usage limit resets {{time}} (local time).',
  'turnFailure.switchNotice.reached': '{{runtime}}’s usage limit was reached.',
  'turnFailure.switchNotice.routerReason': 'Chosen by the Model Router: {{reason}}',
  'turnFailure.switchNotice.router': 'Chosen by the Model Router.',
  'turnFailure.switchNotice.history': 'Chosen from this agent’s history.',
  'turnFailure.switchNotice.node': 'Chosen from the launch most used on this node.',
  'turnFailure.switchNotice.thinking': 'thinking {{value}}',
  'turnFailure.notice.showFullMessage': 'Show the full message',
  'turnFailure.notice.label': 'Continued after an error',
} as const satisfies TranslationCatalog;

export default turnFailureMessages;
