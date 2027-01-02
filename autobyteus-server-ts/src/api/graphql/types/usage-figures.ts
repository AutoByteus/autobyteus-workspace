import { GraphQLSafeInt } from "graphql-scalars";
import { Field, Float, ObjectType } from "type-graphql";
import type {
  NamedRuntimeModelFigures,
  NamedUsageFigures,
  UsageMoneyFigures,
  UsageTokenFigures,
} from "../../../token-usage/domain/usage-figures.js";
import type { TokenUsageUnitPrices } from "../../../token-usage/domain/token-usage-unit-price-summary.js";

type Camel<S extends string> = S extends `${infer Head}_${infer Tail}` ? `${Head}${Capitalize<Camel<Tail>>}` : S;

/** The same record with its field names as GraphQL writes them. */
export const camelFields = <T extends object>(record: T): { [K in keyof T & string as Camel<K>]: T[K] } =>
  Object.fromEntries(Object.entries(record).map(([field, value]) => [
    field.replace(/_([a-z0-9])/g, (_match, character: string) => character.toUpperCase()), value,
  ])) as { [K in keyof T & string as Camel<K>]: T[K] };

@ObjectType()
export class UsageUnitPriceGraphql {
  @Field(() => String)
  status!: string;

  @Field(() => Float, { nullable: true })
  pricePerMillion!: number | null;
}

@ObjectType()
export class UsageUnitPricesGraphql {
  @Field(() => UsageUnitPriceGraphql)
  standardInput!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  cacheReadInput!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  cacheCreationInput!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  cacheCreation5mInput!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  cacheCreation1hInput!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  output!: UsageUnitPriceGraphql;

  @Field(() => UsageUnitPriceGraphql)
  reasoningOutput!: UsageUnitPriceGraphql;
}

@ObjectType()
abstract class UsageTokenFieldsGraphql {
  @Field(() => GraphQLSafeInt)
  modelCallCount!: number;

  @Field(() => GraphQLSafeInt)
  grossInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  standardInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  cacheReadInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  cacheCreationInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  cacheCreation5mInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  cacheCreation1hInputTokens!: number;

  @Field(() => GraphQLSafeInt)
  outputTokens!: number;

  @Field(() => GraphQLSafeInt)
  reasoningOutputTokens!: number;

  @Field(() => Float, { nullable: true })
  cacheReadInputTokenRate!: number | null;

  @Field(() => String)
  cacheState!: string;
}

@ObjectType()
export class UsageOrganizationGraphql {
  @Field(() => String)
  id!: string;

  @Field(() => String, { nullable: true })
  label!: string | null;

  /** `named`, `removed` or `unreadable`. */
  @Field(() => String)
  state!: string;
}

/** One runtime and model with how it was paid (data contract, C-5 `runtime_models[]`). */
@ObjectType()
export class RuntimeModelUsageGraphql extends UsageTokenFieldsGraphql {
  @Field(() => String)
  runtimeModelKey!: string;

  @Field(() => String, { nullable: true })
  runtimeKind!: string | null;

  @Field(() => String, { nullable: true })
  modelDisplayName!: string | null;

  @Field(() => String)
  billing!: string;

  @Field(() => UsageOrganizationGraphql, { nullable: true })
  organization!: UsageOrganizationGraphql | null;

  @Field(() => Float, { nullable: true })
  estimatedApiInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiStandardInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiCacheReadInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiCacheCreationInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiCacheCreation5mInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiCacheCreation1hInputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiOutputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiReasoningOutputCost!: number | null;

  @Field(() => Float, { nullable: true })
  estimatedApiTotalCost!: number | null;

  @Field(() => String)
  priceStatus!: string;

  /** How many of the row's tokens have no price; null when that is not known. */
  @Field(() => GraphQLSafeInt, { nullable: true })
  unpricedTokens!: number | null;

  @Field(() => [String])
  missingPriceReasons!: string[];

  @Field(() => UsageUnitPricesGraphql)
  unitPrices!: UsageUnitPricesGraphql;
}

/** Tokens and the kinds of money of any set of usage; the kinds are never added to each other. */
@ObjectType()
export class UsageTotalsGraphql extends UsageTokenFieldsGraphql {
  @Field(() => Float, { nullable: true })
  billedCost!: number | null;

  @Field(() => Float, { nullable: true })
  unbilledApiPriceCost!: number | null;

  @Field(() => Float, { nullable: true })
  otherCost!: number | null;

  /** Null when it is not known of some of the usage. */
  @Field(() => GraphQLSafeInt, { nullable: true })
  unpricedTokens!: number | null;
}

@ObjectType()
export class UsageFiguresGraphql extends UsageTotalsGraphql {
  @Field(() => [RuntimeModelUsageGraphql])
  runtimeModels!: RuntimeModelUsageGraphql[];
}

const unitPrices = (prices: TokenUsageUnitPrices): UsageUnitPricesGraphql => ({
  standardInput: camelFields(prices.standard_input),
  cacheReadInput: camelFields(prices.cache_read_input),
  cacheCreationInput: camelFields(prices.cache_creation_input),
  cacheCreation5mInput: camelFields(prices.cache_creation_5m_input),
  cacheCreation1hInput: camelFields(prices.cache_creation_1h_input),
  output: camelFields(prices.output),
  reasoningOutput: camelFields(prices.reasoning_output),
});

export const toRuntimeModelUsageGraphql = (row: NamedRuntimeModelFigures): RuntimeModelUsageGraphql =>
  ({ ...camelFields(row), unitPrices: unitPrices(row.unit_prices) });

export const toUsageTotalsGraphql = (figures: UsageTokenFigures & UsageMoneyFigures): UsageTotalsGraphql => camelFields(figures);

export const toUsageFiguresGraphql = (figures: NamedUsageFigures): UsageFiguresGraphql =>
  ({ ...camelFields(figures), runtimeModels: figures.runtime_models.map(toRuntimeModelUsageGraphql) });
