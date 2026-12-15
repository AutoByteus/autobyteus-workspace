import type { TranslationCatalog } from '../../runtime/types';

// turn-failure-error-and-continue: 失败轮次卡片、继续、切换模型。译文为建议译文（英文为规范文案）。
const turnFailureMessages = {
  'turnFailure.title.usageLimit': '{{runtime}} 用量已达上限',
  'turnFailure.title.other': '发生错误',
  'turnFailure.resets': '将于 {{time}} 重置',
  'turnFailure.guidance.usageLimit': '请切换模型，或在重置后继续。',
  'turnFailure.guidance.usageLimitLater': '请切换模型，或稍后继续。',
  'turnFailure.guidance.other': '点击“继续”重试，或切换模型。',
  'turnFailure.showMessage': '查看运行时返回的信息',

  'turnFailure.continue': '继续',
  'turnFailure.continueAria': '继续失败的这一轮',
  'turnFailure.continuing': '正在继续…',
  'turnFailure.switchModel': '切换模型',
  'turnFailure.switchModelAria': '切换模型并继续',

  'turnFailure.refusal.alreadyContinued': '已经继续。',
  'turnFailure.refusal.notContinuable': '这一轮已无法继续。',
  'turnFailure.refusal.alreadySwitched': '运行已在此期间切换到其他模型，未做任何更改。',
  'turnFailure.refusal.switchRefused': '无法切换：{{reason}} 未做任何更改。',
  'turnFailure.refusal.switchedNotContinued': '运行已切换，但无法继续。请点击“继续”。',
  'turnFailure.refusal.continueFailed': '无法继续，未做任何更改，请重试。',

  'turnFailure.picker.title': '切换模型并继续',
  'turnFailure.picker.loading': '正在查找当前可用的模型…',
  'turnFailure.picker.suggested': '推荐',
  'turnFailure.picker.empty': '当前没有其他可用的模型；请在重置后继续。',
  'turnFailure.picker.cancel': '取消',
  'turnFailure.picker.submit': '切换并继续',
  'turnFailure.picker.submitting': '正在切换…',
  'turnFailure.picker.groupAria': '按运行时分组的模型',
  'turnFailure.picker.asking': '正在询问模型路由器…',
  'turnFailure.picker.routerReason': '模型路由器的建议：{{reason}}',
  'turnFailure.picker.routerProposed': '模型路由器的建议。',
  'turnFailure.picker.routerNoAnswer': '模型路由器没有回答。',

  'turnFailure.switchNotice.change': '已从 {{from}} 切换到 {{to}}。',
  'turnFailure.switchNotice.reset': '{{runtime}} 的用量额度将于 {{time}}（本地时间）重置。',
  'turnFailure.switchNotice.reached': '{{runtime}} 的用量已达上限。',
  'turnFailure.switchNotice.routerReason': '由模型路由器选择：{{reason}}',
  'turnFailure.switchNotice.router': '由模型路由器选择。',
  'turnFailure.switchNotice.history': '根据此智能体的历史记录选择。',
  'turnFailure.switchNotice.node': '采用此节点上最常用的启动配置。',
  'turnFailure.switchNotice.thinking': '思考强度 {{value}}',
  'turnFailure.notice.showFullMessage': '查看完整消息',
  'turnFailure.notice.label': '出错后继续',
} as const satisfies TranslationCatalog;

export default turnFailureMessages;
