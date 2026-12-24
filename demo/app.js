import { groupScans } from "../src/index.js";

const $ = selector => document.querySelector(selector);
const input = $("#codes");
const sample = "036000291452\n0036000291452\n12345670\n5012345678901\n5012345678900\n036000291452";
let result;
function message(text, good = false) {
  const div = document.createElement("div");
  div.textContent = text;
  if (good) div.className = "good";
  $("#feedback").append(div);
}
function check() {
  const lines = input.value.split("\n");
  const positions = [];
  const codes = [];
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    positions.push(index + 1);
    codes.push(line.trim());
  });
  result = groupScans(codes);
  $("#save").disabled = !codes.length;
  $("#summary").textContent = codes.length ?
    [codes.length + " scanned", (codes.length - result.rejected.length) + " valid", result.rejected.length + " rejected"].join("  ·  ") :
    "Enter a barcode to start.";
  $("tbody").replaceChildren();
  for (const item of result.items) {
    const row = $("tbody").insertRow();
    row.insertCell().textContent = item.gtin14;
    row.insertCell().textContent = item.quantity;
  }
  $("#feedback").replaceChildren();
  for (const issue of result.rejected) {
    const reasons = {
      checksum: "Check digit should be " + issue.expected + ". Verify the label.",
      characters: "Use digits only.",
      length: "Expected 8, 12, 13 or 14 digits.",
      zero: "All-zero codes are placeholders."
    };
    message("Line " + positions[issue.index] + " · " + reasons[issue.reason]);
  }
  if (codes.length && !result.rejected.length) message("All scans passed the check digit test.", true);
}
function load(value) { input.value = value; check(); }
$("#reset").onclick = () => load(sample);
$("#clear").onclick = () => { load(""); input.focus(); };
$("#check").onclick = check;
input.oninput = () => {
  $("#save").disabled = true;
  $("tbody").replaceChildren();
  $("#feedback").replaceChildren();
  $("#summary").textContent = "Press Check scans to update the basket.";
};
$("#save").onclick = () => {
  const link = document.createElement("a");
  link.download = "basket.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
load(sample);
