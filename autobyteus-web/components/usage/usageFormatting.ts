// The words and numbers of usage and cost (autobyteus-687). The Token tab and Token Statistics use only these, so the same
// fact reads the same everywhere. Numbers follow the app's language.
import { computed } from 'vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import { useLocalization } from '~/composables/useLocalization';
import type { RuntimeModelUsage, UsageFigures, UsageMoney, UsagePart, UsageTotals } from '~/types/usageFigures';

const PARTS: UsagePart[] = ['uncachedInput', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h', 'cacheWrite', 'output', 'thinking'];

export type MoneyKind = 'billed' | 'subscription' | 'unknown';
export interface MoneyFigure { kind: MoneyKind; amount: number }
/** The kinds of money in their fixed order. They are never added. */
const MONEY = [['billed', 'billedCost'], ['subscription', 'unbilledApiPriceCost'], ['unknown', 'otherCost']] as const;
/** The kinds of money that are there. */
export const moneyFigures = (money: UsageMoney): MoneyFigure[] => MONEY.flatMap(([kind, field]) => {
  const amount = money[field];
  return amount === null || amount === undefined ? [] : [{ kind, amount }];
});
/** Orders by the first kind that differs, the lower amount first; a kind that is not there is below every amount. */
export const compareMoney = (left: UsageMoney, right: UsageMoney): number => {
  for (const [, field] of MONEY) {
    const difference = (left[field] ?? -1) - (right[field] ?? -1);
    if (difference) return difference;
  }
  return 0;
};

/** Only local models: there is no bill. */
export const onlyLocal = ({ runtimeModels }: Pick<UsageFigures, 'runtimeModels'>): boolean => runtimeModels.every((row) => row.priceStatus === 'local');

/** What the rows of a group in Token Statistics are together, from the one answer they came in; each kind of money by itself. */
export const groupFigures = (rows: readonly RuntimeModelUsage[]): UsageTotals => {
  const sum = (list: readonly RuntimeModelUsage[], value: (row: RuntimeModelUsage) => number) => list.reduce((total, row) => total + value(row), 0);
  const cost = (billing: RuntimeModelUsage['billing']) => { const paid = rows.filter((row) => row.billing === billing && row.cost !== null); return paid.length ? sum(paid, (row) => row.cost!) : null; };
  const reported = rows.filter((row) => row.cacheReadRate !== null);
  return {
    billedCost: cost('per_token'), unbilledApiPriceCost: cost('subscription'), otherCost: cost('unknown'),
    unpricedTokens: rows.some((row) => row.unpricedTokens === null) ? null : sum(rows, (row) => row.unpricedTokens!),
    inputTokens: sum(rows, (row) => row.inputTokens), outputTokens: sum(rows, (row) => row.outputTokens),
    cacheReadRate: reported.length ? sum(reported, (row) => row.parts.cacheRead?.tokens ?? 0) / (sum(reported, (row) => row.inputTokens) || 1) : null, cacheState: reported[0]?.cacheState ?? rows[0]?.cacheState ?? 'unknown',
  };
};

export const useUsageFormat = () => {
  const { t: translate, resolvedLocale } = useLocalization();
  /** Chinese writes no space between a shortened number and its measure word: 1990万个, but 9,100 个. */
  const t: typeof translate = (...text) => translate(...text).replace(/([万亿]) 个/g, '$1个');
  const locale = computed(() => String(resolvedLocale.value || 'en'));
  const number = (value: number) => new Intl.NumberFormat(locale.value).format(value);
  /** 12.4M, 233M: three digits; exact below ten thousand. */
  const short = (value: number) => (Math.abs(value) < 10_000 ? number(value) : new Intl.NumberFormat(locale.value, { notation: 'compact', maximumSignificantDigits: 3 }).format(value));
  const percent = (value: number) => new Intl.NumberFormat(locale.value, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
  /** US dollars, cents; a smaller amount says that it is below one cent. */
  const money = (value: number) => {
    const dollars = (amount: number) => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(amount);
    return value > 0 && value < 0.01 ? `<${dollars(0.01)}` : dollars(value);
  };
  /** A price per million tokens: $3.00, $0.028. */
  const price = (value: number) => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value);

  /** A UTC day; one of another year has its year. */
  const day = (iso: string) => new Intl.DateTimeFormat(locale.value, { month: 'short', day: 'numeric', ...(new Date(iso).getUTCFullYear() === new Date().getUTCFullYear() ? {} : { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(iso));

  const isEarlier = (row: RuntimeModelUsage) => !row.modelDisplayName;
  const modelName = (row: RuntimeModelUsage) => row.modelDisplayName || t('usage.earlier.name');
  /** "Billed to “Company”", "Subscription": how the calls were paid. */
  const paidBy = (row: RuntimeModelUsage) => [!row.organization ? t(`usage.billing.${row.billing}`) : row.organization.state === 'named' ? t('usage.billedTo', { label: row.organization.label ?? '' }) : t(row.organization.state === 'removed' ? 'usage.billedToRemoved' : 'usage.billedToUnreadable')];
  const source = (row: RuntimeModelUsage) => (isEarlier(row) ? t('usage.earlier.line').split(' · ') : [agentRuntimeName(row.runtimeKind), ...paidBy(row)]);
  const cacheHit = (row: Pick<RuntimeModelUsage, 'cacheReadRate' | 'cacheState'>) => (row.cacheReadRate !== null
    ? percent(row.cacheReadRate) : row.cacheState === 'unsupported_or_local' ? '—' : t(row.cacheState === 'unknown' ? 'usage.cacheUnknown' : 'usage.notReported'));
  /** The row's cost, muted when it was not billed. The line below the model says how it was paid. */
  const cost = (row: RuntimeModelUsage): { text: string; note: string; muted: boolean } => {
    if (row.priceStatus === 'local') return { text: t('usage.noBill'), note: '', muted: true };
    if (row.cost === null) return { text: t('usage.noPrice'), note: '', muted: true };
    return { text: money(row.cost), muted: row.billing !== 'per_token', note: row.unpricedTokens === 0 ? '' : t('usage.partlyPriced') };
  };
  /** What stands under an amount that is not for all tokens: how many have no price, or only that a part has none. */
  const unpriced = (tokens: number | null, words: 'long' | 'short') => (tokens === 0 ? '' : tokens === null ? t('usage.partlyPriced')
    : t(words === 'long' ? 'usage.unpricedTokens' : 'usage.unpricedTokensShort', { tokens: short(tokens) }));
  /** Without a report of the cache nobody knows that input was not cached. A summed old row can have reported hits: then this is the rest. */
  const inputLabel = (row: RuntimeModelUsage) => t(row.cacheReadRate !== null ? 'usage.part.uncachedInput' : row.parts.cacheRead ? 'usage.part.otherInput' : 'usage.input');
  const parts = (row: RuntimeModelUsage) => PARTS.flatMap((part) => {
    const figures = row.parts[part];
    if (!figures) return [];
    const inOutput = part === 'thinking';
    const none = row.priceStatus === 'local' ? '—' : t('usage.noPrice');
    return [{
      part, label: part === 'uncachedInput' ? inputLabel(row) : t(`usage.part.${part}`), tokens: number(figures.tokens), inOutput,
      price: inOutput ? '' : figures.unitPrice === 'varies' ? t('usage.priceVaries') : figures.unitPrice === null ? none : price(figures.unitPrice),
      cost: inOutput ? t('usage.inOutput') : figures.cost === null ? none : money(figures.cost),
    }];
  });
  /** What the figures include beside the run or the members. */
  const included = (delegated: number) => (delegated ? t(delegated === 1 ? 'usage.includesOne' : 'usage.includes', { count: number(delegated) }) : '');
  return { t, locale, number, short, percent, money, price, day, isEarlier, modelName, paidBy, source, cacheHit, cost, unpriced, parts, included };
};
