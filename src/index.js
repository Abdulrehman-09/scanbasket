// Derived from Grocery List's retail barcode validator. Keep identifiers as strings.
const widths = new Set([8, 12, 13, 14]);

/** Check a GTIN without changing it or contacting a catalogue. */
export function inspectBarcode(code) {
  if (typeof code !== "string") return { ok: false, reason: "type" };
  if (!widths.has(code.length)) return { ok: false, reason: "length" };
  if (/[^0-9]/.test(code)) return { ok: false, reason: "characters" };
  if (/^0+$/.test(code)) return { ok: false, reason: "zero" };

  let sum = 0;
  let weight = 3;
  for (let i = code.length - 2; i >= 0; i--) {
    sum += Number(code[i]) * weight;
    weight = 4 - weight;
  }
  const expected = (10 - (sum % 10)) % 10;
  if (expected !== Number(code.at(-1))) {
    return { ok: false, reason: "checksum", expected };
  }
  return { ok: true, code, gtin14: code.padStart(14, "0") };
}

export function validBarcode(code) {
  return inspectBarcode(code).ok;
}

/** Preserve first-seen spelling and order. Rejections use the original zero-based index. */
export function groupScans(codes) {
  if (!Array.isArray(codes)) throw new TypeError("Expected an array of scans");
  const items = new Map();
  const rejected = [];
  for (const [index, code] of codes.entries()) {
    const result = inspectBarcode(code);
    if (!result.ok) {
      rejected.push({ index, ...result });
      continue;
    }
    const existing = items.get(result.gtin14);
    if (existing) existing.quantity++;
    else items.set(result.gtin14, { code, gtin14: result.gtin14, quantity: 1 });
  }
  return { items: [...items.values()], rejected };
}
