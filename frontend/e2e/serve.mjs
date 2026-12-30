import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

// Serve the same static export as Vercel without exposing the workspace.
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
};
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (
    (path !== "/" && !/^\/_next\/static\/[\w./-]+$/.test(path)) ||
    path.includes("..")
  ) {
    res.writeHead(404).end();
    return;
  }
  const file = path === "/" ? "/index.html" : path;
  try {
    const data = await readFile("out" + file);
    res
      .writeHead(200, {
        "Content-Type": types[extname(file)] ?? "application/octet-stream",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
