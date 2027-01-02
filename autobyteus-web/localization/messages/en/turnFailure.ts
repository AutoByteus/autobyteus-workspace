import type { TranslationCatalog } from '../../runtime/types';

// turn-failure-error-and-continue: the failed-turn card, Continue, and Switch model.
// The English strings are normative UI copy (tickets/…/turn-failure-error-and-continue/ui-ux-spec.md).
const turnFailureMessages = {
  // The card (REQ-003)
  'turnFailure.title.usageLimit': '{{runtime}} usage limit reached',
  'turnFailure.title.other': 'An Error Occurred',
  'turnFailure.signedOut.title': '{{runtime}} is signed out',
  'turnFailure.signedOut.guidance': 'Sign in again, then continue.',
  'turnFailure.signedOut.guidancePhone': 'Sign in again on your computer, then continue.',
  'turnFailure.signedOut.open': 'Open Agent Runtimes',
  'turnFailure.signedOut.openAccounts': 'Open Accounts',
  'turnFailure.resets': 'Resets at {{time}}',
  'turnFailure.guidance.usageLimit': 'Switch the model, or continue after the reset.',
  'turnFailure.guidance.usageLimitLater': 'Switch the model, or continue later.',
  'turnFailure.guidance.other': 'Continue to try again, or switch the model.',
  'turnFailure.guidance.nowUses': 'Agents now use {{active}}. Continue to use it.',
  'turnFailure.guidance.nowUsesUnknown': 'Agents now use another account. Continue to use it.',
  'turnFailure.showMessage': 'Show the runtime’s message',
  'turnFailure.key.title.NO_KEY_IN_USE': 'No {{provider}} key in use',
  'turnFailure.key.title.VAULT_NOT_REACHABLE': 'Can’t reach {{node}}',
  'turnFailure.key.title.ACCESS_KEY_REFUSED': '{{node}} refused the access key',
  'turnFailure.key.title.SHARING_OFF': 'Sharing is off on {{node}}',
  'turnFailure.key.title.KEY_REMOVED': 'The key of {{provider}} “{{label}}” was removed',
  'turnFailure.key.title.KEY_REMOVED_UNNAMED': 'The {{provider}} key this node used was removed',
  'turnFailure.key.title.KEY_REJECTED_BY_PROVIDER': '{{provider}} refused the key of “{{label}}”',
  'turnFailure.key.title.KEY_REJECTED_BY_PROVIDER_UNNAMED': '{{provider}} refused the key',
  'turnFailure.key.payer': '{{provider}} · {{label}}',
  'turnFailure.key.provider': '{{provider}} key',
  'turnFailure.key.vault': 'Key Vault: {{name}} ({{address}})',
  'turnFailure.key.ownVault': 'Key Vault: this node',
  'turnFailure.key.openVault': 'Open Key Vault',
  'turnFailure.key.guidance.NO_KEY_IN_USE': 'Choose a key in the Key Vault, then continue.',
  'turnFailure.key.guidance.VAULT_NOT_REACHABLE': 'Check that AutoByteus is running on {{node}} and that its address has not changed, then continue.',
  'turnFailure.key.guidance.ACCESS_KEY_REFUSED': 'Check the access key, then continue.',
  'turnFailure.key.guidance.SHARING_OFF': 'Turn it on there, then continue.',
  'turnFailure.key.guidance.KEY_REMOVED': 'Enter a new key or choose another one in the Key Vault, then continue.',
  'turnFailure.key.guidance.KEY_REJECTED_BY_PROVIDER': 'Update the key or choose another one in the Key Vault, then continue.',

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

  // The continue notice row (REQ-005, REQ-006): the product's notice row; label and text
  'turnFailure.switchNotice.change': 'Switched from {{from}} to {{to}}.',
  'turnFailure.switchNotice.reset': '{{runtime}}’s usage limit resets {{time}} (local time).',
  'turnFailure.switchNotice.reached': '{{runtime}}’s usage limit was reached.',
  'turnFailure.switchNotice.routerReason': 'Chosen by the Model Router: {{reason}}',
  'turnFailure.switchNotice.router': 'Chosen by the Model Router.',
  'turnFailure.switchNotice.history': 'Chosen from this agent’s history.',
  'turnFailure.switchNotice.node': "Chosen from this node's usable models.",
  'turnFailure.switchNotice.thinking': 'thinking {{value}}',
  'turnFailure.notice.showFullMessage': 'Show the full message',
  'turnFailure.notice.label': 'Continued after an error',
  "turnFailure.router.asking": "Router is choosing a model…",
  "turnFailure.router.suggests": "Router suggests",
  "turnFailure.router.failed": "Router failed: {{reason}}",
} as const satisfies TranslationCatalog;

export default turnFailureMessages;
