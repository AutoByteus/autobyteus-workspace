import { defineApplication } from '@autobyteus/application-backend-sdk';
import { priceOf } from './pricing.js';

export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    price: async (input) => {
      const sku = typeof input === 'object' && input !== null && 'sku' in input ? String(input.sku) : '';
      return priceOf(sku);
    },
  },
});
