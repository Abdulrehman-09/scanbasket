export type InvalidScan =
  | { ok: false; reason: "type" | "length" | "characters" | "zero" }
  | { ok: false; reason: "checksum"; expected: number };
export type ValidScan = { ok: true; code: string; gtin14: string };
export type BasketItem = { code: string; gtin14: string; quantity: number };
export function inspectBarcode(code: unknown): ValidScan | InvalidScan;
export function validBarcode(code: unknown): boolean;
export function groupScans(codes: readonly unknown[]): {
  items: BasketItem[];
  rejected: (InvalidScan & { index: number })[];
};
