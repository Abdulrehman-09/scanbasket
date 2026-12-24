import test from "node:test";
import assert from "node:assert/strict";
import { groupScans, inspectBarcode, validBarcode } from "@abdulrehman-09/scanbasket";

const samples = ["12345670", "036000291452", "5012345678900", "00036000291452", "10012345000017"];
for (const code of samples) {
  test("accepts and preserves " + code, () => {
    assert.deepEqual(inspectBarcode(code), { ok: true, code, gtin14: code.padStart(14, "0") });
    assert.equal(validBarcode(code), true);
  });
  test("rejects every one-digit change to " + code, () => {
    for (let i = 0; i < code.length; i++) {
      for (const n of "0123456789") {
        if (code[i] === n) continue;
        const bad = code.slice(0, i) + n + code.slice(i + 1);
        assert.equal(validBarcode(bad), false, bad);
      }
    }
  });
}

test("reports the expected check digit, including zero", () => {
  assert.deepEqual(inspectBarcode("5012345678901"), { ok: false, reason: "checksum", expected: 0 });
  assert.deepEqual(inspectBarcode("036000291453"), { ok: false, reason: "checksum", expected: 2 });
});
test("rejects nonstrings without coercion", () => {
  for (const input of [12345670, null, undefined, {}, false, Symbol(), ["12345670"]]) {
    assert.equal(inspectBarcode(input).reason, "type");
  }
});
test("rejects unsupported widths, whitespace and non-ASCII digits", () => {
  for (const s of ["", "123", "12345670 ", "012345670", "1".repeat(1000)]) {
    assert.equal(inspectBarcode(s).reason, "length");
  }
  for (const s of ["1234 670", "1234567\n", "１２３４５６７０", "1234567A"]) {
    assert.equal(inspectBarcode(s).reason, "characters");
  }
});
test("rejects all-zero placeholders", () => {
  for (const length of [8, 12, 13, 14]) assert.equal(inspectBarcode("0".repeat(length)).reason, "zero");
});
test("groups equivalent scans, keeping order and rejected positions", () => {
  const codes = Object.freeze(["036000291452", null, "12345670", "0036000291452", "12345671", "00036000291452"]);
  assert.deepEqual(groupScans(codes), {
    items: [
      { code: "036000291452", gtin14: "00036000291452", quantity: 3 },
      { code: "12345670", gtin14: "00000012345670", quantity: 1 }
    ],
    rejected: [{ index: 1, ok: false, reason: "type" }, { index: 4, ok: false, reason: "checksum", expected: 0 }]
  });
});
test("does not collapse a nonzero packaging indicator", () => {
  assert.equal(groupScans(["00012345000010", "10012345000017"]).items.length, 2);
});
test("handles empty inputs and rejects a lone string", () => {
  assert.deepEqual(groupScans([]), { items: [], rejected: [] });
  assert.throws(() => groupScans("12345670"), TypeError);
});
