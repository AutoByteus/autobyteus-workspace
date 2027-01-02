import gql from 'graphql-tag';

/** Usage in a period of UTC days, in total, per runtime and model, and over time (data contract C-6). */
export const GET_TOKEN_USAGE_ANALYTICS = gql`
  fragment TokenUsageAnalyticsRowFields on TokenUsageAnalyticsRowGraphql {
    providerDisplayName
    modelKey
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
  query GetTokenUsageAnalytics($input: TokenUsageAnalyticsInputGraphql!) {
    tokenUsageAnalytics(input: $input) {
      appliedRange { startTime endTimeExclusive }
      coverage { status coverageStart }
      appliedFilters { runtimeKind providerKey modelKey }
      countsFrom
      figures {
        grossInputTokens
        outputTokens
        cacheReadInputTokenRate
        cacheState
        billedCost
        unbilledApiPriceCost
        otherCost
        unpricedTokens
        runtimeModels { ...TokenUsageAnalyticsRowFields }
      }
      trendBuckets {
        bucketStart
        bucketEndExclusive
        grossInputTokens
        outputTokens
        billedCost
        unbilledApiPriceCost
        otherCost
        unpricedTokens
      }
      filterOptions {
        runtimeKinds
        providers { key displayName }
        models { key displayName }
      }
    }
  }
`;
