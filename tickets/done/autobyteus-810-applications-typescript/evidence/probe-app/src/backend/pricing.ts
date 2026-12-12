export type Quote = { sku: string; price: number };

export function priceOf(sku: string): Quote {
  const table: Record<string, number> = { a: 1 };
  if (!(sku in table)) {
    throw new Error(`unknown sku: ${sku}`); // line 6 of pricing.ts
  }
  return { sku, price: table[sku] ?? 0 };
}
