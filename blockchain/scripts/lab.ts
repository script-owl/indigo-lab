import { createServer } from "node:http";
import { run, runCollection, origin } from "./state.js";
import { inspect } from "./trace.js";
let busy = false;
createServer(async (req, res) => {
  if (req.headers.host !== "127.0.0.1:8546" || req.headers.origin !== origin) {
    res.writeHead(403).end();
    return;
  }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "X-Indigo");
  res.setHeader("Access-Control-Allow-Methods", "POST");
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }
  const tracing = req.headers["x-indigo"] === "2";
  if (
    busy ||
    req.method !== "POST" ||
    (!tracing && req.headers["x-indigo"] !== "1")
  ) {
    res.writeHead(409).end();
    return;
  }
  busy = true;
  try {
    const [, action, value, id, from] = (req.url ?? "").split("/");
    const work = () =>
      action === "nft" ? runCollection(value, id, from) : run(action, value);
    const result = tracing ? await inspect<unknown>(work) : await work();
    if ("data" in result && result.data === null) res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(result));
  } catch {
    res.writeHead(400).end();
  } finally {
    busy = false;
  }
}).listen(8546, "127.0.0.1", () => console.log("Indigo local ready"));
