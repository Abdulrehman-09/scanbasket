import test from "node:test";
import assert from "node:assert/strict";
import { lookupBarcode, CatalogueError } from "@abdulrehman-09/scanbasket/catalogue";

const code = "5012345678900";
const userAgent = "Example/1.0 (https://example.org)";
const lookup = fetcher => lookupBarcode(code, { fetcher, userAgent });

test("sends only selected fields, code and app identity, refusing redirects", async () => {
  const product = await lookup(async (url, options) => {
    assert.equal(url.origin, "https://world.openfoodfacts.org");
    assert.equal(url.pathname, "/api/v2/product/" + code + ".json");
    assert.deepEqual([...url.searchParams], [["fields", "product_name_en,product_name,brands,quantity"]]);
    assert.equal(options.redirect, "error");
    assert.equal(options.body, undefined);
    assert.deepEqual(options.headers, { "User-Agent": userAgent, Accept: "application/json" });
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ status: 1, product: { product_name_en: "  Whole\n milk ", product_name: "Lait", brands: "A", quantity: "2 L" } });
  });
  assert.deepEqual(product, { name: "Whole milk", brand: "A", packSize: "2 L", source: "Open Food Facts" });
});
test("falls back to original language and limits fields", async () => {
  const p = await lookup(async () => Response.json({ status: 1, product: { product_name_en: " ", product_name: "Lait", brands: 42, quantity: "a".repeat(200) } }));
  assert.equal(p.name, "Lait");
  assert.equal(p.brand, "");
  assert.equal(p.packSize.length, 160);
});
test("no network call for invalid inputs, headers or timeout", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; };
  await assert.rejects(lookupBarcode("bad", { fetcher, userAgent }), { status: 400 });
  for (const header of ["", " ", "a\nb", null, undefined]) {
    await assert.rejects(lookupBarcode(code, { userAgent: header, fetcher }), TypeError);
  }
  for (const timeoutMs of [0, -1, 1.5, NaN, 60001]) {
    await assert.rejects(lookupBarcode(code, { userAgent, fetcher, timeoutMs }), RangeError);
  }
  assert.equal(calls, 0);
});
test("returns null for missing or unnamed records", async () => {
  for (const response of [new Response(null, { status: 404 }), Response.json({ status: 0 }), Response.json({ status: 1, product: {} })]) {
    assert.equal(await lookup(async () => response), null);
  }
});
for (const [title, status, fetcher] of [
  ["rate limit", 429, async () => new Response(null, { status: 429 })],
  ["upstream error", 503, async () => new Response(null, { status: 500 })],
  ["network error", 503, async () => { throw new Error("offline"); }],
  ["invalid JSON", 502, async () => new Response("bad")],
  ["missing product", 502, async () => Response.json({ status: 1 })]
]) {
  test(title, async () => {
    await assert.rejects(lookup(fetcher), e => e instanceof CatalogueError && e.status === status);
  });
}
test("honours timeout with an abort-aware fetcher", async () => {
  const fetcher = (_, { signal }) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(new Response()), 1000);
    signal.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
  });
  await assert.rejects(lookupBarcode(code, { userAgent, fetcher, timeoutMs: 10 }), { status: 504 });
});
