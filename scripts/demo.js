import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const routes = new Map([
  ["/", ["demo/index.html", "text/html"]],
  ["/style.css", ["demo/style.css", "text/css"]],
  ["/app.js", ["demo/app.js", "text/javascript"]],
  ["/src/index.js", ["src/index.js", "text/javascript"]]
]);
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  const route = routes.get(req.url);
  if (!route) return res.writeHead(404).end();
  try {
    const body = await readFile(new URL("../" + route[0], import.meta.url));
    res.writeHead(200, { "Content-Type": route[1] + "; charset=utf-8", "Content-Security-Policy": "default-src 'self'; connect-src 'none'" });
    res.end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, "127.0.0.1", () => console.log("Open http://127.0.0.1:" + port));
