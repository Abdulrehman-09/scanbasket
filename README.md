# ScanBasket

**Turn decoded grocery barcodes into a clean shopping list.** Validate GTINs offline, group repeat scans and flag mistyped codes before importing them. No runtime dependencies. JavaScript ES modules with TypeScript declarations.

A handheld scanner might return `036000291452` while a phone returns `0036000291452`. ScanBasket gives both the same 14-digit key and preserves the first spelling for display.

![Six scans grouped into three products, with one incorrect check digit highlighted](docs/batch.png)

## Try it locally

Open the standalone **ScanBasket.html** release asset in a browser. Alternatively, extract the source, open a terminal in the folder containing `package.json` and run the following with Node.js 22 or newer.

```sh
npm test
npm run example
npm run demo
```

Visit [the local demo](http://127.0.0.1:4173). Paste one code per line, select **Check scans**, then **Export JSON**. The demo trims each line and skips blanks. Error messages show the original line number. Exported indices count nonblank entries from zero. The demo sends no shopping data anywhere.

<details>
<summary>View the mobile layout with a corrected batch</summary>

<img src="docs/mobile.png" width="330" alt="Mobile screen showing four valid scans grouped into three basket entries">

</details>

## Install in another project

Download the package archive into your project folder. No npm registry publication is assumed.

```sh
npm install ./abdulrehman-09-scanbasket-0.1.0.tgz
```

To create the archive from source, run `npm pack` in the ScanBasket directory. For direct browser use, serve `src/index.js` alongside your app and import it as an ES module.

## Group a batch

```js
import { groupScans, inspectBarcode } from "@abdulrehman-09/scanbasket";

const { items, rejected } = groupScans([
  "036000291452", "0036000291452", "12345671"
]);
console.log(items);
// [{ code: "036000291452", gtin14: "00036000291452", quantity: 2 }]
console.log(rejected);
// [{ index: 2, ok: false, reason: "checksum", expected: 0 }]
console.log(inspectBarcode("12345670"));
// { ok: true, code: "12345670", gtin14: "00000012345670" }
```

| Function | Result |
| --- | --- |
| `validBarcode(value)` | Boolean for strict strings of 8, 12, 13 or 14 ASCII digits with a valid check digit. All zeros are rejected. |
| `inspectBarcode(value)` | Original code and padded key on success. Failures give a reason of `type`, `length`, `characters`, `zero` or `checksum`. |
| `groupScans(array)` | First-seen order, quantity per key and zero-based rejected indices. Throws TypeError for non-array input. |

Keep codes as strings, including leading zeros. Check a suspected typo against the label before changing it. Any digit may have been mistyped. Check digits cannot prove registration, product identity or authenticity.

Eight digits are interpreted as GTIN-8. Expand UPC-E in the scanner first. Remove GS1 application identifiers and parse composite symbols upstream. Different packaging indicators remain distinct. See the [GS1 guidance on 14-digit representation](https://support.gs1.org/support/solutions/articles/43000734355-what-is-the-required-format-of-gtin-in-gs1-edi-standards-).

## Optional food catalogue

Use the separate Node.js module only when a network lookup is wanted. Set your own public app identity and contact information. Group first to avoid duplicate lookups and respect the provider's rate limits.

```js
import { lookupBarcode } from "@abdulrehman-09/scanbasket/catalogue";

const product = await lookupBarcode("3017624010701", {
  userAgent: "YourApp/1.0 (https://example.org/contact)",
  timeoutMs: 5000
});
console.log(product?.name ?? "Enter a product name manually");
```

The request sends the original GTIN, selected fields and your public user agent to Open Food Facts. No cache, automatic retries or redirects. The default timeout is 8 seconds. You can inject an abort-aware `fetcher` and choose 1–60,000 ms.

A result includes `name`, `brand`, `packSize` and `source`. English names take priority. Missing or unnamed products return `null`. Treat labels as untrusted text. Use textContent when displaying them.

| CatalogueError.status | Meaning |
| --- | --- |
| 400 | Invalid input, no network request made |
| 429 | Rate limited, pause lookups |
| 502 | Unexpected response or malformed JSON |
| 503 | Network failure or upstream service failure |
| 504 | Request timed out |

Invalid options throw TypeError or RangeError. Attribute data to [Open Food Facts](https://world.openfoodfacts.org/) and review its [data terms](https://world.openfoodfacts.org/data) and [product API](https://openfoodfacts.github.io/documentation/docs/Product-Opener/v2/products/get-product-by-code/) before integration. The MIT licence covers ScanBasket code. Catalogue data has separate terms.

## Development

Run `npm run smoke` to install a real tarball into a temporary consumer project and exercise both entry points offline. Run `node scripts/standalone.js` to build a portable HTML demo. The test suite uses synthetic fixtures and does not contact a live catalogue.

Adapted from the Grocery List barcode module by Abdul Rehman. The standalone API adds diagnostics and batch grouping. Its lookup function uses an options object instead of the original positional arguments.

[Contribute](CONTRIBUTING.md) · [Independent use](docs/adoption.md) · [Changes](CHANGELOG.md) · [MIT licence](LICENSE)
