import type { TranslationCatalog } from '../../runtime/types';

// autobyteus-771 UC-007：委派卡片，委派到另一个节点、等待你选择启动方式。
const delegationCardMessages = {
  'delegationCard.title.waiting': '为节点 {{node}} 上的 {{target}} 选择运行时',
  'delegationCard.title.starting': '正在节点 {{node}} 上启动 {{target}}…',
  'delegationCard.title.started': '{{target}} 已在节点 {{node}} 上启动：运行 {{run}}',
  'delegationCard.title.cancelled': '已取消将 {{target}} 委派到节点 {{node}}',
  'delegationCard.runtime': '运行时',
  'delegationCard.empty': '{{node}} 上当前没有可用模型。',
  'delegationCard.unavailable': '{{node}} 上已无法使用该模型。请选择其他模型。',
  'delegationCard.retry': '重试',
  'delegationCard.gone': '此委派已不在等待中。',
  'delegationCard.why.noUsableDefault': '{{node}} 上没有可用的默认设置。',
  'delegationCard.why.routerFailed': '{{node}} 的模型路由器无法选择。',
  'delegationCard.why.autoApproveOff': '{{node}} 未开启自动批准。请在启动前确认建议。',
  'delegationCard.suggestion.routerReason': '{{node}} 的模型路由器的建议：{{reason}}',
  'delegationCard.suggestion.router': '{{node}} 的模型路由器的建议。',
  'delegationCard.suggestion.history': '该智能体上次在 {{node}} 上使用的模型。',
  'delegationCard.optionsLoading': '正在读取 {{node}} 当前可运行的内容…',
  'delegationCard.optionsError': '无法读取 {{node}} 可运行的内容：{{reason}}',
  'delegationCard.noticeUndelivered': '无法通知委派智能体：{{reason}}',
  'delegationCard.cancel': '取消',
  'delegationCard.start': '启动',
  'delegationCard.starting': '正在启动…',
} as const satisfies TranslationCatalog;

export default delegationCardMessages;
