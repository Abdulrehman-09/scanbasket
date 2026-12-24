// Run against a real tarball in a clean directory, with no registry connection.
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
const folder = mkdtempSync(join(tmpdir(), "scanbasket-"));
const npm = (...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args],
  { cwd: folder, encoding: "utf8" });
try {
  writeFileSync(join(folder, "package.json"), '{"private":true}');
  const [pack] = JSON.parse(npm("pack", process.cwd(), "--json", "--ignore-scripts", "--offline"));
  npm("install", "./" + pack.filename, "--offline", "--ignore-scripts", "--no-audit", "--no-fund");
  writeFileSync(join(folder, "consumer.mjs"), `
    import assert from 'node:assert/strict';
    import { groupScans } from '@abdulrehman-09/scanbasket';
    import { lookupBarcode } from '@abdulrehman-09/scanbasket/catalogue';
    assert.equal(groupScans(["036000291452", "0036000291452"]).items[0].quantity, 2);
    assert.equal(await lookupBarcode("12345670", {
      userAgent: "Fixture/1.0 (https://example.org)",
      fetcher: async () => new Response(null, {status: 404})
    }), null);
  `);
  execFileSync(process.execPath, ["consumer.mjs"], { cwd: folder, stdio: "inherit" });
  console.log("Clean install and both public entry points passed.");
} finally {
  rmSync(folder, { force: true, recursive: true });
}
