// Build a local, single-file demo from the same implementation as the package.
import { readFileSync, writeFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const core = read("src/index.js").replace(/^export /gm, "");
const ui = read("demo/app.js").replace(/^import .*;$/m, "");
const html = read("demo/index.html")
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>" + read("demo/style.css") + "</style>")
  .replace('<script type="module" src="app.js"></script>', () => "<script type=\"module\">\n" + core + "\n" + ui + "\n</script>");
writeFileSync(process.argv[2] || "ScanBasket.html", html);
