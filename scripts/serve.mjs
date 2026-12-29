import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const base = path.resolve(process.argv.includes("--review")?"review":"dist");
let mime = {
  ".woff2": "font/woff2",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain",
};
http
  .createServer((req, res) => {
    let p;
    if (req.url === "/api/config") {
      res.setHeader("Content-Type", "application/json");
      return res.end(JSON.stringify({ demo: true }));
    }
    if (req.url === "/local-seed") {
      res.setHeader("Content-Type", "application/json");
      return res.end(fs.readFileSync("data/products.json"));
    }
    try {
      p = path.resolve(
        base,
        "." + decodeURIComponent(new URL(req.url, "http://localhost").pathname),
      );
      const relative = path.relative(base, p);
      if (relative.startsWith("..") || path.isAbsolute(relative)) throw Error();
      if (fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
      if (!fs.existsSync(p)) throw Error();
      res.writeHead(200, {
        "Content-Type": mime[path.extname(p)] || "application/octet-stream",
      });
      fs.createReadStream(p).pipe(res);
    } catch {
      res.writeHead(404, { "Content-Type": "text/html" });
      res.end(fs.readFileSync("dist/404.html"));
    }
  })
  .listen(process.env.PORT || 8080, "127.0.0.1", () =>
    console.log("http://localhost:" + (process.env.PORT || 8080)),
  );
