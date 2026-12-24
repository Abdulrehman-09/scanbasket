export interface Product {
  name: string;
  brand: string;
  packSize: string;
  source: "Open Food Facts";
}
export class CatalogueError extends Error {
  constructor(status: number, message: string, options?: ErrorOptions);
  status: number;
}
export function lookupBarcode(code: string, options: {
  userAgent: string;
  fetcher?: typeof globalThis.fetch;
  timeoutMs?: number;
}): Promise<Product | null>;
