import gql from 'graphql-tag';

/** One row: the usage of one runtime and model, paid in one way. */
export const RUNTIME_MODEL_USAGE_FIELDS = gql`
  fragment RuntimeModelUsageFields on RuntimeModelUsageGraphql {
    runtimeModelKey
    runtimeKind
    modelDisplayName
    billing
    organization { id label state }
    modelCallCount
    grossInputTokens
    standardInputTokens
    cacheReadInputTokens
    cacheCreationInputTokens
    cacheCreation5mInputTokens
    cacheCreation1hInputTokens
    outputTokens
    reasoningOutputTokens
    cacheReadInputTokenRate
    cacheState
    estimatedApiStandardInputCost
    estimatedApiCacheReadInputCost
    estimatedApiCacheCreationInputCost
    estimatedApiCacheCreation5mInputCost
    estimatedApiCacheCreation1hInputCost
    estimatedApiOutputCost
    estimatedApiReasoningOutputCost
    estimatedApiTotalCost
    priceStatus
    unpricedTokens
    missingPriceReasons
    unitPrices {
      standardInput { status pricePerMillion }
      cacheReadInput { status pricePerMillion }
      cacheCreationInput { status pricePerMillion }
      cacheCreation5mInput { status pricePerMillion }
      cacheCreation1hInput { status pricePerMillion }
      output { status pricePerMillion }
      reasoningOutput { status pricePerMillion }
    }
  }
`;

/** Usage as the node sums it (data contract C-5): the totals, and one row per runtime and model. */
export const USAGE_FIGURES_FIELDS = gql`
  ${RUNTIME_MODEL_USAGE_FIELDS}
  fragment UsageFiguresFields on UsageFiguresGraphql {
    grossInputTokens
    outputTokens
    cacheReadInputTokenRate
    cacheState
    billedCost
    unbilledApiPriceCost
    otherCost
    unpricedTokens
    runtimeModels {
      ...RuntimeModelUsageFields
    }
  }
`;
