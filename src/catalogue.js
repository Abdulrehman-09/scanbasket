import { validBarcode } from "./index.js";

export class CatalogueError extends Error {
  constructor(status, message, options) {
    super(message, options);
    this.name = "CatalogueError";
    this.status = status;
  }
}

function label(value) {
  if (typeof value !== "string") return "";
  return Array.from(value.replace(/[\x00-\x1f\x7f\s]+/gu, " ").trim()).slice(0, 160).join("");
}

/** Server-side lookup. Supply your own public app identity, never credentials. */
export async function lookupBarcode(code, options = {}) {
  if (!validBarcode(code)) throw new CatalogueError(400, "Invalid retail barcode");
  const { userAgent, fetcher = globalThis.fetch, timeoutMs = 8000 } = options;
  if (typeof userAgent !== "string" || !/^[ -~]{1,256}$/.test(userAgent) || !userAgent.trim()) {
    throw new TypeError("Provide a printable ASCII userAgent with app name, version and contact");
  }
  if (typeof fetcher !== "function") throw new TypeError("Expected a fetch function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000) {
    throw new RangeError("timeoutMs must be an integer between 1 and 60000");
  }

  const url = new URL("https://world.openfoodfacts.org/api/v2/product/" + code + ".json");
  url.searchParams.set("fields", "product_name_en,product_name,brands,quantity");
  const signal = AbortSignal.timeout(timeoutMs);
  let response, data;
  try {
    response = await fetcher(url, {
      headers: { "User-Agent": userAgent, Accept: "application/json" },
      redirect: "error",
      signal
    });
    if (response.status === 404) return null;
    if (response.status === 429) throw new CatalogueError(429, "Catalogue rate limit reached");
    if (!response.ok) throw new CatalogueError(503, "Catalogue unavailable");
    data = await response.json();
  } catch (cause) {
    if (cause instanceof CatalogueError) throw cause;
    if (signal.aborted) throw new CatalogueError(504, "Catalogue timed out", { cause });
    if (cause instanceof SyntaxError) throw new CatalogueError(502, "Invalid catalogue JSON", { cause });
    throw new CatalogueError(503, "Catalogue request failed", { cause });
  }
  if (data?.status === 0) return null;
  const p = data?.product;
  if (data?.status !== 1 || !p || typeof p !== "object" || Array.isArray(p)) {
    throw new CatalogueError(502, "Unexpected catalogue response");
  }
  const name = label(p.product_name_en) || label(p.product_name);
  if (!name) return null;
  return { name, brand: label(p.brands), packSize: label(p.quantity), source: "Open Food Facts" };
}
