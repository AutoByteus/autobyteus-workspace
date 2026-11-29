import type { TranslationCatalog } from '../../runtime/types';

const messages = {
  'agentInput.components.agentInput.AgentUserInputTextArea.compaction_retry': 'Compaction failed — send a message to retry',

  'agentInput.components.agentInput.AgentUserInputTextArea.type_a_message': 'Type a message...',
  'agentInput.components.agentInput.AgentUserInputTextArea.voicebuttontitle': 'voiceButtonTitle',
  'agentInput.components.agentInput.ContextFilePathInputArea.cancel_upload': 'Cancel upload of {{name}}',
  'agentInput.components.agentInput.ContextFilePathInputArea.clear_all': 'Clear All',
  'agentInput.components.agentInput.ContextFilePathInputArea.context_image_thumbnail': 'Context image thumbnail',
  'agentInput.components.agentInput.ContextFilePathInputArea.drag_paste_or_upload': '(drag, paste, or upload)',
  'agentInput.components.agentInput.ContextFilePathInputArea.item_filepath_path': 'item.filePath.path',
  'agentInput.components.agentInput.ContextFilePathInputArea.open_image_preview': 'Open image preview',
  'agentInput.components.agentInput.ContextFilePathInputArea.remove_failed': 'Couldn\'t remove {{name}}.',
  'agentInput.components.agentInput.ContextFilePathInputArea.remove_file': 'Remove file',
  'agentInput.components.agentInput.ContextFilePathInputArea.remove_this_file': 'Remove this file',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_disk_full': 'Couldn\'t attach {{name}}: the node has no free disk space for this file.',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_failed': 'Couldn\'t attach {{name}}.',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_files': 'Upload files',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_interrupted': 'Couldn\'t attach {{name}}: the upload was interrupted. Check your connection and try again.',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_progress': '{{percent}}%',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_too_large': 'Couldn\'t attach {{name}}: over the {{limit}} limit set on this node (Settings → Server Settings).',
  'agentInput.components.agentInput.ContextFilePathInputArea.upload_unsupported_type': 'Couldn\'t attach {{name}}: this file type isn\'t supported.',
  'agentInput.components.agentInput.ContextFilePathInputArea.uploads_unavailable': 'This agent can\'t receive uploaded files right now.',
  'agentInput.components.agentInput.GroupedSelect.auto_execute_tools': 'Auto-execute Tools',
  'agentInput.components.agentInput.GroupedSelect.no_models_found': 'No models found.',
  'agentInput.components.agentInput.GroupedSelect.search_models': 'Search models...',
  'agentInput.components.agentInput.MessagePrimaryActionButton.send_message': 'Send message',
  'agentInput.components.agentInput.MessagePrimaryActionButton.stop_generation': 'Stop generation',
} satisfies TranslationCatalog;

export default messages;
